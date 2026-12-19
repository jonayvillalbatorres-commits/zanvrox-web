// Moves quarantined quote attachments to `clean` or `rejected` using a REAL
// antivirus engine run by the operator on their own machine
// (scripts/commercial/quote-scan.mjs). Files are never sent to a third-party
// service. Only an explicit "clean" verdict from the engine unlocks a file.
export async function scanQuarantine({ store, storage, scanner, writeTemp, removeTemp, now = () => new Date(), limit = 50, log = console }) {
  const summary = { scanned: 0, clean: 0, infected: 0, errors: 0 };
  const items = await store.listQuarantined(limit);
  for (const a of items) {
    let path;
    try {
      const bytes = await storage.download(a.storage_path);
      if (!bytes) {
        await store.updateAttachment(a.id, { status: 'missing', rejection_reason: 'notFoundAtScan' });
        summary.errors += 1;
        continue;
      }
      path = await writeTemp(bytes, a.extension);
      const verdict = await scanner.scan(path);
      summary.scanned += 1;
      const base = { scan_engine: scanner.engine, scanned_at: now().toISOString() };
      if (verdict === 'clean') {
        await store.updateAttachment(a.id, { ...base, status: 'clean', scan_result: 'clean' });
        summary.clean += 1;
      } else if (verdict === 'infected') {
        await storage.remove([a.storage_path]);
        await store.updateAttachment(a.id, { ...base, status: 'rejected', scan_result: 'infected', rejection_reason: 'malware' });
        await store.logEvent({ request_id: a.request_id, level: 'warn', event: 'attachment_infected', detail: { attachmentId: a.id } });
        summary.infected += 1;
      } else {
        // Engine error: stays quarantined; record the failure only.
        await store.updateAttachment(a.id, { ...base, scan_result: 'error' });
        summary.errors += 1;
      }
    } catch (error) {
      summary.errors += 1;
      log.error?.(`[scan] ${a.id}: ${error?.message || error}`);
    } finally {
      if (path) await removeTemp(path);
    }
  }
  return summary;
}
