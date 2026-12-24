// The dead of the Winter Hulks. Same manners as foes.mjs: they face right, stand on H - 3, and
// take t from 0 to 1 once round a cycle.
import { Art, TAU, lerp, clamp, hash, noise } from './pixel.mjs';
import { R } from './palette.mjs';

const EYE = '#dcfbff', EYE_DIM = '#5fc0e2', HOT = '#ffb27a', HOT_DIM = '#e8604c', PIT = '#0b1119', TEETH = '#e0d2ac';
const { sin, cos, abs, max, min, floor, round, PI } = Math;

const speck = (seed, amt, f = 0.5) => (x, y) => (noise(x * f, y * f, seed) - 0.5) * amt;
const shaggy = (seed, amt = 0.4) => (x, y) => (noise(x * 0.9, y * 0.34, seed) - 0.5) * amt;

function icicle(a, x, y, len, z = 40) { a.poly([[x - 0.8, y], [x + 0.9, y], [x + 0.1, y + len]], R.ice, { z, shade: (px, py, u, v) => 0.95 - v * 0.3 }); }
// A ragged fringe along the bottom of something.
function fringe(a, x0, x1, y, len, n, ramp, z, seed, sway = 0) {
  for (let i = 0; i < n; i++) { const x = lerp(x0, x1, (i + 0.5) / n), l = len * (0.6 + hash(i, seed, 1) * 0.7); a.limb(x, y, 1.05, x + sway, y + l, 0.5, ramp, { z, tone: (i % 2) * 0.1 - 0.06 }); }
}

// Sailors who stayed the winter. 0 is in furs, 1 has kept the ship's coat, 2 has only a sail about the shoulders.
export function winterer({ t = 0, variant = 0, k = 1 } = {}) {
  const a = new Art(round(34 * k), round(37 * k)), gx = round(15 * k), gy = a.h - 3, ph = t * TAU;
  const bob = -abs(sin(ph)) * 0.9 * k, sway = sin(ph) * 1.2 * k, stiff = 2.5; // they do not bend
  const coat = [R.fur, R.navy, R.canvas][variant], legs = [R.leather, R.slate, R.fur][variant], face = [R.frost, R.drownedPale, R.frost][variant];
  const cx = gx + sway * 0.3, cy = gy + bob;
  const leg = (p, side, z) => { const fx = gx + (side * 2 + cos(p) * stiff) * k, fy = gy - (0.9 + max(0, sin(p)) * 1.6) * k; a.group(() => { a.limb(cx + side * 2 * k, cy - 8 * k, 2.3 * k, fx, fy, 1.8 * k, legs, { z, tone: -0.12 }); a.limb(fx, fy + 0.2, 1.5 * k, fx + 2.3 * k, fy + 0.3 * k, 1.2 * k, R.leather, { z: z + 0.5, tone: 0.05 }); }); };
  leg(ph + PI, -1, -8); leg(ph, 1, -6);

  if (variant === 2) { // wrapped up, and holding it shut
    a.group(() => a.body(cy - 22 * k, cy - 5 * k, (v) => [cx - lerp(4.6, 8, v) * k, cx + lerp(4.4, 6.4, v) * k], coat, { z: 0, rz: 6 * k, tex: (x, y, u) => sin((x - cx) * 0.9 + y * 0.22) * 0.13 + (u < 0.12 ? -0.1 : 0) }));
    fringe(a, cx - 8 * k, cx + 6 * k, cy - 5.6 * k, 3.4 * k, 6, coat, 1, 4, -sway * 0.2);
    a.poly([[cx - 1 * k, cy - 20 * k], [cx + 4.6 * k, cy - 18 * k], [cx + 3 * k, cy - 8 * k], [cx + 0.6 * k, cy - 7 * k]], coat, { z: 9, shade: (x, y, u, v) => 0.36 - v * 0.1 });
    a.ball(cx + 4.4 * k, cy - 14 * k, 1.8 * k, 1.7 * k, face, { z: 12, tone: 0.06 });
    a.line(cx - 7 * k, cy - 9 * k, cx + 5 * k, cy - 10 * k, R.leather, { z: 10, tone: 0.7 });
  } else {
    a.group(() => { a.limb(cx + 1 * k, cy - 18 * k, 2.2 * k, cx + 6.4 * k, cy - 15 * k + sway * 0.4, 1.9 * k, coat, { z: -4, tone: -0.2 }); a.limb(cx + 6.4 * k, cy - 15 * k + sway * 0.4, 1.8 * k, cx + 10.4 * k, cy - 15.6 * k, 1.5 * k, variant ? coat : R.leather, { z: -4, tone: -0.12 }); });
    a.group(() => a.body(cy - 21 * k, cy - 6 * k, (v) => [cx - lerp(4.8, 6.6, v) * k, cx + lerp(4.4, 5.8, v) * k], coat, { z: 0, rz: 6 * k, tex: variant ? (x, y, u) => (abs(u - 0.62) < 0.05 ? -0.2 : 0) : shaggy(3) }));
    if (variant === 0) { fringe(a, cx - 6.6 * k, cx + 5.8 * k, cy - 6.4 * k, 3 * k, 7, R.bear, 3, 7, -sway * 0.2); a.line(cx - 6 * k, cy - 12 * k, cx + 5 * k, cy - 12 * k, R.leather, { z: 9, tone: 0.3 }); }
    else for (let i = 0; i < 3; i++) { a.px(cx + 1.4 * k, cy - (17 - i * 3) * k, '#ecce73'); a.px(cx + 3.6 * k, cy - (17 - i * 3) * k, '#8b5e28'); }
    a.group(() => { a.limb(cx - 1.6 * k, cy - 18.4 * k, 2.6 * k, cx + 5 * k, cy - 13.6 * k - sway * 0.4, 2.2 * k, coat, { z: 12, tone: 0.08, tex: variant ? null : shaggy(9, 0.3) }); a.limb(cx + 5 * k, cy - 13.6 * k - sway * 0.4, 2.1 * k, cx + 10.6 * k, cy - 13.4 * k - sway * 0.7, 1.7 * k, coat, { z: 12, tone: 0.04 }); });
    a.ball(cx + 11.6 * k, cy - 13.3 * k - sway * 0.7, 1.8 * k, 1.6 * k, variant ? face : R.leather, { z: 13, tone: 0.1 });
    icicle(a, cx + 6 * k, cy - 12 * k - sway * 0.4, 4 * k); icicle(a, cx + 8.4 * k, cy - 12 * k - sway * 0.6, 3 * k);
  }

  const hx = round(cx + 2.4 * k), hy = round(cy - 24 * k + sin(ph * 2) * 0.3 * k);
  if (variant === 0) { // hood with a ruff, and something pale far inside
    a.group(() => a.ball(hx - 1.2 * k, hy - 0.4 * k, 5.6 * k, 5.6 * k, R.fur, { z: 8, rz: 5 * k, tone: 0.04, tex: shaggy(5, 0.3) }));
    a.ball(hx + 1.8 * k, hy + 0.4 * k, 4.6 * k, 4.9 * k, R.bear, { z: 12, rz: 2, tone: 0.06, tex: speck(6, 0.5, 0.9) });
    a.ball(hx + 2.4 * k, hy + 0.6 * k, 3 * k, 3.5 * k, face, { z: 16, rz: 1.5, tone: -0.1 });
  } else if (variant === 1) {
    a.ball(hx, hy, 4.2 * k, 4.3 * k, face, { z: 8, rz: 4 * k, tone: 0.06 });
    a.ball(hx - 0.4 * k, hy - 2.6 * k, 4.6 * k, 3.2 * k, R.coral, { z: 10, rz: 3 * k, tone: 0.02, cut: (x, y) => y > 1.6 * k });
    a.line(hx - 4.4 * k, hy - 1.2 * k, hx + 4 * k, hy - 1.4 * k, R.coral, { z: 14, tone: 0.72 }); a.ball(hx - 1.4 * k, hy - 6 * k, 1.5 * k, 1.4 * k, R.snow, { z: 15 });
    a.chain([[hx - 4 * k, hy + 3.6 * k, 1.7 * k], [hx + 0.4 * k, hy + 4.8 * k, 1.9 * k], [hx + 3.6 * k, hy + 3.8 * k, 1.5 * k]], R.canvas, { z: 13, tone: 0.06 });
  } else {
    a.ball(hx, hy, 4.2 * k, 4.4 * k, face, { z: 8, rz: 4 * k, tone: 0.08 });
    for (const [dx, dy, l] of [[-3.6, -3, 7], [-2.2, -4, 6], [-4.4, -1.4, 5], [0, -4.4, 2]]) a.limb(hx + dx * k, hy + dy * k, 1.3 * k, hx + (dx - 1.2) * k - sway * 0.3, hy + (dy + l) * k, 0.6 * k, R.snow, { z: 11, tone: -0.02 });
  }
  a.px(hx + 1 * k, hy - 0.4 * k, PIT); a.px(hx + 1 * k, hy + 0.6 * k, PIT); a.px(hx + 3 * k, hy + 0.6 * k, PIT);
  a.px(hx + 2 * k, hy - 0.4 * k, EYE, true); a.px(hx + 4 * k, hy - 0.4 * k, EYE_DIM, true);
  // A beard of ice
  if (variant !== 1) { for (const [dx, l] of [[0.4, 3], [1.8, 5], [3.2, 4]]) icicle(a, hx + dx * k, hy + 2.6 * k, l * k, 30); } else { icicle(a, hx + 1.4 * k, hy + 2 * k, 2.4 * k, 30); icicle(a, hx + 3 * k, hy + 2 * k, 2 * k, 30); }
  return a.finish();
}

