// What stands about on the ice of the Winter Hulks, and what is thrown across it. Who walks there is in frozen.mjs.
import { Art, TAU, lerp, hash, noise } from './pixel.mjs';
import { R } from './palette.mjs';

const { sin, cos, abs, max, min, floor, round, PI } = Math;

const speck = (seed, amt, f = 0.5) => (x, y) => (noise(x * f, y * f, seed) - 0.5) * amt;

// Icicles hanging from a line, longest in the middle of it.
function icicles(a, x0, y0, x1, y1, n, len, z = 30, seed = 1) {
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = lerp(x0, x1, t), y = lerp(y0, y1, t), l = len * (0.45 + hash(i, seed, 3) * 0.7);
    a.poly([[x - 0.9, y], [x + 0.9, y], [x + 0.1, y + l]], R.ice, { z, shade: (px, py, u, v) => 0.86 - v * 0.3 });
  }
}
// Snow lying along the top of something, from one point to the next.
function cap(a, pts, thick, z = 40, seed = 2) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], n = max(1, round(abs(x1 - x0)));
    for (let k = 0; k <= n; k++) { const t = k / n, x = lerp(x0, x1, t), y = lerp(y0, y1, t), h = thick * (0.6 + noise(x * 0.35, seed, 5) * 0.7); a.limb(x, y, 0.7, x, y - h * 0.4, 0.7, R.snow, { z, tone: 0.2 }); }
  }
}
// A bank of snow against the foot of something.
function bank(a, cx, y, w, h, z = 44, seed = 3) {
  a.ball(cx, y, w, h, R.snow, { z, rz: 5, tone: 0.04, tex: speck(seed, 0.2, 0.3), cut: (x, py) => py > 0.5 });
}

// ------------------------------------------------------------- what stands on the ice

// A mast that the ice has kept, with what is left of its sail. kind 0 has a yard, 1 is snapped off, 2 has the ratlines still up.
export function mast(kind) {
  const [w, h] = [[74, 112], [30, 58], [58, 104]][kind], a = new Art(w, h), gy = h - 6, x = [36, 13, 18][kind], top = [6, 14, 5][kind], lean = [2, 3, -2][kind];
  const at = (y) => x + lean * ((gy - y) / (gy - top));
  a.group(() => { a.limb(at(gy), gy, 3, at(top), top, kind === 1 ? 2.5 : 1.7, R.wood, { z: 4, tone: -0.04, tex: (px, py) => (noise(px * 0.9, py * 0.12, 4) - 0.5) * 0.5 }); });
  for (const y of kind === 1 ? [gy - 14] : [gy - 14, gy - 46, top + 22]) for (let i = -1; i < 2; i++) a.line(at(y) - 3, y + i, at(y) + 3, y + i + 0.6, i ? R.leather : R.iron, { z: 9, tone: 0.5 });
  if (kind === 1) { // splintered
    for (const [dx, up] of [[-1.6, 6], [0.4, 9], [1.8, 4]]) a.poly([[at(top) + dx - 1, top + 3], [at(top) + dx + 1, top + 3], [at(top) + dx + 0.4, top - up]], R.wood, { z: 8, shade: () => 0.8 });
    a.limb(at(top + 6) + 1, top + 6, 1.1, at(top) + 12, gy - 10, 0.9, R.wood, { z: 2, tone: -0.1 });
    a.line(at(top + 6) + 1, top + 5, at(top) + 12, gy - 12, R.fur, { z: 3, tone: 0.5 });
  }
  if (kind === 0) {
    const y = 26;
    a.group(() => { a.limb(7, y + 5, 1.3, 68, y - 3, 1.3, R.wood, { z: 10, tone: 0.04 }); });
    // A sail, frozen as it hung on the last night anybody trimmed it
    a.poly([[10, y + 6], [38, y + 2], [66, y - 1], [62, y + 24], [57, y + 20], [52, y + 34], [47, y + 26], [41, y + 40], [36, y + 28], [29, y + 36], [25, y + 24], [19, y + 30], [14, y + 18]], R.canvas, { z: 7, shade: (px, py, u, v) => 0.62 - v * 0.34 + sin(px * 0.42 + py * 0.05) * 0.16 });
    icicles(a, 14, y + 19, 60, y + 24, 11, 9, 12, 4);
    cap(a, [[8, y + 4], [36, y], [67, y - 5]], 2, 20, 6);
    a.line(at(top + 4), top + 3, 8, y + 4, R.leather, { z: 6, tone: 0.6 }); a.line(at(top + 4), top + 3, 67, y - 4, R.leather, { z: 6, tone: 0.6 });
  }
  if (kind === 2) { // shrouds, with rungs
    for (let i = 0; i < 4; i++) a.line(at(top + 10), top + 9, 28 + i * 8, gy + 1, R.leather, { z: 3, tone: 0.7 });
    for (let k = 1; k < 10; k++) { const t = k / 10.4, y = lerp(top + 9, gy, t); a.line(lerp(at(top + 10), 28, t), y, lerp(at(top + 10), 52, t), y + 0.4, R.leather, { z: 4, tone: 0.55 }); if (k > 3) icicles(a, lerp(at(top + 10), 30, t), y + 1, lerp(at(top + 10), 50, t), y + 1, 3, 4, 6, k); }
    a.group(() => a.body(top + 14, top + 24, (v) => [at(top + 20) - 6 - v, at(top + 20) + 6 + v], R.wood, { z: 9, rz: 5, tone: 0.02, tex: (px) => (floor(px) % 3 === 0 ? -0.25 : 0) })); // the crow's nest
    cap(a, [[at(top + 14) - 6, top + 13], [at(top + 14) + 6, top + 13]], 2.4, 22, 8);
  }
  bank(a, x, gy + 1, kind === 1 ? 9 : 12, 4.6, 44, kind + 9);
  return a.finish();
}

