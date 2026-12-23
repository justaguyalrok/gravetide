import { Art, TAU, lerp, hash, noise } from './pixel.mjs';
import { R } from './palette.mjs';

const EYE = '#b9ffd9', EYE_DIM = '#4fd0a4', HOT = '#ffb27a', HOT_DIM = '#e8604c';

function barnacle(a, x, y, r, z) {
  a.ball(x, y, r, r * 0.92, R.bone, { z, rz: r * 0.9, tone: -0.02 });
  a.px(x, y - 0.4, '#2b2a33');
  if (r > 1.9) a.px(x + 1, y - 0.4, '#2b2a33');
}

// Shambling sailors. variant picks clothes and headgear.
export function drowned({ t = 0, variant = 0, k = 1, elite = false } = {}) {
  const W = Math.round(34 * k + (elite ? 14 : 0)), H = Math.round(36 * k + (elite ? 6 : 0));
  const a = new Art(W, H);
  const ph = t * TAU, gx = Math.round(15 * k), gy = H - 3;
  const bob = -Math.abs(Math.sin(ph)) * 1.1 * k, lurch = Math.sin(ph) * 1.1 * k;
  const cloth = elite ? R.rust : [R.cloth, R.rust, R.slate][variant], skin = variant === 2 ? R.drownedPale : R.drowned;
  const P = (x, y) => [gx + x * k, gy + y * k];

  const leg = (p, side, z) => {
    const f = [gx + (side * 1.5 + Math.cos(p) * 3.1) * k, gy - (0.9 + Math.max(0, Math.sin(p)) * 2) * k];
    a.group(() => {
      a.limb(...P(side * 1.5, -9 + bob / k * 0.4), 2 * k, ...f, 1.45 * k, elite ? R.leather : cloth, { z, tone: -0.12 });
      a.limb(f[0] - 0.4 * k, f[1], 1.2 * k, f[0] + 2.1 * k, f[1] + 0.3 * k, 0.95 * k, elite ? R.leather : skin, { z: z + 0.4, tone: -0.02 });
    });
  };
  leg(ph + Math.PI, -1, -8);
  leg(ph, 1, -6);

  const cx = gx + lurch * 0.35, cy = gy + bob;
  // Far arm
  a.group(() => {
    a.limb(cx + 1 * k, cy - 18 * k, 1.8 * k, cx + 5.6 * k, cy - 14.6 * k + lurch * 0.5, 1.5 * k, cloth, { z: -4, tone: -0.2 });
    a.limb(cx + 5.6 * k, cy - 14.6 * k + lurch * 0.5, 1.4 * k, cx + 10 * k, cy - 15 * k - lurch * 0.7, 1.1 * k, skin, { z: -4, tone: -0.14 });
  });

  // Torso, bent under its own weight
  a.group(() => {
    a.limb(cx - 1.2 * k, cy - 17 * k, 4.5 * k, cx - 0.4 * k, cy - 9.5 * k, 3.9 * k, cloth, {
      z: 0,
      tex: (x, y) => (variant === 0 && !elite && (Math.floor((y - cy) / (1.6 * k)) & 1) === 0 ? 0.2 : 0) + (y > cy - 8.4 * k ? -0.12 : 0),
    });
    a.poly([[cx - 4.6 * k, cy - 10 * k], [cx + 3.8 * k, cy - 10 * k], [cx + 4 * k, cy - 6.4 * k], [cx + 2 * k, cy - 7.4 * k], [cx + 0.6 * k, cy - 5.4 * k], [cx - 1.6 * k, cy - 7 * k], [cx - 3 * k, cy - 5.2 * k], [cx - 5 * k, cy - 6.8 * k]], cloth, { z: 2, shade: (x, y, u) => 0.42 - u * 0.24 });
  });
  if (elite) {
    a.limb(cx - 4 * k, cy - 19.4 * k, 1.5 * k, cx + 3 * k, cy - 19 * k, 1.5 * k, R.gold, { z: 6 });
    for (let i = 0; i < 3; i++) a.px(cx + 1.5 * k, cy - (15 - i * 2.4) * k, '#ffe58a');
  }

  // Head hangs forward
  const hx = Math.round(cx + 3.4 * k), hy = Math.round(cy - 21.6 * k + Math.sin(ph * 2) * 0.4 * k);
  a.ball(hx, hy, 4.1 * k, 4.2 * k, skin, { z: 8, rz: 4 * k, tone: 0.06 });
  a.ball(hx + 1.3 * k, hy + 3 * k, 2.7 * k, 1.8 * k, skin, { z: 8.6, rz: 2 * k, tone: -0.08 });
  a.px(hx + 2 * k, hy + 2.4 * k, '#0b1519'); a.px(hx + 3 * k, hy + 2.4 * k, '#0b1519'); a.px(hx + 1 * k, hy + 2.4 * k, '#0b1519');
  if (k > 1.3) { a.px(hx + 2 * k, hy + 2.4 * k + 1, '#0b1519'); a.px(hx + 1 * k, hy + 2.4 * k + 1, '#0b1519'); }
  // Sockets and the light in them
  a.px(hx + 0.4 * k, hy - 0.4 * k, '#0b1519');
  a.px(hx + 1.5 * k, hy - 0.4 * k, elite ? HOT : EYE, true);
  a.px(hx + 3.4 * k, hy - 0.4 * k, elite ? HOT_DIM : EYE_DIM, true);
  if (k > 1.3) { a.px(hx + 1.5 * k + 1, hy - 0.4 * k, HOT, true); a.px(hx + 1.5 * k, hy - 0.4 * k - 1, HOT_DIM, true); }

  // Weed for hair, or a hat
  if (elite) {
    a.poly([[hx - 8 * k, hy - 1.6 * k], [hx - 4.4 * k, hy - 6.8 * k], [hx + 1 * k, hy - 4.6 * k], [hx + 5 * k, hy - 7 * k], [hx + 7.4 * k, hy - 2 * k], [hx, hy - 3 * k]], R.cloth, { z: 14, shade: (x, y, u, v) => 0.5 - v * 0.3 });
    a.line(hx - 7 * k, hy - 2 * k, hx + 6.6 * k, hy - 2.4 * k, R.gold, { z: 20, tone: 0.62 });
  } else if (variant === 1) {
    a.poly([[hx - 5 * k, hy - 1.4 * k], [hx - 3.6 * k, hy - 5.4 * k], [hx + 2.6 * k, hy - 5.6 * k], [hx + 4.6 * k, hy - 2 * k]], R.coral, { z: 14, shade: (x, y, u, v) => 0.42 - v * 0.2 - u * 0.1 });
    a.limb(hx - 4.6 * k, hy - 1.6 * k, 1.1 * k, hx - 7.4 * k, hy + 1.4 * k + lurch * 0.4, 0.8 * k, R.coral, { z: 13, tone: -0.2 });
  } else {
    a.ball(hx - 1 * k, hy - 2.4 * k, 4.2 * k, 2.8 * k, R.kelp, { z: 9.5, rz: 3 * k, tone: 0.02, cut: (x, y) => y > 1.3 * k && x > -1.5 * k });
    for (const [dx, len, d] of [[-4, 7, 0], [-2.6, 9, 1], [0.6, 2.6, 2]]) {
      a.chain([[hx + dx * k, hy - 1.5 * k, 1 * k], [hx + (dx - 0.9) * k - lurch * 0.25, hy + len * 0.5 * k, 0.9 * k], [hx + (dx - 1) * k - lurch * 0.55, hy + (len - d * 0.4) * k, 0.62 * k]], R.kelp, { z: 13, tone: 0.03 * d });
    }
  }

  // Near arm reaches out
  const ex = cx + 5.4 * k, ey = cy - 12.6 * k - lurch * 0.4, wx = cx + 11 * k, wy = cy - 13.4 * k + lurch * 0.8;
  a.group(() => {
    a.limb(cx - 0.6 * k, cy - 17 * k, 2.1 * k, ex, ey, 1.8 * k, cloth, { z: 10, tone: 0.05 });
    a.limb(ex, ey, 1.55 * k, wx, wy, 1.25 * k, skin, { z: 10.5, tone: 0.06 });
  });
  a.px(wx + 1.4 * k, wy - 0.8 * k, skin[4]); a.px(wx + 1.8 * k, wy + 0.8 * k, skin[3]);
  if (elite) { // cutlass
    a.chain([[wx + 0.6 * k, wy + 1.4 * k, 1], [wx + 3.4 * k, wy - 6 * k, 1.5], [wx + 3 * k, wy - 11.5 * k, 1.1], [wx + 1.4 * k, wy - 14.5 * k, 0.6]], R.steel, { z: 9, tone: 0.2 });
    a.ball(wx + 0.8 * k, wy + 0.6 * k, 2 * k, 1.5 * k, R.gold, { z: 14 });
  }
  return a.finish();
}