// A dried ray, cut and stretched by some sailor into the likeness of a devil. It took the hint.
export function haniver({ t = 0 } = {}) {
  const a = new Art(32, 25), gx = 16, gy = a.h - 3, ph = t * TAU, bob = sin(ph * 2) * 0.8, cy = gy - 8 + bob;
  a.chain([[gx - 3, cy + 1, 1.5], [gx - 8, cy - 2 + sin(ph) * 1.4, 1.1], [gx - 12, cy - 7 + sin(ph) * 2.4, 0.8], [gx - 11, cy - 12 + sin(ph + 1) * 2, 0.55]], R.leather, { z: -6, tone: 0.08 });
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { // walks on the tips of its fins
    const p = ph + i * PI + (s > 0 ? PI : 0), up = max(0, sin(p)) * 2.4, fx = gx + s * (6 + i * 4.4) + cos(p) * 1.6;
    a.poly([[gx + s * 2, cy - 3 + i], [gx + s * (6 + i * 3), cy - 5 + i * 3 + sin(p)], [fx + s, gy - up], [fx - s * 0.6, gy - up], [gx + s * (3 + i), cy + 4]], R.fur, { z: -2 - i, shade: (x, y, u, v) => 0.62 - i * 0.18 - v * 0.2 + (floor(x * 0.9) % 3 === 0 ? -0.12 : 0) });
  }
  a.poly([[gx - 6.4, cy + 1], [gx - 2.6, cy - 7], [gx + 0.4, cy - 9.4], [gx + 4, cy - 7], [gx + 6.8, cy + 1], [gx + 3, cy + 6], [gx - 2.6, cy + 6]], R.fur, { z: 4, bulge: 4, shade: (x, y, u, v) => 0.8 - u * 0.2 - v * 0.28 + (noise(x * 0.6, y * 0.6, 4) - 0.5) * 0.3 });
  for (const s of [-1, 1]) a.limb(gx + 0.4 + s * 2.4, cy - 7.4, 1, gx + 0.4 + s * 4.4, cy - 11.6, 0.5, R.bone, { z: 8, tone: 0.05 }); // horns, by courtesy of the scissors
  for (const s of [-1, 1]) { const x = gx + 1 + s * 2; a.px(x, cy - 4, PIT); a.px(x, cy - 3, PIT); a.px(x + (s > 0 ? 1 : -1), cy - 4, PIT); a.px(x, cy - 4, s > 0 ? EYE : EYE, true); }
  for (let i = -2; i <= 3; i++) { a.px(gx + 0.6 + i, cy + 1 + (abs(i - 0.5) > 2 ? -1 : 0), i & 1 ? PIT : TEETH); a.px(gx + 0.6 + i, cy + 2 + (abs(i - 0.5) > 2 ? -1 : 0), PIT); }
  a.line(gx + 1, cy + 4, gx + 1, cy + 6, R.leather, { z: 20, tone: 0.2 });
  return a.finish();
}