// The two jawbones of a great whale, set up as a gate.
export function jaws() {
  const a = new Art(64, 78), gy = 72;
  for (const [s, z] of [[-1, 0], [1, 4]]) a.group(() => a.chain([[32 + s * 24, gy, 4.4], [32 + s * 27, gy - 24, 3.8], [32 + s * 21, gy - 46, 3.1], [32 + s * 9, gy - 62, 2.3], [32 + s * 1.5, gy - 66, 1.5]], R.bone, { z, tone: s < 0 ? 0.08 : -0.04, tex: speck(12, 0.24, 0.4) }));
  for (const s of [-1, 1]) { bank(a, 32 + s * 24, gy + 1, 9, 4, 44, 5 + s); cap(a, [[32 + s * 23, gy - 47], [32 + s * 10, gy - 64], [32, gy - 68]], 1.8, 30, 4 + s); }
  icicles(a, 14, gy - 50, 27, gy - 60, 4, 7, 20, 2); icicles(a, 38, gy - 61, 50, gy - 49, 4, 6, 20, 7);
  return a.finish();
}
export function skull() { // of the same
  const a = new Art(76, 40), gy = 34;
  a.group(() => {
    a.chain([[56, gy - 9, 10.5], [44, gy - 9, 8], [28, gy - 6, 5], [12, gy - 2, 3], [5, gy - 0.5, 1.6]], R.bone, { z: 4, tex: speck(3, 0.26, 0.35) });
    a.ball(62, gy - 9, 10, 10, R.bone, { z: 5, rz: 8, tone: -0.04, tex: speck(8, 0.22, 0.4) });
  });
  a.ball(50, gy - 10, 4.2, 4.6, R.leather, { z: 16, rz: 1, tone: -0.3 }); a.ball(50, gy - 9, 2.6, 3, R.ink, { z: 18, rz: 1, tone: -0.4 });
  a.line(41, gy - 11, 10, gy - 3, R.leather, { z: 14, tone: 0.4 }); // the seam
  cap(a, [[24, gy - 11], [42, gy - 17], [56, gy - 20], [68, gy - 16]], 2.6, 30, 3);
  bank(a, 34, gy + 1, 30, 4, 44, 6);
  return a.finish();
}

