// The Patience: forty winters ago a whaler of that name struck a whale and would not cut the line.
// The whale is dead and so are they, and neither has let go.
//
//   adrift()   under way: the ship, and as much of the whale's back as shows above the water
//   beached()  the whole of it, up on the ice
//
//   t      once round: what is loose swings          gape   the jaws, 0 shut to 1 open
//   fill   how much wind there is in the sails       raise  the harpooners at the rail take aim
//   brow   how far the head pushes up ahead of her   hurt   the final phase
import { Art, TAU, lerp, hash, noise } from './pixel.mjs';
import { R } from './palette.mjs';

export const ADRIFT = [208, 158], BEACHED = [262, 212];
const EYE = '#dcfbff', EYE_DIM = '#5fc0e2', HOT = '#ffb27a', PIT = '#0b1119';
const { sin, cos, abs, max, min, floor, round, PI } = Math;
const speck = (seed, amt, f = 0.5) => (x, y) => (noise(x * f, y * f, seed) - 0.5) * amt;
const icicle = (a, x, y, len, z) => a.poly([[x - 0.9, y], [x + 0.9, y], [x + 0.1, y + len]], R.ice, { z, shade: (px, py, u, v) => 0.95 - v * 0.3 });
const HIDE = (x, y) => { const n = noise(x * 0.13, y * 0.13, 5), m = noise(x * 0.5, y * 0.4, 8); return (n > 0.7 ? 0.3 : n < 0.3 ? -0.1 : 0) + (m > 0.74 ? 0.2 : 0); };
const elmo = (a, x, y, t, i) => { // a cold fire that sits on the ends of things
  const h = 3 + round(1.5 + 1.5 * sin(t * TAU * 2 + i * 2.1));
  for (let j = 0; j < h; j++) a.px(x + round(sin(t * TAU + i + j) * 0.6), y - j, j < h / 2 ? '#ffffff' : j < h - 1 ? '#9be4ff' : '#4a8fe0', true);
  a.px(x - 1, y, '#9be4ff', true); a.px(x + 1, y, '#9be4ff', true);
};

