// What stands along the Unlit Mile, and what is thrown across it. Who walks there is in promenade.mjs.
import { Art, TAU, lerp, clamp, hash, noise, BAYER } from './pixel.mjs';
import { R } from './palette.mjs';

const { sin, cos, abs, max, min, floor, round, hypot, PI } = Math;
const HEAT = ['#3a1a10', '#6b3416', '#a5641f', '#e6a934', '#fbdb74', '#fff3bd', '#ffffff'];
const speck = (seed, amt, f = 0.5) => (x, y) => (noise(x * f, y * f, seed) - 0.5) * amt;
const grain = (seed, amt = 0.4) => (x, y) => (noise(x * 0.8, y * 0.16, seed) - 0.5) * amt;
const weed = (a, x, y, len, z, s = 0) => a.chain([[x, y, 0.9], [x - 0.8 + s * 0.5, y + len * 0.5, 0.8], [x - 0.4 + s, y + len, 0.45]], R.kelp, { z, tone: 0.02 });

// ------------------------------------------------------------- the lamps

// The glass of a lamp. inside(x, y) says whether a pixel is glass; (fx, fy) is where the flame stands; t < 0 means that there is none.
function glass(a, x0, y0, x1, y1, inside, fx, fy, t, seed) {
  const f = round(t * 4) % 4, high = 9 + (f & 1) - (f === 2 ? 2 : 0);
  for (let y = floor(y0); y <= y1; y++) for (let x = floor(x0); x <= x1; x++) {
    if (!inside(x + 0.5, y + 0.5)) continue;
    if (t < 0) { const broken = noise(x * 0.34, y * 0.34, seed) > 0.62; a.px(x, y, broken ? '#070c0d' : ((x + (y - y0) * 0.7 + 40) % 9 | 0) < 1 ? '#5f887a' : ((x + (y - y0) * 0.7 + 40) % 9 | 0) < 2 ? '#223c3c' : '#12201f'); continue; }
    const d = hypot((x + 0.5 - fx) * 1.1, (y + 0.5 - fy) * 0.86), v = (y - (fy - high * 0.62)) / high, sway = sin(t * TAU + v * 3) * (1 - v) * 0.9, w = v < 0 || v > 1 ? -1 : 2.6 * sin(min(1, v * 1.24) * PI * 0.62) ** 1.3 - abs(x + 0.5 - fx - sway);
    a.px(x, y, HEAT[w > 0.8 ? 6 : w > -0.2 ? 5 : clamp(floor(5.3 - d * 0.34 + (BAYER[(y & 3) * 4 + (x & 3)] - 0.5) * 1.2), 2, 5)], true);
  }
}
// A lantern with four sides, of which two show: (x, y) is the middle of its foot.
function lantern(a, x, y, t, seed, k = 1) {
  const H = 15 * k, b = 4.4 * k, w = 7.4 * k, half = (py) => lerp(b, w, clamp((y - py) / H, 0, 1));
  glass(a, x - w, y - H, x + w, y - 1, (px, py) => abs(px - x) < half(py) - 0.6, x + 1.4 * k, y - 6 * k, t, seed);
  const I = R.post;
  for (let py = round(y - H); py < y; py++) { const h = half(py); a.px(x - h, py, I[t < 0 ? 3 : 4]); a.px(x - h * 0.3, py, I[t < 0 ? 2 : 3]); a.px(x + h - 1, py, I[2]); }
  a.limb(x - b - 0.6, y, 1, x + b + 0.4, y, 1, I, { z: 118, tone: 0.06 });
  a.poly([[x - w - 2, y - H + 0.6], [x + w + 2, y - H + 0.6], [x + w * 0.42, y - H - 5 * k], [x - w * 0.42, y - H - 5 * k]], I, { z: 119, shade: (px, py, u, v) => 0.86 - u * 0.36 - v * 0.24 });
  a.limb(x - w - 1.6, y - H + 0.6, 0.8, x + w + 1.6, y - H + 0.6, 0.8, R.brass, { z: 121, tone: t < 0 ? -0.24 : 0 });
  a.ball(x, y - H - 6 * k, 1.8 * k, 1.8 * k, I, { z: 122, tone: 0.1 }); a.limb(x, y - H - 7.6 * k, 0.8, x, y - H - 10.4 * k, 0.5, I, { z: 121, tone: 0.16 });
}