// A tent made out of a topsail. Nobody has come out of it for some time.
export function tent() {
  const a = new Art(64, 50), gy = 44;
  a.poly([[8, gy], [27, 9], [36, 9], [58, gy - 3], [58, gy + 1], [30, gy + 2]], R.canvas, { z: 2, shade: (x, y, u, v) => (x < lerp(28, 30, v) ? 0.7 : 0.38) + sin(x * 0.5 + y * 0.24) * 0.1 - v * 0.08 });
  a.poly([[22, gy + 1], [28.4, 16], [34, gy + 2]], R.ink, { z: 6, shade: (x, y, u, v) => 0.5 - v * 0.4 });
  a.poly([[20, gy + 1], [28, 14], [27, gy + 1]], R.canvas, { z: 8, shade: (x, y, u) => 0.8 - u * 0.4 }); // the flap
  a.limb(27, 11, 1, 24, 3, 0.9, R.wood, { z: 9 }); a.limb(29, 11, 1, 34, 2, 0.9, R.wood, { z: 9 });
  a.line(58, gy - 4, 62, gy + 1, R.leather, { z: 3, tone: 0.6 }); a.line(8, gy - 1, 3, gy + 1, R.leather, { z: 3, tone: 0.6 });
  for (const [x, y] of [[40, 24], [46, 32]]) { a.line(x, y, x + 5, y + 1, R.canvas, { z: 12, tone: 0.2 }); a.line(x + 1, y + 4, x + 5, y + 4, R.canvas, { z: 12, tone: 0.2 }); } // patches
  cap(a, [[26, 9], [37, 9], [50, 28]], 3, 30, 5); bank(a, 50, gy + 1, 13, 4.6, 44, 2); bank(a, 12, gy + 1, 11, 4, 44, 7);
  return a.finish();
}

export function sledge() {
  const a = new Art(58, 34), gy = 28;
  for (const [dy, z] of [[-4, 0], [1, 8]]) a.group(() => a.chain([[6, gy + dy - 7, 1], [4, gy + dy - 3, 1.1], [9, gy + dy, 1.2], [50, gy + dy, 1.2], [55, gy + dy - 1, 1]], R.wood, { z, tone: z ? 0.06 : -0.14 }));
  for (const x of [14, 28, 42]) a.limb(x, gy - 9, 1, x, gy, 1, R.wood, { z: 7, tone: -0.06 });
  a.poly([[9, gy - 10], [48, gy - 10], [50, gy - 6], [10, gy - 6]], R.wood, { z: 9, shade: (x, y, u, v) => 0.7 - v * 0.3 - (floor(x) % 9 === 0 ? 0.3 : 0) });
  a.group(() => a.ball(24, gy - 14, 12, 6, R.canvas, { z: 12, rz: 6, tex: (x, y) => sin(x * 0.8 + y * 0.3) * 0.12 })); // whatever they were hauling, under a tarpaulin
  a.group(() => a.ball(40, gy - 13, 6.4, 5, R.fur, { z: 11, rz: 5, tex: speck(4, 0.4, 0.8) }));
  for (const x of [18, 27, 39]) a.line(x, gy - 20, x + 1.4, gy - 7, R.leather, { z: 24, tone: 0.7 });
  a.line(5, gy - 7, 0.6, gy + 1, R.leather, { z: 3, tone: 0.7 });
  cap(a, [[13, gy - 18], [24, gy - 20], [35, gy - 17]], 2, 30, 9); bank(a, 38, gy + 3, 15, 3, 44, 3);
  return a.finish();
}

export function crates(kind) {
  const a = new Art(kind ? 28 : 40, kind ? 26 : 36), gy = a.h - 5;
  const box = (x, y, w, h, z) => {
    a.poly([[x, y - h], [x + w, y - h], [x + w, y], [x, y]], R.wood, { z, shade: (px, py, u, v) => 0.56 - u * 0.12 - (floor(py - y) % 4 === 0 ? 0.28 : 0) - (u < 0.08 || u > 0.92 ? -0.16 : 0) });
    a.poly([[x, y - h], [x + 3, y - h - 4], [x + w + 3, y - h - 4], [x + w, y - h]], R.snow, { z: z + 1, shade: (px, py, u, v) => 0.86 - v * 0.2 });
    a.poly([[x + w, y - h], [x + w + 3, y - h - 4], [x + w + 3, y - 3], [x + w, y]], R.wood, { z, shade: () => 0.24 });
  };
  if (kind) box(5, gy, 14, 11, 4); else { box(18, gy - 2, 15, 13, 2); box(4, gy, 13, 11, 6); box(12, gy - 14, 13, 9, 9); }
  bank(a, a.w * 0.6, gy + 1.5, a.w * 0.34, 2.8, 44, 4 + kind);
  return a.finish();
}