// The ship. (ox, oy) is where her keel amidships would be; she leans by `tilt`.
function ship(a, ox, oy, tilt, { t, hurt, raise = 0, fill = 0.4 }) {
  const c = cos(tilt), s = sin(tilt), P = (x, y) => [ox + x * c - y * s, oy + x * s + y * c], all = (l) => l.map(([x, y]) => P(x, y)), ph = t * TAU;
  // Hull: black, with a painted strake that was once white, and too many holes
  const sheer = (x) => -17 - (x * x) * 0.0021 - (x > 40 ? (x - 40) * 0.12 : 0), top = [], n = 14;
  for (let i = 0; i <= n; i++) { const x = lerp(-60, 62, i / n); top.push([x, sheer(x)]); }
  const inv = (px, py) => { const dx = px + 0.5 - ox, dy = py + 0.5 - oy; return [dx * c + dy * s, -dx * s + dy * c]; };
  a.group(() => a.poly(all([...top, [58, -8], [48, 6], [30, 12], [-40, 12], [-54, 5], [-62, -9]]), R.wood, {
    z: 6, bulge: 4, shade: (px, py) => {
      const [x, y] = inv(px, py), d = y - sheer(x);
      if (d > 6 && d < 10) return (floor((x + 80) / 9) % 2 === 0 && abs(((x + 80) % 9) - 4.5) < 2 ? 0 : 0.92) - (noise(x * 0.3, y * 0.6, 4) > 0.62 ? 0.5 : 0);
      return 0.34 - d * 0.006 + (floor(d) % 4 === 3 ? -0.16 : 0) + (noise(x * 0.2, y * 0.9, 6) - 0.5) * 0.3;
    },
  }));
  for (const [x, y, r] of hurt ? [[-30, -4, 9], [8, -2, 11], [40, -7, 7]] : [[-30, -4, 7], [22, -1, 6]]) { // stove in, and lit from inside
    const [hx, hy] = P(x, y);
    a.ball(hx, hy, r, r * 0.62, R.ink, { z: 14, rz: 1, tone: -0.3, tex: speck(x + 40, 0.7, 0.8) });
    for (let i = -1; i < 2; i++) a.limb(...P(x + i * r * 0.55, y - r * 0.62), 0.9, ...P(x + i * r * 0.6, y + r * 0.6), 0.9, R.wood, { z: 16, tone: 0.2 });
    for (let i = 0; i < (hurt ? 9 : 4); i++) { const [gx, gy] = P(x + (hash(i, x, 1) - 0.5) * r * 1.3, y + (hash(i, x, 2) - 0.3) * r * 0.6); a.px(gx, gy, i % 3 ? '#4a8fe0' : '#9be4ff', true); }
  }
  // Rail, with the snow still on it
  for (let i = 0; i < n; i++) { const [x0, y0] = top[i], [x1, y1] = top[i + 1]; a.limb(...P(x0, y0 - 3), 1, ...P(x1, y1 - 3), 1, R.wood, { z: 18, tone: 0.12 }); a.limb(...P(x0, y0), 0.7, ...P(x0, y0 - 3), 0.7, R.wood, { z: 17, tone: 0.04 }); a.limb(...P(x0, y0 - 4.2), 0.7, ...P(x1, y1 - 4.2), 0.7, R.snow, { z: 19, tone: 0.12 }); if (i % 2) icicle(a, ...P(x0 + 3, y0 + 1), 3 + hash(i, 4, 2) * 5, 20); }
  a.limb(...P(60, -25), 2, ...P(88, -36), 1.1, R.wood, { z: 8, tone: 0.06 }); // bowsprit
  a.group(() => a.poly(all([[-62, -10], [-60, -28], [-42, -26], [-42, -17]]), R.wood, { z: 9, shade: (x, y, u, v) => 0.56 - v * 0.2 - (floor(y) % 3 === 0 ? 0.14 : 0) })); // the after cabin
  for (const x of [-57, -50]) { const [wx, wy] = P(x, -22); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) a.px(wx + i, wy + j, i === 1 && j === 1 ? '#fff4bf' : '#e6a934', true); }

  // Masts and what is on them
  const billow = (k) => (fill * 8 + 2.2 * sin(ph + k)) ;
  const mast = (x, h, r, z) => a.group(() => a.limb(...P(x, -15), r, ...P(x - h * 0.03, -15 - h), r * 0.5, R.wood, { z, tone: 0.02, tex: (px, py) => (noise(px * 0.8, py * 0.14, x) - 0.5) * 0.4 }));
  const yard = (x, y, w, z) => { a.limb(...P(x - w, y + 1.4), 1, ...P(x + w, y - 1.4), 1, R.wood, { z, tone: 0.08 }); a.limb(...P(x - w, y - 0.6), 0.6, ...P(x + w, y - 3.4), 0.6, R.snow, { z: z + 1, tone: 0.1 }); };
  const sail = (x, y, w, h, seed, z) => { // hung from a yard, and torn from the bottom up
    const bottom = [], m = 9, b = billow(seed);
    for (let i = 0; i <= m; i++) { const u = i / m, tear = hash(i, seed, hurt ? 9 : 3) * h * (hurt ? 0.8 : 0.52) * (i % 2 ? 1 : 0.4); bottom.unshift([x - w * 0.92 + u * w * 1.84 + b * 0.8, y + h - tear + sin(ph + i) * 0.8]); }
    a.poly(all([[x - w, y + 1], [x, y], [x + w, y - 1], [x + w * 0.96 + b, y + h * 0.45], ...bottom, [x - w * 0.96 + b, y + h * 0.45]]), R.canvas, { z, shade: (px, py, u, v) => 0.66 - v * 0.24 + sin(u * 14 + v * 2 + sin(ph) * 0.4) * 0.12 - (noise(px * 0.2, py * 0.2, seed) > 0.68 ? 0.14 : 0) });
    for (let i = 0; i < 5; i++) icicle(a, ...P(x - w * 0.8 + i * w * 0.4, y + 1), 3 + hash(i, seed, 6) * 6, z + 3);
  };
  const rope = (x0, y0, x1, y1, z = 4) => a.line(...P(x0, y0), ...P(x1, y1), R.leather, { z, tone: 0.55 });
  mast(34, hurt ? 44 : 72, 2.4, 10); mast(-4, 88, 2.8, 11); mast(-38, hurt ? 26 : 34, 2.2, 9);
  if (!hurt) { yard(33, -62, 21, 13); sail(33, -61, 20, 30, 4, 12); yard(32, -81, 13, 13); rope(86, -35, 32, -84); } else { a.limb(...P(33, -58), 1.6, ...P(58, -20), 1, R.wood, { z: 12, tone: -0.04 }); sail(44, -40, 11, 18, 8, 13); rope(86, -35, 33, -56); }
  yard(-5, -66, 24, 14); sail(-5, -65, 23, 36, 2, 13); yard(-6, -88, 15, 14); sail(-6, -87, 14, 16, 7, 13);
  a.poly(all([[-38, -46], [-60, -40], [-56, -30], [-50, -36], [-46, -28], [-38, -34]]), R.canvas, { z: 8, shade: (x, y, u, v) => 0.5 - v * 0.2 + sin(u * 9 + ph) * 0.1 });
  for (const [x0, y0, x1, y1] of [[-6, -98, -40, -20], [-6, -98, 32, -84], [-5, -80, 18, -19], [-5, -80, -28, -19]]) rope(x0, y0, x1, y1);
  if (!hurt) for (const x of [16, 52]) rope(33, -76, x, -20);
  [[-6.6, -104], hurt ? [32, -60] : [31.8, -88], [-39, hurt ? -43 : -51], [88, -38]].forEach(([x, y], i) => elmo(a, ...P(x, y).map(round), t, i));

  // The watch on deck
  [[-22, 0], [14, 1], [48, 2]].forEach(([x, i]) => {
    const y = sheer(x) - 2, lift = raise * (0.7 + 0.3 * sin(i * 2)), [hx, hy] = P(x + 1, y - 13).map(round);
    a.group(() => { a.limb(...P(x, y - 1), 2.6, ...P(x + 0.4, y - 8), 2.4, [R.fur, R.navy, R.canvas][i], { z: 15, tone: 0.06 }); });
    a.ball(hx, hy, 2.7, 2.8, R.frost, { z: 16, tone: 0.1 }); a.ball(hx - 0.4, hy - 1.6, 3, 1.9, [R.coral, R.fur, R.navy][i], { z: 17, tone: 0.06, cut: (px, py) => py > 0.8 });
    a.px(hx + 1, hy + 0.4, EYE, true); a.px(hx + 2, hy + 0.4, EYE_DIM, true);
    const r = -0.9 + lift * 0.7, [ax, ay] = P(x + 2 - lift * 5, y - 9 - lift * 8);
    a.limb(...P(x, y - 7), 1.4, ax, ay, 1.2, [R.fur, R.navy, R.canvas][i], { z: 19, tone: 0.1 }); a.limb(ax - cos(r) * 8, ay - sin(r) * 8, 0.8, ax + cos(r) * 9, ay + sin(r) * 9, 0.8, R.wood, { z: 18, tone: 0.1 }); a.limb(ax + cos(r) * 9, ay + sin(r) * 9, 0.9, ax + cos(r) * 14, ay + sin(r) * 14, 0.5, R.steel, { z: 18, tone: 0.3 });
  });
  return P;
}