// Boiled blubber down for eleven years, and has not let the fire go out.
export function trypot({ t = 0 } = {}) {
  const a = new Art(62, 68), gx = 31, gy = a.h - 3, ph = t * TAU, bob = -abs(sin(ph)) * 1.6, sw = sin(ph) * 1.6, cx = gx + sw * 0.3, cy = gy + bob;
  const leg = (p, side, z) => { const fx = gx + side * 6 + cos(p) * 3.4, fy = gy - 2.2 - max(0, sin(p)) * 2.8; a.group(() => { a.limb(gx + side * 5.4, gy - 14 + bob * 0.5, 5.2, fx, fy - 1.4, 4, R.navy, { z, tone: -0.1 }); a.limb(fx - 1.4, fy, 2.6, fx + 3.4, fy + 0.2, 2.2, R.leather, { z: z + 1, tone: 0.02 }); }); };
  leg(ph + PI, -1, -14); leg(ph, 1, -10);
  a.group(() => { a.limb(cx + 7, cy - 30, 4.6, cx + 16, cy - 19 - sw, 4.2, R.navy, { z: -4, tone: -0.16 }); a.limb(cx + 16, cy - 19 - sw, 4, cx + 19, cy - 9 - sw, 4.2, R.frost, { z: -3, tone: -0.14 }); });
  a.group(() => { a.ball(cx + 1, cy - 25, 12.6, 12, R.navy, { z: 1, rz: 12, tone: -0.02, tex: speck(2, 0.2, 0.35) }); a.ball(cx + 1.4, cy - 16, 11, 8.6, R.navy, { z: 0, rz: 11, tone: -0.08 }); });
  // The pot, on his back
  const px = cx - 13, py = cy - 33;
  a.group(() => a.ball(px, py + 3, 13.6, 13, R.iron, { z: 14, rz: 10, tone: -0.02, tex: speck(7, 0.24, 0.5), cut: (x, y) => y < -6 }));
  for (const [x, y] of [[-8, 8], [0, 11], [7, 8]]) a.ball(px + x, py + y, 1, 1, R.iron, { z: 30, tone: 0.3 }); // rivets
  a.group(() => a.ball(px, py - 3, 14.6, 3.6, R.iron, { z: 24, rz: 2, tone: 0.2 }));
  a.ball(px, py - 3.4, 12, 2.2, R.lamp, { z: 30, rz: 1, tone: 0.06 });
  for (let i = 0; i < 11; i++) { // and what burns in it
    const u = (i - 5) / 5, h = (1 - u * u * 0.8) * (10 + 6 * sin(ph * 2 + i * 1.9)) + 2, x = px + u * 10.6;
    for (let j = 0; j < h; j++) { const v = j / h, wx = round(x + sin(ph * 2 + i + j * 0.5) * 1.1 * v); a.px(wx, py - 4 - j, v < 0.3 ? '#fff4bf' : v < 0.55 ? '#fbdb74' : v < 0.8 ? HOT : HOT_DIM, true); if (v < 0.5) a.px(wx + 1, py - 4 - j, v < 0.3 ? '#fbdb74' : HOT, true); }
  }
  for (const [x, y, l] of [[-9, 0, 6], [-4, 1, 9], [5, 1, 5]]) for (let j = 0; j < l; j++) a.px(px + x, py + y + j, j < 2 ? '#fbdb74' : j < l - 2 ? HOT : HOT_DIM, true); // it runs over
  // An apron stiff with old fat, and the strap that holds the pot
  a.body(cy - 26, cy - 7, (v) => [cx + lerp(2, -2, v), cx + lerp(11, 12, v)], R.leather, { z: 13, rz: 3, tone: 0.1, tex: speck(5, 0.4, 0.3) });
  a.chain([[cx - 3, cy - 36, 1.4], [cx + 3, cy - 29, 1.5], [cx + 5, cy - 19, 1.4], [cx, cy - 10, 1.3]], R.leather, { z: 18, tone: -0.04 });
  const hx = round(cx + 12), hy = round(cy - 34);
  a.group(() => { a.ball(hx, hy, 5.6, 5.4, R.frost, { z: 14, rz: 5, tone: 0.06 }); a.ball(hx + 1.4, hy + 4, 4.4, 2.8, R.frost, { z: 14.6, rz: 3, tone: -0.08 }); });
  a.ball(hx - 0.6, hy - 3, 6, 3.6, R.leather, { z: 19, rz: 3, tone: 0.04, cut: (x, y) => y > 1.4 }); a.limb(hx - 5.4, hy - 1.4, 1.7, hx - 5.6, hy + 3.4, 1.2, R.leather, { z: 20 });
  for (let i = 0; i < 5; i++) a.px(hx + i * 1.1 + 0.4, hy + 3, i & 1 ? PIT : TEETH);
  a.px(hx + 1, hy, PIT); a.px(hx + 2, hy, HOT, true); a.px(hx + 3, hy, HOT, true); a.px(hx + 5, hy, HOT_DIM, true); a.px(hx + 1, hy + 1, PIT);
  const ex = cx + 9, ey = cy - 17 + sw * 0.6, fx = cx + 15, fy = cy - 11 + sw * 1.2;
  // The skimmer he stirs with
  a.limb(fx - 4, fy + 9, 0.9, fx + 6, fy - 25, 0.9, R.wood, { z: 26, tone: 0.1 }); a.ball(fx + 7, fy - 28, 3.8, 3.1, R.iron, { z: 27, rz: 2, tone: 0.2, tex: (x, y) => ((floor(x) + floor(y)) % 3 === 0 ? -0.4 : 0) });
  a.group(() => { a.limb(cx + 3, cy - 27, 4.6, ex, ey, 3.8, R.navy, { z: 27, tone: 0.1 }); a.limb(ex, ey, 3.6, fx, fy, 3.2, R.frost, { z: 28, tone: 0.06 }); a.ball(fx, fy, 3.4, 3.2, R.leather, { z: 32, tone: 0.1 }); });
  return a.finish();
}

