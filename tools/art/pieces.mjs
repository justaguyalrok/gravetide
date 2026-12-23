// What flies off when something breaks: hats, bones, shells and planks, each
// drawn at eight angles so that it can tumble without being smeared.
import { Art, TAU, noise } from './pixel.mjs';
import { R } from './palette.mjs';

const spin = (c, g) => (x, y) => [c + x * Math.cos(g) - y * Math.sin(g), c + x * Math.sin(g) + y * Math.cos(g)];
const piece = (n, draw) => (g) => { const a = new Art(n, n); draw(a, spin(n / 2, g), g); return a.finish(); };
const speck = (s, k) => (x, y) => (noise(x * 0.5, y * 0.5, s) - 0.5) * k;
const DARK = '#0b1116';

export const PIECES = {
  bone: piece(16, (a, P) => {
    a.limb(...P(-4, 0), 1.1, ...P(4, 0), 1.1, R.bone);
    for (const [x, y] of [[-4.6, -1.1], [-4.6, 1.2], [4.6, -1.1], [4.6, 1.2]]) a.ball(...P(x, y), 1.4, 1.4, R.bone, { z: 2 });
  }),
  skull: piece(14, (a, P) => {
    a.ball(...P(-0.6, -0.6), 4, 4, R.bone, { rz: 4 }); a.ball(...P(1.6, 2.4), 2.3, 1.9, R.bone, { rz: 2, tone: -0.08 });
    a.px(...P(0.4, -0.6), DARK); a.px(...P(3, -0.4), DARK); a.px(...P(1.8, 1.4), '#2b2a33');
  }),
  arm: piece(18, (a, P) => {
    a.limb(...P(-5, 0), 1.7, ...P(0, 0.4), 1.4, R.cloth, { tone: -0.04 }); a.limb(...P(0, 0.4), 1.3, ...P(4.4, -0.4), 1.1, R.drowned, { z: 1 });
    for (const y of [-1.4, 0.2, 1.4]) a.limb(...P(4.6, y * 0.5), 0.7, ...P(6.8, y), 0.6, R.drowned, { z: 1, tone: 0.08 });
  }),
  cap: piece(16, (a, P) => { // the red headscarf
    a.ball(...P(0, 0), 4.6, 3, R.coral, { rz: 3, rot: 0, tone: -0.04 }); a.limb(...P(-4, 0.6), 1.3, ...P(-7, 2.4), 0.7, R.coral, { z: 2, tone: -0.1 }); a.limb(...P(-3.6, 1.8), 0.8, ...P(4.2, 1.9), 0.8, R.coral, { z: 3, tone: -0.2 });
  }),
  weed: piece(16, (a, P) => {
    for (const [y, l] of [[-2, 5], [0, 6.4], [2, 4.6]]) a.chain([[...P(-4, y * 0.4), 1.5], [...P(0, y), 1.3], [...P(l, y * 1.5), 0.7]], R.moss, { z: y, tone: 0.04 * y });
  }),
  carapace: piece(16, (a, P) => {
    a.ball(...P(0, 0), 5.4, 3.6, R.crab, { rz: 4 }); for (const x of [-2, 1, 3]) a.px(...P(x, -1.4), '#f8b886');
    a.limb(...P(-4, 2), 0.7, ...P(-6, 4.4), 0.6, R.crab, { z: -1, tone: -0.1 });
  }),
  claw: piece(14, (a, P) => {
    a.limb(...P(-5, 0), 0.9, ...P(-1, 0), 1.4, R.crab, { tone: -0.04 }); a.ball(...P(1, 0), 2.6, 2.3, R.crab, { z: 1 });
    a.limb(...P(1.6, -1.6), 1, ...P(5, -0.7), 0.6, R.crab, { z: 2, tone: 0.1 }); a.limb(...P(1.6, 1.6), 0.9, ...P(4.8, 1), 0.5, R.crab, { z: 1 });
  }),
  barnacles: piece(14, (a, P) => { for (const [x, y, r] of [[-2, -1, 2.6], [2, 0.6, 2.2], [-0.6, 2.6, 1.8]]) { a.ball(...P(x, y), r, r, R.bone, { rz: r }); a.px(...P(x, y - 0.4), '#2b2a33'); } }),
  hide: piece(18, (a, P) => a.poly([P(-6, -2), P(-1, -4.6), P(5, -2.4), P(6, 2), P(0, 4.4), P(-5, 2.6)], R.drownedPale, { shade: (x, y, u, v) => 0.74 - u * 0.2 - v * 0.24 + speck(3, 0.2)(x, y) })),
  hood: piece(16, (a, P) => { a.ball(...P(0, 0), 4.6, 4.8, R.cloth, { rz: 4 }); a.ball(...P(2, 0.8), 2.7, 3.2, R.bone, { z: 3, rz: 2 }); a.px(...P(1.6, 0), DARK); a.px(...P(3.6, 0), DARK); a.px(...P(2.8, 2.2), '#a33a40'); }),
  robe: piece(18, (a, P) => a.poly([P(-6, -3), P(4, -4), P(6.6, 0), P(3, 1), P(5, 4.6), P(0, 2.4), P(-3, 5), P(-5, 1.6)], R.coral, { shade: (x, y, u, v) => 0.6 - v * 0.2 + speck(8, 0.3)(x, y) })),
  fin: piece(16, (a, P) => { a.poly([P(-6, 2.4), P(-3, -3.6), P(-1, 0), P(1.6, -4.4), P(3, 0), P(6.6, -2), P(5, 2.8)], R.brine, { shade: (x, y, u, v) => 0.62 - v * 0.34 }); }),
  tail: piece(20, (a, P) => a.chain([[...P(-7, 1), 0.7], [...P(-2, 0), 2.6], [...P(4, -0.6), 3.4], [...P(6, -0.4), 2.8]], R.eelskin, { tone: 0.02 })),
  bell: piece(18, (a, P) => a.ball(...P(0, 0), 6, 4, R.violet, { rz: 4, tone: 0.16 }).px(...P(-2, -1.6), '#ffffff', true).px(...P(-1, -2.4), '#dcc8ff', true)),
  plank: piece(20, (a, P, g) => a.poly([P(-7, -1.6), P(6, -2), P(8, 0.4), P(5, 1.6), P(-6, 1.8), P(-8.4, 0.2)], R.wood, { shade: (x, y) => 0.66 + (noise(x * 0.4 + g, y * 0.9, 6) - 0.5) * 0.5 })),
  hoop: piece(16, (a, P) => { const p = Array.from({ length: 9 }, (_, i) => { const t = 0.5 + (i / 8) * 4.6; return [...P(Math.cos(t) * 5, Math.sin(t) * 5), 0.9]; }); a.chain(p, R.steel, { tone: 0.06 }); }),
  feather: piece(16, (a, P) => { a.poly([P(-6, 0.6), P(-1, -2.2), P(5, -1.6), P(7, 0), P(3, 1.8), P(-2, 1.4)], R.steel, { shade: 0.9 }); a.line(...P(-6.4, 0.4), ...P(5.4, 0), R.steel, { tone: 0.5 }); }),
  quill: piece(16, (a, P) => { a.poly([P(-6, 0.6), P(-1, -2.2), P(5, -1.6), P(7, 0), P(3, 1.8), P(-2, 1.4)], R.violet, { shade: 0.4 }); a.line(...P(-6.4, 0.4), ...P(5.4, 0), R.violet, { tone: 0.8 }); }),
  coin: piece(10, (a, P, g) => { const w = 0.7 + 2.6 * Math.abs(Math.cos(g * 1.5)); a.ball(5, 5, w, 3.3, R.gold, { rz: 2, tone: 0.1 }); a.emit(5, 5, 5); }),
  tricorn: piece(28, (a, P) => { a.poly([P(-11, 2), P(-6, -4), P(-1, -2.4), P(3, -5), P(9, -3), P(11, 2.4), P(0, 4)], R.cloth, { shade: (x, y, u, v) => 0.4 - v * 0.2 }); a.limb(...P(-10, 2.4), 0.8, ...P(10, 2.8), 0.8, R.gold, { z: 3, tone: 0.1 }); }),
  cutlass: piece(28, (a, P) => { a.chain([[...P(-4, 1), 1.4], [...P(4, 0), 1.5], [...P(12, -3), 0.7]], R.steel, { tone: 0.2 }); a.limb(...P(-9, 2), 1.2, ...P(-5, 1.4), 1.2, R.leather, { z: 1 }); a.ball(...P(-4.4, 1.4), 1.8, 2.8, R.gold, { z: 3 }); }),
  spar: piece(34, (a, P) => { a.limb(...P(-14, 0), 1.8, ...P(13, -1), 1.4, R.wood, { tone: 0.06 }); a.poly([P(-9, 1), P(6, 0.6), P(4, 8), P(0, 5), P(-4, 9.6), P(-8, 6)], R.bone, { z: -2, shade: (x, y, u, v) => 0.44 - v * 0.2 }); }),
  mitre: piece(28, (a, P) => { a.poly([P(-6, 7), P(-7, -1), P(0, -11), P(7, -1), P(6, 7)], R.gold, { shade: (x, y, u) => 0.8 - u * 0.4 }); a.limb(...P(0, -9), 1, ...P(0, 6), 1, R.leather, { z: 3 }); a.limb(...P(-6, 1), 1, ...P(6, 1), 1, R.leather, { z: 3 }); }),
  candle: piece(12, (a, P) => { a.limb(...P(-3, 0), 1.5, ...P(3, 0), 1.5, R.bone, { tone: 0.1 }); a.px(...P(5, 0), '#fbdb74', true); }),
  block: piece(20, (a, P) => a.poly([P(-6, -4), P(5, -5), P(7, 3), P(-4, 5.4)], R.church, { shade: (x, y, u, v) => 0.8 - u * 0.24 - v * 0.24 + speck(5, 0.3)(x, y) })),
  slate: piece(16, (a, P) => a.poly([P(-5.6, -2), P(4, -3), P(6, 1), P(-2, 3.4)], R.spire, { shade: (x, y, u, v) => 0.72 - u * 0.2 - v * 0.2 })),
};

export const TURNS = 8;
export const turned = (name) => Array.from({ length: TURNS }, (_, i) => PIECES[name]((i / TURNS) * TAU));