export function adrift({ t = 0, raise = 0, fill = 0.4, brow = 0, hurt = false } = {}) {
  const a = new Art(...ADRIFT), ox = 96, oy = a.h - 5, ph = t * TAU, heave = sin(ph) * 1.2;
  // The back she rides on
  a.group(() => a.chain([[14, oy + 3, 5], [40, oy - 1 + heave * 0.4, 9], [80, oy - 3, 12], [124, oy - 3, 12], [160, oy - 1 - heave * 0.4 - brow * 4, 9 + brow * 5], [182, oy + 2 - brow * 9, 5 + brow * 12]], R.whale, { z: 0, tone: -0.06, tex: HIDE }));
  if (brow > 0.4) { a.chain([[196, oy - 20, 1], [200, oy - 12, 1.2], [199, oy - 5, 1]], R.frost, { z: 14, tone: 0 }); const ex = 184, ey = oy - 9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) a.px(ex + i, ey + j, PIT); a.px(ex, ey, EYE, true); a.px(ex + 1, ey, EYE_DIM, true); }
  ship(a, ox, oy - 11 + heave, -0.03 + sin(ph) * 0.012 + brow * -0.05, { t, hurt, raise, fill });
  for (const [x, y, x1, y1] of [[150, oy - 40, 168, oy - 8], [128, oy - 34, 140, oy - 11], [44, oy - 32, 34, oy - 6]]) a.line(x, y, x1, y1, R.canvas, { z: 16, tone: 0.5 }); // the lines, still fast
  return a.finish();
}

