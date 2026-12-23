/*
 * Cuts JetBrains Mono down to its letters and signs and packs it as WOFF2, without any other program.
 *
 *   node make-fonts.mjs FOLDER_WITH_TTF OUTPUT_FOLDER
 *
 * The source is JetBrainsMonoNerdFont-{Regular,Italic,Bold,BoldItalic}.ttf (JetBrains Mono 2.304 with the icons of the
 * Nerd Fonts project). The icons, which lie in the private areas of Unicode, are left out. Shapes, widths, hinting and
 * the rules for joining letters and marks stay as they are.
 */
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { brotliCompressSync, constants } from 'node:zlib';

const [from, to] = process.argv.slice(2);
const FACES = { Regular: '400', Italic: '400-italic', Bold: '700', BoldItalic: '700-italic' };
const FAMILY = 'berkeDark Mono';
const isPrivate = c => (c >= 0xe000 && c <= 0xf8ff) || c >= 0xf0000;

function tablesOf(file) {
  const tables = {};
  for (let i = 0; i < file.readUInt16BE(4); i++) {
    const at = 12 + 16 * i;
    tables[file.toString('latin1', at, at + 4)] = file.subarray(file.readUInt32BE(at + 8), file.readUInt32BE(at + 8) + file.readUInt32BE(at + 12));
  }
  return tables;
}

function charactersOf(cmap) {
  const map = new Map();
  for (let i = 0; i < cmap.readUInt16BE(2); i++) {
    const at = cmap.readUInt32BE(4 + 8 * i + 4);
    if (cmap.readUInt16BE(at) !== 12) continue;
    for (let g = 0; g < cmap.readUInt32BE(at + 12); g++) {
      const first = cmap.readUInt32BE(at + 16 + 12 * g), last = cmap.readUInt32BE(at + 20 + 12 * g), glyph = cmap.readUInt32BE(at + 24 + 12 * g);
      for (let c = first; c <= last; c++) map.set(c, glyph + c - first);
    }
  }
  return map;
}

const bytes = (size, write) => { const b = Buffer.alloc(size); write(b); return b; };
const pad = (b, step = 4) => b.length % step ? Buffer.concat([b, Buffer.alloc(step - b.length % step)]) : b;

/* format 4 for the first 65,536 characters, format 12 for all */
function writeCmap(map) {
  const all = [...map].sort((a, b) => a[0] - b[0]), runs = [];
  for (const [c, g] of all) {
    const run = runs.at(-1);
    if (run && c === run.last + 1 && g === run.glyph + (c - run.first)) run.last = c; else runs.push({ first: c, last: c, glyph: g });
  }
  const low = [...runs.filter(r => r.last < 0xffff), { first: 0xffff, last: 0xffff, glyph: 0 }], n = low.length, power = 2 ** Math.floor(Math.log2(n));
  const four = bytes(16 + 8 * n, b => {
    [4, b.length, 0, 2 * n, 2 * power, Math.log2(power), 2 * (n - power)].forEach((v, i) => b.writeUInt16BE(v, 2 * i));
    low.forEach((r, i) => {
      b.writeUInt16BE(r.last, 14 + 2 * i);
      b.writeUInt16BE(r.first, 16 + 2 * n + 2 * i);
      b.writeUInt16BE((r.first === 0xffff ? 1 : r.glyph - r.first) & 0xffff, 16 + 4 * n + 2 * i);
    });
  });
  const twelve = bytes(16 + 12 * runs.length, b => {
    b.writeUInt16BE(12, 0); b.writeUInt32BE(b.length, 4); b.writeUInt32BE(runs.length, 12);
    runs.forEach((r, i) => [r.first, r.last, r.glyph].forEach((v, k) => b.writeUInt32BE(v, 16 + 12 * i + 4 * k)));
  });
  const head = bytes(4 + 8 * 4, b => {
    b.writeUInt16BE(4, 2);
    [[0, 3, 0], [0, 4, 1], [3, 1, 0], [3, 10, 1]].forEach(([p, e, k], i) => { b.writeUInt16BE(p, 4 + 8 * i); b.writeUInt16BE(e, 6 + 8 * i); b.writeUInt32BE(36 + (k ? pad(four).length : 0), 8 + 8 * i); });
  });
  return Buffer.concat([head, pad(four), twelve]);
}

