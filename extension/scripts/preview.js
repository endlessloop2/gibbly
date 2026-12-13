#!/usr/bin/env node
// Genera PNGs a partir de media/sprites.js sin dependencias:
//   node scripts/preview.js [carpeta]   → hoja de sprites (todas las mascotas × estados × 2 frames)
//   node scripts/preview.js --icon      → media/icon.png (128) y plugin/.claude-plugin/icon.png (512)
//   node scripts/preview.js --docs      → docs/pets.png y docs/demo.gif (imágenes del README)
'use strict';

const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const S = require('../media/sprites.js');

function crc32(buf) {
  let c, crc = 0xffffffff;
  for (let n = 0; n < buf.length; n++) {
    c = (crc ^ buf[n]) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}

function png(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function hex(c) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

class Canvas {
  constructor(w, h, bg) {
    this.w = w; this.h = h;
    this.buf = Buffer.alloc(w * h * 4);
    if (bg) for (let i = 0; i < w * h; i++) { const [r, g, b] = hex(bg); this.buf.set([r, g, b, 255], i * 4); }
  }
  blit(grid, ox, oy, scale) {
    for (let y = 0; y < grid.h; y++) for (let x = 0; x < grid.w; x++) {
      const c = grid.px[y * grid.w + x];
      if (!c) continue;
      const [r, g, b] = hex(c);
      for (let j = 0; j < scale; j++) for (let i = 0; i < scale; i++) {
        const px = ox + x * scale + i, py = oy + y * scale + j;
        if (px < 0 || py < 0 || px >= this.w || py >= this.h) continue;
        this.buf.set([r, g, b, 255], (py * this.w + px) * 4);
      }
    }
  }
  save(file) { fs.writeFileSync(file, png(this.w, this.h, this.buf)); }
}

const root = path.join(__dirname, '..');

function icon(size, file) {
  const scale = Math.floor((size - size / 16) / S.W);
  const c = new Canvas(size, size, '#1f1630');
  const g = S.render('gibbon', { state: 'happy', f: 0 });
  c.blit(g, Math.round((size - S.W * scale) / 2), size - S.H * scale - Math.round(size / 16), scale);
  c.save(file);
  console.log(path.relative(path.join(root, '..'), file));
}

// ---------- Imágenes del README ----------

const DOC_BG = '#ece6f5', DOC_INK = '#3b2a55', DOC_GROUND = '#d3c8e3';
const DOC_PETS = ['gibbon', 'monkey', 'punch', 'reggie', 'capybara', 'dachshund'];

// Las seis mascotas en fila, cada una en un estado distinto.
function banner(file) {
  const states = ['happy', 'work', 'celebrate', 'idle', 'celebrate', 'happy'];
  const scale = 4, gap = 16, pad = 20;
  const w = S.W * scale, h = S.H * scale;
  const c = new Canvas(pad * 2 + DOC_PETS.length * w + (DOC_PETS.length - 1) * gap, pad * 2 + h, DOC_BG);
  DOC_PETS.forEach((id, i) => c.blit(S.render(id, { state: states[i], f: 0 }), pad + i * (w + gap), pad, scale));
  c.save(file);
  console.log(path.relative(path.join(root, '..'), file));
}

// Fuente pixel de 5 filas para los rótulos del GIF (3 de ancho; M, N y W más anchas).
const FONT = {
  A: '.#. #.# ### #.# #.#', B: '##. #.# ##. #.# ##.', C: '.## #.. #.. #.. .##', D: '##. #.# #.# #.# ##.',
  E: '### #.. ##. #.. ###', F: '### #.. ##. #.. #..', G: '.## #.. #.# #.# .##', H: '#.# #.# ### #.# #.#',
  I: '### .#. .#. .#. ###', J: '..# ..# ..# #.# .#.', K: '#.# #.# ##. #.# #.#', L: '#.. #.. #.. #.. ###',
  M: '#...# ##.## #.#.# #...# #...#', N: '#..# ##.# #.## #..# #..#', O: '.#. #.# #.# #.# .#.', P: '##. #.# ##. #.. #..',
  Q: '.#. #.# #.# ##. .##', R: '##. #.# ##. #.# #.#', S: '.## #.. .#. ..# ##.', T: '### .#. .#. .#. .#.',
  U: '#.# #.# #.# #.# ###', V: '#.# #.# #.# #.# .#.', W: '#...# #...# #.#.# ##.## #...#', X: '#.# #.# .#. #.# #.#',
  Y: '#.# #.# .#. .#. .#.', Z: '### ..# .#. #.. ###', '!': '.#. .#. .#. ... .#.', '.': '... ... ... ... .#.',
  ':': '... .#. ... .#. ...', "'": '.#. .#. ... ... ...', ' ': '... ... ... ... ...',
};

const glyph = (ch) => (FONT[ch] || FONT[' ']).split(' ');
function textWidth(str, scale) {
  return [...str.toUpperCase()].reduce((sum, ch) => sum + glyph(ch)[0].length + 1, 0) * scale - scale;
}

function drawText(c, str, x, y, scale, color) {
  const [r, g, b] = hex(color);
  let col = 0;
  for (const ch of str.toUpperCase()) {
    const rows = glyph(ch);
    rows.forEach((row, j) => [...row].forEach((on, i) => {
      if (on === '#') fillRect(c, x + (col + i) * scale, y + j * scale, scale, scale, [r, g, b]);
    }));
    col += rows[0].length + 1;
  }
}

function fillRect(c, x, y, w, h, rgb) {
  if (typeof rgb === 'string') rgb = hex(rgb);
  for (let py = Math.max(0, y); py < Math.min(c.h, y + h); py++)
    for (let px = Math.max(0, x); px < Math.min(c.w, x + w); px++) c.buf.set([...rgb, 255], (py * c.w + px) * 4);
}

// Globo de texto como el del panel ("…" al pensar, "!" al avisar).
function drawBubble(c, str, x, y, scale) {
  const tw = textWidth(str, scale), bw = tw + 6 * scale, bh = 9 * scale;
  fillRect(c, x - scale, y, bw + 2 * scale, bh, DOC_INK);
  fillRect(c, x, y - scale, bw, bh + 2 * scale, DOC_INK);
  fillRect(c, x, y, bw, bh, '#ffffff');
  fillRect(c, x + scale, y + bh + scale, 2 * scale, scale, DOC_INK); // colita
  fillRect(c, x + scale, y + bh, 2 * scale, scale, '#ffffff');
  drawText(c, str, x + 3 * scale, y + 2 * scale, scale, DOC_INK);
}

// Codificador GIF89a mínimo (paleta global ≤ 256 colores, LZW estándar).
function lzw(minCode, indices) {
  const clear = 1 << minCode, eoi = clear + 1, out = [];
  let size = minCode + 1, next = eoi + 1, table = new Map(), cur = 0, bits = 0;
  const emit = (code) => {
    cur |= code << bits; bits += size;
    while (bits >= 8) { out.push(cur & 255); cur >>>= 8; bits -= 8; }
  };
  emit(clear);
  let prefix = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i], key = (prefix << 8) | k, hit = table.get(key);
    if (hit !== undefined) { prefix = hit; continue; }
    emit(prefix);
    if (next === 4096) { emit(clear); table = new Map(); size = minCode + 1; next = eoi + 1; }
    else { if (next >= 1 << size) size++; table.set(key, next++); }
    prefix = k;
  }
  emit(prefix); emit(eoi);
  if (bits > 0) out.push(cur & 255);
  return out;
}

