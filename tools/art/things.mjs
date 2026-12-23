import { Art, TAU, lerp, clamp, hash, noise, BAYER, OUTLINE } from './pixel.mjs';
import { R } from './palette.mjs';

const speck = (s, amt = 0.2, f = 0.35) => (x, y) => (noise(x * f, y * f, s) - 0.5) * amt;
const barnacle = (a, x, y, r, z) => { a.ball(x, y, r, r * 0.92, R.bone, { z, rz: r, tone: -0.04 }); a.px(x, y - 0.4, '#2b2a33'); };

// ------------------------------------------------------------------ scenery
// Every prop stands on the bottom centre of its frame.

export function grave(kind) {
  const a = new Art(30, 36), gx = 15, gy = 33;
  const lean = [0.1, -0.14, 0.2, -0.06][kind];
  const c = Math.cos(lean), s = Math.sin(lean);
  const P = (x, y) => [gx + x * c - y * s, gy + x * s + y * c];
  const shade = (x, y) => {
    const u = (x + 0.5 - gx) * c + (y + 0.5 - gy) * s, v = -(x + 0.5 - gx) * s + (y + 0.5 - gy) * c;
    return 0.6 - (u + 8) * 0.012 + (noise(x * 0.4, y * 0.4, kind) - 0.5) * 0.26 + v * 0.007 * -1 - (v > -6 ? 0.12 : 0);
  };
  const slab = (pts, z = 0, sh = shade) => a.poly(pts.map(([x, y]) => P(x, y)), R.stone, { z, shade: sh });
  if (kind === 0) {
    const top = Array.from({ length: 9 }, (_, i) => [Math.cos(Math.PI - (i / 8) * Math.PI) * 8, -17 - Math.sin((i / 8) * Math.PI) * 8]);
    slab([[10.4, 2], ...top.map(([x, y]) => [x + 2.4, y - 0.6]).reverse(), [-6, 2]], -3, 0.2);
    slab([[-8, 2], ...top, [8, 2]]);
    for (const [x, y] of [[0, -20], [0, -19], [0, -18], [0, -17], [0, -16], [0, -15], [-1, -18], [-2, -18], [1, -18], [2, -18]]) a.px(...P(x, y), '#272f38');
    for (let i = 0; i < 3; i++) for (let x = -4 + (i & 1); x < 4 - i; x++) if (hash(x, i, 3) > 0.25) a.px(...P(x, -11 + i * 2.4), '#404a50');
  } else if (kind === 1) {
    slab([[-2.6, 2], [-2.6, -14], [-8.4, -14], [-8.4, -19], [-2.6, -19], [-2.6, -27], [2.6, -27], [2.6, -19], [8.4, -19], [8.4, -14], [2.6, -14], [2.6, 2]]);
    slab([[-5, 3], [-4.4, -3], [4.4, -3], [5, 3]], 2);
    a.chain([[...P(-7, -20), 1.3], [...P(-3, -13), 1.2], [...P(3, -18), 1.2], [...P(6, -11), 0.9]], R.kelp, { z: 8 });
  } else if (kind === 2) {
    slab([[-9, 3], [-9, -13], [-6, -15], [-3, -11], [1, -14], [4, -9], [8, -11], [8, 3]]);
    a.poly([[17, 35], [18, 30], [24, 28.5], [28, 31], [28, 35]], R.stone, { z: 4, shade: (x, y) => 0.55 + (noise(x * 0.5, y * 0.5, 9) - 0.5) * 0.3 - (y > 32 ? 0.15 : 0) });
  } else {
    slab([[-6, 3], [-7, -18], [-4, -22], [4, -22], [7, -18], [6, 3]]);
    a.poly([P(-4, -13), P(-4, -18), P(0, -20.5), P(4, -18), P(4, -13)], R.ink, { z: 3, shade: 0.4 });
    a.limb(...P(0, -14), 1, ...P(0, -16), 1, R.bone, { z: 4, tone: 0.1 });
  }
  barnacle(a, gx - 6, gy - 2, 1.9, 12); barnacle(a, gx + 5, gy - 1, 1.6, 12); barnacle(a, gx - 3, gy - 0.5, 1.4, 12);
  return a.finish();
}