// Small, quick, and never alone.
export function skitter({ t = 0, gold = false, k = 1 } = {}) {
  const a = new Art(Math.round(26 * k), Math.round((gold ? 26 : 19) * k));
  const gx = a.w / 2, gy = a.h - 3, ph = t * TAU;
  const bob = Math.sin(ph * 2) * 0.5;
  const shell = gold ? R.gold : R.shell, legs = gold ? R.brass : R.shell;
  for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
    const p = ph + i * 2.1 + (side > 0 ? Math.PI : 0);
    const lift = Math.max(0, Math.sin(p)) * 2, reach = Math.cos(p) * 1.3;
    const kx = gx + side * (5.5 + i * 1.4) * k, ky = gy - (6.6 - i * 0.4 + lift * 0.4) * k;
    a.chain([[gx + side * 3 * k, gy - 4 * k + bob, 0.9 * k], [kx, ky, 0.85 * k], [gx + side * (7.4 + i * 1.7) * k + reach, gy - lift, 0.62 * k]], legs, { z: -3 - i, tone: -0.06 - i * 0.05 });
  }
  a.ball(gx, gy - 5.6 * k + bob, 6.6 * k, 4.4 * k, shell, { z: 2, rz: 5 * k, tex: (x, y) => (Math.abs(((x - gx) / k + 20) % 4 - 2) < 0.6 && y > gy - 7 * k ? -0.14 : 0) });
  a.ball(gx, gy - 3.2 * k + bob, 5.4 * k, 2 * k, shell, { z: 1, rz: 3 * k, tone: -0.22 });
  for (const side of [-1, 1]) {
    const cxx = gx + side * 5.6 * k, cyy = gy - 2.6 * k + bob - Math.max(0, Math.sin(ph + side)) * 1.2;
    a.ball(cxx, cyy, 2.4 * k, 1.8 * k, shell, { z: 6, rz: 2 * k, tone: 0.08 });
    a.px(cxx + side * 1.6 * k, cyy - 0.4, '#1f1526');
    const sx = gx + side * 2 * k;
    a.line(sx, gy - 8.6 * k + bob, sx, gy - 10.4 * k + bob, legs, { z: 8, tone: 0.5 });
    a.px(sx, gy - 11 * k + bob, gold ? '#fffbd9' : HOT, true);
  }
  if (gold) {
    a.ball(gx, gy - 13 * k + bob, 4.8 * k, 4.8 * k, R.pearl, { z: 8, rz: 4.8 * k, tone: 0.08 }).emit(gx, gy - 13 * k + bob, 4.8 * k);
    a.px(gx - 1.6 * k, gy - 14.8 * k + bob, '#ffffff', true); a.px(gx - 0.6 * k, gy - 14.8 * k + bob, '#dcc8ff', true);
  }
  return a.finish();
}