// look: 0 a plain one, 1 with a dolphin round its foot, 2 with two arms. t: a moment of the flame, or below 0 if it is out.
export function lamp(look, t = -1) {
  const a = new Art(44, 98), x = 22, gy = a.h - 5, I = R.post, out = t < 0, rust = (px, py) => (noise(px * 0.5, py * 0.3, look + 3) > 0.66 ? -0.16 : 0.02);
  a.group(() => { a.body(gy - 4, gy + 1, (v) => [x - 7.4 - v * 0.8, x + 7.4 + v * 0.8], I, { z: 6, rz: 6, tone: 0.04 }); a.body(gy - 10, gy - 4, (v) => [x - 4 - v * 2.4, x + 4 + v * 2.4], I, { z: 5, rz: 5, tone: 0.02, tex: rust }); });
  const top = look === 2 ? gy - 78 : gy - 66;
  a.group(() => a.limb(x, gy - 8, 2.7, x, top, 1.9, I, { z: 2, tone: 0.04, tex: rust }));
  for (const [y, r] of [[gy - 11, 3.6], [gy - 20, 2.9], [top + 10, 2.8], [top + 1, 3]]) a.limb(x - r + 1.2, y, 1.2, x + r - 1.2, y, 1.2, I, { z: 9, tone: 0.16 });
  if (look !== 2) { const y = top + 7; a.limb(x - 8, y, 0.85, x + 8, y, 0.85, I, { z: 8, tone: 0.1 }); for (const s of [-8.6, 8.6]) a.ball(x + s, y, 1.4, 1.4, R.brass, { z: 10, tone: out ? -0.2 : 0.02 }); } // for his ladder
  if (look === 0) { lantern(a, x, top - 1, t, 5); weed(a, x - 6, top - 14, 9, 130, 1); }
  if (look === 1) {
    // A dolphin, of the kind that only sculptors ever saw
    const p = []; for (let i = 0; i <= 16; i++) { const q = i / 16; p.push([x + sin(q * 8.4 + 0.6) * lerp(6.4, 2.6, q), gy - 6 - q * 34, lerp(3.8, 1, q)]); }
    for (let i = 1; i < p.length; i++) { const front = cos((i / 16) * 8.4 + 0.6) > 0; a.group(() => a.chain([p[i - 1], p[i]], I, { z: front ? 14 : -4, tone: front ? 0.12 : -0.1, tex: (px, py) => ((px + py) % 3 < 1 ? -0.1 : 0) })); }
    a.group(() => { a.ball(x + 5, gy - 5, 5, 4, I, { z: 18, tone: 0.12 }); a.limb(x + 8, gy - 4, 2.2, x + 12, gy - 2.6, 1.2, I, { z: 18, tone: 0.1 }); }); a.px(x + 6, gy - 7, '#a3c3a6'); a.px(x + 7, gy - 7, '#0b1414'); a.line(x + 7, gy - 2.6, x + 12, gy - 2, I, { z: 30, tone: 0.1 });
    a.poly([[x - 1, gy - 38], [x - 7, gy - 45], [x - 2, gy - 44], [x + 1, gy - 47], [x + 2, gy - 39]], I, { z: 16, shade: 0.7 });
    // and a globe
    const cy = top - 9; glass(a, x - 9, cy - 9, x + 9, cy + 9, (px, py) => hypot(px - x, py - cy) < 8, x, cy + 1, t, 9);
    for (let i = 0; i < 40; i++) { const g = (i / 40) * TAU; a.px(x + cos(g) * 8 - 0.5, cy + sin(g) * 8 - 0.5, out ? '#375a56' : '#c2953e', !out); }
    a.px(x - 4, cy - 4, out ? '#a3c3a6' : '#ffffff', !out); a.px(x - 5, cy - 3, out ? '#5f887a' : '#ffffff', !out);
    a.body(cy - 12, cy - 7, (v) => [x - 2.6 - v * 2, x + 2.6 + v * 2], I, { z: 120, tone: 0.1 }); a.limb(x, cy - 12, 1, x, cy - 16, 0.5, I, { z: 121, tone: 0.2 }); a.body(top - 1, top + 2, () => [x - 5, x + 5], I, { z: 120, tone: 0.1 });
  }
  if (look === 2) {
    for (const s of [-1, 1]) { a.chain([[x, top + 3, 1.2], [x + s * 6, top - 1, 1.1], [x + s * 11.6, top + 1, 1], [x + s * 12.6, top + 5, 0.9]], I, { z: 7, tone: 0.1 }); a.chain([[x + s * 2, top + 12, 0.9], [x + s * 6, top + 8, 0.9], [x + s * 5, top + 3, 0.8]], I, { z: 6, tone: 0 }); lantern(a, x + s * 12.6, top + 22, t < 0 ? t : (t + (s > 0 ? 0.5 : 0)) % 1, 7 + s, 0.78); }
    a.ball(x, top - 3, 3, 3, R.brass, { z: 10, tone: out ? -0.2 : 0.02 }); for (const d of [-1, 0, 1]) a.limb(x + d * 1.4, top - 5, 0.8, x + d * 3.4, top - 10 - (d ? 0 : 2), 0.4, R.brass, { z: 9, tone: out ? -0.14 : 0.06 });
    // somebody's lifebuoy
    a.group(() => { for (let i = 0; i < 24; i++) { const g = (i / 24) * TAU, q = ((i + 1) / 24) * TAU; a.limb(x + cos(g) * 5.4, gy - 34 + sin(g) * 5.8, 1.7, x + cos(q) * 5.4, gy - 34 + sin(q) * 5.8, 1.7, floor(i / 3) % 2 ? R.coral : R.canvas, { z: 14, tone: -0.02 }); } });
    weed(a, x + 4, gy - 30, 8, 20, -1);
  }
  return a.finish();
}

// ------------------------------------------------------------- the furniture