export function rock(kind) {
  const w = [24, 36, 46][kind], h = [18, 26, 36][kind];
  const a = new Art(w, h), gx = w / 2, gy = h - 4;
  const n = [2, 4, 6][kind];
  a.group(() => {
    for (let i = 0; i < n; i++) {
      const r = [7, 9, 11][kind] * (0.7 + hash(i, kind) * 0.5);
      a.ball(gx + (hash(i, kind, 1) - 0.5) * w * 0.44, gy - r * 0.7 - hash(i, kind, 2) * h * 0.28, r, r * 0.86, R.slate, {
        z: hash(i, kind, 3) * 6, rz: r * 0.7, tex: (x, y) => (noise(x * 0.28, y * 0.28, i + kind * 7) - 0.5) * 0.44 + (y > gy - 2 ? -0.2 : 0),
      });
    }
  });
  for (let i = 0; i < 3 + kind * 3; i++) {
    const x = gx + (hash(i, 40, kind) - 0.5) * w * 0.66, y = gy - 1 - hash(i, 41, kind) * h * 0.34;
    if (a.ramp[Math.round(y) * w + Math.round(x)]) barnacle(a, x, y, 1.3 + hash(i, 42, kind) * 0.9, 30);
  }
  if (kind) for (let i = 0; i < 4; i++) a.chain([[gx - 8 + i * 4, gy - h * 0.5, 1.4], [gx - 9 + i * 4.4, gy - h * 0.3, 1.2], [gx - 10 + i * 4.8, gy - 2 - i % 2, 0.7]], R.kelp, { z: 26, tone: (i % 2) * 0.06 });
  return a.finish();
}

export function kelp(kind) {
  const a = new Art(34, 16), gy = 12;
  for (let i = 0; i < 7; i++) {
    const x = 5 + i * 3.8, l = 5 + hash(i, kind, 5) * 9, d = hash(i, kind, 6) > 0.5 ? 1 : -1;
    a.chain([[x, gy - 1, 1.5], [x + d * l * 0.4, gy - 3 - hash(i, kind, 7) * 4, 1.4], [x + d * l * 0.9, gy - 1 + hash(i, kind, 8) * 2, 0.7]], kind ? R.rust : R.kelp, { z: i, tone: hash(i, kind, 9) * 0.16 - 0.14 });
    if (i % 2) a.ball(x + d * 2, gy - 4, 1.4, 1.4, kind ? R.rust : R.moss, { z: 12, tone: 0.1 });
  }
  return a.finish();
}

// Ribs of a ship standing out of the sand.
export function rib(kind) {
  const a = new Art(32, 50), d = kind ? -1 : 1, gx = 16 - d * 6, gy = 47;
  const tex = (x, y) => (noise(x * 0.8, y * 0.16, kind) - 0.5) * 0.44;
  a.chain([[gx, gy + 2, 3.8], [gx - d * 2.4, gy - 14, 3.6], [gx + d * 1.4, gy - 28, 3.2], [gx + d * 9, gy - 39, 2.4], [gx + d * 14, gy - 42, 1.4]], R.wood, { z: 0, tone: -0.05, tex });
  barnacle(a, gx - d, gy - 3, 2.2, 10); barnacle(a, gx - d * 3, gy - 9, 1.6, 10); barnacle(a, gx + 1, gy - 15, 1.4, 10);
  a.chain([[gx, gy - 26, 1.4], [gx - d, gy - 20, 1.3], [gx - d * 2, gy - 12, 0.7]], R.kelp, { z: 9 });
  for (const y of [-20, -31]) a.px(gx - (y < -25 ? -d * 2 : d), gy + y, '#2a1220');
  return a.finish();
}

export function post() {
  const a = new Art(18, 32), gx = 9, gy = 29;
  a.body(4, gy + 1, () => [gx - 4, gx + 4], R.wood, { z: 0, rz: 4, tone: -0.04, tex: (x, y) => (noise(x * 0.9, y * 0.14, 5) - 0.5) * 0.4 });
  a.ball(gx, 4.6, 4.2, 1.9, R.wood, { z: 6, rz: 1, tone: 0.2 });
  for (let i = 0; i < 3; i++) a.limb(gx - 4, 11.6 + i * 2.4, 1.3, gx + 4, 12.4 + i * 2.4, 1.3, R.bone, { z: 6 + i * 0.1, tone: -0.12, tex: (x) => (x & 1 ? 0.1 : -0.06) });
  a.chain([[gx + 4, 17, 1.2], [gx + 6, 22, 1.1], [gx + 5, 28, 0.9]], R.bone, { z: 5, tone: -0.2 });
  barnacle(a, gx - 2, gy - 2, 1.8, 12); barnacle(a, gx + 2, gy - 4, 1.4, 12);
  return a.finish();
}

// Someone still lights these.
export function candles(f = 0) {
  const a = new Art(30, 26), gy = 23;
  a.ball(15, gy - 1.6, 12.6, 4.8, R.slate, { z: 0, rz: 4, tex: speck(3, 0.4) });
  [[7, 6], [11, 11], [15.4, 8], [19.6, 13], [23.4, 5]].forEach(([x, h], i) => {
    a.limb(x, gy - 3 - h, 1.5, x, gy - 2, 1.7, R.bone, { z: 6 + (i % 2), tone: 0.06 });
    a.px(x - 1.6, gy - 1 - h * 0.6, '#fbf3d6');
    const k = Math.sin(f * TAU + i * 1.9) > 0.1 ? 1 : 0, tx = x - 0.5, ty = gy - 5.6 - h;
    a.px(tx, ty, '#ffffff', true); a.px(tx, ty - 1, '#fbdb74', true); a.px(tx + k * (i % 2 ? 1 : -1), ty - 2, '#e6a934', true);
    a.px(tx, ty + 1, '#fbdb74', true);
  });
  return a.finish();
}