// pull: how far the arm is drawn back, 0 to 1. thrown: it has left his hand.
export function harpooner({ t = 0, pull = 0, thrown = 0 } = {}) {
  const a = new Art(48, 44), gx = 20, gy = a.h - 3, ph = t * TAU, still = pull > 0 || thrown > 0;
  const bob = still ? 0 : -abs(sin(ph)) * 1, sway = still ? -pull * 2.4 + thrown * 3.4 : sin(ph) * 0.9, cx = gx + sway * 0.6, cy = gy + bob;
  const leg = (p, side, z) => { const c = still ? side * (0.7 + pull * 0.5 + thrown * 0.4) : cos(p), u = still ? 0 : max(0, sin(p)), fx = gx + side * 1.4 + c * 3.4, fy = gy - 0.9 - u * 1.9; a.group(() => { a.limb(cx + side * 1.4, cy - 11, 2, fx, fy, 1.5, R.slate, { z, tone: -0.12 }); a.limb(fx - 0.4, fy, 1.4, fx + 2.4, fy + 0.3, 1.1, R.leather, { z: z + 0.5, tone: 0.04 }); }); };
  leg(ph + PI, -1, -8); leg(ph, 1, -6);
  // Far arm: for balance, or pointing where it will go
  const reach = pull + thrown * 0.3;
  a.group(() => { a.limb(cx + 1, cy - 21, 1.8, cx + 6 + reach * 2, cy - 17 - reach * 5, 1.5, R.canvas, { z: -4, tone: -0.2 }); a.limb(cx + 6 + reach * 2, cy - 17 - reach * 5, 1.4, cx + 9 + reach * 5, cy - 14 - reach * 9, 1.2, R.frost, { z: -4, tone: -0.1 }); });
  // Striped jersey, stiff with frost
  a.group(() => a.limb(cx - 0.4 - pull * 0.6, cy - 20.4, 4.4, cx, cy - 12, 3.8, R.navy, { z: 0, tex: (x, y) => ((floor((y - cy) / 2) & 1) === 0 ? 0.42 : -0.06) }));
  a.line(cx - 4, cy - 10.6, cx + 4, cy - 10.8, R.leather, { z: 8, tone: 0.5 });
  a.chain([[cx - 4.6, cy - 17, 0.9], [cx - 6.4, cy - 12, 1.7], [cx - 4, cy - 9.4, 1.2]], R.canvas, { z: 5, tone: 0.06, tex: (x, y) => (floor(x + y) & 1 ? 0.14 : -0.1) }); // a coil of line at his hip
  const hx = round(cx + 2.4), hy = round(cy - 28);
  a.ball(hx, hy, 4, 4.4, R.frost, { z: 8, rz: 4, tone: 0.06 }); a.ball(hx + 1.2, hy + 3, 2.6, 1.9, R.frost, { z: 8.4, rz: 2, tone: -0.08 });
  a.ball(hx - 0.6, hy - 2.8, 4.7, 3, R.fur, { z: 11, rz: 3, tone: 0.04, tex: shaggy(3, 0.4), cut: (x, y) => y > 1.8 }); a.limb(hx - 3.6, hy - 1.4, 1.6, hx - 3.4, hy + 3.4, 1.1, R.fur, { z: 12, tone: 0.02 }); // flaps
  a.px(hx + 0.6, hy - 0.2, PIT); a.px(hx + 1.6, hy - 0.2, EYE, true); a.px(hx + 3.6, hy - 0.2, EYE_DIM, true); a.px(hx + 1, hy + 2.6, PIT); a.px(hx + 2, hy + 2.6, PIT); a.px(hx + 3, hy + 2.6, PIT);
  icicle(a, hx + 1.4, hy + 3.8, 3, 26); icicle(a, hx + 3, hy + 3.4, 2, 26);
  // The iron itself
  const iron = (x, y, r) => { // held at (x, y), pointing along r
    const c = cos(r), s = sin(r), P = (d, o = 0) => [x + c * d - s * o, y + s * d + c * o];
    a.limb(...P(-13), 1, ...P(7), 1, R.wood, { z: 18, tone: 0.1 }); a.limb(...P(7), 0.7, ...P(17), 0.6, R.steel, { z: 18, tone: 0.1 });
    a.poly([P(20), P(15, -2.4), P(16, 0), P(15, 2.4)], R.steel, { z: 20, shade: () => 0.95 });
    a.chain([[...P(5), 0.6], [...P(-2, 3), 0.6], [...P(-10, 2), 0.6]], R.canvas, { z: 17, tone: 0.06 });
  };
  if (thrown) { a.group(() => { a.limb(cx - 1, cy - 21.4, 2.3, cx + 6.4, cy - 20 + thrown * 2, 1.9, R.navy, { z: 12, tone: 0.1 }); a.limb(cx + 6.4, cy - 20 + thrown * 2, 1.8, cx + 12, cy - 17 + thrown * 4, 1.4, R.frost, { z: 13, tone: 0.1 }); }); a.chain([[cx + 12, cy - 17 + thrown * 4, 0.6], [cx + 17, cy - 13, 0.6], [cx + 22, cy - 15 + thrown * 3, 0.6]], R.canvas, { z: 12, tone: 0.1 }); }
  else if (still) { const ex = cx - 1 - pull * 5, ey = cy - 23 - pull * 3, fx = cx + 1 - pull * 8, fy = cy - 28 - pull * 3; iron(fx, fy, -0.04 + (1 - pull) * -0.5); a.group(() => { a.limb(cx - 1, cy - 21.4, 2.3, ex, ey, 2, R.navy, { z: 21, tone: 0.1 }); a.limb(ex, ey, 1.9, fx, fy, 1.5, R.frost, { z: 22, tone: 0.1 }); }); }
  else { const fx = cx + 5, fy = cy - 16 + sway * 0.4; iron(fx - 3.6, fy - 4.4, -0.9); a.group(() => { a.limb(cx - 1, cy - 21, 2.3, cx + 3, cy - 14.6, 2, R.navy, { z: 21, tone: 0.1 }); a.limb(cx + 3, cy - 14.6, 1.9, fx - 1, fy - 3, 1.5, R.frost, { z: 22, tone: 0.1 }); }); }
  return a.finish();
}

