// Shared helpers for card #34's acceptance tests. They read what `npm run side-by-side` wrote; a missing report
// fails the test, never skips it.
import { existsSync, readFileSync } from 'node:fs';
import { resolve, isAbsolute } from 'node:path';
import { inflateSync } from 'node:zlib';
import { createHash } from 'node:crypto';

export const root = resolve(import.meta.dirname, '../..');
export const ANGULAR_COMMIT = '9b6a76d6ca158831b05776be1c6cf31bb36dfca7';
export const PIXEL_LIMIT = 0.005; // AC3: at most 0.5% of a pair's pixels may differ

export const reportDir = () => {
  const dir = process.env.SBS_REPORT_DIR ?? 'side-by-side/report';
  return isAbsolute(dir) ? dir : resolve(root, dir);
};

export function readReport() {
  const file = resolve(reportDir(), 'report.json');
  if (!existsSync(file)) throw new Error(`No report at ${file}: run "npm run side-by-side" first`);
  return JSON.parse(readFileSync(file, 'utf8'));
}

// The Angular reference checkout (read only). In the pipeline the side-by-side job sets ANGULAR_DIR.
export function angularDir() {
  const dir = process.env.ANGULAR_DIR;
  if (!dir || !existsSync(resolve(dir, 'docs/MIGRATION_VALIDATION.md'))) {
    throw new Error('Set ANGULAR_DIR to a checkout of the Angular reference repository');
  }
  return dir;
}

// The 71 scenarios of docs/MIGRATION_VALIDATION.md (A1-F6), in the document's order.
const SECTIONS = { A: 8, B: 13, C: 9, D: 22, E: 13, F: 6 };
export const SCENARIO_IDS = Object.entries(SECTIONS).flatMap(([s, n]) => Array.from({ length: n }, (_, i) => `${s}${i + 1}`));

// AC3: the page states compared by screenshot (MIGRATION_VALIDATION.md H: A*, C1-C4, E1, E6, and B, the dashboard).
export const SCREENSHOT_IDS = SCENARIO_IDS.filter((id) => /^(A[2-8]|B\d+|C[1-4]|E1|E6)$/.test(id));

export const scenarioIdsInDoc = (text) => [...text.matchAll(/^\| ([A-F]\d+) \|/gm)].map((m) => m[1]);

export const blobId = (buf) => createHash('sha1').update(`blob ${buf.length}\0`).update(buf).digest('hex');

// Minimal PNG reader (8-bit RGB or RGBA, not interlaced: what Chrome's screenshots are), written here so the
// tests do not rely on the build's own image code.
export function readPng(file) {
  const buf = readFileSync(file);
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error(`${file} is not a PNG`);
  let pos = 8;
  let width, height, bitDepth, colorType, interlace;
  const idat = [];
  while (pos < buf.length) {
    const len = buf.readUInt32BE(pos);
    const type = buf.toString('ascii', pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + len);
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    pos += 12 + len;
  }
  return { width, height, bitDepth, colorType, interlace, idat };
}

export function decodePng(file) {
  const png = readPng(file);
  const { width, height, bitDepth, colorType, interlace } = png;
  if (bitDepth !== 8 || ![2, 6].includes(colorType) || interlace !== 0) {
    throw new Error(`${file}: unsupported PNG (depth ${bitDepth}, colour type ${colorType}, interlace ${interlace})`);
  }
  const bpp = colorType === 6 ? 4 : 3;
  const raw = inflateSync(Buffer.concat(png.idat));
  const stride = width * bpp;
  const out = Buffer.alloc(height * width * 4, 255);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)];
    const line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? line[x - bpp] : 0;
      const b = prev[x];
      const c = x >= bpp ? prev[x - bpp] : 0;
      let add = 0;
      if (f === 1) add = a;
      else if (f === 2) add = b;
      else if (f === 3) add = (a + b) >> 1;
      else if (f === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      }
      line[x] = (line[x] + add) & 255;
    }
    for (let x = 0; x < width; x++) {
      for (let k = 0; k < bpp; k++) out[(y * width + x) * 4 + k] = line[x * bpp + k];
    }
    prev = line;
  }
  return { width, height, rgba: out };
}

// Share of pixels that differ between two screenshots. Where heights or widths differ, the area the two do not
// share counts as different.
export function differingShare(fileA, fileB) {
  const a = decodePng(fileA);
  const b = decodePng(fileB);
  const w = Math.max(a.width, b.width);
  const h = Math.max(a.height, b.height);
  let diff = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (x >= a.width || x >= b.width || y >= a.height || y >= b.height) {
        diff++;
        continue;
      }
      const i = (y * a.width + x) * 4;
      const j = (y * b.width + x) * 4;
      if (a.rgba[i] !== b.rgba[j] || a.rgba[i + 1] !== b.rgba[j + 1] || a.rgba[i + 2] !== b.rgba[j + 2]) diff++;
    }
  }
  return diff / (w * h);
}

// RFC 4180: split one CSV line into fields (quoted fields may hold commas and doubled quotes).
export function csvFields(line) {
  const fields = [];
  let i = 0;
  while (i <= line.length) {
    if (line[i] === '"') {
      let v = '';
      i++;
      for (;;) {
        if (i >= line.length) return null; // unterminated quote
        if (line[i] === '"' && line[i + 1] === '"') { v += '"'; i += 2; }
        else if (line[i] === '"') { i++; break; }
        else v += line[i++];
      }
      if (i < line.length && line[i] !== ',') return null;
      fields.push(v);
      i++;
    } else {
      const end = line.indexOf(',', i);
      const v = line.slice(i, end === -1 ? line.length : end);
      if (v.includes('"')) return null; // a quote in an unquoted field breaks RFC 4180
      fields.push(v);
      i = end === -1 ? line.length + 1 : end + 1;
    }
  }
  return fields;
}