// What the wreck left behind, grown over.
export function brute({ t = 0, k = 1, elite = false } = {}) {
  const W = Math.round((elite ? 62 : 58) * k), H = Math.round((elite ? 66 : 55) * k);
  const a = new Art(W, H);
  const ph = t * TAU, gx = Math.round((elite ? 31 : 26) * k), gy = H - 3;
  const bob = -Math.abs(Math.sin(ph)) * 1.8 * k, sw = Math.sin(ph) * 1.8 * k;
  const skin = elite ? R.drowned : R.drownedPale;
  const cx = gx + sw * 0.3, cy = gy + bob;

  const leg = (p, side, z) => {
    const fx = gx + (side * 6.4 + Math.cos(p) * 3.6) * k, fy = gy - (2.2 + Math.max(0, Math.sin(p)) * 3) * k;
    a.group(() => {
      a.limb(gx + side * 6 * k, gy - 14 * k + bob * 0.5, 5.4 * k, fx, fy - 1.5 * k, 4 * k, skin, { z, tone: -0.12 });
      a.limb(fx - 1.4 * k, fy, 2.5 * k, fx + 3.4 * k, fy + 0.2 * k, 2.2 * k, skin, { z: z + 1, tone: -0.04 });
    });
  };
  leg(ph + Math.PI, -1, -14);
  leg(ph, 1, -10);

  if (elite) { // the stump of a mast still rides on its back
    a.poly([[cx - 27 * k, cy - 50 * k], [cx - 3 * k, cy - 54 * k], [cx - 5 * k, cy - 34 * k], [cx - 9 * k, cy - 39 * k], [cx - 13 * k, cy - 29 * k], [cx - 17 * k, cy - 38 * k], [cx - 22 * k, cy - 30 * k], [cx - 25 * k, cy - 40 * k]], R.bone, { z: -8, shade: (x, y, u, v) => 0.56 - v * 0.26 + Math.sin(x * 0.7 / k + v * 2) * 0.09 });
    a.limb(cx - 9 * k, cy - 34 * k, 2.8 * k, cx - 15 * k, cy - 59 * k, 2.1 * k, R.wood, { z: -5, tex: (x, y) => (noise(x * 0.9, y * 0.2, 3) - 0.5) * 0.3 });
    a.limb(cx - 29 * k, cy - 50 * k, 1.5 * k, cx - 1 * k, cy - 55 * k, 1.5 * k, R.wood, { z: -3, tone: 0.06 });
  }
  // Far arm
  a.group(() => {
    a.limb(cx + 8 * k, cy - 32 * k, 5 * k, cx + 17 * k, cy - 21 * k - sw, 4.4 * k, skin, { z: -4, tone: -0.2 });
    a.limb(cx + 17 * k, cy - 21 * k - sw, 4.4 * k, cx + 20 * k, cy - 9 * k - sw, 4.6 * k, skin, { z: -3, tone: -0.16 });
  });
  // Bulk
  a.group(() => {
    a.ball(cx - 2 * k, cy - 28 * k, 15.5 * k, 13 * k, skin, { z: 0, rz: 13 * k, tone: -0.05, tex: (x, y) => (noise(x / k * 0.35, y / k * 0.35, 1) - 0.5) * 0.16 });
    a.ball(cx + 1 * k, cy - 18.5 * k, 12.5 * k, 9 * k, skin, { z: -1, rz: 12 * k, tone: -0.1 });
  });
  // Net and rope across the chest
  a.chain([[cx - 14 * k, cy - 24 * k, 1.1 * k], [cx - 3 * k, cy - 16 * k, 1.2 * k], [cx + 9 * k, cy - 19 * k, 1.1 * k]], R.wood, { z: 15 * k, tone: 0.12, tex: (x) => (x & 1 ? 0.12 : -0.08) });
  // Hanging weed
  for (let i = 0; i < 6; i++) {
    const x = cx + (-13 + i * 3) * k, y = cy - (36 - Math.abs(i - 2) * 2) * k, l = (7 + hash(i, 4) * 9) * k;
    a.chain([[x, y, 1.6 * k], [x - 0.8 * k - sw * 0.2, y + l * 0.5, 1.3 * k], [x - 1.4 * k - sw * 0.5, y + l, 0.7 * k]], R.kelp, { z: 14 * k, tone: 0.04 * (i % 3) });
  }
  // Head sunk between the shoulders
  const hx = Math.round(cx + 12 * k), hy = Math.round(cy - 32 * k);
  a.ball(hx, hy, 6 * k, 5.6 * k, skin, { z: 14 * k, rz: 5 * k, tone: 0.06 });
  a.ball(hx + 1.6 * k, hy + 4.4 * k, 5 * k, 2.9 * k, skin, { z: 14.5 * k, rz: 3 * k, tone: -0.06 });
  for (let i = -1; i < 5; i++) a.px(hx + (i * 1.1 + 0.6) * k, hy + 2.6 * k, i & 1 ? '#0b1519' : '#e0d2ac');
  a.px(hx + 1.2 * k, hy - 1 * k, '#0b1519'); a.px(hx + 2.2 * k, hy - 1 * k, HOT, true); a.px(hx + 2.2 * k + 1, hy - 1 * k, HOT, true); a.px(hx + 5 * k, hy - 1 * k, HOT_DIM, true);
  for (const [x, y, r] of [[-12, -33, 2.8], [-7.4, -38.4, 2.4], [-15, -27, 2.2], [-2, -40, 2.9], [-8, -31.6, 1.8], [-10, -14, 1.9], [3.4, -37.4, 1.9], [-13, -20.6, 1.7]]) barnacle(a, cx + x * k, cy + y * k, r * k, 16 * k);
  // Near arm, all fist
  const ex = cx + 7 * k, ey = cy - 17 * k + sw * 0.6, fx = cx + 14 * k, fy = cy - 7.4 * k + sw * 1.4;
  a.group(() => {
    a.limb(cx - 1 * k, cy - 30 * k, 6.6 * k, ex, ey, 5 * k, skin, { z: 17 * k, tone: 0.05 });
    a.limb(ex, ey, 5 * k, fx, fy, 5.6 * k, skin, { z: 18 * k, tone: 0.03 });
  });
  for (let i = 0; i < 3; i++) a.line(fx + (0.4 + i * 1.9) * k, fy + 1.4 * k, fx + (0.7 + i * 1.8) * k, fy + 4 * k, [skin[1]], { z: 60 * k });
  barnacle(a, cx + 1.6 * k, cy - 28 * k, 2.6 * k, 26 * k);
  barnacle(a, ex + 0.6 * k, ey - 1.6 * k, 1.8 * k, 26 * k);
  return a.finish();
}