function textOf(name, id) {
  for (let i = 0, store = name.readUInt16BE(4); i < name.readUInt16BE(2); i++) {
    const [platform, , , nameId, length, offset] = [0, 2, 4, 6, 8, 10].map(k => name.readUInt16BE(6 + 12 * i + k));
    if (platform === 3 && nameId === id) return Buffer.from(name.subarray(store + offset, store + offset + length)).swap16().toString('utf16le');
  }
}
function writeName(old, style) {
  const texts = { 0: textOf(old, 0), 1: FAMILY, 2: style, 3: `${FAMILY} ${style}, from JetBrains Mono 2.304`, 4: `${FAMILY} ${style}`, 5: textOf(old, 5), 6: `berkeDarkMono-${style.replace(' ', '')}`,
    8: textOf(old, 8), 9: textOf(old, 9), 10: 'Subset of JetBrains Mono 2.304 for berkeDark', 11: textOf(old, 11), 13: textOf(old, 13), 14: 'https://openfontlicense.org' };
  const list = Object.entries(texts).map(([id, text]) => [+id, Buffer.from(text, 'utf16le').swap16()]);
  let offset = 0;
  const head = bytes(6 + 12 * list.length, b => {
    b.writeUInt16BE(list.length, 2); b.writeUInt16BE(b.length, 4);
    list.forEach(([id, text], i) => { [3, 1, 0x409, id, text.length, offset].forEach((v, k) => b.writeUInt16BE(v, 6 + 12 * i + 2 * k)); offset += text.length; });
  });
  return Buffer.concat([head, ...list.map(x => x[1])]);
}

/* every glyph that a rule of GSUB can put in the place of others */
function resultsOf(gsub) {
  const u = p => gsub.readUInt16BE(p), found = new Set(), lookups = u(8);
  const list = (at, count) => { for (let i = 0; i < count; i++) found.add(u(at + 2 * i)); };
  const covered = at => {
    const out = [];
    if (u(at) === 1) for (let i = 0; i < u(at + 2); i++) out.push(u(at + 4 + 2 * i));
    else for (let i = 0; i < u(at + 2); i++) for (let g = u(at + 4 + 6 * i); g <= u(at + 6 + 6 * i); g++) out.push(g);
    return out;
  };
  function read(type, at) {
    if (type === 7) return read(u(at + 2), at + gsub.readUInt32BE(at + 4));
    if (type === 1 && u(at) === 1) for (const g of covered(at + u(at + 2))) found.add((g + u(at + 4)) & 0xffff);
    else if (type === 1) list(at + 6, u(at + 4));
    else if (type === 2 || type === 3) for (let i = 0; i < u(at + 4); i++) { const set = at + u(at + 6 + 2 * i); list(set + 2, u(set)); }
    else if (type === 4) for (let i = 0; i < u(at + 4); i++) { const set = at + u(at + 6 + 2 * i); for (let k = 0; k < u(set); k++) found.add(u(set + u(set + 2 + 2 * k))); }
    else if (type === 8) { const back = at + 4, ahead = back + 2 + 2 * u(back), out = ahead + 2 + 2 * u(ahead); list(out + 2, u(out)); }
    else if (type !== 5 && type !== 6) throw new Error('unknown kind of rule ' + type);
  }
  for (let i = 0; i < u(lookups); i++) {
    const lookup = lookups + u(lookups + 2 + 2 * i);
    for (let k = 0; k < u(lookup + 4); k++) read(u(lookup), lookup + u(lookup + 6 + 2 * k));
  }
  return found;
}

