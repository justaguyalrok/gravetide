// The dead of the Unlit Mile. Same manners as foes.mjs: they face right, stand on H - 3, and take
// t from 0 to 1 once round a cycle.
import { Art, TAU, lerp, clamp, hash, noise } from './pixel.mjs';
import { R } from './palette.mjs';

const EYE = '#fbe6ff', EYE_DIM = '#b57be8', HOT = '#ffb27a', HOT_DIM = '#e8604c', PIT = '#120b16', TEETH = '#e0d2ac';
const { sin, cos, abs, max, min, floor, round, PI } = Math;

const speck = (seed, amt, f = 0.5) => (x, y) => (noise(x * f, y * f, seed) - 0.5) * amt;
// Weed: whoever was drowned here has never quite got rid of it.
const weed = (a, x, y, len, z, s) => a.chain([[x, y, 0.9], [x - 0.8 + s * 0.5, y + len * 0.5, 0.8], [x - 0.4 + s, y + len, 0.45]], R.kelp, { z, tone: 0.06 });

// Holidaymakers, out to take the air. 0 has his good coat on, 1 her parasol, and 2 only wanted a bathe.
export function stroller({ t = 0, variant = 0 } = {}) {
  const a = new Art(variant === 1 ? 44 : 36, variant === 1 ? 54 : 40), gx = variant === 1 ? 20 : 15, gy = a.h - 3, ph = t * TAU, bob = -abs(sin(ph)) * 0.8, sw = sin(ph) * 1.1, cx = gx + sw * 0.3, cy = gy + bob, skin = R.drownedPale;
  const hx = round(cx + 1.6), hy = round(cy - 24.6 + sin(ph * 2) * 0.3);
  const leg = (p, side, z, cloth, bare) => { const fx = gx + side * 1.8 + cos(p) * 3, fy = gy - 0.9 - max(0, sin(p)) * 1.8; a.group(() => { a.limb(cx + side * 1.6, cy - 9, 2, fx, fy, 1.4, cloth, { z, tone: -0.1 }); if (bare) a.limb(lerp(cx + side * 1.6, fx, 0.45), lerp(cy - 9, fy, 0.45), 1.5, fx, fy, 1.3, skin, { z: z + 0.3, tone: -0.06 }); a.limb(fx - 0.3, fy, 1.3, fx + 2.4, fy + 0.3, 1, bare ? skin : R.ink, { z: z + 0.5, tone: 0.2 }); }); };
  if (variant === 1) {
    // Skirts, with a bustle that has taken on water
    a.group(() => { a.ball(cx - 5.4, cy - 11.6, 4.6, 4.2, R.slate, { z: -3, tone: -0.1 }); a.body(cy - 14, cy - 0.4, (v) => [cx - lerp(3.6, 8.4, v ** 0.8) - sw * v * 0.7, cx + lerp(3, 6.8, v) - sw * v * 0.7], R.slate, { z: 0, rz: 6, tone: 0.02, tex: (x, y, u, v) => sin(x * 1.15 + v * 1.4 + sw) * 0.13 * v + (v > 0.84 ? -0.24 : 0) }); });
    for (let i = 0; i < 5; i++) a.px(cx - 7 + i * 3 - sw * 0.7, cy - 1 - (i % 2), '#2d3d47');
    a.line(cx - 7, cy - 4, cx + 5.6, cy - 3.6, R.plum, { z: 9, tone: 0.55 });
    a.group(() => a.body(cy - 21, cy - 13, (v) => { const b = 4.2 - sin(v * PI) * 1; return [cx - b, cx + b * 0.94]; }, R.plum, { z: 3, rz: 4, tone: 0.06 }));
    for (let i = 0; i < 3; i++) a.px(cx + 1.6, cy - 19 + i * 2, '#c49aa4');
    a.ball(hx, hy + 1, 3.6, 3.9, skin, { z: 8, rz: 3, tone: 0.1 });
    a.ball(hx - 2.4, hy + 1.6, 2.6, 3.2, R.leather, { z: 7, tone: 0.1 }); // hair, down
    a.group(() => { a.ball(hx - 0.2, hy - 1.8, 5.2, 1.5, R.plum, { z: 12, rz: 1, tone: 0.12 }); a.ball(hx - 0.6, hy - 3, 3.2, 2, R.plum, { z: 13, tone: 0.02 }); });
    a.px(hx - 2.4, hy - 3.4, '#f0e0bf'); a.px(hx - 3.4, hy - 4.4, '#cdb9a5'); a.px(hx - 4.4, hy - 4.4, '#9c8a88'); // one feather
    a.px(hx + 1, hy + 1, PIT); a.px(hx + 2, hy + 1, EYE, true); a.px(hx + 3.6, hy + 1, EYE_DIM, true); a.px(hx + 1, hy + 2, PIT); a.px(hx + 2, hy + 3.4, PIT); a.px(hx + 3, hy + 3.4, PIT);
    // The parasol, over her shoulder. One gore of it has gone.
    const px = cx + 7, py = cy - 14.6 + sw * 0.4, tx = cx - 2.6 + sw * 0.5, ty = cy - 44 + sw * 0.3;
    a.limb(px, py + 1, 0.65, tx, ty - 1, 0.55, R.wood, { z: -6, tone: 0.1 });
    a.group(() => { for (let i = 0; i < 6; i++) if (i !== 1) a.ball(tx, ty + 9, 14.4, 11, i & 1 ? R.bone : R.coral, { z: -12, rz: 8, tone: i & 1 ? -0.14 : -0.16, cut: (x, y) => y > (floor((x + 41.4) / 2.4) & 1 ? -1 : 0.4) || floor(3 + (x / (14.4 * Math.sqrt(max(0.05, 1 - (y / 11) ** 2)))) * 3) !== i }); });
    for (const x of [-9.6, -5]) a.line(tx + x, ty + 8, tx, ty - 1, R.steel, { z: -14, tone: 0.5 });
    a.px(tx, ty - 3, '#ecce73'); a.px(tx, ty - 4, '#c2953e');
    a.group(() => { a.limb(cx + 1.4, cy - 19.6, 1.9, cx + 4.4, cy - 15.6, 1.6, R.plum, { z: 18, tone: 0.1 }); a.limb(cx + 4.4, cy - 15.6, 1.5, px, py, 1.2, skin, { z: 19, tone: 0.1 }); });
    return a.finish();
  }
  if (variant === 2) {
    leg(ph + PI, -1, -8, R.navy, true); leg(ph, 1, -6, R.navy, true);
    a.group(() => a.limb(cx + 1, cy - 19, 1.7, cx + 6.6, cy - 14 + sw * 0.6, 1.3, skin, { z: -4, tone: -0.14 }));
    const wide = (v) => 4.4 + sin(v * PI * 0.94) * 1.5;
    a.group(() => { a.body(cy - 21, cy - 7, (v) => [cx - wide(v), cx + wide(v)], R.bone, { z: 0, rz: 6 }); for (let i = 0; i < 4; i++) a.body(cy - 20 + i * 4, cy - 18 + i * 4, (v) => { const b = wide((1 + i * 4 + v * 2) / 14); return [cx - b, cx + b]; }, R.navy, { z: 1, rz: 6, tone: 0.06 }); });
    a.px(cx + 1.6, cy - 18, '#ebddbb'); a.px(cx + 1.6, cy - 15, '#ebddbb');
    a.group(() => { a.limb(cx - 2, cy - 19, 2, cx + 3.4, cy - 13.6 - sw * 0.5, 1.6, skin, { z: 12, tone: 0.06 }); a.limb(cx + 3.4, cy - 13.6 - sw * 0.5, 1.5, cx + 9.4, cy - 14.4 - sw, 1.3, skin, { z: 13, tone: 0.1 }); });
    a.ball(cx + 10.4, cy - 14.4 - sw, 1.5, 1.4, skin, { z: 14, tone: 0.12 });
    a.ball(hx, hy, 3.9, 4.2, skin, { z: 8, rz: 4, tone: 0.1 });
    a.group(() => { a.ball(hx - 0.2, hy - 2.6, 7, 1.7, R.canvas, { z: 13, rz: 1, tone: 0.16 }); a.body(hy - 6.6, hy - 2.6, () => [hx - 4, hx + 3.8], R.canvas, { z: 14, rz: 2, tone: 0.1, tex: (x, y) => ((x + y) % 3 < 1 ? -0.1 : 0.03) }); }); // a straw boater
    a.line(hx - 4, hy - 3.4, hx + 3.6, hy - 3.4, R.coral, { z: 30, tone: 0.5 });
    a.chain([[hx + 0.4, hy + 2.2, 0.9], [hx + 2.4, hy + 1.8, 1.1], [hx + 5, hy + 1, 0.6]], R.leather, { z: 15, tone: 0.2 }); // the moustache is still waxed
    weed(a, hx - 4.6, hy - 1, 8, 16, sw * 0.6);
  } else {
    leg(ph + PI, -1, -8, R.slate); leg(ph, 1, -6, R.slate);
    a.group(() => a.limb(cx + 0.6, cy - 19, 1.9, cx + 5.6, cy - 14.6 + sw * 0.4, 1.6, R.plum, { z: -4, tone: -0.2 }));
    // The coat, open, with tails
    a.group(() => a.body(cy - 21, cy - 4.6, (v) => [cx - lerp(4.6, 7, v) - max(0, v - 0.6) * sw * 1.6, cx + lerp(4.4, v > 0.55 ? 2.4 : 5, v)], R.plum, { z: 0, rz: 6, tone: 0.02, tex: (x, y, u, v) => (v > 0.6 && abs(u + 0.3) < 0.12 ? -0.24 : 0) }));
    a.poly([[cx + 0.4, cy - 20.6], [cx + 4, cy - 20.6], [cx + 3.6, cy - 11], [cx + 1.4, cy - 11]], R.bone, { z: 8, shade: (x, y, u, v) => 0.6 - v * 0.3 }); a.px(cx + 2, cy - 19.6, '#66202f'); a.px(cx + 3, cy - 19.6, '#a33a40');
    a.ball(hx, hy, 3.9, 4.3, skin, { z: 8, rz: 4, tone: 0.16 });
    a.ball(hx - 2.8, hy + 1.6, 1.7, 3, R.leather, { z: 11, tone: 0.06 }); // whiskers
    a.group(() => { a.ball(hx - 0.2, hy - 2.8, 6.2, 1.5, R.ink, { z: 13, rz: 1, tone: 0.42 }); a.body(hy - 9.6, hy - 2.8, (v) => [hx - 4 + v * 0.6, hx + 3.8 - v * 0.6], R.ink, { z: 14, rz: 3, tone: 0.36, tex: (x) => (x === hx - 2 ? 0.3 : 0) }); });
    a.line(hx - 3.6, hy - 4, hx + 3, hy - 4, R.plum, { z: 30, tone: 0.66 });
    weed(a, hx - 5, hy - 2.6, 9, 31, sw); weed(a, hx - 3.4, hy - 2.6, 5, 31, sw * 0.7);
    // and his cane
    const kx = cx + 10.4 + sw * 0.6, ky = cy - 13.4 - sw * 0.7;
    a.limb(kx - 0.4, ky - 1, 0.75, kx + 2.6 - sw, gy - 1 - max(0, sw) * 1.2, 0.6, R.wood, { z: 14, tone: 0.16 }); a.ball(kx - 0.6, ky - 1.8, 1.3, 1.2, R.brass, { z: 15, tone: 0.1 });
    a.group(() => { a.limb(cx - 1.4, cy - 19, 2.2, cx + 4, cy - 13.6 - sw * 0.4, 1.8, R.plum, { z: 12, tone: 0.1 }); a.limb(cx + 4, cy - 13.6 - sw * 0.4, 1.7, kx - 1, ky, 1.4, R.plum, { z: 12, tone: 0.06 }); a.ball(kx - 0.4, ky, 1.4, 1.3, skin, { z: 16, tone: 0.1 }); });
  }
  a.px(hx + 0.6, hy - 0.4, PIT); a.px(hx + 0.6, hy + 0.6, PIT); a.px(hx + 2.6, hy + 0.6, PIT);
  a.px(hx + 1.6, hy - 0.4, EYE, true); a.px(hx + 3.4, hy - 0.4, EYE_DIM, true);
  if (!variant) { a.px(hx + 1.6, hy + 2.6, PIT); a.px(hx + 2.6, hy + 2.6, PIT); }
  return a.finish();
}