// Sings from a distance. White surplice, tattered cassock, nothing under the hem.
export function chorister({ t = 0, mode = 'hover', k = 1, elite = false } = {}) {
  const W = Math.round(38 * k), H = Math.round((elite ? 56 : 46) * k);
  const a = new Art(W, H);
  const ph = t * TAU, gx = Math.round(17 * k), gy = H - Math.round(4 * k);
  const sing = mode === 'sing' ? Math.sin(t * Math.PI) : 0;
  const bob = Math.sin(ph) * 1.4 * k - sing * 2 * k;
  const cy = gy - 4 * k + bob, cx = gx - sing * 1.2 * k;
  const cassock = elite ? R.violet : R.coral;
  // Hem unravels into the air
  for (let i = 0; i < 5; i++) {
    const x = cx + (-5.4 + i * 2.6) * k, w = Math.sin(ph - i * 0.9) * 1.6 * k;
    a.chain([[x, cy - 10 * k, 2.2 * k], [x - 0.6 * k + w * 0.4, cy - 4 * k, 1.7 * k], [x - 2.2 * k + w, cy + (1.4 - (i % 2) * 2.4) * k, 0.6 * k]], cassock, { z: -2 + (i % 2), tone: -0.16 - (i % 2) * 0.06 });
  }
  a.body(cy - 22 * k, cy - 7 * k, (v) => [cx - lerp(4.4, 6.8, v) * k, cx + lerp(4.2, 6, v) * k], cassock, { z: 0, rz: 5 * k, tone: -0.14 });
  // Surplice
  a.body(cy - 24 * k, cy - 11 * k, (v, y) => {
    const n = Math.sin(y * 0.1 + 2) * 0.4;
    return [cx - lerp(4.4, 8.2, v) * k + n, cx + lerp(4.4, 7.4, v) * k];
  }, elite ? R.gold : R.bone, {
    z: 3, rz: 5 * k, tone: elite ? -0.14 : -0.06,
    tex: (x, y, u, v) => (v > 0.3 && Math.floor(((x - cx) / k + 20) % 4) === 0 ? -0.15 : 0) + (v > 0.86 && ((x + 40) % 3 | 0) === 0 ? -0.4 : 0),
  });
  // Head
  const hx = Math.round(cx + (1.6 - sing * 1.6) * k), hy = Math.round(cy - 28.4 * k - sing * 0.6 * k);
  if (elite) { // mitre with candles
    a.poly([[hx - 5 * k, hy - 2 * k], [hx - 5.6 * k, hy - 9 * k], [hx - 0.4 * k, hy - 16.6 * k], [hx + 5 * k, hy - 9 * k], [hx + 4.6 * k, hy - 2 * k]], R.gold, { z: 9, shade: (x, y, u, v) => 0.7 - u * 0.4 - (Math.abs(u - 0.5) < 0.09 || Math.abs(v - 0.62) < 0.07 ? 0.34 : 0) });
    for (const [x, y] of [[-7.4, -7], [6.8, -7]]) {
      a.limb(hx + x * k, hy + y * k, 1 * k, hx + x * k, hy + (y + 5) * k, 1 * k, R.bone, { z: 11, tone: 0.1 });
      a.px(hx + x * k, hy + (y - 2) * k, '#fff4bf', true); a.px(hx + x * k, hy + (y - 3) * k, '#fbdb74', true); a.px(hx + x * k, hy + (y - 4 - Math.round((Math.sin(ph * 2 + x) + 1) / 2)) * k, '#e6a934', true);
    }
  }
  a.ball(hx, hy, 4.6 * k, 5 * k, R.drownedPale, { z: 7, rz: 4 * k, tone: 0.1 });
  if (!elite) {
    a.ball(hx - 1 * k, hy - 2.4 * k, 4.8 * k, 3.4 * k, R.ink, { z: 8.4, rz: 3 * k, tone: 0.24, cut: (x, y) => y > 0.6 * k && x > -2.6 * k });
    a.limb(hx - 4 * k, hy - 1.4 * k, 1.5 * k, hx - 4.6 * k, hy + 4.6 * k, 0.9 * k, R.ink, { z: 9, tone: 0.2 });
  }
  // Hollow eyes, and the note itself
  const block = (x, y, w, h, c, glow) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) a.px(hx + Math.round(x * k) + i, hy + Math.round(y * k) + j, c, glow); };
  const e = k > 1.3 ? 3 : 2;
  block(-0.6, -1.4, e, e + (k > 1.3 ? 1 : 0), '#0b1016');
  block(2.6, -1.4, e - (k > 1.3 ? 0 : 1), e + (k > 1.3 ? 1 : 0), '#0b1016');
  const open = Math.round((1.4 + sing * 2.2) * k);
  block(0.6, 2, e, open + 1, '#66202f');
  block(0.6, 2.4, e, open, HOT, true);
  // Sleeves and candle
  const lift = sing * 5 * k;
  a.limb(cx - 1 * k, cy - 21 * k, 2.6 * k, cx + 6.4 * k, cy - 15.4 * k - lift, 3.3 * k, elite ? R.gold : R.bone, { z: 11, tone: elite ? -0.06 : 0.02 });
  a.ball(cx + 8.6 * k, cy - 16.6 * k - lift, 1.7 * k, 1.6 * k, R.drownedPale, { z: 13, tone: 0.16 });
  a.limb(cx + 9.4 * k, cy - 17 * k - lift, 0.95 * k, cx + 9.4 * k, cy - 21 * k - lift, 0.95 * k, R.bone, { z: 12, tone: 0.18 });
  const fx = cx + 9.4 * k, fy = cy - 23.2 * k - lift;
  a.px(fx, fy, '#ffffff', true); a.px(fx, fy - 1, '#fbdb74', true); a.px(fx + (Math.sin(ph * 2) > 0 ? 1 : 0) - 0.5, fy - 2, '#e6a934', true);
  return a.finish();
}