function gif(w, h, frames) {
  const colors = new Map();
  const indexed = frames.map(({ canvas }) => {
    const idx = new Uint8Array(w * h);
    for (let p = 0; p < w * h; p++) {
      const rgb = (canvas.buf[p * 4] << 16) | (canvas.buf[p * 4 + 1] << 8) | canvas.buf[p * 4 + 2];
      if (!colors.has(rgb)) colors.set(rgb, colors.size);
      idx[p] = colors.get(rgb);
    }
    return idx;
  });
  if (colors.size > 256) throw new Error(`demasiados colores para un GIF: ${colors.size}`);
  const bitsPerColor = Math.max(1, Math.ceil(Math.log2(colors.size)));
  const minCode = Math.max(2, bitsPerColor);
  const u16 = (n) => [n & 255, (n >> 8) & 255];
  const bytes = [...Buffer.from('GIF89a'), ...u16(w), ...u16(h), 0x80 | (bitsPerColor - 1), 0, 0];
  const table = [...colors.keys()];
  for (let i = 0; i < 1 << bitsPerColor; i++) { const c = table[i] || 0; bytes.push((c >> 16) & 255, (c >> 8) & 255, c & 255); }
  bytes.push(0x21, 0xff, 0x0b, ...Buffer.from('NETSCAPE2.0'), 0x03, 0x01, 0, 0, 0); // repetir siempre
  frames.forEach(({ delay }, n) => {
    bytes.push(0x21, 0xf9, 0x04, 0x04, ...u16(Math.round(delay / 10)), 0, 0);
    bytes.push(0x2c, 0, 0, 0, 0, ...u16(w), ...u16(h), 0, minCode);
    const data = lzw(minCode, indexed[n]);
    for (let i = 0; i < data.length; i += 255) { const part = data.slice(i, i + 255); bytes.push(part.length, ...part); }
    bytes.push(0);
  });
  bytes.push(0x3b);
  return Buffer.from(bytes);
}

