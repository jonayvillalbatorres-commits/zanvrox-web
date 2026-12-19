// Test fixtures: tiny but structurally valid files of each accepted type.
const enc = (s) => new TextEncoder().encode(s);

export const concat = (...parts) => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
};

export const pngBytes = () =>
  concat(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]), enc('IHDR'), new Uint8Array(40));
export const jpgBytes = () => concat(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]), new Uint8Array(60));
export const webpBytes = () => concat(enc('RIFF'), new Uint8Array([40, 0, 0, 0]), enc('WEBPVP8 '), new Uint8Array(32));
export const pdfBytes = (body = '1 0 obj << /Type /Catalog >> endobj') => enc(`%PDF-1.7\n${body}\ntrailer\n%%EOF\n`);
export const exeBytes = () => concat(enc('MZ'), new Uint8Array(100));

// Minimal ZIP writer (STORE method). CRCs are not checked by the inspector.
export function zipBytes(files, { uncompressedOverride } = {}) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const nameBytes = enc(name);
    const data = typeof content === 'string' ? enc(content) : content;
    const local = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint32(18, data.length, true);
    lv.setUint32(22, data.length, true);
    lv.setUint16(26, nameBytes.length, true);
    local.set(nameBytes, 30);
    const central = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(central.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, uncompressedOverride ?? data.length, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    central.set(nameBytes, 46);
    locals.push(local, data);
    centrals.push(central);
    offset += local.length + data.length;
  }
  const cd = concat(...centrals);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, centrals.length, true);
  ev.setUint16(10, centrals.length, true);
  ev.setUint32(12, cd.length, true);
  ev.setUint32(16, offset, true);
  return concat(...locals, cd, eocd);
}

export const docxBytes = (extra = {}) =>
  zipBytes({ '[Content_Types].xml': '<Types/>', 'word/document.xml': '<w:document/>', ...extra });
export const xlsxBytes = (extra = {}) =>
  zipBytes({ '[Content_Types].xml': '<Types/>', 'xl/workbook.xml': '<workbook/>', ...extra });

let keyCounter = 0;
export const uuid = () => {
  keyCounter += 1;
  return `3f2b8f6e-1c2d-4e5f-8a9b-${String(keyCounter).padStart(12, '0')}`;
};

export const validInput = (over = {}) => ({
  email: 'owner@example-business.ca',
  name: 'Maple Test Co.',
  projectType: 'Landing page',
  description: `A simple landing page with a contact form. Variant ${Math.random()}`,
  budget: 'Not sure yet',
  handover: 'Fully Managed',
  privacyAccepted: true,
  language: 'en',
  currency: 'CAD',
  country: 'CA',
  idempotencyKey: uuid(),
  attachments: [],
  website: '',
  elapsedMs: 15000,
  ...over,
});