// A lantern on a pole of whalebone, to find the way home by. t moves the flame.
export function lantern(t) {
  const a = new Art(26, 46), gy = 41, f = sin(t * TAU), g = cos(t * TAU * 2);
  a.group(() => a.limb(9, gy, 1.6, 10, 8, 1.2, R.bone, { z: 2, tone: 0.02, tex: speck(3, 0.3, 0.6) }));
  a.chain([[10, 9, 1.1], [14, 7, 1], [17.4, 9, 0.9]], R.bone, { z: 3, tone: 0.06 });
  a.line(17, 10, 17, 12, R.iron, { z: 5, tone: 0.8 });
  a.poly([[13.6, 14], [20.4, 14], [21, 22], [13, 22]], R.lamp, { z: 6, shade: (x, y, u, v) => 0.62 + f * 0.05 - abs(u - 0.5) * 0.5 });
  a.poly([[13, 14], [17, 11], [21, 14]], R.iron, { z: 8, shade: (x, y, u) => 0.7 - u * 0.3 }); a.line(12.8, 22, 21, 22, R.iron, { z: 9, tone: 0.5 }); a.line(17, 14, 17, 21, R.iron, { z: 9, tone: 0.34 });
  for (const [x, y] of [[15, 17], [15, 18], [15, 19], [16, 16 + (g > 0 ? 0 : 1)], [16, 18], [16, 19], [18, 17], [18, 18], [18, 19], [19, 18]]) a.px(x, y, y > 17 ? '#fff4bf' : '#fbd05c', true);
  cap(a, [[13, 12.5], [17, 10], [20, 12]], 1.4, 20, 3);
  bank(a, 9, gy + 1, 7, 3.4, 44, 2);
  return a.finish();
}

// Ice that two floes have pushed up between them.
export function ridge(kind) {
  const [w, h] = [[50, 34], [34, 40], [62, 28]][kind], a = new Art(w, h), gy = h - 5;
  const blocks = [
    [[6, 0, 14, 12, -0.3], [18, -2, 15, 22, 0.2], [31, 0, 12, 15, 0.5], [12, 2, 10, 7, 0.1]],
    [[5, 0, 12, 18, -0.2], [13, -2, 13, 31, 0.1], [20, 1, 9, 12, 0.5]],
    [[4, 0, 14, 9, -0.4], [15, -1, 16, 16, 0.24], [30, 0, 15, 20, -0.16], [43, 1, 13, 10, 0.4]],
  ][kind];
  blocks.forEach(([x, dy, bw, bh, tip], i) => {
    const y = gy + dy, sx = tip * bh * 0.5;
    a.poly([[x, y], [x + sx, y - bh], [x + bw * 0.62 + sx, y - bh - 2], [x + bw * 0.7, y]], R.ice, { z: 4 + i * 3, shade: (px, py, u, v) => 0.82 - v * 0.42 + (noise(px * 0.5, py * 0.2, i + 3) - 0.5) * 0.3 });
    a.poly([[x + bw * 0.62 + sx, y - bh - 2], [x + bw + sx * 0.6, y - bh * 0.8], [x + bw, y], [x + bw * 0.7, y]], R.ice, { z: 4 + i * 3, shade: (px, py, u, v) => 0.4 - v * 0.24 });
    a.line(x + sx, y - bh, x, y, R.ice, { z: 20 + i, tone: 1 });
    cap(a, [[x + sx, y - bh], [x + bw * 0.6 + sx, y - bh - 2.4]], 2.2, 30 + i, i + kind * 5);
  });
  bank(a, w * 0.5, gy + 2, w * 0.42, 3.6, 60, kind + 2);
  return a.finish();
}