// It has eaten so much gaslight that some of it shows.
export function moth({ t = 0 } = {}) {
  const a = new Art(36, 30), ph = t * TAU, gx = 18, cy = 17 - sin(ph) * 1.6, up = sin(ph), far = R.gauze;
  const wing = (s, z, tone) => { // two to a side: the great one goes up and down, the small one drags after it
    const lift = up * 8.4, x = gx - 0.6;
    a.poly([[x, cy - 1.6], [x + s * 5, cy - 6 - lift * 0.7], [x + s * 12.4, cy - 8 - lift], [x + s * 14.6, cy - 4 - lift * 0.86], [x + s * 11, cy + 0.4 - lift * 0.4], [x + s * 4, cy + 1.6]], far, { z, shade: (px, py, u, v) => tone - v * 0.16 + (floor(px) % 3 === 0 || floor(py) % 3 === 0 ? -0.14 : 0.06) });
    a.poly([[x, cy + 0.4], [x + s * 8.4, cy - lift * 0.2], [x + s * 9.6, cy + 4 - lift * 0.1], [x + s * 5.6, cy + 6.6], [x + s * 1, cy + 3]], far, { z: z - 1, shade: (px, py, u, v) => tone - 0.18 - v * 0.14 + (floor(px + py) % 3 === 0 ? -0.1 : 0) });
    const ex = round(x + s * 9.6), ey = round(cy - 4.4 - lift * 0.8); // and it stares with its wings
    a.px(ex, ey, '#e6a934', true); a.px(ex + 1, ey, '#fbdb74', true); a.px(ex, ey + 1, '#a5641f', true); a.px(ex + 1, ey + 1, '#e6a934', true);
    a.px(x + s * 13.4, cy - 6 - lift * 0.94, '#fbdb74', true); a.px(x + s * 12, cy - 3 - lift * 0.7, '#e6a934', true);
  };
  wing(-1, 2, 0.74); wing(1, 1, 0.62);
  a.group(() => { a.ball(gx - 0.6, cy + 3.6, 2.7, 4.4, R.gauze, { z: 8, tone: -0.02, tex: (x, y) => (floor(y) % 2 ? -0.16 : 0.08) }); a.ball(gx - 0.4, cy - 1.8, 2.9, 2.7, R.gauze, { z: 9, tone: 0.1, tex: speck(3, 0.3, 1) }); });
  a.px(gx - 1, cy + 5, '#fbdb74', true); a.px(gx - 1, cy + 3, '#ffb27a', true);
  a.ball(gx + 0.4, cy - 5, 2.3, 2, R.leather, { z: 11, tone: 0.16 });
  for (const s of [-1, 1]) { a.line(gx + 0.6 + s, cy - 6.6, gx + 1 + s * 4.4, cy - 10.6 + up, R.sepia, { z: 12, tone: 0.8 }); a.px(gx + 1 + s * 5, cy - 9.6 + up, '#b08f62'); }
  a.px(gx, cy - 5, EYE, true); a.px(gx + 2, cy - 5, EYE, true); a.px(gx + 1, cy - 4, EYE_DIM, true);
  return a.finish();
}

// It used to be drawn into the sea by a horse, so that nobody need be seen. Somebody is still inside, and in a hurry.
export function machine({ t = 0 } = {}) {
  const a = new Art(78, 70), gx = 34, gy = a.h - 3, ph = t * TAU, rock = sin(ph) * 0.05, jolt = -abs(sin(ph)) * 1.2, cx = gx - 3, cy = gy - 11 + jolt;
  const P = (x, y) => [cx + x - y * rock, cy + y + x * rock]; // the hut rocks on its axles
  const wheel = (x, z, tone) => { const y = gy - 10, r = 10; a.group(() => { for (let i = 0; i < 40; i++) { const g = (i / 40) * TAU, h = ((i + 1) / 40) * TAU; a.limb(x + cos(g) * (r - 1), y + sin(g) * (r - 1), 1.35, x + cos(h) * (r - 1), y + sin(h) * (r - 1), 1.35, R.wood, { z, tone: tone + (i % 5 === 0 ? -0.18 : 0.04) }); } for (let i = 0; i < 6; i++) { const g = (i / 6) * TAU + t * TAU / 3; a.limb(x, y, 0.8, x + cos(g) * (r - 1.6), y + sin(g) * (r - 1.6), 0.7, R.wood, { z: z - 0.4, tone: tone - 0.06 }); } }); a.ball(x, y, 2.3, 2.3, R.iron, { z: z + 2, tone: tone + 0.16 }); };
  wheel(gx - 14, -14, -0.24); wheel(gx + 12, -14, -0.24);
  // Boards, striped as they were for the season of the flood
  const [w0, w1, h] = [-23, 17, 31];
  a.poly([P(w0, 0), P(w1, 0), P(w1, -h), P(w0, -h)], R.canvas, { z: 0, bulge: 2, shade: (x, y) => { const u = x - cx, k = floor((u + 60) / 5) & 1, row = floor((y - cy + 80) / 6); return (k ? 0.62 : 0.4) - (u - w0) / (w1 - w0) * 0.16 + (noise(x * 0.35, y * 0.2, 5) - 0.5) * 0.3 + (y - cy > -5 ? -0.16 : 0) + (hash(row, k, 3) > 0.86 ? -0.12 : 0); } });
  for (let i = 0; i < 4; i++) { const u = -20.5 + i * 10; a.poly([P(u, -1), P(u + 5, -1), P(u + 5, -h), P(u, -h)], R.coral, { z: 2.4, shade: (x, y) => 0.42 - (x - cx - w0) / (w1 - w0) * 0.14 + (noise(x * 0.4, y * 0.22, 9) - 0.5) * 0.34 + (y - cy > -5 ? -0.12 : 0) }); }
  a.poly([P(w0 - 1.6, 1.6), P(w1 + 1.6, 1.6), P(w1 + 1.6, -1.6), P(w0 - 1.6, -1.6)], R.wood, { z: 5, shade: 0.42 });
  // The way in: at the front, and open
  a.poly([P(5, -1), P(16, -1), P(16, -25), P(5, -25)], R.ink, { z: 6, shade: (x, y, u, v) => 0.1 + v * 0.2 }); a.poly([P(4, -26), P(17.4, -26), P(17.4, -24.4), P(4, -24.4)], R.wood, { z: 8, shade: 0.66 }); a.line(...P(4.6, -1), ...P(4.6, -25), R.wood, { z: 8, tone: 0.6 });
  a.poly([P(-13, -14), P(-6, -14), P(-6, -22), P(-13, -22)], R.ink, { z: 6, shade: 0.14 }); a.line(...P(-13, -22), ...P(-6, -22), R.wood, { z: 8, tone: 0.7 }); a.line(...P(-9.6, -14), ...P(-9.6, -22), R.wood, { z: 8, tone: 0.5 }); a.px(...P(-11.6, -18), '#b57be8', true);
  // Roof
  a.poly([P(w0 - 3.4, -h + 1), P(w0 + 4, -h - 9), P(w1 - 4, -h - 9), P(w1 + 4, -h + 1)], R.slate, { z: 10, shade: (x, y, u, v) => 0.68 - u * 0.24 - v * 0.2 + (floor((x + (floor(y / 3) & 1) * 3) / 6) & 1 ? 0.04 : -0.06) + (floor(y) % 3 === 0 ? -0.12 : 0) });
  a.line(...P(w0 - 3.4, -h + 1), ...P(w1 + 4, -h + 1), R.wood, { z: 14, tone: 0.72 });
  for (let i = 0; i < 6; i++) { const p = P(w0 - 1 + i * 7.4, -h + 2); a.poly([p, [p[0] + 5, p[1]], [p[0] + 2.5, p[1] + 3.4]], R.bone, { z: 13, shade: 0.52 }); } // scallops
  weed(a, ...P(-22, -h + 2), 13, 15, sin(ph) * 1.6); weed(a, ...P(-17, -h + 2), 8, 15, sin(ph + 1)); weed(a, ...P(12, -h + 2), 6, 15, sin(ph + 2));
  wheel(gx - 17, 16, 0.04); wheel(gx + 9, 16, 0.04);
  // Whoever is in there. He pulls it along by the ground, hand over hand.
  const ex = round(P(11, -17)[0]), ey = round(P(11, -17)[1]);
  a.ball(ex + 0.6, ey + 1.4, 4, 4.8, R.drownedPale, { z: 9, rz: 1, tone: -0.22 });
  for (const [x, c] of [[-1, EYE], [0, EYE], [3, EYE_DIM]]) a.px(ex + x, ey, c, true); a.px(ex - 1, ey + 1, EYE_DIM, true); for (let i = 0; i < 4; i++) a.px(ex - 1 + i, ey + 4, i & 1 ? PIT : TEETH);
  const arm = (p, z, tone) => { const reach = cos(p), up = max(0, sin(p)), sx = P(11, -9)[0], sy = P(11, -9)[1], fx = gx + 32 + reach * 7, fy = gy - 1.6 - up * 8, mx = (sx + fx) / 2 + 1, my = min(sy, fy) - 5 - up * 3; a.group(() => { a.limb(sx, sy, 3, mx, my, 2.7, R.navy, { z, tone: tone + 0.04, tex: (x) => (floor(x / 2) & 1 ? 0.44 : 0) }); a.limb(mx, my, 2.4, fx, fy, 1.9, R.drownedPale, { z: z + 1, tone }); a.ball(fx + 1, fy + 0.2, 2.8, 1.9, R.drownedPale, { z: z + 2, tone: tone + 0.06 }); }); for (let i = 0; i < 3; i++) a.px(fx + 3.4, fy - 0.8 + i, '#b8cbcd'); };
  arm(ph + PI, 12, -0.14); arm(ph, 24, 0.06);
  return a.finish();
}

