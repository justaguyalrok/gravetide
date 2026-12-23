import fs from 'node:fs';
import { Art, TAU, hash } from './pixel.mjs';

// Damage numbers, cut from the same letterforms as the text face.
const glyphs = {};
for (const line of fs.readFileSync(new URL('./font.txt', import.meta.url), 'utf8').split('\n')) {
  const m = /^([0-9])(\d) (\S+)$/.exec(line);
  if (m) glyphs[m[1]] = m[3].split('/');
}

const STYLES = {
  plain: { top: '#fbf3d6', bottom: '#d8c9a2', wide: 0 },
  crit: { top: '#fff4bf', bottom: '#f0a63c', wide: 1 },
  mend: { top: '#dcffe0', bottom: '#5fd3a4', wide: 1 },
  hurt: { top: '#ffd0a8', bottom: '#e8604f', wide: 1 },
};

export function numerals(style) {
  const s = STYLES[style];
  return Array.from({ length: 10 }, (_, n) => {
    const rows = glyphs[n], a = new Art(4 + s.wide + 2, 9);
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch !== '#') return;
      for (let k = 0; k <= s.wide; k++) a.px(1 + x + k, 1 + y, y < 4 ? s.top : s.bottom);
    }));
    return a.finish();
  });
}

// The ring of foam round anything standing in the sea.
export function ripple(w, f) {
  const h = Math.max(5, Math.round(w * 0.4)), a = { w, h, rgba: new Uint8ClampedArray(w * h * 4), glow: null };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x + 0.5 - w / 2) / (w / 2), v = (y + 0.5 - h / 2) / (h / 2), d = Math.hypot(u, v), g = Math.atan2(v, u);
    const edge = 0.86 + Math.sin(g * 3 + f * TAU) * 0.06, thick = 1.05 / (w / 2) + 0.012;
    if (Math.abs(d - edge) < thick && hash(Math.floor((g + 3.2) * 5 + f * 4), 3, w) > 0.22) a.rgba.set([190, 232, 214, 255], (y * w + x) * 4);
    else if (d < edge && v < 0.2) a.rgba.set([8, 24, 32, 90], (y * w + x) * 4);
  }
  return a;
}

const put = (a, x, y, hex, glow) => {
  if (x < 0 || y < 0 || x >= a.w || y >= a.h) return;
  const v = parseInt(hex.slice(1), 16), i = (y * a.w + x) * 4;
  a.rgba.set([v >> 16, (v >> 8) & 255, v & 255, 255], i);
  if (glow) a.glow.set([v >> 16, (v >> 8) & 255, v & 255, 255], i);
};
const blank = (w, h) => ({ w, h, rgba: new Uint8ClampedArray(w * h * 4), glow: new Uint8ClampedArray(w * h * 4) });

// A tongue of fire, looping.
export function flame(f) {
  const a = blank(14, 20), ramp = ['#7a2a1e', '#c4502a', '#ef9440', '#fbd36c', '#fff4bf'];
  for (let y = 0; y < 20; y++) for (let x = 0; x < 14; x++) {
    const up = (19 - y) / 19, sway = Math.sin(up * 4.2 - f * TAU) * up * 2.6;
    const lick = Math.sin(up * 9 - f * TAU * 2 + 1) * 0.12;
    const half = 5.6 * Math.pow(1 - up, 0.62) * (up < 0.12 ? 0.72 + up * 2.4 : 1), d = Math.abs(x + 0.5 - 7 - sway) / Math.max(0.4, half);
    const v = 1 - d - up * 0.42 + lick;
    if (d < 1 && v > 0.02) put(a, x, y, ramp[Math.min(4, Math.floor(v * 6.4))], true);
  }
  return a;
}

// A squall no bigger than a cart, dark below and lit along its top.
export function cloud(f) {
  const a = blank(92, 44), puffs = [[20, 28, 14], [36, 20, 17], [54, 18, 16], [70, 27, 14], [46, 29, 17], [30, 31, 12], [62, 31, 12]];
  const ramp = ['#0d0a1c', '#1b1430', '#2b1c4c', '#453071', '#7350b0', '#b79aec'];
  for (let y = 0; y < 44; y++) for (let x = 0; x < 92; x++) {
    let best = -1, tone = 0;
    puffs.forEach(([px, py, r], i) => {
      const q = r + Math.sin(f * TAU + i * 1.7) * 1.2, dx = (x + 0.5 - px) / q, dy = (y + 0.5 - py) / (q * 0.86), d = dx * dx + dy * dy;
      if (d < 1 && 1 - d > best) { best = 1 - d; tone = 0.36 - dy * 0.42 - dx * 0.2 + (hash(x >> 1, y >> 1, 5 + i) - 0.5) * 0.12; }
    });
    if (best < 0) continue;
    const k = Math.max(0, Math.min(5, Math.floor((best < 0.1 ? tone - 0.12 : tone) * 6)));
    put(a, x, y, ramp[k], k >= 4);
  }
  return a;
}

// One tooth of the maw. `down` for the upper jaw.
export function fang(down) {
  const a = blank(11, 20), ramp = ['#54504f', '#b8a88a', '#e0d2ac', '#fbf3d6'];
  for (let y = 0; y < 20; y++) for (let x = 0; x < 11; x++) {
    const v = down ? (19 - y) / 19 : y / 19, bend = Math.sin(v * 1.6) * 1.2, half = 0.5 + v * 4.6, d = (x + 0.5 - 5.5 - bend * (down ? -1 : 1)) / half;
    if (Math.abs(d) <= 1) put(a, x, y, Math.abs(d) > 0.8 ? '#1b1430' : ramp[d < -0.3 ? 3 : d < 0.2 ? 2 : d < 0.6 ? 1 : 0], v < 0.4);
  }
  return a;
}