// Somebody's grave: stones, and an oar for a cross.
export function cairn() {
  const a = new Art(34, 44), gy = 39;
  a.limb(17, gy - 4, 1.5, 16, 4, 1.2, R.wood, { z: 0 }); a.group(() => a.limb(8, 13, 1.2, 25, 11, 1.2, R.wood, { z: 4, tone: 0.05 }));
  a.poly([[14, 4], [18, 4], [18.4, -1 + 1], [13.6, 0]], R.wood, { z: 3, shade: () => 0.6 });
  for (const [x, y, r] of [[9, 0, 5], [25, 0, 5], [17, 1, 6], [12, -6, 4.6], [21, -6, 4.8], [17, -10, 4]]) a.group(() => a.ball(x, gy - 4 + y, r, r * 0.8, R.slate, { z: 8 + y * -0.4 + (y > 0 ? 6 : 0), rz: r * 0.7, tone: 0.06, tex: speck(x, 0.3, 0.5) }));
  cap(a, [[13, gy - 18], [20, gy - 18]], 2, 30, 1); cap(a, [[8, 11], [25, 9]], 1.4, 30, 5); bank(a, 17, gy + 1.4, 14, 3, 44, 8);
  return a.finish();
}
// Whale irons, left standing in the ice where they were dropped or where they missed.
export function irons() {
  const a = new Art(34, 46), gy = 41;
  for (const [x, lean, h, z] of [[12, -5, 34, 0], [19, 3, 38, 4], [24, 8, 29, 2]]) {
    a.limb(x, gy, 0.7, x + lean * 0.4, gy - h * 0.4, 0.7, R.iron, { z, tone: 0.24 }); a.limb(x + lean * 0.4, gy - h * 0.4, 1.1, x + lean, gy - h, 1.1, R.wood, { z, tone: 0.06 });
    a.line(x + lean * 0.4, gy - h * 0.42, x + lean * 0.4 + 2, gy - h * 0.2, R.canvas, { z: z + 3, tone: 0.5 });
  }
  a.chain([[19, gy - 14, 0.6], [26, gy - 6, 0.6], [30, gy, 0.6]], R.canvas, { z: 8, tone: 0.1 });
  bank(a, 18, gy + 1, 11, 3, 44, 4);
  return a.finish();
}
export function capstan() {
  const a = new Art(36, 32), gy = 27;
  a.group(() => a.body(gy - 15, gy, (v) => [18 - 5.4 - v * v * 3, 18 + 5.4 + v * v * 3], R.wood, { z: 4, rz: 6, tex: (x) => (floor(x) % 4 === 0 ? -0.26 : 0) }));
  for (const [x, y] of [[3, gy - 15], [33, gy - 17], [8, gy - 21], [27, gy - 22]]) a.limb(18, gy - 17, 1.1, x, y, 1, R.wood, { z: y < gy - 18 ? 2 : 12, tone: 0.1 });
  a.group(() => a.ball(18, gy - 18, 8, 4.2, R.wood, { z: 9, rz: 3, tone: 0.06 }));
  cap(a, [[12, gy - 21], [24, gy - 21]], 2.4, 30, 3); bank(a, 19, gy + 1.4, 13, 3, 44, 4);
  return a.finish();
}

// Low banks of snow, to break the level.
export function drift(kind) {
  const [w, h] = [[54, 14], [38, 11]][kind], a = new Art(w, h);
  a.ball(w * 0.42, h - 2, w * 0.4, h * 0.72, R.snow, { z: 0, rz: 6, tone: 0.02, tex: speck(kind + 3, 0.24, 0.24), cut: (x, y) => y > 1 });
  a.ball(w * 0.7, h - 1.6, w * 0.27, h * 0.44, R.snow, { z: 3, rz: 4, tone: 0.05, tex: speck(kind + 6, 0.2, 0.3), cut: (x, y) => y > 1 });
  return a.finish({ outline: false });
}