export function angel() {
  const a = new Art(48, 62), gx = 24, gy = 59, tx = speck(11, 0.34, 0.3);
  a.poly([[gx - 11, gy + 1], [gx - 9, gy - 9], [gx + 9, gy - 9], [gx + 11, gy + 1]], R.stone, { z: 0, shade: (x, y, u, v) => 0.66 - u * 0.3 - (v < 0.14 ? -0.16 : 0) + tx(x, y) });
  const wing = (d, tone, z) => a.group(() => {
    a.chain([[gx + d * 4, gy - 34, 3], [gx + d * 12, gy - 45, 3.4], [gx + d * 17, gy - 42, 2.4]], R.stone, { z, tone, tex: tx });
    for (let i = 0; i < 6; i++) a.limb(gx + d * (6 + i * 2.1), gy - 40 - (i < 4 ? i : 7 - i) * 0.6, 2, gx + d * (5 + i * 2), gy - 18 - i * 2.6, 1.1, R.stone, { z: z - 0.2 * i, tone: tone - (i & 1) * 0.12, tex: tx });
  });
  wing(1, -0.18, -5);
  wing(-1, 0, -4);
  a.body(gy - 36, gy - 8, (v) => [gx - lerp(4, 8, v), gx + lerp(4, 8, v)], R.stone, { z: 2, rz: 6, tex: (x, y, u, v) => tx(x, y) + (v > 0.2 && ((x + (y >> 3)) % 4 === 0) ? -0.16 : 0) });
  a.ball(gx - 0.6, gy - 41, 4.4, 4.8, R.stone, { z: 8, rz: 4, tone: 0.05, tex: tx });
  a.ball(gx - 1.4, gy - 43.4, 4.8, 3.4, R.stone, { z: 9, rz: 3, tone: -0.04, cut: (x, y) => y > 1 && x > -2 });
  // Hands over the eyes
  a.limb(gx + 5, gy - 31, 2.2, gx + 3, gy - 40, 1.7, R.stone, { z: 14, tone: -0.1 });
  a.limb(gx - 5, gy - 31, 2.2, gx - 0.6, gy - 40, 1.8, R.stone, { z: 15, tone: 0.05 });
  for (let i = 0; i < 4; i++) a.chain([[gx - 7 + i * 5, gy - 24 + i * 3, 1.5], [gx - 8 + i * 5, gy - 16 + i * 2, 1.3], [gx - 8 + i * 5.4, gy - 7 + i, 0.8]], R.kelp, { z: 20, tone: (i % 2) * 0.06 });
  for (const [x, y, r] of [[-8, -3, 2.2], [6, -2, 2], [-4, -6, 1.5], [9, -6, 1.5]]) barnacle(a, gx + x, gy + y, r, 24);
  return a.finish();
}

export function anchorProp() {
  const a = new Art(40, 40), P = (x, y) => [20 + x * 0.94 - y * 0.3, 30 + x * 0.3 + y * 0.94];
  a.limb(...P(0, 4), 2.6, ...P(0, -20), 2, R.steel, { z: 0, tone: -0.16, tex: speck(2, 0.4) });
  a.limb(...P(-7, -17), 1.6, ...P(7, -17), 1.6, R.steel, { z: 1, tone: -0.1, tex: speck(2, 0.4) });
  a.chain(Array.from({ length: 9 }, (_, i) => [...P(Math.cos((i / 8) * TAU) * 3, -24 + Math.sin((i / 8) * TAU) * 3), 1.2]), R.steel, { z: 2, tone: -0.06 });
  a.chain([[...P(-14, -6), 1.4], [...P(-10, 2), 2.6], [...P(0, 6), 3], [...P(10, 2), 2.6], [...P(14, -6), 1.4]], R.steel, { z: 1, tone: -0.12, tex: speck(3, 0.4) });
  a.ball(20, 37, 17, 4, R.wet, { z: 20, rz: 2, tone: -0.12, tex: speck(8, 0.3) });
  barnacle(a, 17, 24, 1.9, 12); barnacle(a, 11, 31, 1.6, 30); barnacle(a, 28, 32, 1.8, 30);
  return a.finish();
}