// He was never satisfied with a likeness. walk: with it all over his shoulder. pose: 0 to 1 while he gets ready; flash: the powder has gone off.
export function photographer({ t = 0, pose = 0, flash = 0 } = {}) {
  const a = new Art(56, 50), gx = 18, gy = a.h - 3, ph = t * TAU, still = pose > 0 || flash > 0, bob = still ? 0 : -abs(sin(ph)) * 0.9, sw = still ? 0 : sin(ph), cx = gx + sw * 0.4 - (still ? 3 : 0), cy = gy + bob;
  const leg = (p, side, z) => { const c = still ? side * 0.8 : cos(p), u = still ? 0 : max(0, sin(p)), fx = gx - (still ? 3 : 0) + side * 1.4 + c * 3, fy = gy - 0.9 - u * 1.8; a.group(() => { a.limb(cx + side * 1.4, cy - 10, 2, fx, fy, 1.4, R.sepia, { z, tone: -0.14 }); a.limb(fx - 0.3, fy, 1.3, fx + 2.3, fy + 0.3, 1, R.ink, { z: z + 0.5, tone: 0.24 }); }); };
  leg(ph + PI, -1, -8); leg(ph, 1, -6);
  const lean = still ? 3.4 : 0, tail = (v) => [cx + lean * (1 - v) - lerp(4.2, 5.8, v), cx + lean * (1 - v) + lerp(4, 4.8, v)];
  a.group(() => a.body(cy - 20, cy - 6, tail, R.sepia, { z: 0, rz: 5, tone: 0.02, tex: (x, y) => ((floor(x) + floor(y / 2)) % 4 === 0 ? 0.1 : 0) }));
  const box = (x, y, r, z) => { // the camera, looking along r
    const c = cos(r), s = sin(r), Q = (d, o) => [x + c * d - s * o, y + s * d + c * o];
    a.poly([Q(-4.4, -4), Q(3, -4), Q(3, 4), Q(-4.4, 4)], R.umber, { z, shade: (px, py, u, v) => 0.62 - v * 0.28 - u * 0.06 }); a.line(...Q(-4.4, -4), ...Q(3, -4), R.brass, { z: z + 1, tone: 0.7 }); a.line(...Q(3, -4), ...Q(3, 4), R.brass, { z: z + 1, tone: 0.5 });
    a.limb(...Q(3, 0), 2.7, ...Q(6.4, 0), 2.3, R.leather, { z: z + 0.5, tone: 0.12, tex: (px, py) => (floor(px + py) & 1 ? -0.12 : 0.04) }); a.ball(...Q(7.6, 0), 2.1, 2.1, R.brass, { z: z + 2, tone: 0.06 });
    a.px(...Q(8, 0), EYE, true); a.px(Q(8, 0)[0], Q(8, 0)[1] - 1, EYE_DIM, true);
  };
  if (!still) {
    a.group(() => a.limb(cx + 0.6, cy - 18.6, 1.7, cx + 6, cy - 14 + sw * 0.6, 1.4, R.sepia, { z: -4, tone: -0.2 }));
    for (const o of [-1.4, 0, 1.4]) a.limb(cx + 6 + o * 0.6, cy - 12 + o, 0.65, cx - 9 + o * 0.4, cy - 27 + o * 1.4, 0.6, R.wood, { z: 14 + o, tone: 0.12 + o * 0.05 });
    box(cx - 11, cy - 29, -2.36, 16);
    a.group(() => { a.limb(cx - 1.6, cy - 18.6, 2, cx + 3.4, cy - 13.6, 1.7, R.sepia, { z: 19, tone: 0.1 }); a.ball(cx + 4.4, cy - 13.4, 1.6, 1.5, R.drownedPale, { z: 21, tone: 0.1 }); });
  } else {
    const kx = cx + 15, ky = cy - 21; // the tripod, planted
    for (const [d, z] of [[-6.4, 6], [1, 2], [6.6, 7]]) a.limb(kx, ky + 3, 0.8, kx + d, gy - 0.8, 0.65, R.wood, { z, tone: z > 4 ? 0.14 : -0.04 });
    box(kx, ky, 0, 14);
    a.group(() => { a.ball(kx - 8, ky + 1, 6.6, 6.4, R.ink, { z: 15, rz: 4, tone: 0.34, tex: (x, y) => sin(x * 0.9 + y * 0.4) * 0.12 }); a.body(ky + 2, ky + 11 - flash * 2, (v) => [kx - 14 + v * 1.4, kx - 3 - v * 2.4], R.ink, { z: 14, rz: 4, tone: 0.3, tex: (x, y) => sin(x * 1.1) * 0.14 }); }); // he is under there
    const hx = cx + 3, hy = cy - 24 - pose * 9 - flash * 2; // and holds up the powder
    a.group(() => { a.limb(cx + 1, cy - 18, 1.9, cx + 2.4, cy - 22 - pose * 3, 1.7, R.sepia, { z: 20, tone: 0.1 }); a.limb(cx + 2.4, cy - 22 - pose * 3, 1.6, hx, hy, 1.4, R.drownedPale, { z: 21, tone: 0.12 }); });
    a.limb(hx, hy, 0.8, hx + 0.6, hy - 6, 0.8, R.wood, { z: 22, tone: 0.1 }); a.poly([[hx - 5.4, hy - 6.6], [hx + 6.4, hy - 6.6], [hx + 6.4, hy - 8.4], [hx - 5.4, hy - 8.4]], R.steel, { z: 23, shade: 0.7 });
    if (flash) { const f = flash; for (let i = 0; i < 46; i++) { const g = hash(i, 1, 4) * TAU, d = hash(i, 2, 4) ** 0.6 * 9 * f; a.px(hx + 0.5 + cos(g) * d * 1.2, hy - 11 * f - 1 + sin(g) * d * 0.9, d < 3.4 ? '#ffffff' : d < 6 ? '#fff4bf' : '#ffd0a8', true); } }
    else { for (let i = 0; i < 9; i++) a.px(hx - 4 + i, hy - 9 - (i % 3 === 1 ? 1 : 0), '#dce8df'); if (pose >= 1) { a.px(hx + 5, hy - 10, '#fff4bf', true); a.px(hx + 6, hy - 11, HOT, true); a.px(hx + 5, hy - 12, HOT_DIM, true); } }
    return a.finish();
  }
  const hx = round(cx + 1.8), hy = round(cy - 24);
  a.ball(hx, hy, 3.8, 4.2, R.drownedPale, { z: 22, rz: 3, tone: 0.08 });
  a.group(() => { a.ball(hx - 0.2, hy - 2.4, 5.8, 1.5, R.sepia, { z: 25, rz: 1, tone: 0.06 }); a.ball(hx - 0.3, hy - 4, 4.2, 3.4, R.sepia, { z: 26, tone: 0.06, cut: (x, y) => y > 1.4 }); });
  a.chain([[hx + 0.6, hy + 2.4, 0.9], [hx + 2.2, hy + 4.6, 1.4], [hx + 2, hy + 6.6, 0.7]], R.canvas, { z: 27, tone: 0 }); // a pointed beard
  a.px(hx + 0.6, hy, PIT); a.px(hx + 1.6, hy, EYE, true); a.px(hx + 3.4, hy, EYE_DIM, true); a.px(hx + 1.6, hy + 1, '#ecce73'); a.px(hx + 2.6, hy, '#c2953e'); // pince-nez
  return a.finish();
}