export function beached({ t = 0, gape = 0, hurt = false } = {}) {
  const a = new Art(...BEACHED), gy = a.h - 6, ph = t * TAU, breath = sin(ph) * 0.8;
  const lift = -0.25 * gape, hx = 158, hy = gy - 34, c = cos(lift), s = sin(lift), H = (x, y) => [hx + (x - hx) * c - (y - hy) * s, hy + (x - hx) * s + (y - hy) * c];
  // Tail, thrown up behind
  a.group(() => a.chain([[46, gy - 14, 13], [24, gy - 17, 8], [13, gy - 30, 5.4], [11, gy - 44, 4]], R.whale, { z: -8, tone: -0.02, tex: HIDE }));
  a.group(() => { a.poly([[11, gy - 42], [2, gy - 58], [1, gy - 68], [9, gy - 63], [14, gy - 54]], R.whale, { z: -7, bulge: 2, shade: (x, y, u, v) => 0.56 - u * 0.2 }); a.poly([[11, gy - 42], [13, gy - 55], [23, gy - 64], [33, gy - 65], [26, gy - 53]], R.whale, { z: -6, bulge: 2, shade: (x, y, u, v) => 0.7 - v * 0.24 }); });
  // Body
  a.group(() => a.chain([[36, gy - 16, 14], [66, gy - 27, 26 + breath * 0.5], [100, gy - 36, 35 + breath], [136, gy - 39, 38 + breath * 0.6], [160, gy - 40, 37]], R.whale, { z: 0, tone: -0.1, tex: HIDE }));
  // Where they got as far as flensing her
  const w = hurt ? 1.3 : 1;
  a.ball(98, gy - 25, 31 * w, 17 * w, R.shell, { z: 34, rz: 1, tone: -0.2, tex: speck(4, 0.3, 0.3) }); a.ball(98, gy - 24, 27 * w, 13.6 * w, R.ink, { z: 35, rz: 1, tone: -0.1 });
  for (let i = 0; i < 7; i++) { const x = 98 + (i - 3) * 8.4 * w, h = (14 - abs(i - 3) * 1.8) * w; a.chain([[x + 2, gy - 25 - h, 1.8], [x - 1.4, gy - 25, 2.2], [x + 1.6, gy - 25 + h, 1.5]], R.bone, { z: 36, tone: 0.04 }); }
  if (hurt) for (let i = 0; i < 22; i++) { const x = 98 + (hash(i, 1, 7) - 0.5) * 58, y = gy - 24 + (hash(i, 2, 7) - 0.5) * 24; a.px(x, y, i % 3 ? '#4a8fe0' : '#9be4ff', true); }
  // Head: a great blunt block of a thing, and under it a jaw like a plank with nails in
  const jy = gy - 8, drop = gape * 2;
  a.group(() => { a.limb(156, gy - 18, 8, 190, jy + drop * 0.4, 5.4, R.whale, { z: 6, tone: -0.12, tex: HIDE }); a.limb(190, jy + drop * 0.4, 5.2, 236, jy - 1 + drop, 3, R.whale, { z: 6, tone: -0.1, tex: HIDE }); });
  if (gape > 0.1) a.poly([[164, gy - 28], H(232, gy - 22), [234, jy - 2], [170, jy - 4]], R.shell, { z: 4, shade: (x, y, u, v) => 0.12 + v * 0.18 });
  a.group(() => a.poly([H(150, gy - 78), H(196, gy - 83), H(228, gy - 78), H(242, gy - 66), H(245, gy - 44), H(240, gy - 27), H(226, gy - 20), H(180, gy - 17), H(150, gy - 16)], R.whale, { z: 8, bulge: 9, shade: (x, y, u, v) => 0.72 - v * 0.46 - u * 0.08 + HIDE(x, y) * 0.8 }));
  for (let i = 0; i < 10; i++) { const x = 184 + i * 5.4; a.poly([[x - 1.5, jy - 1 + drop * (i / 10)], [x + 1.5, jy - 1 + drop * (i / 10)], [x + 0.4, jy - 6 + drop * (i / 10)]], R.bone, { z: 14, shade: () => 0.84 }); if (gape > 0.2 && i < 9) { const [ux, uy] = H(x + 2.4, gy - 19); a.px(ux, uy, '#857a6b'); a.px(ux, uy + 1, '#54504f'); } }
  for (const [x0, y0, x1, y1] of [[206, -76, 232, -58], [200, -70, 224, -50], [214, -40, 238, -34], [186, -62, 196, -44]]) a.line(...H(x0, gy + y0), ...H(x1, gy + y1), R.frost, { z: 28, tone: 0.55 }); // old scars
  for (const [x, y, r] of [[176, -74, 3], [184, -78, 2.4], [170, -66, 2.2], [120, -70, 3], [128, -72, 2.2], [60, -44, 2.6]]) { const [bx, by] = H(x, gy + y), q = x > 150 ? [bx, by] : [x, gy + y]; a.ball(...q, r, r * 0.9, R.bone, { z: 40, tone: 0.02 }); a.px(q[0], q[1] - 0.4, PIT); }
  const [ex, ey] = H(170, gy - 32).map(round); // the eye is small, and has not closed
  a.ball(ex, ey, 7, 5.6, R.frost, { z: 50, rz: 2, tone: -0.06, tex: speck(3, 0.3, 0.6) }); a.ball(ex, ey, 4.6, 3.6, R.ink, { z: 54, rz: 1, tone: -0.4 });
  for (let j = -1; j < 2; j++) for (let i = -2; i < 3; i++) if (abs(i) + abs(j) < 3) a.px(ex + i, ey + j, abs(i) + abs(j) < 2 ? (hurt ? HOT : EYE) : hurt ? '#e8604c' : EYE_DIM, true);
  a.px(ex, ey, '#ffffff', true);
  a.group(() => a.poly([[134, gy - 20], [162, gy - 13], [168, gy - 3], [150, gy + 1], [128, gy - 6]], R.whale, { z: 38, bulge: 3, shade: (x, y, u, v) => 0.64 - v * 0.34 })); // flipper
  // Irons, and the lines that go up from them
  ship(a, 96, gy - 66 + breath, -0.045, { t, hurt, fill: 0.15 });
  for (const [x, y, dx, dy, up] of [[148, -58, 9, -17, 0], [132, -46, 4, -19, 1], [118, -58, -5, -16, 1], [64, -40, -8, -16, 1], [196, -80, 8, -15, 0]]) { const [bx, by] = x > 160 ? H(x, gy + y) : [x, gy + y]; a.limb(bx, by, 0.9, bx + dx, by + dy, 1, R.wood, { z: 44, tone: 0.1 }); if (up) a.line(bx, by, bx + (x > 100 ? -6 : 8), gy - 82, R.canvas, { z: 43, tone: 0.55 }); }
  // Frost and torn-up ice along the bottom of it all
  for (let i = 0; i < 24; i++) { const x = 26 + i * 9 + hash(i, 5, 5) * 4; if (x < 178) icicle(a, x, gy - 14 + abs(x - 110) * 0.05 + hash(i, 6, 6) * 4, 4 + hash(i, 7, 7) * 6, 42); }
  for (let i = 0; i < 15; i++) { const x = 20 + i * 11.4 + hash(i, 8, 8) * 5, h = 4 + hash(i, 9, 9) * 9, w0 = 6 + hash(i, 3, 9) * 7; a.poly([[x, gy + 3], [x + 2, gy + 3 - h], [x + w0 * 0.7, gy + 1 - h], [x + w0, gy + 3]], R.ice, { z: 48, shade: (px, py, u, v) => 0.9 - v * 0.34 - u * 0.2 }); }
  return a.finish();
}
