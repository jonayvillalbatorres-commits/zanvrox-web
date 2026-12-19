// Encrypted, verifiable archives of the commercial schema (zero-cost backups).
// Format: "ZXBAK1" | iv(12) | tag(16) | AES-256-GCM(gzip(JSON)). The key is a
// separate local 32-byte file, never stored next to the archives or in the repo.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { gunzipSync, gzipSync } from 'node:zlib';

const MAGIC = Buffer.from('ZXBAK1');

// Restore order respects foreign keys. Rate-limit counters are transient and
// excluded. Attachment bytes travel in `files` (storage path -> base64), still
// encrypted inside the archive and restored to quarantine, never served.
export const BACKUP_TABLES = Object.freeze([
  'quote_requests',
  'quote_attachments',
  'quote_events',
  'demo_requests',
  'demo_events',
  'demo_consumption',
]);

export function parseKey(text) {
  const key = Buffer.from(String(text || '').trim(), 'base64');
  if (key.length !== 32) throw new Error('Backup key must be 32 bytes (base64).');
  return key;
}

export const newKey = () => randomBytes(32).toString('base64');

const digest = (rows) => createHash('sha256').update(JSON.stringify(rows)).digest('hex');
export const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

// Attachments whose bytes still exist in storage and must be backed up.
export const BACKED_UP_ATTACHMENT_STATUSES = Object.freeze(['quarantined', 'clean']);

export function buildSnapshot(tables, { createdAt = new Date().toISOString(), project = '', files = {} } = {}) {
  const manifest = Object.fromEntries(Object.entries(tables).map(([name, rows]) => [name, { rows: rows.length, sha256: digest(rows) }]));
  const fileManifest = Object.fromEntries(Object.entries(files).map(([path, bytes]) => [path, sha256(bytes)]));
  const encoded = Object.fromEntries(Object.entries(files).map(([path, bytes]) => [path, Buffer.from(bytes).toString('base64')]));
  return { format: 2, createdAt, project, manifest, fileManifest, tables, files: encoded };
}

// Bytes of one restored file (Buffer), already checked against the manifest.
export const fileBytes = (snapshot, path) => Buffer.from(snapshot.files[path], 'base64');

export function encryptSnapshot(snapshot, key) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(MAGIC);
  const body = Buffer.concat([cipher.update(gzipSync(Buffer.from(JSON.stringify(snapshot)))), cipher.final()]);
  return Buffer.concat([MAGIC, iv, cipher.getAuthTag(), body]);
}

// Throws on a wrong key, tampering or a manifest mismatch.
export function decryptSnapshot(buffer, key) {
  if (!buffer.subarray(0, MAGIC.length).equals(MAGIC)) throw new Error('Not a ZANVROX commercial backup.');
  const iv = buffer.subarray(6, 18);
  const tag = buffer.subarray(18, 34);
  const decipher = createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAAD(MAGIC);
  decipher.setAuthTag(tag);
  const snapshot = JSON.parse(gunzipSync(Buffer.concat([decipher.update(buffer.subarray(34)), decipher.final()])).toString('utf8'));
  for (const [name, meta] of Object.entries(snapshot.manifest || {})) {
    const rows = snapshot.tables?.[name];
    if (!Array.isArray(rows) || rows.length !== meta.rows || digest(rows) !== meta.sha256) throw new Error(`Manifest mismatch in ${name}.`);
  }
  snapshot.files ||= {};
  for (const [path, hash] of Object.entries(snapshot.fileManifest || {})) {
    if (typeof snapshot.files[path] !== 'string' || sha256(Buffer.from(snapshot.files[path], 'base64')) !== hash) throw new Error(`File mismatch: ${path}`);
  }
  return snapshot;
}

export const archiveName = (date = new Date()) => `commercial-${date.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')}.zxbak`;

// Archives older than keepDays, but never the newest `keepMin` (a stopped
// schedule must not erase the last good copies).
export function archivesToPrune(names, { now = new Date(), keepDays = 30, keepMin = 3 } = {}) {
  const dated = names
    .map((name) => {
      const m = /^commercial-(\d{8})T(\d{6})Z\.zxbak$/.exec(name);
      if (!m) return null;
      const iso = `${m[1].slice(0, 4)}-${m[1].slice(4, 6)}-${m[1].slice(6)}T${m[2].slice(0, 2)}:${m[2].slice(2, 4)}:${m[2].slice(4)}Z`;
      return { name, time: Date.parse(iso) };
    })
    .filter(Boolean)
    .sort((a, b) => b.time - a.time);
  const cutoff = now.getTime() - keepDays * 86_400_000;
  return dated.slice(keepMin).filter((a) => a.time < cutoff).map((a) => a.name);
}