// He was the first on the Mile to own one, and it threw him off the end of the pier. mode: ride, ring or rush.
export function rider({ t = 0, mode = 'ride' } = {}) {
  const a = new Art(64, 70), gx = 32, gy = a.h - 3, ph = t * TAU, rush = mode === 'rush', ring = mode === 'ring', r = 16, wx = gx + 5, wy = gy - r, bx = gx - 18, by = gy - 5.4, turn = rush ? t * TAU : ph / 2;
  const hoop = (x, y, rad, th, z, tone) => { const n = round(rad * 4); for (let i = 0; i < n; i++) { const g = (i / n) * TAU, q = ((i + 1) / n) * TAU; a.limb(x + cos(g) * rad, y + sin(g) * rad, th, x + cos(q) * rad, y + sin(q) * rad, th, R.steel, { z, tone }); } };
  a.group(() => hoop(wx, wy, r - 0.8, 1, 0, 0.1));
  if (rush) for (let i = 0; i < 60; i++) { const g = hash(i, 5, 1) * TAU, d = 3 + hash(i, 6, 1) * 10; if ((i + round(t * 3)) % 3) a.px(wx + cos(g) * d, wy + sin(g) * d, i % 4 ? '#41525c' : '#6c818a'); }
  else for (let i = 0; i < 10; i++) { const g = (i / 10) * TAU + turn; a.line(wx + cos(g) * 2, wy + sin(g) * 2, wx + cos(g) * (r - 2), wy + sin(g) * (r - 2), R.steel, { z: -2, tone: 0.5 }); }
  a.ball(wx, wy, 2.2, 2.2, R.brass, { z: 6, tone: 0.1 });
  a.group(() => hoop(bx, by, 4.6, 0.95, 0, 0.04)); a.ball(bx, by, 1.2, 1.2, R.brass, { z: 4 });
  a.chain([[wx + 1, wy - r - 3, 1.1], [wx - 6, wy - r - 1, 1.1], [wx - 14, wy - 7, 1.1], [bx, by, 0.9]], R.iron, { z: 3, tone: 0.16 }); // the backbone
  a.limb(wx + 1, wy - r - 3.4, 1, wx, wy, 0.9, R.iron, { z: 8, tone: 0.16 });
  a.line(wx + 1, wy - r - 4, wx + 5, wy - r - 6, R.steel, { z: 12, tone: 0.8 }); a.ball(wx + 6, wy - r - 6.4, 1.3, 1.2, R.leather, { z: 13 }); // handlebar
  a.px(wx + 3, wy - r - 7, '#fff3bd'); a.px(wx + 3, wy - r - 6, '#c2953e'); // the bell
  a.poly([[wx + 6, wy - r - 4], [wx + 10, wy - r - 4], [wx + 10, wy - r + 1], [wx + 6, wy - r + 1]], R.brass, { z: 14, shade: 0.5 }); for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) a.px(wx + 7 + i, wy - r - 3 + j, i || j === 1 ? EYE : EYE_DIM, true); a.px(wx + 8, wy - r - 5, '#ecce73'); // and the lamp
  const lean = rush ? 5 : ring ? -2.4 - t : sin(ph) * 0.4, sx = wx - 4, sy = wy - r - 3.4; // the saddle
  a.limb(sx - 2.4, sy + 0.4, 1.2, sx + 2, sy + 0.2, 1, R.leather, { z: 9, tone: 0.1 });
  const pedal = (o) => [wx + cos(turn * (rush ? 1 : 2) + o) * 4.6, wy + sin(turn * (rush ? 1 : 2) + o) * 4.6], leg = (o, z, tone) => { const [fx, fy] = pedal(o), kx = (sx + fx) / 2 + 5, ky = (sy + fy) / 2 - 1; a.group(() => { a.limb(sx, sy - 1.4, 2.2, kx, ky, 1.7, R.plum, { z, tone }); a.limb(kx, ky, 1.5, fx, fy, 1.2, R.bone, { z, tone: tone + 0.02, tex: (x, y) => (floor(y) & 1 ? -0.1 : 0) }); a.limb(fx - 1, fy + 0.6, 1.2, fx + 2, fy + 0.6, 1, R.ink, { z: z + 1, tone: 0.3 }); }); };
  leg(PI, -4, -0.2); leg(0, 14, 0.06);
  const tx = sx + 0.6 + lean, ty = sy - 12 + (rush ? 3 : 0), hx = round(tx + 1.8 + lean * 0.4), hy = round(ty - 5);
  a.group(() => { a.limb(sx, sy - 1.6, 3.4, tx, ty, 3.9, R.plum, { z: 10, tone: 0.08, tex: (x, y) => ((floor(x) + floor(y)) % 4 === 0 ? 0.12 : 0) }); });
  const hx1 = wx + 5, hy1 = wy - r - 6.4;
  a.group(() => { a.limb(tx + 0.6, ty + 0.8, 1.9, (tx + hx1) / 2, (ty + hy1) / 2 + 2, 1.6, R.plum, { z: 18, tone: 0.12 }); a.limb((tx + hx1) / 2, (ty + hy1) / 2 + 2, 1.5, hx1 - (ring ? 2 : 0), hy1 - (ring ? 1 + (round(t * 3) & 1) : 0), 1.3, R.drownedPale, { z: 19, tone: 0.1 }); });
  // A muffler, which was the trouble in the first place
  const f = rush ? 1.7 : 1, q = sin(ph * (rush ? 1 : 1) + 1);
  a.chain([[hx - 1, hy + 3.6, 1.7], [hx - 7 * f, hy + 3.4 + q, 1.6], [hx - 13 * f, hy + 5 - q * 1.6, 1.3], [hx - 18 * f, hy + 3.4 + q * 2, 0.7]], R.coral, { z: 9, tone: 0.04, tex: (x) => (floor(x / 3) & 1 ? 0.12 : -0.08) });
  a.ball(hx, hy, 3.9, 4.2, R.drownedPale, { z: 20, rz: 3, tone: 0.1 }); a.ball(hx - 0.4, hy - 2.4, 4.6, 2.8, R.umber, { z: 23, tone: 0.06, cut: (x, y) => y > 1.2 }); a.limb(hx + 1.6, hy - 1.6, 1, hx + 5.4, hy - 1.2, 0.8, R.umber, { z: 24, tone: 0.1 }); // a tweed cap
  a.limb(hx + 0.8, hy + 2, 0.9, hx + 3.6, hy + 2.6, 0.7, R.leather, { z: 25, tone: 0.2 });
  a.px(hx + 0.8, hy + 0.4, PIT); a.px(hx + 1.8, hy + 0.4, EYE, true); a.px(hx + 3.6, hy + 0.4, EYE_DIM, true);
  if (rush) { a.px(hx + 0.8, hy + 0.4, EYE_DIM, true); a.px(hx - 0.4, hy + 0.4, '#7350b0', true); }
  return a.finish();
}

// Somebody cried for a whole afternoon when this one went. Three colours.
export function balloon({ t = 0, variant = 0 } = {}) {
  const a = new Art(28, 48), ph = t * TAU, gx = 14, cy = 14 + sin(ph) * 1.2, sway = sin(ph - 0.7), ramp = [R.coral, R.violet, R.brine][variant];
  a.chain([[gx, cy + 11, 0.5], [gx + sway * 1.4, cy + 17, 0.5], [gx - 1.4 + sin(ph - 1.6) * 2, cy + 23, 0.5], [gx + 0.6 + sin(ph - 2.6) * 2.4, cy + 29, 0.5]], R.canvas, { z: 0, tone: 0.1 });
  const ex = gx + 0.6 + sin(ph - 2.6) * 2.4, ey = cy + 29; // whoever let go is still holding on
  a.group(() => { a.ball(ex, ey + 1.4, 1.7, 1.9, R.drownedPale, { z: 3, tone: 0.08 }); a.limb(ex, ey + 2.4, 1.2, ex - 0.6, ey + 4.4, 1, R.drownedPale, { z: 2, tone: -0.1 }); }); a.px(ex - 1, ey + 0.4, '#58708a');
  a.group(() => { a.ball(gx, cy, 8.8, 10, ramp, { z: 6, rz: 7, tone: -0.08 }); a.poly([[gx - 2, cy + 9], [gx + 2, cy + 9], [gx + 0.6, cy + 11.4], [gx - 0.6, cy + 11.4]], ramp, { z: 6, shade: 0.4 }); a.ball(gx - 4.2, cy - 5, 1.5, 2.3, ramp, { z: 20, tone: 0.5, rot: 0.5 }); });
  const X = round(gx) + 1, Y = round(cy);
  for (const s of [-3, 3]) { for (let j = -1; j < 2; j++) for (let i = 0; i < 2; i++) a.px(X + s + i, Y + j, PIT); a.px(X + s, Y - 1, EYE, true); a.px(X + s + (s > 0 ? 1 : 0), Y + 2, EYE, true); a.px(X + s + (s > 0 ? 1 : 0), Y + 3, EYE_DIM, true); }
  for (const [x, y] of [[-1, 6], [0, 5], [1, 5], [2, 6]]) a.px(X + x, Y + y, PIT); // it was not a happy afternoon
  return a.finish();
}

