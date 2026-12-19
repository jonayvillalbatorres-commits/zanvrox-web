// Creates the dedicated `zanvrox-commercial` Supabase project through the
// Supabase Management API, applies the commercial migrations and verifies
// isolation. Cost guard: refuses unless the target organization is on the
// FREE plan (a project in a paid organization adds compute charges).
// Dry run by default; `apply: true` performs the changes.
// Prepared and unit-tested with a mocked API; not yet run against Supabase.
const API = 'https://api.supabase.com/v1';

export class ProvisionError extends Error {}

export async function provisionCommercialProject({
  token,
  orgSlug,
  migrations, // [{ name, sql }]
  apply = false,
  region = 'ca-central-1',
  name = 'zanvrox-commercial',
  dbPassword,
  fetcher = globalThis.fetch,
  sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
  log = () => {},
}) {
  const call = async (method, path, body) => {
    const res = await fetcher(`${API}${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) throw new ProvisionError(`${method} ${path} → HTTP ${res.status}`);
    return data;
  };

  const org = await call('GET', `/organizations/${encodeURIComponent(orgSlug)}`);
  if (org?.plan !== 'free') {
    throw new ProvisionError(`Organization "${orgSlug}" is on plan "${org?.plan}". Only a FREE organization guarantees no extra cost.`);
  }
  const projects = await call('GET', '/projects');
  const existing = projects.find((p) => p.name === name);
  const plan = {
    organization: orgSlug,
    plan: org.plan,
    region,
    project: existing ? `reuse ${existing.id}` : `create ${name}`,
    migrations: migrations.map((m) => m.name),
  };
  if (!apply) return { dryRun: true, plan };

  let ref = existing?.id;
  if (!ref) {
    if (!dbPassword || dbPassword.length < 24) throw new ProvisionError('A generated database password (24+ chars) is required.');
    const created = await call('POST', '/projects', { name, organization_id: orgSlug, region, db_pass: dbPassword });
    ref = created.id;
    log(`project ${ref} created`);
  }
  for (let i = 0; i < 60; i += 1) {
    const p = await call('GET', `/projects/${ref}`);
    if (p.status === 'ACTIVE_HEALTHY') break;
    if (i === 59) throw new ProvisionError(`Project ${ref} not healthy in time (status ${p.status}).`);
    await sleep(10000);
  }
  for (const m of migrations) {
    await call('POST', `/projects/${ref}/database/query`, { query: m.sql });
    log(`migration ${m.name} applied`);
  }
  await call('PATCH', `/projects/${ref}/postgrest`, { db_schema: 'public,graphql_public,commercial' });

  const checks = await call('POST', `/projects/${ref}/database/query`, {
    query: `select
      (select count(*) from storage.buckets where id = 'commercial-quote-attachments' and public = false) as private_bucket,
      (select bool_and(relrowsecurity) from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'commercial' and c.relkind = 'r') as rls_on,
      (select count(*) from pg_policies where schemaname = 'commercial') as policies,
      has_schema_privilege('anon', 'commercial', 'USAGE') as anon_usage`,
  });
  const c = Array.isArray(checks) ? checks[0] : checks;
  const ok = Number(c?.private_bucket) === 1 && c?.rls_on === true && Number(c?.policies) === 0 && c?.anon_usage === false;
  if (!ok) throw new ProvisionError(`Isolation checks failed: ${JSON.stringify(c)}`);

  const keys = await call('GET', `/projects/${ref}/api-keys?reveal=true`);
  const service = keys.find((k) => k.type === 'secret') || keys.find((k) => k.name === 'service_role');
  if (!service?.api_key) throw new ProvisionError('No server key returned.');
  return { dryRun: false, ref, url: `https://${ref}.supabase.co`, serviceKey: service.api_key, checks: c };
}