// Comes up through the ice, horn first. up: how much of it is out, 0 to 1. The old one's horn has turned to gold.
export function narwhal({ t = 0, up = 1, k = 1, old = false } = {}) {
  const a = new Art(round(56 * k), round(74 * k)), gx = round(20 * k), gy = a.h - 3, ph = t * TAU, out = (1 - up) * 44 * k;
  const nod = sin(ph) * 1.6 * k, hide = old ? R.frost : R.whale, horn = old ? R.gold : R.bone;
  const bx = gx - 1 * k, by = gy + out, hx = gx + 6 * k + nod * 0.6, hy = by - 25 * k + sin(ph * 2) * 0.5 * k, wet = (z, o = {}) => ({ z, cut: null, ...o });
  // Horn: a rope of ivory, straight out of the forehead
  const tx = hx + 20 * k + nod, ty = hy - 40 * k;
  a.group(() => a.limb(hx + 4 * k, hy - 6 * k, 2.5 * k, tx, ty, 0.7 * k, horn, wet(8, { tone: 0.08, tex: (x, y) => (((x * 0.9 + y * 1.5) / k % 5 + 5) % 5 < 1.6 ? -0.26 : 0.06) })));
  if (old) for (let i = 0; i < 5; i++) { const s = 0.2 + i * 0.17; a.px(lerp(hx + 4 * k, tx, s) - 0.6, lerp(hy - 6 * k, ty, s), '#fffbd9', true); }
  // Body, straight up out of the hole
  a.group(() => {
    a.chain([[bx - 5 * k, by + 4 * k, 12 * k], [bx - 2 * k, by - 10 * k, 11.4 * k], [hx - 2 * k, hy + 3 * k, 9.4 * k], [hx + 1.6 * k, hy - 3 * k, 7.6 * k]], hide, wet(0, { tone: 0.06, tex: (x, y) => { const n = noise(x * 0.5 / k, y * 0.5 / k, 9); return (n > 0.66 ? (old ? -0.3 : 0.4) : n < 0.24 ? -0.2 : 0) + (x > bx + 5 * k ? 0.1 : 0); } }));
  });
  // It is hollow: what kept it going has gone, and one can see where from
  a.ball(bx + 2.4 * k, by - 10 * k, 5.4 * k, 8 * k, R.ink, wet(14 * k, { rz: 1, tone: -0.2 }));
  for (let i = 0; i < 4; i++) a.chain([[bx - 2.6 * k, by - (16 - i * 4) * k, 1 * k], [bx + 3 * k, by - (14 - i * 4) * k, 1.1 * k], [bx + 7 * k, by - (16 - i * 4) * k, 0.8 * k]], R.bone, wet(16 * k, { tone: -0.02 }));
  a.group(() => a.poly([[bx + 6 * k, by - 9 * k], [bx + 17 * k, by - 5 * k + nod], [bx + 15 * k, by + 1 * k + nod], [bx + 5 * k, by - 2 * k]], hide, wet(18 * k, { shade: (x, y, u, v) => 0.66 - v * 0.4 }))); // flipper
  for (const [x, y] of [[-10, -8], [-9, 0], [-5, -18]]) { a.ball(bx + x * k, by + y * k, 1.6 * k, 1.5 * k, R.bone, wet(14 * k, { tone: 0.02 })); a.px(bx + x * k, by + y * k, PIT); }
  a.chain([[hx + 0.6 * k, hy + 6 * k, 0.8 * k], [hx + 5 * k, hy + 5 * k, 0.8 * k], [hx + 8.6 * k, hy + 1.6 * k, 0.7 * k]], R.ink, wet(20 * k, { tone: -0.2 })); // the mouth
  const eye = old ? [HOT, HOT_DIM] : [EYE, EYE_DIM], ex = round(hx + 1.4 * k), ey = round(hy - 0.4 * k);
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) a.px(ex + i, ey + j, PIT);
  a.px(ex, ey, eye[0], true); a.px(ex + 1, ey, eye[1], true); if (k > 1.3) { a.px(ex, ey - 1, eye[1], true); a.px(ex + 1, ey - 1, eye[0], true); }
  return a.finish();
}

// The last one somebody drew here. It froze as it left him, and kept his face.
export function breath({ t = 0 } = {}) {
  const a = new Art(38, 44), ph = t * TAU, gx = 21, cy = 17 + sin(ph) * 1.4;
  for (let i = 0; i < 6; i++) { const w = sin(ph - 0.9 - i * 0.7) * 2, x = gx - 5 + i * 1.9, l = 14 + hash(i, 3, 8) * 9; a.chain([[x, cy + 5, 2.2], [x - 2.6 + w, cy + 5 + l * 0.5, 1.5], [x - 7 + w * 1.7, cy + 5 + l, 0.5]], R.frost, { z: -4 + (i % 2) * 2, tone: -0.2 + (i % 2) * 0.12 }); }
  // It still curls away behind him
  for (let i = 0; i < 4; i++) { const g = ph + i * 1.7, y = cy - 8 + i * 4.4; a.chain([[gx - 3, y + 1, 3.4 - i * 0.2], [gx - 9, y - 1.6 + sin(g) * 1.2, 2.7], [gx - 14 - (i % 2) * 2, y - 4 + sin(g + 1) * 1.8, 1.7], [gx - 16 - (i % 2) * 2, y - 7.4 + sin(g + 1.6) * 2, 0.7]], R.frost, { z: -2 + i, tone: -0.08 + (i % 2) * 0.1 }); }
  a.ball(gx, cy - 2, 7, 8.4, R.frost, { z: 6, rz: 5, tone: 0.14, tex: speck(5, 0.16, 0.4) }); a.ball(gx + 1.4, cy + 6, 4.7, 5.6, R.frost, { z: 6.4, rz: 4, tone: 0.06 });
  const X = round(gx), Y = round(cy), wide = 4 + round(sin(ph) + 1);
  const hole = (x, y, rows, c, g) => rows.forEach((r, j) => [...r].forEach((q, i) => { if (q === '#') a.px(X + x + i, Y + y + j, c, g); }));
  hole(-3, -5, ['..#', '.##', '###', '###', '##.'], '#0f2030'); hole(3, -5, ['#..', '##.', '###', '###', '.##'], '#0f2030'); // the brows go up in the middle
  a.px(X - 2, Y - 2, EYE, true); a.px(X + 4, Y - 2, EYE, true); a.px(X - 2, Y - 3, EYE_DIM, true); a.px(X + 4, Y - 3, EYE_DIM, true);
  for (let j = 0; j < wide + 1; j++) for (let i = 0; i < (j === 0 || j === wide ? 2 : 4); i++) a.px(X + (j === 0 || j === wide ? 1 : 0) + i, Y + 4 + j, '#0b1826');
  for (let j = 1; j < wide - 1; j++) { a.px(X + 1, Y + 5 + j - 1, '#24566a', true); a.px(X + 2, Y + 5 + j - 1, '#3f8296', true); }
  for (const [x, y] of [[-5, -7], [-4, -8], [-3, -9], [-6, -5]]) a.px(X + x, Y + y, '#ffffff', true);
  a.emit(gx, cy + 1, 9);
  return a.finish();
}

