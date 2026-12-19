import { describe, expect, test } from 'vitest';
import { inspectFile, sniffType } from '../server/quote/fileInspection';
import { docxBytes, exeBytes, jpgBytes, pdfBytes, pngBytes, webpBytes, xlsxBytes, zipBytes } from './quote-fixtures';

describe('attachment content inspection', () => {
  test.each([
    ['pdf', pdfBytes()],
    ['docx', docxBytes()],
    ['xlsx', xlsxBytes()],
    ['png', pngBytes()],
    ['jpg', jpgBytes()],
    ['webp', webpBytes()],
  ])('accepts a genuine %s and fingerprints it', (ext, bytes) => {
    const r = inspectFile(bytes, ext);
    expect(r.ok).toBe(true);
    expect(r.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(r.size).toBe(bytes.length);
  });

  test('rejects content that does not match the extension (renamed executable)', () => {
    for (const ext of ['png', 'jpg', 'pdf', 'docx', 'webp']) {
      const r = inspectFile(exeBytes(), ext);
      expect(r.ok).toBe(false);
      expect(r.detectedType).toBe('exe');
    }
    expect(inspectFile(pngBytes(), 'pdf').ok).toBe(false);
    expect(inspectFile(docxBytes(), 'xlsx').reason).toBe('signature');
  });

  test('rejects PDFs with active content and flags risky actions', () => {
    for (const token of ['/JavaScript', '/JS (app.alert(1))', '/Launch', '/EmbeddedFile', '/RichMedia', '/XFA']) {
      const r = inspectFile(pdfBytes(`1 0 obj << ${token} >> endobj`), 'pdf');
      expect(r.ok).toBe(false);
      expect(r.reason).toBe('activeContent');
    }
    const flagged = inspectFile(pdfBytes('1 0 obj << /OpenAction 2 0 R >> endobj'), 'pdf');
    expect(flagged.ok).toBe(true);
    expect(flagged.riskFlags).toContain('/OpenAction');
    expect(inspectFile(new TextEncoder().encode('%PDF-1.7 truncated'), 'pdf').reason).toBe('truncated');
  });

  test('rejects Office files with macros, ActiveX, embedded objects or executables', () => {
    expect(inspectFile(docxBytes({ 'word/vbaProject.bin': 'x' }), 'docx').reason).toBe('activeContent');
    expect(inspectFile(xlsxBytes({ 'xl/activeX/activeX1.xml': 'x' }), 'xlsx').reason).toBe('activeContent');
    expect(inspectFile(docxBytes({ 'word/embeddings/oleObject1.bin': 'x' }), 'docx').reason).toBe('activeContent');
    expect(inspectFile(docxBytes({ 'payload.exe': 'MZ' }), 'docx').reason).toBe('activeContent');
    expect(inspectFile(docxBytes({ '../evil.xml': 'x' }), 'docx').reason).toBe('activeContent');
  });

  test('rejects zip bombs, broken archives and legacy/encrypted Office files', () => {
    const bomb = zipBytes(
      { '[Content_Types].xml': 'x', 'word/document.xml': 'x' },
      { uncompressedOverride: 150 * 1024 * 1024 }
    );
    expect(inspectFile(bomb, 'docx').reason).toBe('zipBomb');
    const broken = docxBytes().slice(0, 40);
    expect(inspectFile(broken, 'docx').ok).toBe(false);
    const ole = new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1, ...new Array(64).fill(0)]);
    expect(sniffType(ole)).toBe('ole');
    expect(inspectFile(ole, 'docx').ok).toBe(false);
  });

  test('rejects empty and oversized files', () => {
    expect(inspectFile(new Uint8Array(), 'png').reason).toBe('empty');
    expect(inspectFile(pngBytes(), 'png', { maxBytes: 10 }).reason).toBe('fileSize');
  });
});