// Small things nobody went back for.
export function scrap(i) {
  const a = new Art(18, 14), P = (l) => l;
  if (i === 0) { a.limb(3, 9, 1.4, 13, 5, 1.2, R.bone, { z: 2 }); a.ball(3, 8, 1.8, 1.6, R.bone, { z: 3 }); a.ball(3.6, 10.4, 1.7, 1.5, R.bone, { z: 3 }); a.ball(14, 4.4, 1.8, 1.7, R.bone, { z: 3 }); }
  else if (i === 1) { for (const [r, z] of [[6, 0], [4, 3], [2, 6]]) a.ball(9, 8 - z * 0.4, r, r * 0.6, R.canvas, { z, rz: 2, tex: (x, y) => (floor(x + y) & 1 ? 0.14 : -0.1) }); a.line(14, 9, 17, 12, R.canvas, { z: 1, tone: 0.5 }); }
  else if (i === 2) { a.group(() => { a.limb(6, 3, 2, 6.4, 8.6, 2, R.leather, { z: 1 }); a.limb(6.4, 9.4, 2, 11.4, 10, 1.7, R.leather, { z: 2, tone: 0.05 }); }); a.line(4, 2.6, 8, 2.6, R.fur, { z: 6, tone: 0.8 }); a.px(8, 8, '#8f6241'); }
  else if (i === 3) { a.group(() => a.body(4, 11, () => [4, 12], R.iron, { z: 2, rz: 4, tone: 0.2 })); a.line(4, 6, 12, 6, R.rust, { z: 7, tone: 0.8 }); a.ball(8, 4, 4, 1.4, R.iron, { z: 6, rz: 1, tone: 0.3 }); a.ball(14, 11, 2.2, 1.4, R.iron, { z: 3, tone: 0.2 }); }
  else if (i === 4) { a.group(() => a.limb(2, 11, 1, 12, 4, 1, R.wood, { z: 1 })); a.poly([[11, 6], [13.4, 2], [16.6, 1.6], [14.4, 5]], R.wood, { z: 3, shade: () => 0.7 }); }
  else { a.ball(9, 8, 5, 4, R.fur, { z: 2, rz: 4, tex: speck(5, 0.4, 0.9) }); a.ball(9, 10, 5.6, 1.8, R.bear, { z: 5, rz: 1.6, tex: speck(6, 0.4, 0.9) }); }
  return a.finish();
}

// The supplies are in these.
// ------------------------------------------------------------------ what is thrown about

const spin = (c, g) => (x, y) => [c + x * Math.cos(g) - y * Math.sin(g), c + x * Math.sin(g) + y * Math.cos(g)];
const EMBER = ['#66202f', '#a33a40', '#e8604c', '#f79c79', '#ffd0a8'];