// Demo animada: las seis mascotas reaccionan a una sesión de Claude Code.
// Tiempos y saltos copiados de media/pet.js (FRAME_MS y la función del bucle).
function demo(file) {
  const FRAME_MS = { work: 170, celebrate: 200, tickle: 110, default: 280 };
  const phases = [
    { state: 'think', ms: 1700, bubble: '...', caption: 'You send a prompt: it thinks' },
    { state: 'work', ms: 1700, caption: 'Claude edits: it types' },
    { state: 'worried', ms: 1400, caption: 'A command fails: it worries' },
    { state: 'alert', ms: 1500, bubble: '!', caption: 'Claude needs your OK: it waves' },
    { state: 'celebrate', ms: 2200, caption: 'Task done: it celebrates!' },
    { state: 'tickle', ms: 1500, caption: 'And you can tickle it!' },
  ];
  const scale = 3, capScale = 3, gap = 18, pad = 18;
  const w = S.W * scale, h = S.H * scale;
  const W = pad * 2 + DOC_PETS.length * w + (DOC_PETS.length - 1) * gap;
  const captionY = pad, spriteY = captionY + 5 * capScale + 46, groundY = spriteY + h;
  const H = groundY + 3 * scale + pad;
  const frames = [];
  for (const ph of phases) {
    const frameMs = FRAME_MS[ph.state] || FRAME_MS.default;
    for (let f = 0, t = 0; t < ph.ms; f++, t += frameMs) {
      const c = new Canvas(W, H, DOC_BG);
      drawText(c, ph.caption, Math.round((W - textWidth(ph.caption, capScale)) / 2), captionY, capScale, DOC_INK);
      fillRect(c, pad, groundY, W - pad * 2, scale, DOC_GROUND);
      DOC_PETS.forEach((id, i) => {
        let hop = 0;
        if (ph.state === 'celebrate') hop = Math.abs(Math.sin(t / 160)) * 4 * scale;
        else if (ph.state === 'tickle') hop = Math.abs(Math.sin(t / 90)) * scale;
        const shake = ph.state === 'tickle' ? (f % 2 ? 1 : -1) * Math.ceil(scale / 2) : 0;
        const x = pad + i * (w + gap) + shake, y = spriteY - Math.round(hop);
        c.blit(S.render(id, { state: ph.state, f }), x, y, scale);
        if (ph.bubble) drawBubble(c, ph.bubble, x + Math.round(w * 0.55), spriteY - 26, scale);
      });
      frames.push({ canvas: c, delay: frameMs });
    }
  }
  fs.writeFileSync(file, gif(W, H, frames));
  console.log(path.relative(path.join(root, '..'), file), `(${frames.length} frames)`);
}

if (process.argv.includes('--icon')) {
  icon(128, path.join(root, 'media', 'icon.png'));
  icon(512, path.join(root, '..', 'plugin', '.claude-plugin', 'icon.png'));
} else if (process.argv.includes('--docs')) {
  const docs = path.join(root, '..', 'docs');
  fs.mkdirSync(docs, { recursive: true });
  banner(path.join(docs, 'pets.png'));
  demo(path.join(docs, 'demo.gif'));
} else {
  // Opciones: --scale N  --pets a,b  --states x,y
  const opt = (name, def) => {
    const i = process.argv.indexOf(`--${name}`);
    return i > 0 ? process.argv[i + 1] : def;
  };
  const positional = process.argv.slice(2).filter((a, i, all) => !a.startsWith('--') && !(all[i - 1] || '').startsWith('--'));
  const out = positional[0] || path.join(root, 'preview');
  fs.mkdirSync(out, { recursive: true });
  const scale = Number(opt('scale', 3)), pad = 6;
  const pets = opt('pets', Object.keys(S.PETS).join(',')).split(',');
  const states = opt('states', S.STATES.join(',')).split(',');
  const cellW = S.W * scale + pad, cellH = S.H * scale + pad;
  for (const id of pets) {
    const cols = states.length, rows = 2;
    const c = new Canvas(cols * cellW + pad, rows * cellH + pad, '#e8e4ee');
    states.forEach((state, i) => {
      for (let f = 0; f < rows; f++) c.blit(S.render(id, { state, f }), pad + i * cellW, pad + f * cellH, scale);
    });
    const file = path.join(out, `${id}.png`);
    c.save(file);
    console.log(file, '→ columnas:', states.join(', '));
  }
}