// Winds up, then crosses the sand faster than you can.
export function eel({ t = 0, mode = 'swim', k = 1, elite = false } = {}) {
  const W = Math.round(70 * k), H = Math.round(34 * k);
  const a = new Art(W, H);
  const ph = t * TAU, gy = H - 4 * k;
  const ramp = elite ? R.coral : R.eelskin, fin = elite ? R.gold : R.brine;
  const pts = [];
  const N = 16;
  for (let i = 0; i <= N; i++) {
    const s = i / N; // 0 tail, 1 head
    const amp = mode === 'lunge' ? 0.8 : mode === 'coil' ? 5 : 3.4;
    const squeeze = mode === 'coil' ? 0.66 : mode === 'lunge' ? 1 : 0.92;
    const wob = Math.sin(ph - s * (mode === 'coil' ? 9 : 6.4)) * amp * (1 - s * 0.55);
    const x = W / 2 + ((s - 0.5) * 48 * squeeze - (mode === 'coil' ? 7 : 5)) * k;
    const lift = mode === 'coil' ? Math.pow(s, 4) * 8 : mode === 'lunge' ? 4 : Math.pow(s, 3) * 4;
    pts.push([x, gy - (4.8 + lift + wob) * k, lerp(0.9, 4.9, Math.pow(s, 0.6)) * k]);
  }
  // Fin along the spine
  const ridge = [], base = [];
  for (let i = 1; i < N; i++) {
    const [x, y, r] = pts[i];
    ridge.push([x - 2 * k, y - r - (i % 2 ? 4.6 : 1.8) * k * Math.sin((i / N) * Math.PI)]);
    base.push([x, y]);
  }
  a.poly([...ridge, ...base.reverse()], fin, { z: -3, shade: (x, y) => (x % 3 === 0 ? 0.3 : 0.56) });
  a.chain(pts, ramp, { z: 0, tone: 0.02, tex: (x, y) => ((x + Math.floor(y * 0.5)) % 7 < 1 ? -0.13 : 0) });
  const [hx, hy] = pts[N];
  const gape = mode === 'lunge' ? 5 : mode === 'coil' ? 3.4 : 1.8 + Math.sin(ph) * 0.5;
  a.poly([[hx + 1 * k, hy - 1 * k], [hx + 12 * k, hy - gape * 0.6 * k], [hx + 12 * k, hy + (1.4 + gape) * k], [hx + 1 * k, hy + 3 * k]], R.coral, { z: 2, shade: 0.2 });
  a.limb(hx + 1 * k, hy + 2 * k, 2.6 * k, hx + 11 * k, hy + (1.8 + gape) * k, 1.1 * k, ramp, { z: 5, tone: -0.06 });
  a.group(() => {
    a.ball(hx + 1 * k, hy - 0.6 * k, 5.6 * k, 4.8 * k, ramp, { z: 6, rz: 5 * k, tone: 0.06 });
    a.limb(hx + 2.4 * k, hy - 2.4 * k, 3 * k, hx + 12.4 * k, hy - (0.8 + gape * 0.5) * k, 1.5 * k, ramp, { z: 7, tone: 0.08 });
  });
  for (let i = 0; i < 5; i++) {
    a.px(hx + (5.4 + i * 1.6) * k, hy + (1 - gape * 0.4 - i * 0.12 + (i % 2 ? 0 : 0.6)) * k, '#fbf3d6');
    if (gape > 2) a.px(hx + (5.8 + i * 1.4) * k, hy + (gape * 0.6 + 0.2 + i * 0.25) * k, '#e0d2ac');
  }
  for (const [x, y, c] of [[3.6, -3.4, mode === 'coil' ? '#ffffff' : '#ffd0a8'], [4.6, -3.4, HOT_DIM], [3.6, -4.2, HOT_DIM]]) a.px(hx + x * k, hy + y * k, c, true);
  return a.finish();
}

