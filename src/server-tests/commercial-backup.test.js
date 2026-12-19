import { fileBytes, archiveName, archivesToPrune, buildSnapshot, decryptSnapshot, encryptSnapshot, newKey, parseKey } from '../server/commercial/backupArchive.js';

const tables = { quote_requests: [{ id: 'a', email: 'x@example.invalid' }], quote_events: [] };

describe('commercial backup archives', () => {
  test('round trip; the archive does not contain plaintext', () => {
    const key = parseKey(newKey());
    const buffer = encryptSnapshot(buildSnapshot(tables, { project: 'p' }), key);
    expect(buffer.toString('latin1')).not.toContain('example.invalid');
    expect(decryptSnapshot(buffer, key).tables).toEqual(tables);
  });

  test('wrong key, tampering and manifest mismatch are rejected', () => {
    const key = parseKey(newKey());
    const buffer = encryptSnapshot(buildSnapshot(tables), key);
    expect(() => decryptSnapshot(buffer, parseKey(newKey()))).toThrow();
    const tampered = Buffer.from(buffer);
    tampered[tampered.length - 1] ^= 1;
    expect(() => decryptSnapshot(tampered, key)).toThrow();
    const bad = buildSnapshot(tables);
    bad.manifest.quote_requests.rows = 2;
    expect(() => decryptSnapshot(encryptSnapshot(bad, key), key)).toThrow(/mismatch/);
    expect(() => parseKey('short')).toThrow();
  });

  test('attachment bytes are archived, restored and checked', () => {
    const key = parseKey(newKey());
    const pdf = Buffer.from('%PDF-1.7 test');
    const buffer = encryptSnapshot(buildSnapshot(tables, { files: { 'r/a.pdf': pdf } }), key);
    expect(buffer.toString('latin1')).not.toContain('%PDF');
    const snap = decryptSnapshot(buffer, key);
    expect(fileBytes(snap, 'r/a.pdf').equals(pdf)).toBe(true);
    const bad = buildSnapshot(tables, { files: { 'r/a.pdf': pdf } });
    bad.files['r/a.pdf'] = Buffer.from('other').toString('base64');
    expect(() => decryptSnapshot(encryptSnapshot(bad, key), key)).toThrow(/File mismatch/);
  });

  test('pruning keeps 30 days and never the newest three', () => {
    const now = new Date('2026-12-31T00:00:00Z');
    const names = ['2026-10-01', '2026-10-02', '2026-11-25', '2026-12-30'].map((d) => archiveName(new Date(`${d}T03:00:00Z`)));
    expect(archivesToPrune([...names, 'notes.txt'], { now })).toEqual([names[0]]);
    expect(archivesToPrune(names.slice(0, 2), { now })).toEqual([]);
  });
});