const slats = (a, x0, y0, x1, y1, n, ramp, z, seed) => { for (let i = 0; i < n; i++) { if (hash(i, seed, 2) > 0.86) continue; const y = lerp(y0, y1, n < 2 ? 0 : i / (n - 1)); a.limb(x0 + hash(i, seed, 3) * 1.4, y, 1, x1 - hash(i, seed, 4) * 1.4, y + (hash(i, seed, 5) - 0.5) * 1.4, 1, ramp, { z: z + i * 0.1, tone: 0.12 - i * 0.03 }); } };
export function bench(kind) {
  const a = new Art(58, 34), gy = a.h - 5, I = R.post;
  for (const x of [8, 48]) { a.group(() => { a.chain([[x - 2, gy - 23, 1.2], [x - 1, gy - 11, 1.3], [x + 1, gy - 9.6, 1.3], [x - 1, gy, 1.2]], I, { z: x > 20 ? 6 : 8, tone: 0.08 }); a.limb(x, gy - 10, 1.2, x + 5, gy - 9, 1.2, I, { z: 8 }); a.chain([[x + 5, gy - 9, 1.2], [x + 6.4, gy - 5, 1.1], [x + 4.4, gy, 1.2]], I, { z: 9, tone: 0.06 }); a.chain([[x, gy - 15, 1], [x + 5, gy - 15.6, 1.1], [x + 6, gy - 12.6, 1]], I, { z: 10, tone: 0.14 }); }); }
  slats(a, 5, gy - 22, 49, gy - 13, 4, R.umber, 4, 3 + kind); slats(a, 7, gy - 10, 53, gy - 7.4, 3, R.umber, 12, 7 + kind);
  if (kind) { a.ball(30, gy - 13, 5.4, 1.4, R.canvas, { z: 20, rz: 1, tone: 0.1 }); a.body(gy - 17, gy - 13, () => [27, 33.6], R.canvas, { z: 21, rz: 2, tone: 0.06 }); a.line(27, gy - 14, 33, gy - 14, R.navy, { z: 30, tone: 0.5 }); } // somebody will be back for it
  weed(a, 14, gy - 21, 7, 22); return a.finish();
}
export function bollard() {
  const a = new Art(22, 30), x = 11, gy = a.h - 4, I = R.post;
  a.group(() => { a.body(gy - 18, gy, (v) => [x - 3.4 - v * 1.6 - (v > 0.86 ? 1.2 : 0), x + 3.4 + v * 1.6 + (v > 0.86 ? 1.2 : 0)], I, { z: 2, rz: 5, tone: 0.02, tex: speck(3, 0.2) }); });
  a.ball(x, gy - 20, 4.6, 3.6, I, { z: 8, tone: 0.1 }); a.limb(x - 3.6, gy - 15.6, 1, x + 3.6, gy - 15.6, 1, R.canvas, { z: 10, tone: -0.1 }); a.limb(x - 4, gy - 9, 0.8, x + 4, gy - 9, 0.8, I, { z: 9, tone: 0.2 });
  return a.finish();
}
// kind: 0 and 1 are up, 2 has been blown flat
export function deckchair(kind) {
  const a = new Art(38, 36), gy = a.h - 4, stripe = [R.coral, R.brine, R.gold][kind];
  if (kind === 2) { a.limb(3, gy - 2, 1, 33, gy - 5, 1, R.umber, { tone: 0.14 }); a.limb(5, gy + 0.4, 1, 34, gy - 2, 1, R.umber, { tone: 0.06 }); a.poly([[6, gy - 3], [30, gy - 6], [32, gy - 2], [9, gy + 1]], R.canvas, { z: 3, shade: (x, y, u, v) => 0.6 - v * 0.2 }); for (const v of [0.2, 0.62]) a.poly([[6 + v * 3, gy - 3 + v * 4], [30 + v * 2, gy - 6 + v * 4], [30.6 + v * 2, gy - 5 + v * 4], [6.8 + v * 3, gy - 2 + v * 4]], stripe, { z: 5, shade: 0.5 }); return a.finish(); }
  const A = [5, gy - 25], B = [16, gy - 28], C = [32, gy - 11], D = [21, gy - 7], at = (u, v) => { const x = lerp(lerp(A[0], B[0], u), lerp(D[0], C[0], u), v), y = lerp(lerp(A[1], B[1], u), lerp(D[1], C[1], u), v); return [x - sin(v * PI) * 1.4, y + sin(v * PI) * 4]; };
  for (const [p, q, z] of [[A, [27, gy], 2], [B, [35, gy - 4], 0], [[24, gy - 9], [7, gy], 3], [[33, gy - 12], [17, gy - 4], -1]]) a.limb(...p, 1, ...q, 1, R.umber, { z, tone: z > 0 ? 0.14 : -0.04 });
  for (let s = 0; s < 5; s++) for (let i = 0; i < 9; i++) { if (kind === 1 && i > 4 + (s % 2) * 2) continue; a.poly([at(s / 5, i / 9), at((s + 1) / 5, i / 9), at((s + 1) / 5, (i + 1.2) / 9), at(s / 5, (i + 1.2) / 9)], s & 1 ? R.canvas : stripe, { z: 8, shade: (s & 1 ? 0.78 : 0.6) - i * 0.03 - s * 0.03 }); }
  for (const [p, q] of [[A, B], [D, C]]) a.limb(...p, 1.1, ...q, 1.1, R.umber, { z: 12, tone: 0.2 });
  return a.finish({ seams: false });
}
export function telescope() { // a penny for three minutes
  const a = new Art(34, 48), x = 15, gy = a.h - 4, I = R.post;
  a.group(() => { a.body(gy - 3, gy + 1, () => [x - 6, x + 6], I, { z: 4, rz: 5, tone: 0.06 }); a.limb(x, gy - 3, 2.8, x, gy - 26, 1.9, I, { z: 2, tone: 0.04, tex: speck(5, 0.2) }); }); a.poly([[x - 3, gy - 24], [x + 4, gy - 24], [x + 4, gy - 16], [x - 3, gy - 16]], R.coral, { z: 9, shade: (px, py, u) => 0.52 - u * 0.2 }); a.px(x, gy - 21, '#ecce73'); a.px(x + 1, gy - 21, '#0b1414'); a.px(x, gy - 20, '#c2953e');
  a.limb(x - 9, gy - 27, 2, x + 6, gy - 34, 3, R.brass, { z: 10, tone: 0 }); a.limb(x + 6, gy - 34, 3.4, x + 12, gy - 37, 3.8, R.brass, { z: 11, tone: 0.04 }); a.limb(x - 11, gy - 26, 1.5, x - 9, gy - 27, 1.5, I, { z: 12, tone: 0.1 }); a.ball(x + 13.4, gy - 37.6, 1.8, 3, R.brine, { z: 14, rot: -0.44, tone: 0.1 });
  weed(a, x + 3, gy - 30, 10, 16, 1); return a.finish();
}
// The railing along the front, in the lengths that are left of it. kind 2 has given way.
export function rail(kind) {
  const a = new Art(68, 36), gy = a.h - 4, I = R.post, sag = (x) => (kind === 2 ? max(0, (x - 28) / 36) ** 2 * 15 : 0);
  for (const x of [5, 34, 62]) { if (kind === 2 && x > 50) continue; a.group(() => a.limb(x, gy, 1.9, x, gy - 24, 1.6, I, { z: 8, tone: 0.06 })); a.ball(x, gy - 26, 2.5, 2.5, I, { z: 9, tone: 0.14 }); a.limb(x - 2, gy, 1.3, x + 2, gy, 1.3, I, { z: 9, tone: 0 }); }
  for (const [y, r] of [[22, 1.3], [5, 1]]) for (let x = 5; x < 62; x += 3) a.limb(x, gy - y + sag(x), r, x + 3, gy - y + sag(x + 3), r, I, { z: 6, tone: 0.1 });
  for (let i = 0; i < 8; i++) { const x = 9 + i * 7 - (i > 3 ? 0.6 : 0); if (abs(x - 34) < 3 || hash(i, kind, 8) > 0.84) continue; const y = sag(x), c = gy - 13.6 + y; a.limb(x, gy - 21 + y, 0.6, x, gy - 6 + y, 0.6, I, { z: 3, tone: 0.06 }); for (let g = 0; g < 8; g++) { const p = (g / 8) * TAU, q = ((g + 1) / 8) * TAU; a.limb(x + 3.4 + cos(p) * 2.6, c + sin(p) * 3, 0.55, x + 3.4 + cos(q) * 2.6, c + sin(q) * 3, 0.55, I, { z: 2, tone: 0.02 }); } }
  if (kind !== 1) weed(a, 22, gy - 20, 12, 12, 1); weed(a, 46, gy - 21 + sag(46), 8, 12); return a.finish();
}
export function postbox() {
  const a = new Art(26, 48), x = 13, gy = a.h - 4;
  a.group(() => { a.body(gy - 34, gy - 3, () => [x - 7.4, x + 7.4], R.coral, { z: 0, rz: 7, tone: -0.12, tex: speck(4, 0.2, 0.4) }); }); a.body(gy - 3, gy + 1, () => [x - 8.4, x + 8.4], R.ink, { z: 3, rz: 6, tone: 0.3 });
  a.ball(x, gy - 35, 9.4, 3, R.coral, { z: 6, tone: -0.02 }); a.ball(x, gy - 37, 6.6, 3.4, R.coral, { z: 8, tone: 0 }); a.limb(x - 4, gy - 28, 1.2, x + 4, gy - 28, 1.2, R.ink, { z: 12, tone: -0.1 }); a.limb(x - 4, gy - 30, 0.6, x + 4, gy - 30, 0.6, R.coral, { z: 13, tone: 0.2 });
  a.poly([[x - 3, gy - 24], [x + 4, gy - 24], [x + 4, gy - 17], [x - 3, gy - 17]], R.canvas, { z: 12, shade: 0.72 }); for (const [i, j] of [[0, -22], [1, -22], [0, -20], [2, -20], [1, -19]]) a.px(x + i, gy + j, '#463c3a'); a.line(x - 6, gy - 14, x + 6, gy - 14, R.coral, { z: 11, tone: 0.18 }); a.chain([[x + 2, gy - 27, 0.9], [x + 3, gy - 22, 0.8], [x + 2, gy - 18, 0.4]], R.kelp, { z: 18 });
  return a.finish();
}
export function kiosk() { // ices, and views of the pier
  const a = new Art(70, 86), x = 34, gy = a.h - 6, wall = (k) => (px, py, u, v) => k - v * 0.16 + grain(4, 0.3)(px, py);
  a.poly([[x - 21, gy], [x - 21, gy - 46], [x - 9, gy - 48], [x - 9, gy + 2]], R.canvas, { z: 0, shade: wall(0.72) }); a.poly([[x - 9, gy + 2], [x - 9, gy - 48], [x + 13, gy - 48], [x + 13, gy + 2]], R.canvas, { z: 1, shade: wall(0.6) }); a.poly([[x + 13, gy + 2], [x + 13, gy - 48], [x + 23, gy - 46], [x + 23, gy]], R.canvas, { z: 0, shade: wall(0.38) });
  for (const [x0, x1, k] of [[-21, -9, 0.6], [-9, 13, 0.5], [13, 23, 0.3]]) { a.poly([[x + x0, gy - 1], [x + x0, gy - 17], [x + x1, gy - 17], [x + x1, gy + 1]], R.brine, { z: 3, shade: (px, py, u, v) => k - v * 0.14 + grain(6, 0.3)(px, py) }); }
  a.poly([[x - 6, gy - 20], [x + 10, gy - 20], [x + 10, gy - 38], [x - 6, gy - 38]], R.ink, { z: 5, shade: (px, py, u, v) => 0.06 + v * 0.18 }); a.poly([[x - 9, gy - 18], [x + 13, gy - 18], [x + 14, gy - 21], [x - 10, gy - 21]], R.umber, { z: 9, shade: 0.7 }); a.poly([[x - 18, gy - 24], [x - 12, gy - 24], [x - 12, gy - 38], [x - 18, gy - 38]], R.ink, { z: 4, shade: 0.14 });
  for (const [i, c, d] of [[-4, '#dd6655', '#a33a40'], [0, '#ecce73', '#c2953e'], [4, '#5cc9a0', '#2f8f78']]) { a.px(x + i, gy - 22, c); a.px(x + i, gy - 23, c); a.px(x + i + 1, gy - 22, d); a.px(x + i, gy - 24, '#ebddbb'); } // three jars, still full of something
  // An awning, and a little onion of a roof
  a.group(() => { for (let i = 0; i < 9; i++) { const x0 = x - 13 + i * 3.4, d = (i + 0.5) / 9; a.poly([[x - 9 + i * 2.6, gy - 43], [x - 6.4 + i * 2.6, gy - 43], [x0 + 3.4, gy - 34], [x0 + 1.7, gy - 31.6], [x0, gy - 34]], i & 1 ? R.canvas : R.coral, { z: 14, shade: (px, py, u, v) => (i & 1 ? 0.66 : 0.48) - v * 0.14 - d * 0.1 }); } });
  a.poly([[x - 26, gy - 46], [x + 28, gy - 46], [x + 15, gy - 56], [x - 13, gy - 56]], R.post, { z: 12, shade: (px, py, u, v) => 0.82 - u * 0.4 - v * 0.16 + (floor(px / 4) & 1 ? 0.05 : -0.04) }); a.limb(x - 26, gy - 46, 1, x + 28, gy - 46, 1, R.brass, { z: 15, tone: -0.1 });
  a.ball(x + 1, gy - 60, 9, 8, R.post, { z: 13, tone: 0.06, tex: (px) => (floor(px / 3) & 1 ? 0.04 : -0.06) }); a.limb(x + 1, gy - 67, 1.7, x + 1, gy - 75, 0.5, R.brass, { z: 14, tone: -0.06 }); weed(a, x - 20, gy - 45, 14, 20, 1); weed(a, x + 21, gy - 45, 9, 20);
  return a.finish();
}
export function booth() { // That's the way to do it
  const a = new Art(50, 84), x = 24, gy = a.h - 5, wide = 16;
  for (let i = 0; i < 8; i++) { const x0 = x - wide + i * 4.1, k = 0.66 - i * 0.05; a.poly([[x0, gy], [x0 + 4.1, gy], [x0 + 4.1, gy - 60], [x0, gy - 60]], i & 1 ? R.coral : R.canvas, { z: 0, shade: (px, py, u, v) => k - (i & 1 ? 0.12 : 0) - v * 0.14 + sin(px * 0.7 + py * 0.05) * 0.06 + (noise(px * 0.2, py * 0.12, 6) > 0.7 ? -0.18 : 0) }); }
  a.poly([[x - 11, gy - 34], [x + 12, gy - 34], [x + 12, gy - 54], [x - 11, gy - 54]], R.ink, { z: 6, shade: 0.1 }); a.poly([[x - 14, gy - 32], [x + 15, gy - 32], [x + 14, gy - 36], [x - 13, gy - 36]], R.umber, { z: 9, shade: 0.7 });
  // He is slumped over the front of it, and has been for some time
  a.ball(x - 1, gy - 37, 5, 3.6, R.navy, { z: 14, tone: 0.1 }); for (const s of [-1, 1]) a.limb(x - 1 + s * 4, gy - 36, 1.6, x + s * 7, gy - 29, 1.3, R.navy, { z: 15, tone: 0.12 }); for (const s of [-1, 1]) a.ball(x + s * 7.4, gy - 27, 1.7, 1.6, R.skin, { z: 17, tone: 0.06 });
  a.chain([[x - 4, gy - 33, 1.4], [x, gy - 32, 1.6], [x + 4, gy - 33, 1.4]], R.canvas, { z: 18, tone: 0.1 }); a.ball(x, gy - 29, 3.6, 3.6, R.skin, { z: 19, tone: 0.02 }); a.limb(x + 1.6, gy - 28, 1.4, x + 4.6, gy - 25, 0.8, R.skin, { z: 22, tone: 0.1 }); a.chain([[x - 1, gy - 26.6, 2.4], [x - 1.6, gy - 22, 1.8], [x - 0.4, gy - 17.4, 1]], R.gold, { z: 21, tone: 0 }); a.px(x, gy - 16, '#dd6655'); a.px(x, gy - 15, '#a33a40'); a.px(x, gy - 29, PITCH); a.px(x + 3, gy - 30, PITCH); a.limb(x - 12, gy - 36, 1, x - 12, gy - 26, 1, R.wood, { z: 15, tone: 0.2 });
  for (let i = 0; i < 6; i++) a.poly([[x - wide - 1 + i * 5.8, gy - 60], [x - wide + 4.8 + i * 5.8, gy - 60], [x - wide + 1.9 + i * 5.8, gy - 54.6]], R.gold, { z: 12, shade: 0.6 - i * 0.05 });
  a.poly([[x - wide - 1, gy - 60], [x + wide + 2, gy - 60], [x + 8, gy - 72], [x - 7, gy - 72]], R.gold, { z: 11, shade: (px, py, u, v) => 0.62 - u * 0.2 - v * 0.2 }); for (const [i, j] of [[-3, -68], [-1, -68], [1, -68], [3, -68], [-3, -66], [0, -66], [3, -66], [-3, -64], [-1, -64], [1, -64], [3, -64]]) a.px(x + i, gy + j, '#54331b');
  a.limb(x + 0.5, gy - 72, 0.8, x + 0.5, gy - 78, 0.6, R.umber, { z: 12 }); a.poly([[x + 1, gy - 78], [x + 10, gy - 76], [x + 1, gy - 73.4]], R.coral, { z: 12, shade: 0.5 });
  return a.finish();
}
const PITCH = '#120b16';
export function bandstand() { // They played to the end, and then a little beyond it
  const a = new Art(142, 118), x = 70, gy = a.h - 8, I = R.post, col = [[-52, -4, 0], [-30, -13, 1], [30, -13, 1], [52, -4, 0], [-26, 3, 2], [26, 3, 2]];
  a.group(() => { a.ball(x, gy - 6, 62, 13, R.plum, { z: 0, rz: 4, tone: 0.02, tex: speck(4, 0.2, 0.3) }); }); a.group(() => { a.ball(x, gy - 13, 62, 13, R.umber, { z: 8, rz: 1, tone: 0, tex: (px, py) => (floor(py) % 3 === 0 ? -0.14 : 0) + grain(3, 0.3)(py, px) }); });
  for (let i = 0; i < 15; i++) { const q = lerp(-0.92, 0.92, i / 14); a.limb(x + q * 60, gy - 13 + Math.sqrt(1 - q * q) * 12, 0.8, x + q * 60, gy - 5 + Math.sqrt(1 - q * q) * 12, 0.8, I, { z: 10, tone: 0 }); }
  // Three chairs and a music stand
  for (const [dx, dy] of [[-16, -17], [2, -20], [17, -16]]) { a.group(() => { a.limb(x + dx - 3, gy + dy - 9, 0.9, x + dx - 3, gy + dy + 1, 0.8, R.umber, { z: 14, tone: 0.1 }); a.limb(x + dx - 3, gy + dy - 4, 1.2, x + dx + 3, gy + dy - 3.6, 1.2, R.umber, { z: 15, tone: 0.16 }); a.limb(x + dx + 3, gy + dy - 3, 0.8, x + dx + 3, gy + dy + 1.6, 0.8, R.umber, { z: 14 }); }); }
  a.limb(x - 6, gy - 13, 0.7, x - 6, gy - 25, 0.6, R.brass, { z: 18, tone: 0 }); a.poly([[x - 11, gy - 24], [x - 1, gy - 26], [x - 2, gy - 32], [x - 10, gy - 30]], R.canvas, { z: 19, shade: 0.72 });
  a.ball(x + 27, gy - 15, 6, 6, R.coral, { z: 16, rz: 3, tone: -0.06 }); a.ball(x + 28.6, gy - 15, 4.6, 5.4, R.canvas, { z: 20, rz: 1, tone: 0.06 }); // and the drum
  for (const [dx, dy, near] of col) { const y0 = gy - 6 + dy, z = near === 2 ? 40 : near ? 6 : 22; a.group(() => a.limb(x + dx, y0, 1.9, x + dx, gy - 70 + dy * 0.5, 1.5, I, { z, tone: near === 1 ? -0.12 : 0.06 })); a.limb(x + dx - 2.4, y0 + 0.6, 1.2, x + dx + 2.4, y0 + 0.6, 1.2, I, { z: z + 1, tone: 0.1 }); for (const s of [-1, 1]) a.chain([[x + dx, gy - 58 + dy * 0.5, 0.7], [x + dx + s * 4, gy - 64 + dy * 0.5, 0.7], [x + dx + s * 9, gy - 68 + dy * 0.5, 0.7]], I, { z: z + 1, tone: 0.04 }); }
  // The roof: copper, gone green, and a hole in it
  a.group(() => { a.poly([[x - 66, gy - 66], [x - 46, gy - 80], [x - 16, gy - 92], [x + 16, gy - 92], [x + 46, gy - 80], [x + 66, gy - 66], [x + 30, gy - 60], [x - 30, gy - 60]], I, { z: 50, shade: (px, py, u, v) => { const rib = abs(((px - x) / (8 + (py - gy + 92) * 0.72)) % 1); return 0.9 - u * 0.44 - v * 0.14 + (rib < 0.12 ? -0.16 : 0) + (noise(px * 0.16, py * 0.24, 7) > 0.68 ? 0.12 : 0); } }); });
  a.ball(x + 30, gy - 75, 9, 4.6, R.ink, { z: 60, rz: 1, rot: 0.4, tone: -0.1 }); for (let i = 0; i < 17; i++) { const q = i / 16, px = x - 64 + q * 128, py = gy - 65.4 + sin(q * PI) * 6; a.poly([[px - 3.8, py], [px + 3.8, py], [px, py + 5]], R.canvas, { z: 56, shade: 0.62 - q * 0.26 }); }
  a.chain([[x - 66, gy - 66, 1], [x - 30, gy - 60, 1], [x + 30, gy - 60, 1], [x + 66, gy - 66, 1]], R.brass, { z: 62, tone: -0.1 }); a.body(gy - 99, gy - 91, (v) => [x - 8 - v * 6, x + 8 + v * 6], I, { z: 52, tone: 0.08 }); a.ball(x, gy - 101, 6, 5, I, { z: 53, tone: 0.1 }); a.limb(x, gy - 104, 1, x, gy - 110, 0.5, R.brass, { z: 54, tone: 0 });
  weed(a, x - 50, gy - 62, 17, 64, 2); weed(a, x - 20, gy - 58, 12, 64, 1); weed(a, x + 44, gy - 61, 20, 64, -1);
  return a.finish();
}
export function planter(kind) { // the palms did not care for salt water
  const a = new Art(44, 48), x = 21, gy = a.h - 5;
  a.group(() => { a.body(gy - 12, gy, (v) => [x - 11 + v * 3, x + 11 - v * 3], R.church, { z: 6, rz: 7, tone: 0.06, tex: speck(4, 0.26, 0.4) }); }); a.limb(x - 11, gy - 12, 1.7, x + 11, gy - 12, 1.7, R.church, { z: 14, tone: 0.16 }); a.ball(x, gy - 13.4, 9.6, 2.2, R.umber, { z: 12, rz: 1, tone: -0.24 }); a.limb(x - 7, gy, 1.2, x + 7, gy, 1.2, R.church, { z: 12, tone: 0.06 });
  if (kind) { for (let i = 0; i < 7; i++) { const g = -PI / 2 + (i - 3) * 0.36, l = 12 + (i % 3) * 4; a.chain([[x + (i - 3), gy - 13, 0.8], [x + cos(g) * l * 0.6, gy - 13 + sin(g) * l * 0.8, 0.7], [x + cos(g) * l * 1.1, gy - 11 + sin(g) * l * 0.8, 0.4]], R.umber, { z: 9, tone: 0.1 - (i % 2) * 0.1 }); } a.px(x - 5, gy - 24, '#a33a40'); a.px(x + 6, gy - 22, '#a33a40'); a.px(x + 1, gy - 27, '#dd6655'); return a.finish(); }
  a.group(() => a.chain([[x, gy - 13, 2.4], [x + 1, gy - 22, 1.9], [x - 0.4, gy - 30, 1.7]], R.umber, { z: 8, tone: 0.02, tex: (px, py) => (floor(py) % 3 === 0 ? -0.2 : 0.06) }));
  for (let i = 0; i < 7; i++) { const g = -PI / 2 + (i - 3) * 0.62, c = cos(g), s = sin(g), l = 15; a.chain([[x - 0.4, gy - 31, 1.2], [x + c * l * 0.6, gy - 32 + s * l * 0.4, 1.4], [x + c * l, gy - 27 + s * l * 0.2 + abs(c) * 3, 1], [x + c * l * 1.14, gy - 21 + abs(c) * 4, 0.4]], i % 3 === 1 ? R.umber : R.kelp, { z: 10 + (i % 2), tone: -0.08 + (i % 2) * 0.12 }); }
  return a.finish();
}
export function automaton(t) { // What the drowned saw: a penny. It still works.
  const a = new Art(28, 52), x = 14, gy = a.h - 4, f = round(t * 5) % 5;
  a.poly([[x - 9, gy], [x + 9, gy], [x + 9, gy - 22], [x - 9, gy - 22]], R.umber, { z: 0, shade: (px, py, u, v) => 0.62 - u * 0.24 - v * 0.14 + grain(3, 0.3)(px, py) }); a.poly([[x - 10.4, gy + 1], [x + 10.4, gy + 1], [x + 10.4, gy - 2.4], [x - 10.4, gy - 2.4]], R.umber, { z: 5, shade: 0.42 }); a.poly([[x - 10, gy - 21], [x + 10, gy - 21], [x + 10, gy - 24], [x - 10, gy - 24]], R.brass, { z: 5, shade: 0.5 });
  a.poly([[x - 8, gy - 24], [x + 8, gy - 24], [x + 8, gy - 40], [x - 8, gy - 40]], R.umber, { z: 3, shade: 0.36 });
  for (let j = 0; j < 13; j++) for (let i = -6; i < 6; i++) a.px(x + i, gy - 38 + j, ['#1a0d2e', '#2c1a4a', '#4a2f7d'][clamp(floor(2.6 - hypot(i + 0.5, (j - 7) * 0.9) * 0.3 + (BAYER[(j & 3) * 4 + ((i + 8) & 3)] - 0.5)), 0, 2)], true);
  const nod = f === 1 || f === 2 ? 1 : 0; for (const [i, j, c] of [[-2, 3, '#dcc8ff'], [-1, 3, '#f4ecff'], [0, 3, '#f4ecff'], [1, 3, '#dcc8ff'], [-2, 4, '#dcc8ff'], [-1, 4, '#1a0d2e'], [0, 4, '#f4ecff'], [1, 4, '#1a0d2e'], [-1, 5, '#a585e0'], [0, 5, '#dcc8ff'], [-1, 6, '#dcc8ff'], [0, 6, '#a585e0']]) a.px(x + i, gy - 38 + j + nod, c, true); for (const [i, j] of [[-3, 8], [-2, 8], [-1, 8], [0, 8], [1, 8], [2, 8], [-3, 9], [2, 9], [-4, 10 - (f === 3 ? 2 : 0)], [3, 10 - (f === 4 ? 2 : 0)]]) a.px(x + i, gy - 38 + j, '#a585e0', true);
  a.poly([[x - 10, gy - 40], [x + 10, gy - 40], [x + 6, gy - 46], [x - 6, gy - 46]], R.coral, { z: 6, shade: (px, py, u) => 0.6 - u * 0.3 }); for (let i = 0; i < 5; i++) a.px(x - 4 + i * 2, gy - 43, '#ecce73'); a.px(x + 4, gy - 14, '#ecce73'); a.px(x + 5, gy - 14, '#0b1414'); a.px(x + 4, gy - 13, '#c2953e'); a.poly([[x - 6, gy - 17], [x, gy - 17], [x, gy - 8], [x - 6, gy - 8]], R.canvas, { z: 6, shade: 0.6 }); for (const [i, j] of [[-5, -15], [-3, -15], [-4, -13], [-5, -11], [-2, -11]]) a.px(x + i, gy + j, '#463c3a');
  return a.finish();
}
export function luggage() { // It was sent on ahead
  const a = new Art(48, 38), gy = a.h - 5, box = (x0, y, w, h, ramp, z, k) => { a.poly([[x0, y], [x0 + w, y], [x0 + w, y - h], [x0, y - h]], ramp, { z, shade: (px, py, u, v) => k - u * 0.16 - v * 0.2 + speck(3, 0.2)(px, py) }); for (const q of [0.24, 0.76]) a.line(x0 + w * q, y - 1, x0 + w * q, y - h, R.brass, { z: z + 2, tone: 0.42 }); a.line(x0, y - h, x0 + w, y - h, ramp, { z: z + 2, tone: k + 0.2 }); a.limb(x0 + w * 0.42, y - h * 0.5, 0.7, x0 + w * 0.58, y - h * 0.5, 0.7, R.leather, { z: z + 4, tone: 0.2 }); };
  box(5, gy, 32, 14, R.umber, 0, 0.62); box(9, gy - 14, 22, 9, R.plum, 1, 0.7); a.body(gy - 31, gy - 23, () => [13, 27], R.sepia, { z: 3, rz: 5, tone: 0.04 }); a.ball(20, gy - 31, 7, 2, R.sepia, { z: 6, tone: 0.14 }); a.poly([[36, gy + 1], [43, gy - 1], [40, gy - 13], [34, gy - 11]], R.navy, { z: 5, shade: (x, y, u) => 0.6 - u * 0.2 }); a.poly([[22, gy - 8], [27, gy - 8], [27, gy - 4], [22, gy - 4]], R.canvas, { z: 9, shade: 0.72 });
  return a.finish();
}
export function swan() { // number seven, off the boating lake. Its time was up long ago
  const a = new Art(64, 48), gy = a.h - 5, white = { tex: speck(8, 0.24, 0.3) };
  a.group(() => a.poly([[14, gy - 12], [9, gy - 20], [17, gy - 21], [27, gy - 19], [34, gy - 13]], R.canvas, { z: -8, shade: (x, y, u, v) => 0.5 - v * 0.2 })); // the far wing
  a.group(() => {
    a.body(gy - 13, gy, (v) => [7 + v * v * 13, 48 + Math.sin(v * 2.4) * 4 - v * v * 10], R.canvas, { z: 0, rz: 8, tone: 0.04, ...white });
    a.poly([[2, gy - 17], [9, gy - 15], [14, gy - 9], [10, gy - 7]], R.canvas, { z: 1, shade: 0.72 }); // the tail
    a.chain([[45, gy - 9, 5.4], [51, gy - 17, 3.8], [50, gy - 25, 2.8], [47, gy - 31, 2.5], [50, gy - 36, 3.1]], R.canvas, { z: 4, tone: 0.1, ...white });
  });
  a.limb(52, gy - 35.4, 1.9, 58.4, gy - 33, 0.8, R.gold, { z: 9, tone: 0 }); a.limb(50.6, gy - 37.6, 1, 52.4, gy - 35.6, 1, R.ink, { z: 10, tone: 0.1 }); a.px(51, gy - 37, PITCH);
  a.poly([[17, gy - 15], [37, gy - 15], [35, gy - 10], [19, gy - 10]], R.coral, { z: 5, shade: (x, y, u) => 0.4 - u * 0.14 }); a.limb(16.4, gy - 15, 1, 38, gy - 15, 1, R.gold, { z: 7, tone: -0.1 }); // where one sat
  a.group(() => { // the near wing, folded: one great feather laid over another
    for (const [x, y, rx, ry, z] of [[15, 11, 8, 4.4, 9], [21, 8.6, 9, 4.6, 11], [28, 7.6, 9, 4.8, 13]]) a.ball(x, gy - y, rx, ry, R.canvas, { z, rz: 2, tone: 0.16, rot: 0.2 });
    a.chain([[9, gy - 16, 1.4], [13, gy - 14.4, 2.4], [19, gy - 13, 2.4]], R.canvas, { z: 10, tone: 0.2 });
  });
  for (const [x, y] of [[12, 8.4], [18.6, 5.8], [26, 4.4]]) a.line(x - 5, gy - y - 1, x + 5, gy - y + 0.6, R.canvas, { z: 20, tone: 0.42 });
  ['###', '..#', '.#.', '.#.'].forEach((r, j) => [...r].forEach((c, i) => { if (c === '#') a.px(40 + i, gy - 9 + j, '#a33a40'); }));
  a.ball(37, gy - 2.4, 3.4, 2.2, R.ink, { z: 22, rz: 1, tone: -0.1 }); // and the hole
  return a.finish();
}
export function milestone() {
  const a = new Art(30, 34), x = 14, gy = a.h - 4;
  a.group(() => { a.body(gy - 22, gy, () => [x - 9, x + 9], R.church, { z: 0, rz: 3, tone: 0.1, tex: speck(6, 0.3, 0.4) }); a.ball(x, gy - 21, 9.4, 6, R.church, { z: 0, rz: 3, tone: 0.1, tex: speck(6, 0.3, 0.4) }); });
  const m = (rows, x0, y0) => rows.forEach((r, j) => [...r].forEach((c, i) => { if (c === '#') a.px(x + x0 + i, gy + y0 + j, '#1b2126'); })); m(['.#.', '##.', '.#.', '.#.', '.#.', '###'], -1, -22); m(['#...#.#.#..###', '##.##.#.#..#..', '#.#.#.#.#..##.', '#...#.#.#..#..', '#...#.#.##.###'], -7, -13);
  a.ball(x - 7, gy - 1, 5, 2.4, R.moss, { z: 12, rz: 1, tone: 0 }); return a.finish();
}