// A lit bell with somebody inside it.
export function jelly({ t = 0, k = 1 } = {}) {
  const a = new Art(Math.round(30 * k), Math.round(38 * k));
  const ph = t * TAU, gx = a.w / 2, sq = Math.sin(ph);
  const cy = 13 * k - sq * 1.2 * k, rx = (9.6 + sq * 1.3) * k, ry = (9.4 - sq * 1.1) * k;
  for (let i = 0; i < 6; i++) {
    const x = gx + (-7 + i * 2.8) * k, lag = Math.sin(ph - 1.2 - i * 0.5);
    const len = (13 + hash(i, 9) * 8 - sq * 2) * k;
    a.chain([[x * 0.94 + gx * 0.06, cy + 2 * k, 1.5 * k], [x + lag * 1.4 * k, cy + len * 0.5, 1.1 * k], [x - lag * 1.8 * k, cy + len, 0.55 * k]], i % 2 ? R.brine : R.violet, { z: -4 + (i % 2) * 2, tone: i % 2 ? -0.16 : 0 });
  }
  a.ball(gx, cy, rx, ry, R.violet, { z: 0, rz: 8 * k, tone: 0.1, cut: (x, y) => y > 3.6 * k + Math.sin(x * 0.9 / k) * 0.9 * k });
  // The passenger
  const sx = Math.round(gx - 3 * k), sy = Math.round(cy - 4 * k);
  a.map(sx, sy, [
    '.bbbbb.',
    'bBBBBBb',
    'b##B##b',
    'b##B##b',
    '.BB#BB.',
    '..b#b..',
  ], { b: '#83e6b8', B: '#dcffe0', '#': '#160f2a' }, 'bB');
  for (const [x, y] of [[-4.6, -6.2], [-5.4, -5], [-3.4, -7]]) a.px(gx + x * k, cy + y * k, '#f4ecff', true);
  a.emit(gx, cy + 2 * k, 12 * k);
  return a.finish();
}