function cut(tables, style) {
  const map = new Map([...charactersOf(tables.cmap)].filter(([c]) => !isPrivate(c)));
  const long = tables.head.readInt16BE(50) === 1, at = g => long ? tables.loca.readUInt32BE(4 * g) : 2 * tables.loca.readUInt16BE(2 * g);
  const glyph = g => tables.glyf.subarray(at(g), at(g + 1));

  /* All glyphs keep their numbers, because the rules for joining refer to them. The ones that no character, rule or
     other glyph needs (the icons) become empty. */
  const needed = new Set([0, ...map.values(), ...resultsOf(tables.GSUB)]);
  const glyphs = [];
  for (const g of needed) {                                      // the set grows while it is read
    const data = glyph(g);
    if (data.length && data.readInt16BE(0) < 0) {                // built from other glyphs
      for (let p = 10, flags = 0x20; flags & 0x20;) {
        flags = data.readUInt16BE(p); needed.add(data.readUInt16BE(p + 2));
        p += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 0x40 ? 4 : flags & 0x80 ? 8 : 0);
      }
    }
  }
  const kept = Array.from({ length: Math.max(...needed) + 1 }, (_, g) => g);
  for (const g of kept) glyphs.push(needed.has(g) ? pad(glyph(g)) : Buffer.alloc(0));
  const n = kept.length, metrics = tables.hhea.readUInt16BE(34);
  const loca = bytes(4 * (n + 1), b => { let sum = 0; glyphs.forEach((g, i) => { b.writeUInt32BE(sum, 4 * i); sum += g.length; }); b.writeUInt32BE(sum, 4 * n); });
  const hmtx = bytes(4 * n, b => kept.forEach((g, i) => {
    b.writeUInt16BE(tables.hmtx.readUInt16BE(4 * Math.min(g, metrics - 1)), 4 * i);
    b.writeInt16BE(g < metrics ? tables.hmtx.readInt16BE(4 * g + 2) : tables.hmtx.readInt16BE(4 * metrics + 2 * (g - metrics)), 4 * i + 2);
  }));
  const change = (tag, write) => { const b = Buffer.from(tables[tag]); write(b); return b; };
  return { map, count: needed.size, tables: {
    cmap: writeCmap(map),
    head: change('head', b => { b.writeUInt32BE(0, 8); b.writeUInt16BE(b.readUInt16BE(16) | 0x800, 16); b.writeInt16BE(1, 50); }),
    hhea: change('hhea', b => b.writeUInt16BE(n, 34)),
    hmtx,
    maxp: change('maxp', b => b.writeUInt16BE(n, 4)),
    name: writeName(tables.name, style),
    'OS/2': tables['OS/2'],
    post: change('post', b => b.writeUInt32BE(0x00030000, 0)).subarray(0, 32),
    'cvt ': tables['cvt '], fpgm: tables.fpgm, glyf: Buffer.concat(glyphs), loca, prep: tables.prep, gasp: tables.gasp,
    GDEF: tables.GDEF, GPOS: tables.GPOS, GSUB: tables.GSUB,
  } };
}

/* https://www.w3.org/TR/WOFF2/ ; the outlines are stored without the optional transformation */
const KNOWN = ['cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post', 'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ', 'VORG', 'EBDT', 'EBLC', 'gasp',
  'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea', 'vmtx', 'BASE', 'GDEF', 'GPOS', 'GSUB'];
function base128(v) { const out = [v & 127]; while ((v = Math.floor(v / 128))) out.unshift(v & 127 | 128); return Buffer.from(out); }
function woff2(tables) {
  const list = Object.entries(tables), data = Buffer.concat(list.map(x => x[1]));
  const directory = Buffer.concat(list.flatMap(([tag, b]) => {
    const index = KNOWN.indexOf(tag);
    if (index < 0) throw new Error('unknown table ' + tag);
    return [Buffer.from([index | (tag === 'glyf' || tag === 'loca' ? 0xc0 : 0)]), base128(b.length)];
  }));
  const packed = brotliCompressSync(data, { params: { [constants.BROTLI_PARAM_MODE]: constants.BROTLI_MODE_FONT, [constants.BROTLI_PARAM_QUALITY]: 11, [constants.BROTLI_PARAM_LGWIN]: 24, [constants.BROTLI_PARAM_SIZE_HINT]: data.length } });
  const head = bytes(48, b => {
    b.write('wOF2', 0, 'latin1'); b.writeUInt32BE(0x00010000, 4); b.writeUInt16BE(list.length, 12);
    b.writeUInt32BE(12 + 16 * list.length + list.reduce((sum, x) => sum + pad(x[1]).length, 0), 16);
    b.writeUInt32BE(packed.length, 20); b.writeUInt16BE(2, 24); b.writeUInt16BE(304, 26);
  });
  const file = pad(Buffer.concat([head, directory, packed]));
  file.writeUInt32BE(file.length, 8);
  return file;
}

mkdirSync(to, { recursive: true });
for (const [face, name] of Object.entries(FACES)) {
  const font = cut(tablesOf(readFileSync(`${from}/JetBrainsMonoNerdFont-${face}.ttf`)), face === 'BoldItalic' ? 'Bold Italic' : face), file = woff2(font.tables);
  writeFileSync(`${to}/berkedark-mono-${name}.woff2`, file);
  console.log(`berkedark-mono-${name}.woff2  ${file.length} bytes, ${font.count} glyphs, ${font.map.size} characters`);
}