// He was only ever shown the one half of the trade. mode: run, hook (t: how far up the pole is), coil, vault (t: how far over he is) or rest.
export function apprentice({ t = 0, mode = 'run' } = {}) {
  const k = 1.35, a = new Art(108, 104), gx = 44, gy = a.h - 3, ph = t * TAU, run = mode === 'run', air = mode === 'vault', low = mode === 'coil' ? 0.4 + t * 0.6 : 0, pant = mode === 'rest';
  const bob = run ? -abs(sin(ph)) * 3 : pant ? sin(ph) * 0.8 : 0, lean = run ? 3.4 : low ? -3 * low : mode === 'hook' ? -1 : 0, cx = gx + lean * 0.4, cy = gy + bob + low * 5 - (air ? 10 : 0), skin = R.drownedPale;
  const pole = (x0, y0, x1, y1, z = 26) => { // the hook is at the second end, and beside it the snuffer
    const d = Math.hypot(x1 - x0, y1 - y0), c = (x1 - x0) / d, s = (y1 - y0) / d, Q = (u, o) => [x1 + c * u - s * o, y1 + s * u + c * o];
    a.limb(x0, y0, 1.05, x1, y1, 0.95, R.wood, { z, tone: 0.14 }); for (let i = 1; i < 5; i++) { const q = lerp(0.12, 0.95, i / 5); a.ball(lerp(x0, x1, q), lerp(y0, y1, q), 1.5, 1.5, R.brass, { z: z + 0.6, tone: -0.02 }); }
    a.chain([[...Q(0, 0), 1.3], [...Q(4, 0.6), 1.2], [...Q(6.4, 3), 1.1], [...Q(5, 5.6), 1], [...Q(2.2, 5.4), 0.7]], R.steel, { z: z + 1, tone: 0.14 });
    a.poly([Q(-1, -1), Q(3.6, -5.6), Q(0.4, -7), Q(-3.4, -3)], R.brass, { z: z + 1, shade: 0.62 });
  };
  const leg = (p, side, z) => {
    if (air) { const q = side > 0 ? 0.5 : 0, kx = cx - 6 + side * 3 + t * 8, ky = cy - 9 - t * 3; a.group(() => { a.limb(cx - 1 + side * 1.6, cy - 14, 3, kx, ky, 2.5, R.umber, { z, tone: -0.06 }); a.limb(kx, ky, 2.1, kx - 5 + t * 10 + q * 3, ky + 6 - t * 2, 1.7, skin, { z, tone: -0.04 }); a.limb(kx - 6 + t * 10 + q * 3, ky + 7 - t * 2, 2.1, kx - 2 + t * 11 + q * 3, ky + 8 - t * 3, 1.8, R.leather, { z: z + 1, tone: 0.1 }); }); return; }
    const stand = !run, c = stand ? side * (1 + low * 0.4) : cos(p), u = stand ? 0 : max(0, sin(p)), fx = gx + side * 2.4 + c * (stand ? 4 : 8), fy = gy - 1.8 - u * 6, kx = (cx + side * 2 + fx) / 2 + 2.4 + low * 3, ky = (cy - 12 + fy) / 2 - u * 2;
    a.group(() => { a.limb(cx + side * 2, cy - 13, 3, kx, ky, 2.5, R.umber, { z, tone: -0.08 }); a.limb(kx, ky, 2, fx, fy - 1, 1.7, skin, { z, tone: -0.06 }); a.limb(fx - 1, fy, 2.2, fx + 3.8, fy + 0.4, 1.9, R.leather, { z: z + 1, tone: 0.08 }); });
  };
  leg(ph + PI, -1, -8); leg(ph, 1, -6);
  const sx = cx + lean, sy = cy - 27; // shoulders
  // where his hands are, and so where the pole is
  let h1, h2, p0, p1;
  if (mode === 'hook') { const r = lerp(-0.7, -1.36, t); h1 = [sx + 7, sy + 1 - t * 7]; h2 = [sx + 3, sy + 8 - t * 6]; p0 = [h2[0] - cos(r) * 13, h2[1] - sin(r) * 13]; p1 = [h2[0] + cos(r) * 50, h2[1] + sin(r) * 50]; }
  else if (low) { h1 = [sx + 9, sy + 1]; h2 = [sx + 7, sy + 9]; p1 = [sx + 4 - low * 4, sy - 33]; p0 = [sx + 17, gy - 1]; }
  else if (air) { h1 = [sx + 5, sy + 6]; h2 = [sx + 3, sy + 12]; const r = lerp(1.9, 2.7, t); p0 = [h1[0] + cos(r) * 26, h1[1] + sin(r) * 26 + 6]; p1 = [h1[0] - cos(r) * 30, h1[1] - sin(r) * 30]; }
  else { h1 = [sx + 7, sy + 11 + bob * 0.3]; h2 = [sx - 5, sy + 13 - bob * 0.3]; const r = pant ? -1.3 : -0.2 + sin(ph) * 0.06; p0 = [h1[0] - cos(r) * (pant ? 18 : 30), h1[1] - sin(r) * (pant ? 18 : 30)]; p1 = [h1[0] + cos(r) * (pant ? 44 : 34), h1[1] + sin(r) * (pant ? 44 : 34)]; if (pant) { p0[1] = gy - 1; } }
  pole(...p0, ...p1);
  a.group(() => { a.limb(sx + 1, sy + 1.4, 2.5, (sx + h1[0]) / 2 + 2, (sy + h1[1]) / 2 + 3, 2.1, R.canvas, { z: -4, tone: -0.2 }); a.limb((sx + h1[0]) / 2 + 2, (sy + h1[1]) / 2 + 3, 1.9, ...h1, 1.6, skin, { z: -4, tone: -0.1 }); });
  // Shirt, and a waistcoat that was his master's
  a.group(() => a.body(sy - 0.6, cy - 11, (v) => [lerp(sx, cx, v) - 5.4 - sin(v * PI) * 0.8, lerp(sx, cx, v) + 5.6], R.canvas, { z: 0, rz: 6, tone: -0.02 }));
  a.group(() => a.body(sy, cy - 9.4, (v) => [lerp(sx, cx, v) - 5.8 - sin(v * PI) * 1, lerp(sx, cx, v) + 1.4 + v * 1.8], R.plum, { z: 2, rz: 6, tone: 0.04, tex: (x, y) => (floor(y) % 4 === 0 ? -0.08 : 0) })); a.px(lerp(sx, cx, 0.6) + 2, cy - 17, '#ecce73'); a.px(lerp(sx, cx, 0.8) + 2.4, cy - 13, '#ecce73');
  a.line(cx - 6, cy - 11.4, cx + 5, cy - 11.4, R.leather, { z: 12, tone: 0.5 });
  { const lx = cx - 7.6, ly = cy - 6 + (run ? sin(ph) : 0); a.line(cx - 6, cy - 11, lx, ly - 4, R.iron, { z: 13, tone: 0.7 }); a.poly([[lx - 2.4, ly - 4], [lx + 2.4, ly - 4], [lx + 3, ly + 2.6], [lx - 3, ly + 2.6]], R.iron, { z: 14, shade: 0.4 }); a.px(lx - 0.6, ly - 1, '#a5641f', true); a.px(lx + 0.4, ly - 1, '#5a2f1a', true); } // a lantern, turned right down
  a.group(() => { a.limb(sx - 2.6, sy + 1.4, 2.9, (sx + h2[0]) / 2 - 3, (sy + h2[1]) / 2 + 2.4, 2.4, R.canvas, { z: 28, tone: 0.06 }); a.limb((sx + h2[0]) / 2 - 3, (sy + h2[1]) / 2 + 2.4, 2, ...h2, 1.7, skin, { z: 29, tone: 0.08 }); }); a.ball(...h2, 2, 1.9, skin, { z: 31, tone: 0.12 }); a.ball(...h1, 1.9, 1.8, skin, { z: 30, tone: 0.06 });
  // A long neck, and a cap several sizes too large
  const hx = round(sx + 3.4 + (run ? 1.4 : 0) - low), hy = round(sy - 8.6 + (pant ? 2 : 0) + low);
  a.limb(sx + 0.6, sy, 1.9, hx - 0.6, hy + 3, 1.8, skin, { z: 5, tone: -0.12 });
  a.chain([[sx - 3, sy, 1.9], [sx + 1.4, sy + 0.6, 2.1], [sx + 5, sy - 0.4, 1.6]], R.coral, { z: 10, tone: -0.1 });
  a.ball(hx, hy, 4.7, 5.2, skin, { z: 14, rz: 4, tone: 0.1 }); a.ball(hx - 3.4, hy + 0.8, 1.6, 1.9, skin, { z: 17, tone: -0.04 });
  a.group(() => { a.ball(hx - 1.4, hy - 3.8, 7.6, 4.2, R.umber, { z: 20, rz: 3, tone: 0.06, tex: (x, y) => ((floor(x) + floor(y)) % 4 === 0 ? 0.1 : 0) }); a.limb(hx + 2, hy - 2.4, 1.7, hx + 8, hy - 1.4, 1.2, R.umber, { z: 21, tone: 0.1 }); }); a.px(hx - 1, hy - 8, '#a17a55');
  for (let j = 0; j < 2; j++) { a.px(hx + 0.4, hy + j, PIT); a.px(hx + 1.6, hy + j, j ? HOT_DIM : HOT, true); a.px(hx + 4.2, hy + j, HOT_DIM, true); }
  for (let i = 0; i < 4; i++) a.px(hx + 1 + i, hy + 3 - (i === 3 ? 1 : 0), i & 1 ? PIT : TEETH); // rather pleased with himself
  return a.finish();
}

// Skeleton, for whoever still draws a cab.
function nag(a, x, gy, t, z, tone, stand) {
  const ph = t * TAU, B = R.bone, bob = stand ? 0 : sin(ph) * 2, cy = gy - 30 + bob, L = (pts, o = {}) => a.chain(pts, B, { z, tone, ...o });
  const leg = (dx, p, zz, front) => { const c = stand ? 0 : cos(p), u = stand ? 0 : max(0, sin(p)), kx = x + dx + c * 5 + (front ? 2 : -2), ky = cy + 14 - u * 3, fx = x + dx + c * 13 + (front ? 0 : 1) - u * 4 * (front ? -1 : 1), fy = gy - 1.6 - u * 9; a.group(() => { a.limb(x + dx, cy + 3, 2.9, kx, ky, 1.7, B, { z: z + zz, tone: tone + (zz < 0 ? -0.2 : 0) }); a.limb(kx, ky, 1.7, fx, fy - 2, 1.3, B, { z: z + zz, tone: tone + (zz < 0 ? -0.2 : 0.02) }); a.limb(fx, fy - 1, 1.9, fx + 1.6, fy, 1.8, R.ink, { z: z + zz + 1, tone: 0.3 }); }); };
  leg(-13, ph + PI * 0.9, -4, false); leg(11, ph + PI * 0.3, -4, true);
  a.group(() => { L([[x - 17, cy - 1, 4.4], [x - 6, cy - 3, 3], [x + 8, cy - 3, 3.4], [x + 14, cy - 1, 4.6]]); });
  a.ball(x - 1, cy + 3, 13, 7, R.ink, { z: z - 1, rz: 2, tone: 0.06 });
  for (let i = 0; i < 7; i++) { const rx = x - 11 + i * 3.8; L([[rx + 1, cy - 2, 1.1], [rx - 0.6, cy + 4, 1.2], [rx + 1.4, cy + 9 - abs(i - 3) * 0.7, 0.9]], { z: z + 3 }); }
  leg(-15, ph, 5, false); leg(13, ph + PI * 1.3, 5, true);
  const nx = x + 25 + (stand ? -1 : cos(ph) * 1.6), ny = cy - (stand ? 8 : 16) + (stand ? 0 : sin(ph + 0.6) * 1.6);
  L([[x + 13, cy - 2, 4.4], [x + 19, cy - 9 + (stand ? 3 : 0), 3.2], [nx, ny, 2.8]], { z: z + 6 });
  for (let i = 0; i < 6; i++) { const q = i / 5, mx = lerp(x + 13, nx - 2, q), my = lerp(cy - 7, ny - 4, q); a.limb(mx, my, 1.3, mx - 5 - (stand ? 0 : 2), my + (stand ? 5 : 1 + sin(ph + i) * 1.6), 0.5, R.plum, { z: z + 5, tone: 0.1 + tone }); }
  a.group(() => { a.limb(nx, ny, 3.4, nx + 8, ny + 7, 2, B, { z: z + 9, tone: tone + 0.06 }); a.limb(nx + 1, ny + 4, 1.7, nx + 6, ny + 9.6, 1.2, B, { z: z + 8, tone: tone - 0.1 }); });
  a.limb(nx - 1, ny - 3, 1.1, nx - 2.4, ny - 6.4, 0.6, B, { z: z + 10, tone }); a.line(nx + 3, ny - 1.6, nx + 1, ny + 5, R.leather, { z: z + 14, tone: 0.5 }); a.line(nx + 5.4, ny + 8, nx + 7.6, ny + 5, R.leather, { z: z + 14, tone: 0.5 });
  a.px(nx + 1, ny, PIT); a.px(nx + 2, ny + 1, PIT); a.px(nx + 2, ny, EYE, true); a.px(nx + 3, ny + 1, EYE_DIM, true); a.px(nx + 7.4, ny + 6, PIT);
  // Collar, with a plume: it is a good firm
  a.chain([[x + 12, cy - 7, 1.9], [x + 17.6, cy + 0.6, 2.2], [x + 14, cy + 6.4, 1.8]], R.leather, { z: z + 12, tone: 0.1 + tone }); a.px(x + 16, cy - 2, '#ecce73'); a.chain([[nx - 1, ny - 4, 1.2], [nx - 3, ny - 9, 1.7], [nx - 7, ny - 12 + (stand ? 2 : 0), 1.2]], R.plum, { z: z + 12, tone: 0.12 });
  a.line(x + 14, cy + 1, x - 24, cy + 2, R.leather, { z: z + 13, tone: 0.42 });
}