// Took the skin off whales, and was rather proud of doing it in one piece.
// wind: the knife is drawn back, 0 to 1. cut: it comes round, 0 to 1.
export function flenser({ t = 0, wind = 0, cut = 0 } = {}) {
  const k = 1.5, a = new Art(96, 72), gx = 40, gy = a.h - 3, ph = t * TAU, still = wind > 0 || cut > 0;
  const bob = still ? 0 : -abs(sin(ph)) * 1.4, sway = still ? -wind * 4 + cut * 7 : sin(ph) * 1.5, cx = gx + sway * 0.5, cy = gy + bob;
  const leg = (p, side, z) => { const c = still ? side * 1.1 : cos(p), u = still ? 0 : max(0, sin(p)), fx = gx + (side * 2 + c * 3.2) * k, fy = gy - (0.9 + u * 1.9) * k; a.group(() => { a.limb(cx + side * 2.2 * k, cy - 9 * k, 3 * k, fx, fy, 2.2 * k, R.slate, { z, tone: -0.14 }); a.limb(fx - 0.6 * k, fy, 1.8 * k, fx + 2.8 * k, fy + 0.3 * k, 1.4 * k, R.leather, { z: z + 0.5, tone: 0.06 }); }); };
  leg(ph + PI, -1, -8); leg(ph, 1, -6);
  a.group(() => { a.limb(cx - 1 * k, cy - 19 * k, 6.2 * k, cx - 0.2 * k, cy - 10 * k, 5.4 * k, R.frost, { z: 0, tone: -0.04, tex: speck(3, 0.2, 0.3) }); });
  a.body(cy - 24 * k, cy - 3.6 * k, (v) => [cx - lerp(2.2, 5.6, v) * k, cx + lerp(5, 6.2, v) * k], R.leather, { z: 9, rz: 4, tone: 0.12, tex: (x, y) => (noise(x * 0.24, y * 0.24, 8) > 0.6 ? -0.24 : 0) + speck(4, 0.16, 0.8)(x, y) }); // the apron
  fringe(a, cx - 5.4 * k, cx + 6 * k, cy - 4 * k, 2.4 * k, 6, R.leather, 10, 3);
  a.line(cx - 6 * k, cy - 12 * k, cx + 6 * k, cy - 12.4 * k, R.gold, { z: 22, tone: 0.5 }); a.px(cx + 2 * k, cy - 12.2 * k, '#ffe58a'); a.px(cx + 2 * k + 1, cy - 12.2 * k, '#ffe58a');
  for (const [dx, l] of [[-4, 5], [-2.4, 7]]) { a.line(cx + dx * k, cy - 12 * k, cx + dx * k, cy - (12 - l) * k, R.steel, { z: 21, tone: 0.8 }); a.px(cx + dx * k, cy - 11.4 * k, '#785235'); }
  const hx = round(cx + 3 * k), hy = round(cy - 28 * k);
  a.ball(hx, hy, 4.6 * k, 4.8 * k, R.frost, { z: 14, rz: 4 * k, tone: 0.08 }); a.ball(hx + 1.6 * k, hy + 3.2 * k, 3.4 * k, 2.4 * k, R.frost, { z: 14.6, rz: 2 * k, tone: -0.06 });
  a.chain([[hx - 4.6 * k, hy - 0.6 * k, 1.3 * k], [hx - 5.4 * k, hy + 4 * k, 1.8 * k], [hx - 4 * k, hy + 8 * k, 1.2 * k]], R.snow, { z: 12, tone: -0.1 }); // hair, frozen where the wind had it
  a.poly([[hx - 7.4 * k, hy - 2.4 * k], [hx - 4.8 * k, hy - 7.4 * k], [hx + 2.6 * k, hy - 8 * k], [hx + 4.8 * k, hy - 3 * k], [hx + 7 * k, hy - 1.6 * k], [hx, hy - 2 * k]], R.navy, { z: 20, shade: (x, y, u, v) => 0.56 - v * 0.26 - u * 0.1 }); a.line(hx - 5 * k, hy - 3.4 * k, hx + 4.6 * k, hy - 3.8 * k, R.gold, { z: 26, tone: 0.55 });
  for (const [x, c, g] of [[0, PIT, 0], [1.4, HOT, 1], [2, HOT, 1], [4, HOT_DIM, 1]]) { a.px(hx + x * k, hy - 0.4 * k, c, !!g); a.px(hx + x * k, hy - 0.4 * k + 1, g ? HOT_DIM : PIT, !!g); }
  for (let i = 0; i < 5; i++) a.px(hx + (i * 0.8 + 0.4) * k, hy + 3 * k, i & 1 ? PIT : TEETH);
  // The long knife: a pole taller than he is, and a blade the length of his arm
  const r = still ? (cut ? lerp(-2.5, 0.42, cut) : lerp(-1.05, -2.5, wind)) : -1.05, px = cx + (still ? 3 - wind * 5 + cut * 7 : 6) * k, py = cy - (still ? 17 + wind * 4 - cut * 4 : 14) * k, c = cos(r), s = sin(r), P = (d, o = 0) => [px + c * d - s * o, py + s * d + c * o], z = 30;
  a.limb(...P(-13 * k), 1.2, ...P(14 * k), 1.2, R.wood, { z, tone: 0.1 }); a.limb(...P(11 * k), 1.5, ...P(15 * k), 1.5, R.iron, { z: z + 1, tone: 0.2 });
  a.poly([P(14 * k, -1.6 * k), P(24 * k, -3.4 * k), P(31 * k, -1 * k), P(27 * k, 1.8 * k), P(14 * k, 1.4 * k)], R.steel, { z: z + 2, shade: (x, y) => { const o = -(x - px) * s + (y - py) * c; return o > 0.4 ? 1 : 0.56; } });
  const h2 = P(-4 * k), h1 = P(5 * k);
  a.group(() => { a.limb(cx - 2 * k, cy - 22 * k, 3.2 * k, lerp(cx, h2[0], 0.6), lerp(cy - 20 * k, h2[1], 0.6) + 2, 2.7 * k, R.frost, { z: 33, tone: 0.06 }); a.limb(lerp(cx, h2[0], 0.6), lerp(cy - 20 * k, h2[1], 0.6) + 2, 2.4 * k, ...h2, 2 * k, R.leather, { z: 34, tone: 0.06 }); });
  a.group(() => { a.limb(cx + 2 * k, cy - 21 * k, 2.8 * k, ...h1, 2 * k, R.frost, { z: 28, tone: -0.02 }); a.ball(...h1, 2.1 * k, 1.9 * k, R.leather, { z: 35, tone: 0.08 }); });
  return a.finish();
}

