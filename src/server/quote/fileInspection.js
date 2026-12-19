// Structural checks on uploaded quote attachments. This is NOT an antivirus:
// it proves the bytes match the declared format and rejects constructs that
// commonly carry active content. Files that pass stay QUARANTINED (not
// openable) until a real malware scanner is connected.
import { createHash } from 'node:crypto';

const ascii = (bytes, start, end) => {
  let out = '';
  for (let i = start; i < Math.min(end, bytes.length); i += 1) out += String.fromCharCode(bytes[i]);
  return out;
};

const startsWith = (bytes, sig, offset = 0) => sig.every((b, i) => bytes[offset + i] === b);

const PDF_BLOCK = ['/JavaScript', '/JS', '/Launch', '/EmbeddedFile', '/RichMedia', '/XFA'];
const PDF_FLAG = ['/OpenAction', '/AA', '/URI', '/ObjStm'];

function inspectPdf(bytes) {
  const head = ascii(bytes, 0, 1024);
  if (!head.includes('%PDF-')) return { ok: false, reason: 'signature' };
  if (!ascii(bytes, Math.max(0, bytes.length - 2048), bytes.length).includes('%%EOF')) {
    return { ok: false, reason: 'truncated' };
  }
  const body = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('latin1');
  const has = (token) => new RegExp(`${token.replace('/', '\\/')}(?![A-Za-z])`).test(body);
  const blocked = PDF_BLOCK.filter(has);
  if (blocked.length) return { ok: false, reason: 'activeContent', riskFlags: blocked };
  // Compressed object streams can hide names from this scan: flagged, not trusted.
  return { ok: true, riskFlags: PDF_FLAG.filter(has) };
}

const u16 = (b, o) => b[o] | (b[o + 1] << 8);
const u32 = (b, o) => (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0;

const ZIP_LIMITS = { maxEntries: 5000, maxUncompressed: 200 * 1024 * 1024, maxRatio: 200 };
const ZIP_BLOCKED = /(^|\/)(vbaProject\.bin|vbaData\.xml)$|(^|\/)activeX\/|(^|\/)embeddings\/|\.(exe|dll|com|scr|bat|cmd|ps1|vbs|js|jar|msi|lnk|hta)$/i;

export function listZipEntries(bytes) {
  if (!startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) return { error: 'signature' };
  const min = Math.max(0, bytes.length - 65557);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= min; i -= 1) {
    if (u32(bytes, i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) return { error: 'structure' };
  const count = u16(bytes, eocd + 10);
  const cdSize = u32(bytes, eocd + 12);
  const cdOffset = u32(bytes, eocd + 16);
  if (count === 0xffff || cdOffset === 0xffffffff) return { error: 'zip64' };
  if (count > ZIP_LIMITS.maxEntries) return { error: 'tooManyEntries' };
  if (cdOffset + cdSize > bytes.length) return { error: 'structure' };
  const entries = [];
  let p = cdOffset;
  for (let n = 0; n < count; n += 1) {
    if (p + 46 > bytes.length || u32(bytes, p) !== 0x02014b50) return { error: 'structure' };
    const flags = u16(bytes, p + 8);
    const compressed = u32(bytes, p + 20);
    const uncompressed = u32(bytes, p + 24);
    const nameLen = u16(bytes, p + 28);
    const extraLen = u16(bytes, p + 30);
    const commentLen = u16(bytes, p + 32);
    const name = Buffer.from(bytes.subarray(p + 46, p + 46 + nameLen)).toString('utf8');
    entries.push({ name, encrypted: Boolean(flags & 1), compressed, uncompressed });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return { entries };
}

function inspectOoxml(bytes, ext) {
  const { entries, error } = listZipEntries(bytes);
  if (error) return { ok: false, reason: error };
  const names = new Set(entries.map((e) => e.name));
  if (!names.has('[Content_Types].xml')) return { ok: false, reason: 'signature' };
  const main = ext === 'docx' ? 'word/document.xml' : 'xl/workbook.xml';
  if (!names.has(main)) return { ok: false, reason: 'signature' };
  if (entries.some((e) => e.encrypted)) return { ok: false, reason: 'encrypted' };
  const blocked = entries.filter((e) => ZIP_BLOCKED.test(e.name) || e.name.includes('..') || e.name.startsWith('/'));
  if (blocked.length) return { ok: false, reason: 'activeContent', riskFlags: blocked.slice(0, 5).map((e) => e.name) };
  const total = entries.reduce((n, e) => n + e.uncompressed, 0);
  if (total > ZIP_LIMITS.maxUncompressed || total > bytes.length * ZIP_LIMITS.maxRatio) {
    return { ok: false, reason: 'zipBomb' };
  }
  const riskFlags = entries.some((e) => /externalLink|oleObject/i.test(e.name)) ? ['externalLinks'] : [];
  return { ok: true, riskFlags };
}

const IMAGE_CHECKS = {
  png: (b) => startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) && ascii(b, 12, 16) === 'IHDR',
  jpg: (b) => startsWith(b, [0xff, 0xd8, 0xff]),
  webp: (b) => ascii(b, 0, 4) === 'RIFF' && ascii(b, 8, 12) === 'WEBP',
};

// Detect what the bytes really are, independent of the declared extension.
export function sniffType(bytes) {
  if (ascii(bytes, 0, 1024).includes('%PDF-')) return 'pdf';
  for (const [type, check] of Object.entries(IMAGE_CHECKS)) if (check(bytes)) return type;
  if (startsWith(bytes, [0x50, 0x4b, 0x03, 0x04])) return 'zip';
  if (startsWith(bytes, [0xd0, 0xcf, 0x11, 0xe0])) return 'ole';
  if (startsWith(bytes, [0x4d, 0x5a])) return 'exe';
  return 'unknown';
}

export const sha256Hex = (bytes) => createHash('sha256').update(bytes).digest('hex');

// Returns { ok, reason?, detectedType, size, sha256, riskFlags }.
export function inspectFile(input, ext, { maxBytes } = {}) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input || []);
  const base = { detectedType: sniffType(bytes), size: bytes.length, sha256: sha256Hex(bytes), riskFlags: [] };
  if (bytes.length === 0) return { ...base, ok: false, reason: 'empty' };
  if (maxBytes && bytes.length > maxBytes) return { ...base, ok: false, reason: 'fileSize' };
  let result;
  if (ext === 'pdf') result = inspectPdf(bytes);
  else if (ext === 'docx' || ext === 'xlsx') result = inspectOoxml(bytes, ext);
  else if (IMAGE_CHECKS[ext]) result = IMAGE_CHECKS[ext](bytes) ? { ok: true } : { ok: false, reason: 'signature' };
  else result = { ok: false, reason: 'type' };
  return { ...base, ...result, riskFlags: result.riskFlags || [] };
}