// Room for one more inside. halt: it stands, with the door open.
export function omnibus({ t = 0, halt = false } = {}) {
  const a = new Art(206, 124), gx = 96, gy = a.h - 3, ph = t * TAU, jolt = halt ? 0 : -abs(sin(ph)) * 1.6, rock = halt ? 0 : sin(ph) * 0.02, cx = gx - 28, cy = gy - 16 + jolt, P = (x, y) => [cx + x - y * rock, cy + y + x * rock];
  const wheel = (x, r, z, tone) => { const y = gy - r - 0.4, n = r > 13 ? 12 : 10; a.group(() => { for (let i = 0; i < 48; i++) { const g = (i / 48) * TAU, h = ((i + 1) / 48) * TAU; a.limb(x + cos(g) * (r - 1), y + sin(g) * (r - 1), 1.6, x + cos(h) * (r - 1), y + sin(h) * (r - 1), 1.6, R.brass, { z, tone: tone - 0.06 }); } for (let i = 0; i < n; i++) { const g = (i / n) * TAU + (halt ? 0.2 : (t * TAU) / n * 2); a.limb(x, y, 0.95, x + cos(g) * (r - 2), y + sin(g) * (r - 2), 0.75, R.coral, { z: z - 0.4, tone: tone - 0.02 }); } }); a.ball(x, y, 3, 3, R.brass, { z: z + 2, tone: tone + 0.1 }); };
  nag(a, gx + 57, gy, t + 0.18, -30, -0.16, halt); // the far one
  wheel(cx - 27, 15, -14, -0.26); wheel(cx + 32, 11, -14, -0.26);
  const pane = (x, y, x1, y1, ramp, z, shade) => a.poly([P(x, y), P(x1, y), P(x1, y1), P(x, y1)], ramp, { z, shade });
  // Lower deck, bowed like a boat
  a.poly([P(-50, -36), P(44, -36), P(44, -10), P(38, -3), P(28, 1), P(-34, 1), P(-46, -4), P(-51, -14)], R.plum, { z: 0, bulge: 3, shade: (x, y, u, v) => 0.86 - u * 0.2 - v * 0.42 + (noise(x * 0.25, y * 0.25, 7) - 0.5) * 0.24 });
  a.line(...P(-50, -13), ...P(43, -13), R.gold, { z: 12, tone: 0.62 }); a.line(...P(-48, -3), ...P(37, -3), R.gold, { z: 12, tone: 0.5 }); a.line(...P(-50, -36), ...P(44, -36), R.gold, { z: 12, tone: 0.72 });
  // An advertisement, for tooth powder
  pane(-20, -11.4, 22, -4.6, R.coral, 9, (x, y, u) => 0.42 - u * 0.1); a.group(() => { a.ball(...P(1, -9), 15, 3.4, R.ink, { z: 12, rz: 0.6, tone: 0.1, cut: (x, y) => y < -0.6 }); }); for (let i = -6; i <= 6; i++) { const q = P(1 + i * 2, -9); for (let j = 0; j < 3 - (abs(i) > 4 ? 1 : 0); j++) { a.px(q[0], q[1] + j, j ? '#e0d2ac' : '#fbf3d6'); a.px(q[0] + 1, q[1] + j, '#b8a88a'); } }
  // Windows, and who is behind them
  for (let i = 0; i < 5; i++) {
    const x = -44 + i * 14; pane(x, -33, x + 11, -16, R.violet, 6, (px, py, u, v) => 0.5 + (0.5 - abs(u - 0.5)) * 0.3 - v * 0.24);
    const s = halt ? 0 : sin(ph + i * 1.7) * 0.9, hy = -24 + (i % 2) + s; a.ball(...P(x + 5.4, hy), 2.8, 3.2, R.ink, { z: 9, rz: 1, tone: 0.06 }); a.poly([P(x + 1, -16), P(x + 2.4, hy + 3.4), P(x + 8.6, hy + 3.4), P(x + 10, -16)], R.ink, { z: 9, shade: 0.12 });
    if (i === 1 || i === 4) a.poly([P(x + 2.4, hy - 2.4), P(x + 8.6, hy - 2.4), P(x + 8, hy - 6), P(x + 3, hy - 6)], R.ink, { z: 10, shade: 0.14 }); else if (i === 2) a.poly([P(x + 0.8, hy - 1.6), P(x + 10, hy - 1.6), P(x + 7, hy - 4.6), P(x + 3.6, hy - 4.6)], R.ink, { z: 10, shade: 0.14 });
    a.px(...P(x + 6, hy - 0.4), '#dcc8ff', true); a.px(...P(x + 8, hy - 0.4), '#a585e0', true);
    a.line(...P(x, -33), ...P(x + 11, -33), R.gold, { z: 13, tone: 0.5 }); a.line(...P(x - 1, -33), ...P(x - 1, -16), R.plum, { z: 13, tone: 0.7 });
  }
  pane(28, -33, 41, -16, R.ink, 6, (x, y, u, v) => 0.24 + v * 0.1); a.line(...P(34.4, -33), ...P(34.4, -16), R.plum, { z: 9, tone: 0.6 });
  // The way in, at the back, and the stair to the top
  if (halt) { pane(-60, -34, -50, 0, R.violet, 4, (x, y, u, v) => 0.86 - v * 0.2 - abs(u - 0.5) * 0.3); pane(-62, -35, -60, 2, R.plum, 6, 0.6); }
  else pane(-60, -34, -50, 0, R.ink, 4, 0.16);
  a.poly([P(-66, 1), P(-46, 1), P(-46, 4), P(-66, 4)], R.wood, { z: 10, shade: 0.5 });
  for (let i = 0; i < 8; i++) { const q = i / 7; a.limb(...P(-64 + sin(q * 2.6) * 6, 1 - q * 38), 1, ...P(-55 + sin(q * 2.6) * 6, 0 - q * 38), 1, R.iron, { z: 14, tone: 0.12 }); } a.chain([[...P(-65, -8), 0.7], [...P(-62, -28), 0.7], [...P(-66, -46), 0.7]], R.brass, { z: 16, tone: 0.1 });
  // Top deck: a rail with a board round it, and passengers who paid to see the sea
  for (let i = 0; i < 6; i++) {
    const x = -38 + i * 14, s = halt ? 0 : sin(ph + i * 2.1) * 1.4, y = -48 - abs(s) * 0.7, ramp = [R.slate, R.plum, R.umber, R.navy, R.sepia, R.slate][i];
    a.group(() => { a.body(cy + y, cy + y + 10, (v) => [P(x + s, 0)[0] - 3.6 - v, P(x + s, 0)[0] + 3.8 + v], ramp, { z: -2, rz: 4, tone: -0.04 }); }); a.ball(...P(x + s + 0.6, y - 4), 3.2, 3.6, R.bone, { z: 2, rz: 2, tone: 0.02 });
    const [hx, hy] = P(x + s + 0.6, y - 4); a.px(hx + 0.6, hy, PIT); a.px(hx + 2.4, hy, PIT); a.px(hx + 1.4, hy, i % 2 ? EYE_DIM : EYE, true); a.px(hx + 1.4, hy + 2.4, PIT); a.px(hx + 2.4, hy + 2.4, PIT);
    if (i % 3 === 0) { a.ball(hx, hy - 2.6, 4.6, 1.2, R.ink, { z: 6, rz: 1, tone: 0.36 }); a.body(hy - 8, hy - 2.6, () => [hx - 3, hx + 3], R.ink, { z: 6, rz: 2, tone: 0.3 }); } else if (i % 3 === 1) { a.ball(hx - 0.4, hy - 2.8, 5.4, 1.6, R.canvas, { z: 6, rz: 1, tone: 0 }); a.ball(hx - 0.6, hy - 4, 3, 2, R.coral, { z: 7, tone: -0.12 }); } else a.ball(hx - 0.4, hy - 2.4, 3.7, 2.3, R.umber, { z: 6, tone: 0 });
  }
  pane(-52, -44, 40, -37, R.gold, 10, (x, y, u, v) => 0.44 - u * 0.12 - v * 0.14 + (noise(x * 0.3, y * 0.4, 12) > 0.66 ? -0.24 : 0)); a.line(...P(-52, -44), ...P(40, -44), R.gold, { z: 14, tone: 0.8 });
  for (let i = 0; i < 12; i++) a.px(...P(-46 + i * 7.4, -40.6), i % 3 ? '#54331b' : '#fff3bd');
  // The driver, who has kept time all these years
  const [dx, dy] = P(47, -41); a.poly([P(38, -37), P(52, -37), P(54, -30), P(44, -28)], R.leather, { z: 8, shade: 0.42 });
  a.group(() => { a.body(dy - 8, dy + 6, (v) => [dx - 4 - v * 2, dx + 4.6 + v * 2], R.navy, { z: 12, rz: 5, tone: 0 }); a.body(dy - 8.4, dy - 5, () => [dx - 5.4, dx + 5.6], R.navy, { z: 13, rz: 4, tone: 0.08 }); });
  a.ball(dx + 1, dy - 11, 3.6, 4, R.bone, { z: 15, rz: 3, tone: 0.06 }); a.ball(dx + 0.6, dy - 13.4, 5.6, 1.4, R.ink, { z: 18, rz: 1, tone: 0.4 }); a.body(dy - 19, dy - 13.6, () => [dx - 3, dx + 4], R.ink, { z: 18, rz: 2, tone: 0.36 }); a.px(dx + 1.6, dy - 11, HOT, true); a.px(dx + 3.6, dy - 11, HOT_DIM, true); a.px(dx + 0.6, dy - 11, PIT); a.px(dx + 1.6, dy - 8.6, PIT); a.px(dx + 2.6, dy - 8.6, PIT);
  const whip = halt ? 0.3 : sin(ph) * 0.3 + 0.2; a.group(() => { a.limb(dx + 2, dy - 6, 1.9, dx + 8, dy - 4, 1.7, R.navy, { z: 20, tone: 0.1 }); a.ball(dx + 9, dy - 4, 1.6, 1.6, R.bone, { z: 21 }); }); a.chain([[dx + 9, dy - 4, 0.7], [dx + 14, dy - 20 + whip * 8, 0.55], [dx + 22 + whip * 8, dy - 27 + whip * 14, 0.45], [dx + 30, dy - 22 + whip * 20, 0.4]], R.leather, { z: 19, tone: 0.3 });
  a.line(dx + 9, dy - 3, gx + 72, gy - 38 + (halt ? 6 : 0), R.leather, { z: 18, tone: 0.44 });
  // Its two lamps are the wrong colour
  for (const [x, y] of [[45, -20], [-49, -22]]) { const [lx, ly] = P(x, y); a.poly([[lx - 2, ly - 3], [lx + 3, ly - 3], [lx + 2.4, ly + 3.4], [lx - 1.4, ly + 3.4]], R.brass, { z: 16, shade: 0.5 }); for (let j = -2; j < 3; j++) { a.px(lx, ly + j, j ? '#a585e0' : '#f4ecff', true); a.px(lx + 1, ly + j, '#dcc8ff', true); } }
  wheel(cx - 31, 15, 20, 0.04); wheel(cx + 30, 11, 20, 0.04);
  a.limb(...P(38, -1), 1.2, gx + 42, gy - 27 + jolt, 1.1, R.wood, { z: 10, tone: 0.06 });
  nag(a, gx + 66, gy, t, 30, 0.04, halt);
  if (!halt) for (const [x, l] of [[-51, 11], [-40, 7], [12, 8], [30, 6]]) weed(a, ...P(x, -37), l, 24, sin(ph + x) * 1.6); else for (const [x, l] of [[-51, 11], [-40, 7], [12, 8], [30, 6]]) weed(a, ...P(x, -37), l, 24, 0);
  return a.finish();
}