// It starved, on the ice, in sight of eleven years of blubber.
export function whitebear({ t = 0, mode = 'walk' } = {}) {
  const a = new Art(104, 66), gx = 48, gy = a.h - 3, ph = t * TAU, run = mode === 'lunge', low = mode === 'coil' ? 0.5 + t * 0.5 : 0, pant = mode === 'rest';
  const bob = run ? sin(ph) * 2.6 : pant ? sin(ph) * 0.8 : -abs(sin(ph)) * 1.4 * (low ? 0 : 1), pitch = run ? cos(ph) * 0.09 : low * 0.16, fur = R.bear, hair = shaggy(11, 0.34);
  const cy = gy - 27 + bob + low * 3, cx = gx - low * 6, spine = (d) => cy + d * pitch;
  const leg = (x, p, z, front) => {
    const reach = run ? cos(p) * 12 : low ? (front ? -5 + low * 3 : 3) : pant ? 0 : cos(p) * 5, lift = run ? max(0, sin(p)) * 7 : low || pant ? 0 : max(0, sin(p)) * 3.4, top = spine(x) + 5, fx = cx + x + reach + (front ? 2 : -1), fy = gy - 2.4 - lift;
    a.group(() => { a.limb(cx + x, top, front ? 7 : 8.4, cx + x + reach * 0.4 + (front ? 1 : -3), (top + fy) / 2 + 1, 5, fur, { z, tone: z < 0 ? -0.24 : 0.02, tex: hair }); a.limb(cx + x + reach * 0.4 + (front ? 1 : -3), (top + fy) / 2 + 1, 4.6, fx, fy, 3.8, fur, { z, tone: z < 0 ? -0.24 : -0.02, tex: hair }); a.limb(fx - 1, fy + 0.6, 3, fx + 4.6, fy + 1, 2.6, fur, { z: z + 1, tone: z < 0 ? -0.18 : 0.06 }); });
    for (let i = 0; i < 3; i++) a.px(fx + 6.4 - (i % 2), fy + 0.4 + i, '#2b2a33');
  };
  leg(-20, ph + PI * (run ? 0.3 : 1), -16, false); leg(17, ph + (run ? PI * 1.2 : PI * 1.5), -14, true);
  a.group(() => {
    a.chain([[cx - 24, spine(-24) + 1, 12], [cx - 10, spine(-10) - 2.4, 13], [cx + 6, spine(6) - 4, 13.6], [cx + 18, spine(18) - 2, 12]], fur, { z: 0, tone: 0.04, tex: hair });
    a.limb(cx - 34, spine(-34) - 2, 2.6, cx - 37, spine(-37) + 1, 1.8, fur, { z: -1 });
  });
  // What the winter took: a flank gone to the ribs
  a.ball(cx - 3, spine(-3) + 2.4, 13, 8.4, R.leather, { z: 14, rz: 1, tone: -0.18 }); a.ball(cx - 3, spine(-3) + 3, 10.8, 6.4, R.ink, { z: 16, rz: 1, tone: -0.1 });
  for (let i = 0; i < 6; i++) { const x = cx - 13 + i * 4.2; a.chain([[x + 1, spine(x - cx) - 5.6, 1.2], [x - 1, spine(x - cx) + 1.4, 1.4], [x + 1.6, spine(x - cx) + 8, 1]], R.bone, { z: 18, tone: 0.02 }); }
  for (const [x, l, r] of [[-15, 19, -2.1], [-6, 23, -1.8], [6, 17, -2.3]]) { const y = spine(x) - 12, ex = cx + x + cos(r) * l, ey = y + sin(r) * l; a.limb(cx + x, y + 2, 0.8, ex, ey, 1.1, R.wood, { z: 22, tone: 0.06 }); a.line(ex, ey, ex - 3, ey + 6, R.canvas, { z: 21, tone: 0.5 }); } // they did try
  leg(-23, ph, 20, false); leg(20, ph + (run ? PI * 0.9 : PI * 0.5), 22, true);
  // Neck and head
  const hx = round(cx + 35 + (run ? 3 : 0) - low * 2), hy = round(spine(34) - 6 + low * 8 + (pant ? 5 + sin(ph) * 1.4 : 0) - (run ? 1 : 0)), gape = run ? 4 : low ? 2 + low * 2 : pant ? 2.4 + sin(ph) : 1;
  a.group(() => { a.limb(cx + 17, spine(17) - 5, 10.4, hx - 4, hy, 7, fur, { z: 10, tone: 0.05, tex: hair }); });
  a.limb(hx + 1, hy + 3.4, 3, hx + 10, hy + 3.6 + gape, 1.8, fur, { z: 24, tone: -0.14 }); a.poly([[hx + 2, hy + 1], [hx + 12, hy + 1], [hx + 11, hy + 3 + gape], [hx + 2, hy + 4]], R.coral, { z: 23, shade: () => 0.16 });
  a.group(() => { a.ball(hx, hy, 6.6, 6.2, fur, { z: 24, rz: 5, tone: 0.08 }); a.limb(hx + 3, hy + 0.4, 4.2, hx + 12, hy + 1, 2.6, fur, { z: 25, tone: 0.1 }); });
  for (const s of [-4, 0.6]) a.ball(hx + s, hy - 6, 2, 1.9, fur, { z: s < 0 ? 23 : 28, tone: 0.02 });
  a.ball(hx + 13.4, hy - 0.2, 1.7, 1.4, R.ink, { z: 30, tone: 0.2 });
  for (let i = 0; i < 4; i++) { a.px(hx + 6 + i * 2, hy + 3.4, TEETH); if (i < 2) a.px(hx + 6 + i * 2, hy + 4.4, TEETH); if (gape > 2) a.px(hx + 5 + i * 1.8, hy + 2.4 + gape, TEETH); }
  for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) a.px(hx + 4 + i, hy - 1.6 + j, PIT);
  a.px(hx + 4, hy - 1.6, HOT, true); a.px(hx + 5, hy - 1.6, HOT, true); a.px(hx + 4, hy - 0.6, HOT_DIM, true);
  for (const [x, l] of [[2, 4], [5, 5.6], [8, 3.6]]) icicle(a, hx + x, hy + 5 + gape * 0.6, l, 34);
  return a.finish();
}