export function boat() {
  const a = new Art(76, 40);
  const hull = (x, y, u, v) => 0.6 - v * 0.34 + (Math.floor(y - Math.abs(x - 38) * 0.05) % 5 === 0 ? -0.2 : 0) + (noise(x * 0.15, y * 0.8, 4) - 0.5) * 0.36;
  a.poly([[6, 15], [20, 10], [56, 9], [70, 12], [62, 17], [16, 19]], R.wood, { z: 0, shade: 0.16 });
  a.poly([[4, 14], [16, 18.5], [62, 16.5], [72, 11], [66, 28], [56, 35], [20, 36], [10, 29]], R.wood, { z: 4, shade: hull });
  a.chain([[4, 14, 1.4], [16, 18.6, 1.5], [62, 16.6, 1.5], [72, 11, 1.4]], R.wood, { z: 10, tone: 0.2 });
  a.poly([[30, 24], [37, 22], [44, 25], [42, 31], [35, 32], [29, 29]], R.ink, { z: 12, shade: 0.35 });
  a.limb(24, 13, 1.4, 27, 17, 1.4, R.wood, { z: 3 }); a.limb(46, 12, 1.4, 50, 16, 1.4, R.wood, { z: 3 });
  for (const [x, y, r] of [[14, 30, 2], [20, 33, 2.4], [52, 32, 2.2], [59, 28, 1.7], [47, 34, 1.7]]) barnacle(a, x, y, r, 20);
  for (let i = 0; i < 4; i++) a.chain([[54 + i * 3.4, 18, 1.5], [54 + i * 3.6, 24, 1.3], [53 + i * 3.8, 29 - i, 0.7]], R.kelp, { z: 16, tone: (i % 2) * 0.06 });
  return a.finish();
}

export function pew() {
  const a = new Art(46, 28);
  const g = (x, y) => (noise(x * 0.18, y * 0.9, 6) - 0.5) * 0.34;
  a.poly([[4, 6], [40, 3], [41, 12], [5, 15]], R.wood, { z: 0, shade: (x, y, u, v) => 0.56 - v * 0.18 + g(x, y) });
  a.poly([[3, 15], [42, 12], [44, 16.6], [6, 20]], R.wood, { z: 6, shade: (x, y) => 0.74 + g(x, y) });
  for (const x of [4, 39]) a.poly([[x, 2 + (x < 9 ? 3 : 0)], [x + 4, 1 + (x < 9 ? 3 : 0)], [x + 5, 25], [x, 26]], R.wood, { z: 8, shade: (x2, y) => 0.44 + g(x2, y) });
  a.limb(3, 4.6, 1.5, 41, 1.8, 1.5, R.wood, { z: 7, tone: 0.12 });
  barnacle(a, 8, 22, 1.7, 12); barnacle(a, 41, 21, 1.8, 12); barnacle(a, 22, 17, 1.4, 12);
  return a.finish();
}

export function fence() {
  const a = new Art(42, 32);
  for (let i = 0; i < 6; i++) {
    const x = 4 + i * 6.6, b = i === 3 ? 9 : 0, l = (i - 2) * 0.4;
    a.limb(x, 29, 1, x + l, 6 + b, 1, R.steel, { z: 2, tone: -0.2, tex: speck(i, 0.3) });
    if (!b) a.poly([[x + l - 2, 6], [x + l + 0.4, 0.6], [x + l + 2.6, 6]], R.steel, { z: 3, shade: 0.5 });
  }
  a.limb(2, 12, 1.1, 39, 11, 1.1, R.steel, { z: 4, tone: -0.12 }); a.limb(2, 24, 1.1, 39, 24.6, 1.1, R.steel, { z: 4, tone: -0.12 });
  a.chain([[12, 11, 1.4], [11, 18, 1.2], [13, 26, 0.7]], R.kelp, { z: 8 });
  return a.finish();
}

// Flat dressing for the sand.
export function litter(kind) {
  const a = new Art(16, 14);
  if (kind === 0) { // fan shell
    for (let i = -3; i <= 3; i++) a.limb(8, 10, 0.9, 8 + i * 1.6, 4.4 + Math.abs(i) * 0.7, 1.2, R.shell, { z: i & 1, tone: (i & 1) * 0.16 + 0.12 });
  } else if (kind === 1) { // starfish
    for (let i = 0; i < 5; i++) { const g = (i / 5) * TAU - 1.3; a.limb(8, 7, 2, 8 + Math.cos(g) * 5.4, 7 + Math.sin(g) * 5, 0.8, R.coral, { z: 1, tone: -0.04 }); }
    a.px(8, 7, '#ffd0a8');
  } else if (kind === 2) { // pebbles
    [[4, 9, 2.4], [8, 8, 3], [12, 10, 2]].forEach(([x, y, r], i) => a.ball(x, y, r, r * 0.8, R.slate, { z: i, tone: 0.05 }));
  } else if (kind === 3) { // a skull
    a.ball(7.6, 6, 4.4, 4, R.bone, { z: 0, rz: 4 }); a.ball(8.6, 9.6, 2.8, 1.8, R.bone, { z: 0, rz: 2, tone: -0.1 });
    for (const x of [7, 10]) { a.px(x, 6, '#0b1016'); a.px(x, 7, '#0b1016'); a.px(x + 1, 6, '#0b1016'); a.px(x + 1, 7, '#0b1016'); }
    a.px(9, 8, '#2b2a33');
  } else if (kind === 4) { // whelk
    a.ball(7, 7.4, 4.4, 3.4, R.shell, { z: 0, rot: 0.4, tone: 0.08 }); a.ball(11, 9, 2.6, 2, R.shell, { z: 2, rot: 0.4, tone: 0.16 }); a.ball(3.4, 5.6, 1.6, 1.3, R.shell, { z: 1, tone: 0.2 });
  } else { // long bones
    a.limb(3, 9, 1.1, 12, 5, 1.1, R.bone, { z: 0 }); for (const [x, y] of [[2.6, 8.4], [3.2, 10], [12, 4], [12.8, 5.4]]) a.ball(x, y, 1.3, 1.3, R.bone, { z: 2 });
  }
  return a.finish();
}

