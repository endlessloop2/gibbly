#!/usr/bin/env node
// Genera PNGs a partir de media/sprites.js sin dependencias:
//   node scripts/preview.js [carpeta]   → hoja de sprites (todas las mascotas × estados × 2 frames)
//   node scripts/preview.js --icon      → media/icon.png (128) y plugin/.claude-plugin/icon.png (512)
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
  const g = S.render('gibon', { state: 'happy', f: 0 });
  c.blit(g, Math.round((size - S.W * scale) / 2), size - S.H * scale - Math.round(size / 16), scale);
  c.save(file);
  console.log(path.relative(path.join(root, '..'), file));
}

if (process.argv.includes('--icon')) {
  icon(128, path.join(root, 'media', 'icon.png'));
  icon(512, path.join(root, '..', 'plugin', '.claude-plugin', 'icon.png'));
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