// Small things that lie about, and are trodden on
const LITTER = [
  (a) => { a.poly([[3, 4], [12, 3], [13, 9], [4, 10]], R.canvas, { shade: 0.74 }); for (let i = 0; i < 6; i++) a.px(5 + i, 5 + (i % 3) * 1.6, '#6e6054'); }, // the programme for the evening
  (a) => { a.ball(8, 8, 5.6, 1.6, R.canvas, { rz: 1, tone: 0 }); a.body(4, 8, () => [5, 11], R.canvas, { z: 2, rz: 3, tone: -0.02 }); a.line(5, 7, 11, 7, R.coral, { z: 9, tone: 0.42 }); },
  (a) => { a.limb(3, 9, 1.4, 9, 7, 1.7, R.post, { tone: 0.16 }); a.limb(9, 7, 1.2, 13, 5.6, 0.8, R.post, { tone: 0.24 }); a.px(5, 7, '#a3c3a6'); },
  (a) => { a.poly([[4, 10], [6, 4], [12, 4], [13, 10]], R.coral, { shade: (x, y, u, v) => 0.56 - u * 0.2 }); a.limb(5.6, 4, 0.7, 9, 1.8, 0.6, R.steel); a.limb(9, 1.8, 0.6, 12.4, 4, 0.7, R.steel); a.limb(14, 11, 0.7, 11, 6, 0.6, R.steel, { z: 4 }); }, // bucket and spade
  (a) => { a.poly([[2, 9], [8, 4], [14, 8], [9, 10]], R.brine, { shade: (x, y, u) => 0.52 - u * 0.2 }); a.limb(2, 9, 0.6, 15, 8, 0.6, R.umber, { z: 3, tone: 0.1 }); }, // a fan
  (a) => { a.ball(7, 7, 3.4, 2.6, R.bone, { tone: 0.04, tex: (x, y) => ((x + y) % 2 ? -0.1 : 0.06) }); a.ball(12, 9, 1.8, 1.4, R.bone, { tone: -0.06 }); a.px(3, 10, '#a5534c'); a.px(4, 9, '#a5534c'); a.px(3, 8, '#a5534c'); a.px(2, 9, '#a5534c'); a.px(4, 11, '#a5534c'); },
];
export function sweeping(i) { const a = new Art(18, 14); LITTER[i](a); return a.finish(); }