// Wicker creel: breaks open for supplies.
export function creel() {
  const a = new Art(24, 24), gx = 12, gy = 21;
  a.body(7, gy + 1, (v) => [gx - 8 + v * v * 1.2, gx + 8 - v * v * 1.2], R.wood, { z: 0, rz: 7, tone: 0.06, tex: (x, y) => (((x >> 1) + (y >> 1)) & 1 ? 0.13 : -0.13) });
  a.ball(gx, 7, 8.6, 3.6, R.wood, { z: 6, rz: 2, tone: 0.2, tex: (x, y) => ((x + y) & 1 ? 0.06 : -0.1) });
  a.limb(gx - 8, 7, 1.2, gx + 8, 7.6, 1.2, R.wood, { z: 10, tone: -0.12 });
  a.chain([[gx - 5, 5, 1], [gx, 1.8, 1], [gx + 5, 5, 1]], R.bone, { z: 11, tone: -0.1 });
  for (let i = 0; i < 3; i++) a.px(gx - 3 + i * 3, 13, '#83e6b8', true);
  a.px(gx - 2, 12, '#dcffe0', true); a.px(gx + 3, 12, '#3cb592', true);
  return a.finish();
}

// ------------------------------------------------------------------ pickups

const GLASS = [R.brine, ['#0c2340', '#17467a', '#2b7fc0', '#5bb9ea', '#b4ebff', '#ffffff'], ['#3a0f33', '#7a1f56', '#c43f78', '#f27f9c', '#ffc6cf', '#ffffff'], R.lamp];
export function glass(tier, f = 0) {
  const a = new Art(13, 13), r = [3.4, 4, 4.6, 5.2][tier], cx = 6.5, cy = 6.5, n = 5 + tier;
  const pts = Array.from({ length: n }, (_, i) => { const g = (i / n) * TAU + tier; const q = r * (0.78 + hash(i, tier, 70) * 0.36); return [cx + Math.cos(g) * q * 0.88, cy + Math.sin(g) * q]; });
  a.poly(pts, GLASS[tier], { shade: (x, y, u, v) => 0.82 - (u + v) * 0.36 + (Math.abs(u + v - (0.3 + f * 1.8)) < 0.2 ? 0.34 : 0) });
  a.emit(cx, cy, 7);
  return a.finish();
}
export function pearl(f = 0) {
  const a = new Art(20, 20), g = f * TAU;
  a.ball(10, 10, 6.6, 6.6, R.pearl, { rz: 6.6, tone: -0.06 });
  a.px(7.6, 6.6, '#ffffff', true); a.px(8.6, 6.6, '#dcc8ff', true); a.px(7.6, 7.6, '#dcc8ff', true);
  for (let i = 0; i < 4; i++) { const q = g + i * 1.57; a.px(9.5 + Math.cos(q) * 4.6, 9.5 + Math.sin(q) * 4.6, i & 1 ? '#83e6b8' : '#f79c79', true); }
  a.emit(10, 10, 8);
  return a.finish();
}
export function broth(f = 0) {
  const a = new Art(20, 22);
  a.body(9, 19, (v) => [3.6 + v * v * 1.6, 13.4 - v * v * 1.6], R.coral, { z: 0, rz: 5, tone: 0.06, tex: (x, y) => (y === 12 ? 0.2 : 0) });
  a.chain([[13, 11, 1.2], [16.4, 12, 1.2], [15.8, 15.6, 1.1], [12.6, 16.4, 1.1]], R.coral, { z: -1, tone: 0.06 });
  a.ball(8.5, 9, 5, 1.8, R.bone, { z: 6, rz: 1 }); a.ball(8.5, 9.2, 3.8, 1.1, R.rust, { z: 8, rz: 1, tone: 0.16 });
  for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) { const y = 6 - ((j + f * 4) % 5); a.px(6.4 + i * 3.6 + Math.sin(y * 0.9 + i * 2) * 1.1, y, j < 2 ? '#fbf3d6' : '#9bada3', true); }
  return a.finish();
}
export function magnet() {
  const a = new Art(20, 20), pts = Array.from({ length: 9 }, (_, i) => { const g = Math.PI - (i / 8) * Math.PI; return [10 + Math.cos(g) * 5.4, 10 - Math.sin(g) * 5.4, 2.5]; });
  a.chain([[4.6, 14, 2.5], ...pts, [15.4, 14, 2.5]], R.coral, { z: 0, tone: 0.04 });
  for (const x of [4.6, 15.4]) a.poly([[x - 2.6, 13], [x + 2.6, 13], [x + 2.6, 17.6], [x - 2.6, 17.6]], R.steel, { z: 6, shade: (px, y, u) => 0.92 - u * 0.4 });
  a.emit(10, 10, 12);
  return a.finish();
}
export function flare(f = 0) {
  const a = new Art(20, 24);
  a.limb(10, 21, 2.7, 10, 11, 2.7, R.coral, { z: 0, tone: 0.06, tex: (x, y) => (y === 13 || y === 18 ? 0.24 : 0) });
  a.poly([[6.4, 11], [10, 5.6], [13.6, 11]], R.bone, { z: 4, shade: (x, y, u) => 0.86 - u * 0.4 });
  for (let i = 0; i < 6; i++) { const g = (i / 6) * TAU + f * TAU / 6, r = 3 + (i & 1) * 1.6; a.px(10 + Math.cos(g) * r - 0.5, 4 + Math.sin(g) * r * 0.8, i & 1 ? '#fbdb74' : '#ffffff', true); }
  a.px(9.5, 3.5, '#ffffff', true);
  return a.finish();
}