// A dead man's harpoon. The head of it has been in the fire.
export function spear(g) {
  const a = new Art(38, 38), P = spin(19, g);
  a.limb(...P(-15, 0), 0.8, ...P(6, 0), 0.95, R.wood, { z: 0, tone: 0.06 });
  a.limb(...P(-13, 0), 1.3, ...P(-9, 0), 1.3, R.canvas, { z: 2, tone: 0.1 });
  a.limb(...P(3, 0), 1.1, ...P(9, 0), 0.9, R.iron, { z: 3, tone: 0.2 });
  a.poly([P(8, -4), P(17, 0), P(8, 4), P(10.4, 0)], EMBER, { z: 4, shade: (x, y) => 0.8 - ((x - 19) * Math.sin(-g) + (y - 19) * Math.cos(-g)) * 0.08 });
  a.px(...P(15, 0), '#ffe8d2', true); a.px(...P(13, 0), '#ffd0a8', true);
  a.emit(...P(12, 0), 6);
  return a.finish();
}
// The same, once it has struck: standing in the ice at a slant, with a hand's breadth of rope to it.
export function stuck() {
  const a = new Art(22, 28);
  a.limb(5, 3, 0.9, 13.4, 23, 1, R.wood, { tone: 0.08 }); a.limb(6, 5.4, 1.4, 7.6, 9.4, 1.4, R.canvas, { z: 2, tone: 0.1 });
  a.chain([[7.4, 8.6, 0.7], [3, 13, 0.7], [4, 18, 0.7], [2.4, 24, 0.7]], R.canvas, { z: 1, tone: -0.04 });
  for (const [x, w, h] of [[10, 2.6, 4], [16, 2.8, 5], [13, 3.4, 3]]) a.poly([[x - w, 25.4], [x - 0.4, 25.4 - h], [x + w, 25.4]], R.ice, { z: 6 + h, shade: (px) => (px < x ? 0.86 : 0.5) });
  return a.finish();
}
// A splinter of a broadside: ice, with something red frozen into the middle of it.
export function shard(g) {
  const a = new Art(24, 24), P = spin(12, g);
  a.poly([P(-8, 0), P(-2, -3.6), P(9.6, 0), P(-2, 3.6)], ['#7a2c33', '#e8604c', '#f9a784', '#ffe8d2', '#ffffff'], { z: 0, shade: (x, y) => 0.62 - ((x - 12) * Math.sin(-g) + (y - 12) * Math.cos(-g)) * 0.1 });
  a.limb(...P(-6, 0), 0.8, ...P(6, 0), 0.8, R.ice, { z: 4, tone: 0.5 });
  a.emit(12, 12, 12);
  return a.finish({ outline: '#33101f' });
}
// What hangs over your head on such a night, until it doesn't.
export function icicle(kind) {
  const a = new Art(22, 46), w = [5.6, 4.6, 6.4][kind], h = [40, 36, 43][kind];
  a.poly([[11 - w, 3], [11 + w * 0.9, 2], [11 + w * 0.7, h * 0.36], [11 + w * 0.34, h * 0.7], [11.4, h], [11 - w * 0.4, h * 0.66], [11 - w * 0.8, h * 0.3]], R.ice, { z: 2, shade: (x, y, u, v) => (u < 0.4 ? 0.98 : u < 0.62 ? 0.72 : 0.46) - v * 0.1 + (noise(x * 0.7, y * 0.16, 31 + kind) - 0.5) * 0.4 });
  a.poly([[11 - w * 0.95, 3], [11 - w * 0.3, 2.4], [11 - w * 0.62, h * 0.24]], R.snow, { z: 5, shade: 0.98 });
  a.emit(11, h - 4, 5);
  return a.finish();
}
// And the stump of it, standing where it landed.
export function stump(kind) {
  const a = new Art(30, 20);
  for (const [x, w, h] of [[[7, 3, 8], [14, 4.4, 14], [22, 3.4, 10]], [[8, 3.6, 11], [16, 4.2, 13], [23, 2.8, 6]]][kind]) a.poly([[x - w, 17], [x - w * 0.4, 17 - h * 0.7], [x + (x - 15) * 0.2, 17 - h], [x + w * 0.5, 17 - h * 0.5], [x + w, 17]], R.ice, { z: h, shade: (px, y) => (px < x ? 0.92 : 0.54) + (noise(px * 0.5, y * 0.4, 33) - 0.5) * 0.2 });
  a.ball(15, 17, 12.6, 2.2, R.snow, { z: 16, rz: 2, tone: 0.1 });
  return a.finish();
}

export function cask() {
  const a = new Art(24, 26), gy = 22;
  a.group(() => a.body(4, gy, (v) => { const b = sin(v * PI) * 1.8; return [4.6 - b, 19.4 + b]; }, R.wood, { z: 2, rz: 7, tone: 0.06, tex: (x) => (floor(x) % 4 === 1 ? -0.26 : 0) }));
  for (const y of [8, 17]) { a.line(3, y, 20.6, y, R.iron, { z: 14, tone: (t) => 0.9 - t * 0.5 }); a.line(3, y + 1, 20.6, y + 1, R.iron, { z: 14, tone: (t) => 0.5 - t * 0.3 }); }
  a.ball(12, 4.4, 7.6, 2.4, R.wood, { z: 10, rz: 2, tone: 0.12 }); cap(a, [[6, 4], [18, 4]], 2.6, 24, 4);
  a.px(12, 13, '#ffe58a'); a.px(11, 13, '#c2953e'); a.px(12, 14, '#c2953e');
  bank(a, 12, gy + 1.6, 10, 2.4, 44, 4);
  return a.finish();
}