// Sixpence a hand, on the pier. She told everyone the same thing, and it came true all in one evening. mode: drift or deal.
export function clairvoyant({ t = 0, mode = 'drift' } = {}) {
  const a = new Art(84, 96), ph = t * TAU, gx = 38, gy = a.h - 7, deal = mode === 'deal' ? sin(min(1, t * 1.15) * PI) ** 0.7 : 0, bob = sin(ph) * 1.8 * (1 - deal), cx = gx, cy = gy + bob - deal * 3, w = sin(ph - 1) * 1.8;
  // Robes that end in nothing much
  a.group(() => {
    for (let i = 0; i < 7; i++) { const x = cx - 10 + i * 3.4 + w * 0.4, q = sin(ph - i * 0.8) * 2; a.chain([[x, cy - 15, 2.8], [x - 1 + q * 0.5, cy - 7, 2.2], [x - 2.4 + q, cy + 1 + (i % 3), 0.7]], R.violet, { z: 2 + (i % 2) * 2, tone: -0.2 + (i % 2) * 0.08 - i * 0.03 }); }
    a.body(cy - 42, cy - 9, (v) => { const b = 6 + v * v * 6.4 + sin(v * PI) * 1; return [cx - b - 1 + w * v * 0.4, cx + b - 0.6 + w * v * 0.4]; }, R.violet, { z: 0, rz: 8, tone: -0.12, tex: (x, y, u, v) => sin((x - cx) * 0.7 + v * 5 + w * 0.4) * 0.12 * v });
  });
  for (const [x, y, s] of [[-6, -16, 1], [4, -13, 0], [-2, -24, 0], [6, -22, 1], [-8, -27, 0], [1, -33, 0]]) { const X = cx + x + w * 0.3, Y = cy + y; a.px(X, Y, '#ffe58a'); if (s) { a.px(X + 1, Y, '#bd7f25'); a.px(X - 1, Y, '#bd7f25'); a.px(X, Y - 1, '#eebb45'); a.px(X, Y + 1, '#eebb45'); } } // stars, and a fringe
  a.group(() => { a.poly([[cx - 11, cy - 34], [cx - 5, cy - 45], [cx + 6, cy - 45], [cx + 11, cy - 35], [cx + 4, cy - 27], [cx - 4, cy - 27]], R.plum, { z: 9, bulge: 3, shade: (x, y, u, v) => 0.68 - v * 0.26 - u * 0.12 + ((floor(x) + floor(y)) % 5 === 0 ? 0.1 : 0) }); }); for (let i = 0; i < 9; i++) { const q = i / 8, X = lerp(cx - 11, cx + 11, q), Y = cy - 34 + (q < 0.5 ? q : 1 - q) * 15; a.line(X, Y, X + w * 0.2, Y + 3, R.gold, { z: 12, tone: 0.5 + (i % 2) * 0.2 }); }
  const hx = round(cx + 1.6), hy = round(cy - 54 - deal * 2);
  a.limb(cx + 0.4, cy - 45, 2.4, hx, hy + 3, 2.3, R.drownedPale, { z: 8, tone: -0.12 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) a.chain([[hx + s * 3.6, hy - 1 + i, 1.9], [hx + s * (6.4 + i), hy + 6 + i * 2, 1.7], [hx + s * (6 + i) + w * 0.4, hy + 13 + i * 2, 0.8]], R.leather, { z: s < 0 ? 6 : 4, tone: -0.06 + i * 0.05 }); // hair
  a.ball(hx, hy, 5, 5.8, R.drownedPale, { z: 12, rz: 4, tone: 0.12 });
  a.poly([[hx - 4.4, hy + 3], [hx + 5.4, hy + 3], [hx + 4, hy + 10.4 + w * 0.2], [hx - 2.4, hy + 10.4 + w * 0.2]], R.plum, { z: 18, bulge: 2, shade: (x, y, u, v) => 0.5 - v * 0.2 - abs(u - 0.5) * 0.2 }); for (let i = 0; i < 5; i++) a.px(hx - 3.4 + i * 2, hy + 3, '#eebb45'); // a veil
  const wound = (seed) => (x, y) => (((y - hy) * 1.5 + abs(x - hx - 1) * 0.8 + seed + 40) % 4.4 < 1.3 ? -0.26 : 0.02); // and a turban
  a.group(() => { a.ball(hx - 0.2, hy - 6.4, 7, 3.7, R.canvas, { z: 19, rz: 4, tone: 0.02, tex: wound(0) }); a.ball(hx - 0.6, hy - 9.4, 5, 3, R.canvas, { z: 20, tone: 0.04, tex: wound(2) }); });
  a.chain([[hx + 1, hy - 9, 0.8], [hx - 1, hy - 16, 1.5], [hx - 5.4, hy - 20 + w * 0.4, 1.9], [hx - 9.8, hy - 19.4 + w * 0.8, 0.8]], R.coral, { z: 18, tone: 0.02 });
  for (const [x, y, c, g] of [[1, -9, '#eebb45'], [0, -8, '#bd7f25'], [2, -8, '#bd7f25'], [1, -8, '#f4ecff', 1], [1, -7, '#a585e0', 1], [0, -7, '#eebb45'], [2, -7, '#eebb45'], [1, -6, '#ffe58a']]) a.px(hx + x, hy + y, c, !!g);
  for (const s of [-5.2, 5.8]) { a.px(hx + s, hy + 2, '#eebb45'); a.px(hx + s, hy + 4, '#ffe58a'); a.px(hx + s - 1, hy + 3, '#bd7f25'); a.px(hx + s + 1, hy + 3, '#bd7f25'); }
  for (const x of [-2, 3]) { for (let j = -2; j < 2; j++) for (let i = 0; i < 2; i++) a.px(hx + x + i, hy + j - (j < -1 && i === (x < 0 ? 0 : 1) ? 0 : 0), PIT); a.px(hx + x, hy, HOT, true); a.px(hx + x + 1, hy, HOT, true); a.px(hx + x + (x < 0 ? 1 : 0), hy + 1, HOT_DIM, true); } // painted lids
  // The ball. There was never anything in it before
  const bx = cx + 14 - deal * 3, by = cy - 31 + sin(ph + 0.6) * 1.2 - deal * 8;
  a.ball(bx, by, 6.6, 6.6, R.violet, { z: 30, rz: 6, tone: 0.24 }); a.group(() => { a.ball(bx + 0.6, by + 0.8, 4.6, 4.4, R.brine, { z: 37, rz: 1, tone: 0.3, tex: (x, y) => (noise(x * 0.45 + t * 9, y * 0.45, 3) - 0.6) * 1.1 }); });
  for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) { const d = Math.hypot(i, j); if (d < 4.4 && hash(i + round(t * 8), j, 9) > 0.5 + d * 0.06) a.px(bx + i, by + j, d < 2 ? '#f4ecff' : '#a585e0', true); } a.px(bx - 3, by - 4, '#ffffff', true); a.px(bx - 4, by - 3, '#dcc8ff', true); a.emit?.(bx, by, 6);
  // Hands, with every ring she was ever left
  a.group(() => { a.limb(cx + 6, cy - 41, 2.6, cx + 13 + deal * 4, cy - 40 - deal * 7, 2.2, R.violet, { z: 14, tone: -0.02 }); a.limb(cx + 13 + deal * 4, cy - 40 - deal * 7, 1.9, bx + 4 + deal * 8, by - 6 - deal * 6, 1.6, R.drownedPale, { z: 26, tone: 0.06 }); });
  a.group(() => { a.limb(cx - 5, cy - 41, 2.9, cx - 1 - deal * 11, cy - 33 - deal * 6, 2.5, R.violet, { z: 24, tone: 0.06 }); a.limb(cx - 1 - deal * 11, cy - 33 - deal * 6, 2, bx - 7 - deal * 22, by + 4 - deal * 9, 1.7, R.drownedPale, { z: 34, tone: 0.1 }); });
  for (const [x, y] of [[bx + 4 + deal * 8, by - 6 - deal * 6], [bx - 7 - deal * 22, by + 4 - deal * 9]]) { a.ball(x, y, 2.2, 1.9, R.drownedPale, { z: 38, tone: 0.14 }); a.px(x + 1, y + 1, '#ffe58a'); a.px(x - 1.6, y + 0.6, '#eebb45'); }
  // and the cards, which have learnt to wait for her
  for (let i = 0; i < 5; i++) { const g = ph + (i / 5) * TAU, rx = 27 + deal * 7, X = cx + 2 + cos(g) * rx, Y = cy - 33 + sin(g) * 7 - deal * 6, wide = 1 + abs(cos(g * 0.5 + i)) * 2, z = sin(g) > 0 ? 44 : -20, tip = cos(g) * 1.6, back = i % 2 === 0; a.poly([[X - wide + tip, Y - 4], [X + wide + tip, Y - 4], [X + wide - tip, Y + 4], [X - wide - tip, Y + 4]], back ? R.violet : R.bone, { z, shade: (z > 0 ? 0.94 : 0.66) - (back ? 0.3 : 0) }); if (z > 0 && wide > 1.7) for (const [x, y] of back ? [[0, -2], [-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1], [0, 2]] : [[0, -1], [-1, 0], [0, 0], [1, 0], [0, 1]]) a.px(X + x, Y + y, back ? '#eebb45' : '#a33a40'); }
  return a.finish();
}

