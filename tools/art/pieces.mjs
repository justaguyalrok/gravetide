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

  // off the dead of the Unlit Mile, and off what they rode in on
  topper: piece(22, (a, P) => { a.limb(...P(-6.6, 3), 1.1, ...P(6.6, 3), 1.1, R.ink, { z: 4, tone: 0.36 }); a.poly([P(-4, 3), P(-4.6, -6), P(4.6, -6), P(4, 3)], R.ink, { shade: (x, y, u) => 0.86 - u * 0.4 }); a.limb(...P(-3.8, 1), 0.8, ...P(3.8, 1), 0.8, R.plum, { z: 5, tone: 0.1 }); }),
  boater: piece(20, (a, P, g) => { a.ball(...P(0, 0), 7, 1.8 + 3 * Math.abs(Math.sin(g)), R.canvas, { rz: 2, tone: 0.06 }); a.ball(...P(0, -1.4), 3.8, 2.8, R.canvas, { z: 4, tone: 0.1 }); a.limb(...P(-3.6, 0), 0.8, ...P(3.6, 0), 0.8, R.coral, { z: 8 }); }),
  parasol: piece(30, (a, P) => { for (let i = 0; i < 5; i++) a.poly([P(7, 0), P(-1 - Math.abs(i - 2), -8 + i * 3.2), P(-1 - Math.abs(i - 1), -4.8 + i * 3.2)], i & 1 ? R.bone : R.coral, { shade: 0.7 - i * 0.07 }); a.limb(...P(9, 0), 0.7, ...P(-11, 0), 0.7, R.wood, { z: 3, tone: 0.14 }); }),
  cane: piece(28, (a, P) => { a.limb(...P(-11, 0), 0.8, ...P(10, 0), 0.7, R.wood, { tone: 0.16 }); a.ball(...P(-11.6, 0), 1.7, 1.7, R.brass, { z: 3 }); }),
  net: piece(14, (a, P) => a.poly([P(-5, -1), P(-1, -4), P(5, -2.4), P(4, 2), P(0, 4), P(-3, 2.4)], R.gauze, { shade: (x, y, u, v) => 0.8 - v * 0.2 - ((x + y) % 3 === 0 ? 0.24 : 0) })),
  spokes: piece(26, (a, P) => { for (let i = 0; i < 20; i++) { const p = (i / 20) * TAU, q = ((i + 1) / 20) * TAU; a.limb(...P(Math.cos(p) * 9, Math.sin(p) * 9), 1.2, ...P(Math.cos(q) * 9, Math.sin(q) * 9), 1.2, R.wood, { tone: 0.06 }); } for (let i = 0; i < 6; i++) a.limb(...P(0, 0), 0.8, ...P(Math.cos(i * TAU / 6) * 8, Math.sin(i * TAU / 6) * 8), 0.7, R.wood, { z: -1 }); a.ball(...P(0, 0), 2.1, 2.1, R.iron, { z: 3, tone: 0.2 }); }),
  tyre: piece(38, (a, P) => { for (let i = 0; i < 40; i++) { const p = (i / 40) * TAU, q = ((i + 1) / 40) * TAU; a.limb(...P(Math.cos(p) * 15.6, Math.sin(p) * 13), 0.9, ...P(Math.cos(q) * 15.6, Math.sin(q) * 13), 0.9, R.steel, { tone: 0.06 }); } for (let i = 0; i < 8; i++) a.line(...P(0, 0), ...P(Math.cos(i * TAU / 8) * 14, Math.sin(i * TAU / 8) * 12), R.steel, { z: -1, tone: 0.5 }); }),
  panel: piece(24, (a, P) => { a.poly([P(-9, -4), P(8, -5), P(9, 4), P(-7, 5)], R.canvas, { shade: 0.6 }); a.poly([P(-4, -4.4), P(1, -4.7), P(1.6, 4.4), P(-2.6, 4.7)], R.coral, { z: 2, shade: 0.44 }); }),
  camera: piece(20, (a, P) => { a.poly([P(-6, -4.4), P(2, -4.4), P(2, 4.4), P(-6, 4.4)], R.umber, { shade: (x, y, u, v) => 0.74 - v * 0.3 }); a.limb(...P(2, 0), 2.8, ...P(6, 0), 2.3, R.leather, { z: 1, tone: 0.12 }); a.ball(...P(7, 0), 2, 2, R.brass, { z: 4 }); }),
  tweed: piece(18, (a, P) => { a.ball(...P(-0.6, 0), 5.2, 3.2, R.umber, { rz: 3, tone: 0.06 }); a.limb(...P(3, 1), 1.2, ...P(7, 1.8), 0.8, R.umber, { z: 3, tone: 0.1 }); }),
  rubber: piece(14, (a, P) => a.poly([P(-5, -1), P(0, -3.4), P(5, -1), P(2, 0.6), P(3.4, 3.6), P(-1, 1.6), P(-4, 3)], R.coral, { shade: (x, y, u, v) => 0.8 - v * 0.3 })),
  card: piece(14, (a, P) => { a.poly([P(-2.8, -4.4), P(2.8, -4.4), P(2.8, 4.4), P(-2.8, 4.4)], R.bone, { shade: 0.95 }); a.px(...P(0, 0), '#a33a40'); a.px(...P(0, 1), '#a33a40'); }),
  turban: piece(22, (a, P) => { a.ball(...P(0, 0), 7, 4.4, R.canvas, { rz: 4, tone: 0.06, tex: (x, y) => ((x + y * 2) % 5 < 1.4 ? -0.24 : 0.02) }); a.chain([[...P(2, -3), 0.8], [...P(0, -8), 1.4], [...P(-5, -9), 0.7]], R.coral, { z: 4 }); }),
  gilt: piece(22, (a, P) => a.chain([[...P(-8, 1), 0.8], [...P(-3, -2), 2.2], [...P(3, 0), 2.4], [...P(8, -2), 0.8]], R.gold, { tone: 0.02 })),
  rod: piece(38, (a, P) => a.limb(...P(-15, 0), 1.9, ...P(15, 0), 1.9, R.brass, { tone: 0.06, tex: (x, y, t) => (Math.sin(t * 34) > 0.3 ? -0.28 : 0.04) })),
  hoof: piece(18, (a, P) => { a.limb(...P(-6, -1), 2, ...P(2, 0), 1.8, R.bone, { tone: 0.04 }); a.limb(...P(2, 0), 2.6, ...P(5, 0.4), 2.6, R.gold, { z: 2 }); }),
  saddle: piece(26, (a, P) => { a.poly([P(-9, -4), P(8, -4), P(10, 5), P(0, 8), P(-8, 5)], R.coral, { shade: (x, y, u, v) => 0.66 - v * 0.3 }); a.chain([[...P(-9, -4), 1], [...P(-8, 5), 1], [...P(0, 8), 1], [...P(10, 5), 1], [...P(8, -4), 1]], R.gold, { z: 3 }); }),
  pane: piece(16, (a, P) => a.poly([P(-5, 1), P(-1, -5), P(3, -3), P(5, 3), P(0, 4)], R.gold, { shade: (x, y, u, v) => 1 - u * 0.2 - v * 0.3 })),
  bar: piece(24, (a, P) => { a.limb(...P(-9, 0), 1.3, ...P(9, 0), 1.3, R.post, { tone: 0.16 }); a.limb(...P(-9, -2.6), 1, ...P(-9, 2.6), 1, R.post, { z: 2, tone: 0.24 }); }),
  silk: piece(34, (a, P) => { a.limb(...P(-10, 5), 1.4, ...P(10, 5), 1.4, R.soot, { z: 4, tone: 0.16 }); a.poly([P(-6, 5), P(-7, -10), P(7, -10), P(6, 5)], R.soot, { shade: (x, y, u) => 0.8 - u * 0.4 }); a.limb(...P(-6, 2), 1.2, ...P(6, 2), 1.2, R.coral, { z: 5 }); }), // his hat

  // off the dead of the Winter Hulks, and off what they stand on
  floe: piece(24, (a, P) => { // a slab with snow on its back
    a.poly([P(-9, -1), P(-4, -6), P(5, -5), P(9.4, 1), P(3, 6.4), P(-6, 5)], R.ice, { shade: (x, y, u, v) => 0.84 - u * 0.24 - v * 0.34 + speck(21, 0.2)(x, y) });
    a.poly([P(-7, -1.4), P(-3.4, -4.8), P(4, -4), P(5.4, -1), P(-1, 0.6)], R.snow, { z: 3, shade: (x, y, u) => 0.92 - u * 0.2 });
  }),
  chip: piece(12, (a, P) => a.poly([P(-4, 0.6), P(-1, -3), P(4, -1.6), P(2.4, 2.8), P(-2, 2.6)], R.ice, { shade: (x, y, u, v) => 0.94 - u * 0.22 - v * 0.3 })),
  furcap: piece(18, (a, P) => {
    a.ball(...P(0, -1), 5, 3.8, R.fur, { rz: 4, tex: speck(22, 0.3) }); a.chain([[...P(-5, 1.4), 1.5], [...P(0, 2.4), 1.7], [...P(5, 1.4), 1.5]], R.bear, { z: 4, tone: -0.08, tex: speck(23, 0.3) });
    a.limb(...P(-4.6, 2), 1.3, ...P(-5.4, 5.4), 0.9, R.fur, { z: 2, tone: -0.1 });
  }),
  woolcap: piece(16, (a, P) => { a.ball(...P(0.4, 0), 4.4, 3.4, R.coral, { rz: 3, tone: 0.04 }); a.limb(...P(-3.4, 2.4), 1.2, ...P(4.4, 2.2), 1.2, R.coral, { z: 3, tone: -0.1 }); a.ball(...P(-1, -4), 1.7, 1.7, R.bone, { z: 4 }); }),
  boot: piece(18, (a, P) => { a.limb(...P(-3, -4), 2.2, ...P(-3, 2), 2, R.leather, { tone: 0.12 }); a.limb(...P(-3, 2.6), 1.9, ...P(4, 3), 1.6, R.leather, { z: 1, tone: 0.06 }); a.limb(...P(-5, -5.2), 1, ...P(-1, -5.4), 1, R.bear, { z: 3 }); }),
  ruff: piece(16, (a, P) => a.chain(Array.from({ length: 7 }, (_, i) => [...P(Math.cos(0.4 + i * 0.7) * 4, Math.sin(0.4 + i * 0.7) * 3), 1.7]), R.bear, { tone: -0.06, tex: speck(24, 0.36) })),
  wing: piece(20, (a, P) => { a.poly([P(-8, -2), P(-1, -4.6), P(7, -1), P(8, 2), P(3, 1), P(2, 4.4), P(-2, 1.6), P(-5, 4)], R.shell, { shade: (x, y, u, v) => 0.44 - v * 0.24 + speck(25, 0.2)(x, y) }); a.limb(...P(-8, -1.8), 0.8, ...P(6, -1), 0.6, R.bone, { z: 3, tone: -0.1 }); }),
  lid: piece(20, (a, P, g) => { a.ball(...P(0, 0), 7, 2.2 + 3 * Math.abs(Math.cos(g)), R.iron, { rz: 3, tone: 0.06 }); a.ball(...P(0, -0.6), 1.5, 1.5, R.iron, { z: 5, tone: 0.24 }); }),
  ladle: piece(28, (a, P) => { a.limb(...P(-11, 0), 0.9, ...P(5, 0), 1, R.wood, { tone: 0.1 }); a.ball(...P(8, 0), 3.4, 2.8, R.iron, { z: 2, rz: 2, tone: 0.1 }); }),
  tusk: piece(34, (a, P) => a.limb(...P(-13, 0), 2, ...P(14, 0), 0.5, R.bone, { tone: 0.08, tex: (x, y, t) => (Math.sin(t * 26) > 0.5 ? -0.26 : 0) })),
  goldtusk: piece(38, (a, P) => { a.limb(...P(-16, 0), 2.6, ...P(16, 0), 0.6, R.gold, { tone: 0.06, tex: (x, y, t) => (Math.sin(t * 30) > 0.5 ? -0.28 : 0) }); }),
  blubber: piece(18, (a, P) => a.poly([P(-6, -2), P(-1, -4.6), P(5, -2.4), P(6, 2), P(0, 4.4), P(-5, 2.6)], R.whale, { shade: (x, y, u, v) => 0.82 - u * 0.24 - v * 0.24 + speck(26, 0.24)(x, y) })),
  knife: piece(36, (a, P) => { a.limb(...P(-15, 0), 1, ...P(0, 0), 1.1, R.wood, { tone: 0.12 }); a.poly([P(-1, -1.4), P(9, -3.6), P(16, 0), P(9, 1.8), P(-1, 1.4)], R.steel, { z: 2, shade: (x, y, u, v) => 0.94 - v * 0.4 }); }),
  apron: piece(20, (a, P) => a.poly([P(-6, -5), P(5, -6), P(7, 3), P(2, 6.4), P(-6.6, 5)], R.leather, { shade: (x, y, u, v) => 0.8 - v * 0.24 + speck(27, 0.3)(x, y) })),
  officer: piece(20, (a, P) => { a.ball(...P(0, -1), 5.6, 3.2, R.navy, { rz: 3 }); a.limb(...P(-5, 1.6), 0.9, ...P(5, 1.6), 0.9, R.gold, { z: 3, tone: 0.06 }); a.limb(...P(-1, 2.8), 0.9, ...P(6.6, 3), 0.9, R.navy, { z: 2, tone: -0.12 }); }),
  pelt: piece(24, (a, P) => { a.poly([P(-9, -3), P(-2, -6.4), P(7, -4), P(9, 1), P(4, 3), P(5.4, 6.4), P(-1, 4.4), P(-6, 6), P(-6, 1.4)], R.bear, { shade: (x, y, u, v) => 0.84 - u * 0.16 - v * 0.3 + speck(28, 0.24)(x, y) }); }),
  face: piece(20, (a, P) => { // painted, and still perfectly composed
    a.ball(...P(0, 0), 4.6, 5.8, R.bone, { rz: 7, tone: 0.2 }); a.chain([[...P(-4.4, 1), 1.4], [...P(-4, -4), 1.7], [...P(0, -6.4), 1.7], [...P(4, -4), 1.5]], R.gold, { z: 4 });
    a.px(...P(0.6, -0.8), DARK); a.px(...P(3, -0.6), DARK); a.px(...P(1.6, 2.8), '#a33a40'); a.px(...P(2.6, 2.6), '#dd6655'); a.px(...P(-1.6, 1.4), '#857a6b'); a.px(...P(-1.8, 2.4), '#857a6b');
  }),
  scroll: piece(20, (a, P) => a.chain([[...P(-7, 3), 1.7], [...P(-1, 4), 2], [...P(5, 1.6), 1.9], [...P(5, -3.6), 1.7], [...P(1, -4), 1.4], [...P(1.4, -1), 1.1]], R.gold, { tone: 0.04 })),
  harpoon: piece(34, (a, P) => { a.limb(...P(-14, 0), 0.9, ...P(7, 0), 1, R.wood, { tone: 0.14 }); a.poly([P(7, -3), P(15, 0), P(7, 3), P(9, 0)], R.steel, { z: 3, shade: 0.84 }); a.limb(...P(-6, 0), 1.5, ...P(-1, 0), 1.5, R.canvas, { z: 2 }); }),
};

export const TURNS = 8;
export const turned = (name) => Array.from({ length: TURNS }, (_, i) => PIECES[name]((i / TURNS) * TAU));