// -------------------------------------------------------------- projectiles

const spin = (cx, cy, g) => (x, y) => [cx + x * Math.cos(g) - y * Math.sin(g), cy + x * Math.sin(g) + y * Math.cos(g)];

export function harpoon(g) {
  const a = new Art(38, 38), P = spin(19, 19, g);
  a.limb(...P(-15, 0), 0.8, ...P(6, 0), 0.95, R.wood, { z: 0, tone: 0.16 });
  a.poly([P(6, -3.6), P(17, 0), P(6, 3.6), P(8.4, 0)], R.steel, { z: 4, shade: (x, y) => 0.86 - ((x - 19) * Math.sin(-g) + (y - 19) * Math.cos(-g)) * 0.09 });
  a.poly([P(1.6, -2.8), P(8, 0), P(1.6, 2.8), P(4, 0)], R.steel, { z: 3, shade: 0.62 });
  a.limb(...P(-15, 0), 1.3, ...P(-12.6, 0), 1.3, R.brass, { z: 5, tone: 0.1 });
  return a.finish();
}
export function anchorShot(g) {
  const a = new Art(46, 46), P = spin(23, 23, g), tex = speck(4, 0.24);
  a.limb(...P(-13, 0), 2, ...P(12, 0), 2.7, R.steel, { z: 0, tone: 0.02, tex });
  a.limb(...P(-10, -7), 1.6, ...P(-10, 7), 1.6, R.steel, { z: 1, tone: 0.05 });
  a.chain(Array.from({ length: 9 }, (_, i) => [...P(-16 + Math.cos((i / 8) * TAU) * 3, Math.sin((i / 8) * TAU) * 3), 1.2]), R.steel, { z: 2, tone: 0.08 });
  a.chain([[...P(3, -15), 1.1], [...P(10, -10.6), 2.7], [...P(14, 0), 3.5], [...P(10, 10.6), 2.7], [...P(3, 15), 1.1]], R.steel, { z: 3, tone: 0.03, tex });
  a.poly([P(0.6, -17.6), P(8.4, -12), P(1.6, -10)], R.steel, { z: 5, shade: 0.72 });
  a.poly([P(0.6, 17.6), P(8.4, 12), P(1.6, 10)], R.steel, { z: 5, shade: 0.5 });
  return a.finish();
}
export function keg(g) {
  const a = new Art(26, 26), P = spin(13, 13, g);
  const inv = (x, y) => { const dx = x + 0.5 - 13, dy = y + 0.5 - 13; return [dx * Math.cos(g) + dy * Math.sin(g), -dx * Math.sin(g) + dy * Math.cos(g)]; };
  const pts = [];
  for (let i = 0; i <= 6; i++) pts.push([-8 + (i / 6) * 16, -5.2 - Math.sin((i / 6) * Math.PI) * 1.9]);
  for (let i = 6; i >= 0; i--) pts.push([-8 + (i / 6) * 16, 5.2 + Math.sin((i / 6) * Math.PI) * 1.9]);
  a.poly(pts.map(([x, y]) => P(x, y)), R.wood, {
    z: 0, shade: (x, y) => {
      const [u, v] = inv(x, y), nx = -Math.sin(g) * (v / 7), ny = Math.cos(g) * (v / 7);
      return 0.56 - (nx * 0.5 + ny * 0.72) * 0.5 - (Math.abs((((v + 20) % 3) + 3) % 3) < 0.6 ? 0.1 : 0) + (Math.abs(Math.abs(u) - 5) < 1 ? -0.34 : 0);
    },
  });
  a.poly([P(-1.6, -2.4), P(1.6, 0), P(-1.6, 2.4)], R.coral, { z: 3, shade: 0.7 });
  a.px(...P(9.4, 0), '#ffffff', true); a.px(...P(10.4, 0.6), '#fbdb74', true); a.px(...P(10, -1), '#f79c79', true);
  return a.finish();
}
// A spectral gull from above, wings at flap f, flying along g.
export function gull(g, f, dark = false) {
  const a = new Art(30, 30), P = spin(15, 15, g), up = Math.sin(f * TAU);
  const ramp = dark ? R.violet : ['#3d5a70', '#6f93a8', '#a5c6cf', '#d6ecea', '#ffffff'];
  for (const d of [-1, 1]) a.chain([[...P(1, d * 1.5), 2.2], [...P(3 - up * 1.4, d * 6.4), 1.8], [...P(-1.6 - up * 2.4, d * (12.6 - Math.abs(up) * 2.6)), 0.8]], ramp, { z: 1, tone: (d < 0 ? 0.14 : 0) + up * 0.08 });
  a.limb(...P(-6, 0), 1.2, ...P(4, 0), 2.1, ramp, { z: 3, tone: 0.2 });
  a.poly([P(-5, 0), P(-9.4, -2.4), P(-8.4, 0), P(-9.4, 2.4)], ramp, { z: 2, shade: 0.7 });
  a.ball(...P(5.4, 0), 2, 2, ramp, { z: 5, tone: 0.24 });
  a.px(...P(8, 0), dark ? '#83e6b8' : '#fbdb74', true); a.px(...P(8.8, 0), dark ? '#83e6b8' : '#e6a934', true);
  a.emit(15, 15, 16);
  return a.finish();
}
export function albatross(g, f) {
  const a = new Art(76, 76), P = spin(38, 38, g), up = Math.sin(f * TAU);
  const ramp = ['#6e3a1f', '#dd9d2c', '#fbdb74', '#fff4bf', '#ffffff'];
  for (const d of [-1, 1]) {
    a.chain([[...P(3, d * 3), 5], [...P(7 - up, d * 13), 4.4], [...P(3 - up * 3, d * 24), 3.2], [...P(-5 - up * 4, d * (34 - Math.abs(up) * 3)), 1]], ramp, { z: 1, tone: (d < 0 ? 0.12 : 0) + up * 0.06 });
    for (let i = 0; i < 6; i++) a.limb(...P(1 - up, d * (8 + i * 4)), 2, ...P(-6 - i * 0.8 - up * 2, d * (9 + i * 4.4)), 1, ramp, { z: 0, tone: -0.12 + (i & 1) * 0.1 });
  }
  a.limb(...P(-13, 0), 2, ...P(9, 0), 4.6, ramp, { z: 4, tone: 0.16 });
  a.poly([P(-11, 0), P(-20, -5), P(-18, 0), P(-20, 5)], ramp, { z: 2, shade: 0.62 });
  a.ball(...P(13, 0), 4, 3.8, ramp, { z: 7, tone: 0.2 });
  a.limb(...P(16, 0), 1.6, ...P(21, 0), 0.9, R.coral, { z: 8, tone: 0.2 });
  a.emit(38, 38, 40);
  return a.finish();
}
export function moonjelly(f, form = 0) {
  const a = new Art(22, 24), q = Math.sin(f * TAU);
  const ramp = [['#123c4c', '#1f6f7c', '#45b3b0', '#9af2dc', '#f0fff8'], ['#8f5f22', '#dd9d2c', '#fbdb74', '#fff4bf', '#ffffff'], ['#2b1c4c', '#5b3f9c', '#a585e0', '#dcc8ff', '#ffffff']][form];
  for (let i = 0; i < 4; i++) a.chain([[6 + i * 3.4, 10, 1.1], [6 + i * 3.4 + Math.sin(f * TAU - 1 - i) * 1.3, 15, 0.9], [6 + i * 3.4 - Math.sin(f * TAU - 1 - i) * 1.5, 20 - (i % 2) * 2 - q, 0.55]], ramp, { z: -2, tone: -0.06 });
  a.ball(11, 8.4, 7.2 + q * 0.8, 6.6 - q * 0.7, ramp, { z: 0, rz: 6, tone: 0.12, cut: (x, y) => y > 3 });
  for (const [x, y] of [[8, 9], [11, 10], [14, 9]]) a.px(x, y, ramp[1], true);
  a.px(8, 5, '#ffffff', true); a.px(9, 4, '#ffffff', true);
  a.emit(11, 11, 14);
  return a.finish();
}
export function hymn(f) { // what the choir throws
  const a = new Art(16, 16), q = 1 + Math.sin(f * TAU) * 0.12;
  a.ball(8, 8, 5.4 * q, 5.4 * q, ['#66202f', '#a33a40', '#e8604c', '#f79c79', '#ffd0a8'], { rz: 5, tone: 0.08 });
  a.ball(8, 8, 2.6, 2.6, ['#ffd0a8', '#ffffff'], { z: 10, rz: 2, tone: 0.3 });
  a.emit(8, 8, 8);
  return a.finish({ outline: '#33101f' });
}
export function spike(f) { // the ground answers the claw: f rises 0..1
  const a = new Art(26, 44), gy = 41, h = Math.sin(clamp(f, 0, 1) * Math.PI) * 36;
  if (h > 2) for (const [x, k, w, z] of [[8, 0.6, 3.4, 0], [18, 0.72, 3.8, 1], [13, 1, 5, 4]]) {
    a.poly([[x - w, gy], [x - w * 0.5, gy - h * k * 0.6], [x + (x - 13) * 0.16, gy - h * k], [x + w * 0.6, gy - h * k * 0.55], [x + w, gy]], R.slate, { z, shade: (px, y) => (px < x ? 0.78 : 0.4) + (noise(px * 0.4, y * 0.3, 3) - 0.5) * 0.24 });
  }
  a.ball(13, gy, 11, 2.6, R.wet, { z: 12, rz: 2, tone: -0.05, tex: speck(5, 0.4) });
  return a.finish();
}