export function hamper() { // for four, with everything still in it
  const a = new Art(34, 30), x = 17, gy = a.h - 4, wicker = (px, py) => ((floor(px / 2) + floor(py / 2)) & 1 ? 0.1 : -0.1);
  a.group(() => { a.body(gy - 13, gy, (v) => [x - 11 + v, x + 11 - v], R.sepia, { z: 2, rz: 5, tone: 0.12, tex: wicker }); }); a.poly([[x - 12, gy - 13], [x + 12, gy - 13], [x + 10, gy - 19], [x - 10, gy - 19]], R.sepia, { z: 9, shade: (px, py, u, v) => 0.86 - v * 0.2 - u * 0.12 + wicker(px, py) * 0.6 }); a.limb(x - 12, gy - 13, 1, x + 12, gy - 13, 1, R.sepia, { z: 12, tone: 0.18 });
  for (const s of [-6, 6]) { a.limb(x + s, gy - 18, 1, x + s, gy - 6, 1, R.leather, { z: 14, tone: 0.1 }); a.px(x + s, gy - 9, '#ecce73'); } a.poly([[x - 4, gy - 14], [x + 5, gy - 13], [x + 7, gy - 7], [x + 2, gy - 9], [x - 2, gy - 6]], R.canvas, { z: 16, shade: (px, py) => ((floor(px / 2) + floor(py / 2)) & 1 ? 0.42 : 0.86) }); a.poly([[x - 4, gy - 14], [x + 5, gy - 13], [x + 7, gy - 7], [x + 2, gy - 9], [x - 2, gy - 6]].map(([p, q]) => [p, q]), R.coral, { z: 15, shade: 0.5 });
  return a.finish();
}