// She used to go in front of the Good Intent, and still does not care to be followed.
export function figurehead({ t = 0, mode = 'glide' } = {}) {
  const a = new Art(64, 84), ph = t * TAU, gx = 28, gy = a.h - 7, call = mode === 'sing' ? sin(t * PI) : 0, bob = sin(ph) * 1.8 * (1 - call), cx = gx - call * 1.6, cy = gy + bob - call * 2, w = sin(ph - 1) * 1.6;
  // Below the waist she is ship's carving, and then a splintered beam
  a.group(() => a.limb(cx - 10, cy - 16, 6, cx - 21, cy - 4, 5, R.wood, { z: -8, tone: -0.08, tex: (x, y) => (noise(x * 0.3 + y * 0.5, y * 0.2, 2) - 0.5) * 0.5 }));
  for (const [dx, dy] of [[-25, -8], [-27, -3], [-24, 1]]) a.poly([[cx - 20, cy - 8], [cx - 19, cy - 1], [cx + dx, cy + dy]], R.wood, { z: -9, shade: () => 0.62 });
  a.chain([[cx - 14, cy - 13, 1], [cx - 19, cy + 1, 1], [cx - 14, cy + 4 + w, 0.8]], R.iron, { z: -4, tone: 0.1 });
  a.group(() => a.body(cy - 40, cy - 3, (v) => { const b = 5 + sin(v * PI * 0.62) * 6.4 + v * v * 1.4; return [cx - b * 1.06 - v * v * 4 + w * v, cx + b * 0.86 - v * v * 7 + w * v]; }, R.gold, { z: 0, rz: 7, tone: -0.1, tex: (x, y, u, v) => sin((x - cx) * 0.85 + v * 7 + sin(y * 0.13) * 2) * 0.24 + (noise(x * 0.3, y * 0.3, 6) > 0.72 ? -0.34 : 0) })); // gilt, where it has not flaked
  for (const [x, y, r, d] of [[-6, -2, 5, 1], [3, -3, 4, -1], [-14, -5, 3.6, 1]]) { const pts = []; for (let i = 0; i < 9; i++) { const q = i / 8, g = q * TAU * 0.92; pts.push([cx + x + cos(g * d + 1.4) * r * (1 - q * 0.72) + w, cy + y + sin(g * d + 1.4) * r * (1 - q * 0.72), 1.3 - q * 0.6]); } a.chain(pts, R.gold, { z: 9, tone: 0.06 }); }
  // Bodice, blue once
  a.group(() => a.body(cy - 54, cy - 37, (v) => { const b = 5.4 + sin(v * PI) * 1.8 - v * 1; return [cx - b, cx + b + sin(v * PI * 0.9) * 2.2]; }, R.navy, { z: 4, rz: 6, tone: 0.12, tex: (x, y) => (noise(x * 0.4, y * 0.4, 3) > 0.68 ? 0.3 : 0) }));
  a.chain([[cx - 5, cy - 38, 1.2], [cx + 1, cy - 36.4, 1.4], [cx + 6, cy - 39, 1.1]], R.gold, { z: 16, tone: 0.1 });
  const skin = R.bone, hx = round(cx + 1.4 - call * 1.4), hy = round(cy - 62 - call * 1.4);
  // Hair, all blown the way she used to be going from
  for (let i = 0; i < 6; i++) { const y = hy - 4 + i * 2.2, q = sin(ph - i * 0.7) * 1.3; a.chain([[hx - 2, y, 2.4], [hx - 8, y + 1 + q, 2.1], [hx - 14 - (i % 3) * 2, y + 3 - i * 0.4 + q * 1.6, 1.4], [hx - 18 - (i % 2) * 3, y + 1.4 + q * 2.2, 0.6]], R.gold, { z: -2 + (i % 2) * 2, tone: -0.18 + (i % 2) * 0.12 }); }
  a.limb(cx + 0.6, cy - 56, 2.4, hx, hy + 3, 2.2, skin, { z: 8, tone: -0.1 });
  a.ball(hx, hy, 5, 5.8, skin, { z: 10, rz: 4, tone: 0.1 }); a.ball(hx - 1.2, hy - 3.2, 5.4, 3.8, R.gold, { z: 13, rz: 3, tone: 0.02, cut: (x, y) => y > 1.4 && x > -3 });
  a.chain([[hx - 5, hy - 4.6, 1.1], [hx, hy - 7.4, 1.3], [hx + 4.6, hy - 5, 1.1]], R.gold, { z: 18, tone: 0.2 }); for (const [x, y] of [[-3, -7.6], [0, -9.6], [3, -7.8]]) { a.px(hx + x, hy + y, '#fffbd9'); a.px(hx + x, hy + y + 1, '#ffe58a'); } // a mural crown
  const block = (x, y, w0, h, c, g) => { for (let j = 0; j < h; j++) for (let i = 0; i < w0; i++) a.px(hx + x + i, hy + y + j, c, g); }, open = round(1 + call * 5);
  block(-1, -1, 2, 2, PIT); block(3, -1, 2, 2, PIT); block(0, -1, 1, 1, HOT, true); block(3, -1, 1, 1, HOT, true); block(0, 0, 1, 2, '#54504f'); // it has run
  block(1, 3, 2, open + 1, PIT); if (call > 0.1) block(1, 4, 2, open - 1, HOT, true); a.line(hx - 3, hy + 2, hx - 1, hy + 5, R.wood, { z: 30, tone: 0.3 }); // a crack in the cheek
  // Arms: one at her breast, and one held out, which lost its hand to a pier
  a.group(() => { a.limb(cx - 4, cy - 52, 2.6, cx + 1 - call * 7, cy - 44 - call * 9, 2.2, skin, { z: 18, tone: 0.02 }); a.limb(cx + 1 - call * 7, cy - 44 - call * 9, 2, cx + 5 - call * 19, cy - 49 - call * 15, 1.6, skin, { z: 19, tone: 0.06 }); });
  a.group(() => { a.limb(cx + 5, cy - 52, 2.5, cx + 12, cy - 47 - call * 8, 2.1, skin, { z: 6, tone: 0.06 }); a.limb(cx + 12, cy - 47 - call * 8, 2, cx + 19, cy - 51 - call * 13, 1.6, skin, { z: 6, tone: 0.1 }); a.poly([[cx + 18, cy - 53 - call * 13], [cx + 24, cy - 53 - call * 14], [cx + 20, cy - 49 - call * 13]], R.wood, { z: 5, shade: () => 0.6 }); });
  for (const [x, y, l] of [[-9, -20, 6], [-2, -16, 7], [4, -20, 5], [12, -44 - call * 8, 4]]) icicle(a, cx + x + w * 0.4, cy + y, l, 26);
  return a.finish();
}