// ------------------------------------------------------------------ effects

// Fireball that cools into smoke. No outline: it is all light.
export function blast(f, size, cold = false) {
  const n = size, a = { w: n, h: n, rgba: new Uint8ClampedArray(n * n * 4), glow: new Uint8ClampedArray(n * n * 4) };
  const hot = cold ? ['#ffffff', '#dcc8ff', '#a585e0', '#7350b0', '#4a3079', '#2b1c4c'] : ['#ffffff', '#fff4bf', '#fbdb74', '#f79c49', '#dd5545', '#7f2c36', '#3a1d2c'];
  const c = n / 2, R1 = (n / 2 - 2) * (1 - Math.pow(1 - Math.min(1, f * 1.5 + 0.2), 3)), hole = Math.max(0, f - 0.36) * 1.56 * (n / 2);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dx = x + 0.5 - c, dy = y + 0.5 - c, d = Math.hypot(dx, dy), g = Math.atan2(dy, dx);
    const w = noise(Math.cos(g) * 2.4 + 9, Math.sin(g) * 2.4 + 9, 3) * 0.34 + noise(x * 0.16, y * 0.16 + f * 5, 4) * 0.36;
    const edge = R1 * (0.62 + w * 0.72);
    if (d > edge || d < hole * (0.7 + noise(x * 0.2, y * 0.2 - f * 4, 6) * 0.9)) continue;
    const heat = (1 - d / edge) * 0.75 + (1 - f) * 0.72 - 0.24 + (noise(x * 0.2, y * 0.2 - f * 6, 5) - 0.5) * 0.5 + (BAYER[(y & 3) * 4 + (x & 3)] - 0.5) * 0.1;
    const i = clamp(Math.floor((1 - heat) * hot.length), 0, hot.length - 1);
    const o = (y * n + x) * 4, v = parseInt(hot[i].slice(1), 16);
    const px = [v >> 16, (v >> 8) & 255, v & 255, 255];
    a.rgba.set(px, o);
    if (i < hot.length - 2) a.glow.set(px, o);
  }
  return a;
}
// Droplets thrown up where something small gives out.
export function splash(f, ramp = R.brine) {
  const n = 30, a = { w: n, h: n, rgba: new Uint8ClampedArray(n * n * 4), glow: null };
  const put = (x, y, c) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= n || y >= n) return; const v = parseInt(c.slice(1), 16); a.rgba.set([v >> 16, (v >> 8) & 255, v & 255, 255], (y * n + x) * 4); };
  for (let i = 0; i < 16; i++) {
    const g = -Math.PI * (0.08 + 0.84 * hash(i, 1, 90)), sp = 9 + hash(i, 2, 90) * 9, t = f * 1.15;
    const x = 15 + Math.cos(g) * sp * t, y = 21 + Math.sin(g) * sp * t * 1.5 + 17 * t * t;
    const s = f < 0.4 ? 2 : f < 0.75 ? (i % 2) + 1 : 1;
    if (f > 0.9 && i % 2) continue;
    for (let j = 0; j < s; j++) for (let k = 0; k < s; k++) put(x + j, y + k, ramp[clamp(4 - Math.floor(f * 3) + (i % 2), 1, 5)]);
  }
  return a;
}
export function shadow(w) {
  const h = Math.max(3, Math.round(w * 0.36)), a = { w, h, rgba: new Uint8ClampedArray(w * h * 4), glow: null };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const d = Math.hypot((x + 0.5 - w / 2) / (w / 2), (y + 0.5 - h / 2) / (h / 2));
    if (d <= 1) a.rgba.set([4, 8, 14, d > 0.76 ? 70 : 120], (y * w + x) * 4);
  }
  return a;
}