// ------------------------------------------------------------- what is thrown

// One of her cards, turning over as it goes. face: which side of it is up.
export function card(g, face) {
  const a = new Art(20, 20), c = cos(g), s = sin(g), P = (x, y) => [10 + x * c - y * s, 10 + x * s + y * c];
  a.poly([P(-3.6, -5.6), P(3.6, -5.6), P(3.6, 5.6), P(-3.6, 5.6)], face ? R.bone : R.violet, { shade: face ? 0.95 : 0.4 });
  if (face) { for (const [x, y] of [[0, -2], [-1, -1], [1, -1], [0, -1], [-1, 0], [1, 0], [0, 1]]) a.px(...P(x, y), '#a33a40'); for (const [x, y] of [[-2.4, -4], [2.4, 4]]) a.px(...P(x, y), '#66202f'); }
  else { for (const [x, y] of [[0, -3], [-1.4, -1.6], [1.4, -1.6], [0, 0], [-1.4, 1.6], [1.4, 1.6], [0, 3]]) a.px(...P(x, y), '#dcc8ff', true); }
  return a.finish();
}
export function mantle(t) { // white hot, and on its way down
  const a = new Art(20, 26), x = 10, f = round(t * 4) % 4;
  for (let j = 0; j < 13; j++) { const h = 1.2 + sin(min(1, (j + 1) / 9) * PI * 0.56) * 3 - (j > 10 ? 1 : 0); for (let i = -4; i < 5; i++) if (abs(i) <= h) a.px(x + i, 10 + j, (i + j + f) % 3 === 0 ? '#ffffff' : abs(i) > h - 1 ? '#fbdb74' : '#fff3bd', true); }
  for (let i = 0; i < 5; i++) { const l = 3 + hash(i, f, 4) * 6; for (let j = 0; j < l; j++) a.px(x - 2 + i + round(sin(j + f) * 0.6), 9 - j, j < 2 ? '#fff3bd' : j < l * 0.6 ? '#fbdb74' : '#e6a934', true); }
  a.limb(x - 1.6, 9.6, 0.8, x + 1.6, 9.6, 0.8, R.brass, { z: 200, tone: 0.1 });
  return a.finish();
}