// Round and round for thirty summers. mode: ride, rear (t: how far up), leap or rest.
export function galloper({ t = 0, mode = 'ride' } = {}) {
  const a = new Art(116, 108), gx = 54, gy = a.h - 3, ph = t * TAU, leap = mode === 'leap', rear = mode === 'rear' ? 0.35 + t * 0.65 : 0, tired = mode === 'rest', pitch = leap ? -0.12 : rear ? -0.62 * rear : tired ? 0.05 : sin(ph) * 0.15, lift = leap ? 7 : rear ? 3 : tired ? 1 : 5 + sin(ph + 1.2) * 3.4;
  const ox = gx - rear * 5, oy = gy - 31 - lift - rear * 6, c = cos(pitch), s = sin(pitch), P = (x, y) => [ox + x * c - y * s, oy + x * s + y * c], L = (pts) => pts.map(([x, y, r]) => [...P(x, y), r]);
  const hide = R.bone, crack = (seed) => (x, y) => { const n = noise(x * 0.34, y * 0.34, seed); return abs(n - 0.5) < 0.026 ? -0.42 : n > 0.8 ? -0.5 : 0; };
  // The pole it ran up and down on. It has brought it along
  const twist = (x, y) => (((y * 1.1 + x * 0.6) % 6 + 6) % 6 < 2.4 ? -0.28 : 0.1);
  a.limb(...P(2, 26), 2, ...P(-1, -52), 2, R.brass, { z: -16, tone: 0.06, tex: twist }); a.ball(...P(-1.2, -54), 3.4, 3.4, R.brass, { z: -15, tone: 0.1 }); a.poly([P(0, 25), P(4, 25), P(5, 31), P(2.6, 28), P(0.4, 33)], R.brass, { z: -15, shade: 0.4 });
  // Legs: fixed by the carver in mid stride, and none the slower for it
  const g = leap ? 0 : rear ? 1 : ph, leg = (x, y, bend, z, front, q) => { const o = leap ? (front ? 4 : -7) : rear ? (front ? 3 + rear * 5 : -1) : cos(g + q) * 3.4, k1 = P(x + (front ? 8 : -5) + o, y + 11), k2 = P(x + (front ? 5 : -10) + o * (front ? 0.6 : 1.7) + bend, y + (leap ? 15 : 22)); a.group(() => { a.limb(...P(x, y), 5, ...k1, 3, hide, { z, tone: z < 0 ? -0.24 : 0.04, tex: crack(3) }); a.limb(...k1, 2.7, ...k2, 2, hide, { z, tone: z < 0 ? -0.24 : 0, tex: crack(3) }); a.limb(...k2, 2.5, k2[0] + 1.6, k2[1] + 1.6, 2.4, R.gold, { z: z + 1, tone: z < 0 ? -0.26 : 0 }); }); };
  leg(16, 6, -6, -12, true, 1.4); leg(-17, 5, 2, -12, false, 2.2);
  for (let i = 0; i < 5; i++) { const q = sin(ph - i * 0.7) * 2; a.chain(L([[-22, -6 + i * 1.4, 2.6], [-30 - i, -7 + i * 3 + q, 2.2], [-36 - (i % 2) * 3, 2 + i * 3 + q * 1.4, 1.2]]), R.gold, { z: -6 + i, tone: -0.16 + (i % 2) * 0.12 }); } // tail
  a.group(() => a.chain(L([[-17, -1, 10.4], [-4, 1.4, 10.4], [9, 0, 11.2], [15, -3, 9.6]]), hide, { z: 0, tone: 0.06, tex: crack(5) }));
  // Where the paint has gone altogether, it is hollow
  a.ball(...P(-13, 3), 4.6, 3.6, R.ink, { z: 18, rz: 1, tone: 0 }); a.px(...P(-14, 3), EYE_DIM, true); a.px(...P(-11, 4), '#7350b0', true);
  leg(17, 5, -3, 16, true, 0); leg(-18, 4, 0, 16, false, 3.4);
  a.group(() => a.limb(...P(14, -6), 8.4, ...P(27, -24), 5, hide, { z: 6, tone: 0.08, tex: crack(7) }));
  for (let i = 0; i < 7; i++) { const q = i / 6, b = P(lerp(9, 24, q), lerp(-9, -31, q)), f = sin(ph - i * 0.6) * 1.8; a.chain([[...b, 2.8], [b[0] - 6, b[1] + 2 + f * 0.5, 2.3], [b[0] - 11 - (i % 2) * 2, b[1] + 6 + f, 0.9]], R.gold, { z: 16 - (i % 2) * 2, tone: -0.06 + (i % 2) * 0.14 }); } // mane, gilt
  const H = (x, y) => P(28 + x, -27 + y);
  a.limb(...H(3, 4), 3, ...H(12, 12 + (tired ? 2 : 0)), 2, hide, { z: 12, tone: -0.12 }); a.poly([H(6, 5), H(15, 6), H(12, 11)], R.coral, { z: 12, shade: 0.24 });
  a.group(() => { a.ball(...H(1, 0), 6, 5.6, hide, { z: 14, rz: 5, tone: 0.1, tex: crack(9) }); a.limb(...H(4, 1), 4.4, ...H(15, 6), 2.9, hide, { z: 15, tone: 0.12, tex: crack(9) }); });
  for (const d of [-3, 0.6]) a.poly([H(d - 1.4, -4), H(d + 2, -4.4), H(d + 0.6, -10.4)], hide, { z: 13 + d, shade: 0.72 });
  for (let i = 0; i < 4; i++) a.px(...H(8 + i * 2, 7 + i * 0.7), i & 1 ? '#fbf3d6' : '#e0d2ac'); a.px(...H(16, 5), PIT); a.px(...H(15.6, 6), '#66202f');
  for (let j = -1; j < 2; j++) for (let i = -1; i < 3; i++) a.px(H(4, 0)[0] + i, H(4, 0)[1] - 1 + j, PIT); { const [x, y] = H(4, 0); a.px(x, y - 1, HOT, true); a.px(x + 1, y - 1, '#ffffff', true); a.px(x, y, HOT_DIM, true); a.px(x + 1, y, HOT, true); }
  // Harness and saddle, touched up every spring
  a.chain(L([[31, -31, 1], [35, -24, 1.1], [32, -18, 1]]), R.coral, { z: 26, tone: 0 }); a.chain(L([[40, -22, 0.8], [30, -17, 0.8], [18, -14, 0.9], [6, -10, 0.9]]), R.coral, { z: 26, tone: -0.02 });
  a.chain(L([[7, -10, 1.6], [16, 5, 1.8], [12, 11, 1.4]]), R.coral, { z: 24, tone: 0 }); for (const [x, y] of [[10.6, -4], [14.6, 2], [14.6, 8]]) a.ball(...P(x, y), 1.4, 1.4, R.gold, { z: 30, tone: 0.1 });
  a.poly([P(-14, -8), P(6, -8), P(8, 5), P(-1, 8), P(-11, 5)], R.coral, { z: 21, bulge: 2, shade: (x, y, u, v) => 0.6 - v * 0.3 - u * 0.06 }); a.chain(L([[-14, -8, 1.1], [-11, 5, 1.1], [-1, 8, 1.1], [8, 5, 1.1], [6, -8, 1.1]]), R.gold, { z: 25, tone: 0.04 }); { const [x, y] = P(-2, -1); for (const [i, j] of [[0, -3], [0, -2], [-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1], [-1, 0], [0, 0], [1, 0], [-1, 1], [1, 1]]) a.px(x + i, y + j, '#ffe58a'); }
  a.chain(L([[-15, -9, 2], [-9, -12, 2.6], [0, -11, 2.4], [6, -14, 2]]), R.leather, { z: 27, tone: 0.12 });
  return a.finish();
}
