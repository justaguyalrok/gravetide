import { Art, TAU, lerp, noise } from './pixel.mjs';
import { R } from './palette.mjs';

// Icons are laid out on a 32-unit square and drawn natively at any size.
// form: 0 plain, 1 given to the Light, 2 given to the Deep.
const TINT = {
  metal: [R.steel, R.lamp, R.violet],
  wood: [R.wood, R.gold, R.eelskin],
  brass: [R.brass, R.gold, R.violet],
  glow: [R.lamp, R.lamp, R.brine],
};

function backdrop(a, k, form) {
  const c = 16 * k;
  if (form === 1) {
    for (let i = 0; i < 12; i++) {
      const g = (i / 12) * TAU + 0.13, l = i % 2 ? 13 : 15.6;
      a.poly([[c + Math.cos(g - 0.1) * 6 * k, c + Math.sin(g - 0.1) * 6 * k], [c + Math.cos(g) * l * k, c + Math.sin(g) * l * k], [c + Math.cos(g + 0.1) * 6 * k, c + Math.sin(g + 0.1) * 6 * k]], R.lamp, { z: -60, shade: i % 2 ? 0.34 : 0.5 });
    }
  } else if (form === 2) {
    for (let i = 0; i < 7; i++) {
      const g = (i / 7) * TAU + 0.4, pts = [];
      for (let j = 0; j <= 6; j++) { const r = 5 + j * 1.75, h = g + Math.sin(j * 0.8 + i) * 0.24 + j * 0.1; pts.push([c + Math.cos(h) * r * k, c + Math.sin(h) * r * k, (2.2 - j * 0.3) * k]); }
      a.chain(pts, i % 2 ? R.brine : R.violet, { z: -60 + i, tone: -0.16 });
    }
  }
}

const draw = {
  lamp(a, k, f) {
    const m = TINT.brass[f];
    const ring = Array.from({ length: 9 }, (_, i) => [(16 + Math.cos(Math.PI + (i / 8) * Math.PI) * 4.6) * k, (7.4 + Math.sin(Math.PI + (i / 8) * Math.PI) * 4.6) * k, 0.9 * k]);
    a.chain(ring, m, { z: 0, tone: 0.1 });
    a.poly([[9 * k, 12 * k], [12.4 * k, 7 * k], [19.6 * k, 7 * k], [23 * k, 12 * k]], m, { z: 6, shade: (x, y, u) => 0.9 - u * 0.5 });
    a.body(12 * k, 25 * k, (v) => [(10.4 - Math.sin(v * Math.PI) * 1.3) * k, (21.6 + Math.sin(v * Math.PI) * 1.3) * k], TINT.glow[f], { z: 3, rz: 6 * k, tone: -0.16, tex: (x, y) => { const d = Math.hypot((x + 0.5) / k - 16, ((y + 0.5) / k - 19.6) * 0.62); return d < 1.9 ? 0.8 : d < 3.3 ? 0.36 : 0; } });
    for (const x of [10, 16, 22]) if (x !== 16) a.limb(x * k, 12 * k, 0.8 * k, x * k, 25 * k, 0.8 * k, m, { z: 12, tone: 0.06 });
    a.poly([[8.4 * k, 25 * k], [23.6 * k, 25 * k], [22.4 * k, 29 * k], [9.6 * k, 29 * k]], m, { z: 8, shade: (x, y, u, v) => 0.86 - u * 0.44 - v * 0.2 });
  },
  harpoon(a, k, f) {
    const P = (x, y) => [(16 + (x + y) * 0.7071) * k, (16 + (y - x) * 0.7071) * k];
    a.limb(...P(-17, 0), 1.2 * k, ...P(6, 0), 1.35 * k, TINT.wood[f], { z: 0, tone: 0.14 });
    a.poly([P(5, -5.4), P(18, 0), P(5, 5.4), P(8.6, 0)], TINT.metal[f], { z: 6, shade: (x, y) => (x + y > 32 * k - 0.5 ? 0.5 : 0.92) });
    a.poly([P(-1, -4), P(8, 0), P(-1, 4), P(2.4, 0)], TINT.metal[f], { z: 5, shade: (x, y) => (x + y > 32 * k - 0.5 ? 0.36 : 0.7) });
    for (let i = 0; i < 3; i++) a.limb(...P(-9 + i * 2, -2.1), 0.95 * k, ...P(-9 + i * 2, 2.1), 0.95 * k, f === 2 ? R.brine : R.bone, { z: 8, tone: 0.04 });
    a.chain([[...P(-9, 2), 0.9 * k], [...P(-7, 7), 0.9 * k], [...P(-13, 9), 0.9 * k], [...P(-17, 5), 0.8 * k]], f === 2 ? R.brine : R.bone, { z: 3, tone: -0.1 });
  },
  anchor(a, k, f) {
    const m = TINT.metal[f], P = (x, y) => [x * k, y * k];
    a.limb(...P(16, 8), 1.7 * k, ...P(16, 26), 2.2 * k, m, { z: 0, tone: 0.06 });
    a.limb(...P(9.6, 11.6), 1.5 * k, ...P(22.4, 11.6), 1.5 * k, m, { z: 2, tone: 0.08 });
    a.chain(Array.from({ length: 11 }, (_, i) => [...P(16 + Math.cos((i / 10) * TAU) * 2.9, 5.4 + Math.sin((i / 10) * TAU) * 2.9), 1.1 * k]), m, { z: 1, tone: 0.12 });
    a.chain([[...P(4.6, 17.6), 0.9 * k], [...P(7.4, 24), 2.2 * k], [...P(16, 28), 2.8 * k], [...P(24.6, 24), 2.2 * k], [...P(27.4, 17.6), 0.9 * k]], m, { z: 3, tone: 0.02 });
    a.poly([P(2.4, 21.4), P(4.4, 14.4), P(10.4, 19)], m, { z: 6, shade: 0.8 });
    a.poly([P(29.6, 21.4), P(27.6, 14.4), P(21.6, 19)], m, { z: 6, shade: 0.42 });
    a.chain([[...P(17, 3), 0.9 * k], [...P(22, 6.6), 0.9 * k], [...P(20, 15), 0.9 * k], [...P(12.6, 18), 0.9 * k], [...P(13, 23), 0.8 * k]], f ? TINT.glow[f] : R.bone, { z: 9, tone: -0.02, tex: (x, y) => ((x + y) & 1 ? 0.1 : -0.1) });
  },
  storm(a, k, f) {
    const g = [['#123243', '#1f5266', '#3b8296', '#79bcc4', '#c6ecea', '#ffffff'], R.lamp, R.violet][f];
    const P = (x, y) => [x * k, y * k];
    a.ball(...P(16, 19.6), 10.4 * k, 9.8 * k, g, { z: 0, rz: 9 * k, tone: -0.12, tex: (x, y) => (noise(x / k * 0.3, y / k * 0.5, 4) - 0.5) * 0.3 });
    a.body(5.4 * k, 12 * k, () => [13 * k, 19 * k], g, { z: 4, rz: 3 * k, tone: 0.04 });
    a.limb(...P(13, 10.4), 1.1 * k, ...P(19, 10.4), 1.1 * k, g, { z: 7, tone: 0.24 });
    a.poly([P(13.2, 2.4), P(18.8, 2.4), P(18.4, 6.6), P(13.6, 6.6)], R.wood, { z: 8, shade: (x, y, u) => 0.84 - u * 0.4 });
    a.poly([P(18.4, 12), P(11.4, 20.6), P(15.4, 20.6), P(12.6, 28), P(21.4, 18), P(16.8, 18), P(21, 12)], f === 2 ? R.brine : R.lamp, { z: 14 * k, shade: (x, y, u, v) => 0.92 - v * 0.2 });
    a.chain([[...P(8.4, 15), 0.8 * k], [...P(7.4, 19), 0.9 * k], [...P(8.8, 23), 0.7 * k]], g, { z: 14 * k, tone: 0.5 });
  },
  keg(a, k, f) {
    const P = (x, y) => [x * k, y * k], w = TINT.wood[f];
    a.body(8 * k, 28 * k, (v) => [(8 - Math.sin(v * Math.PI) * 3) * k, (24 + Math.sin(v * Math.PI) * 3) * k], w, { z: 0, rz: 9 * k, tone: 0.02, tex: (x, y, u) => (Math.abs(((u * 4 + 8) % 1) - 0.5) > 0.4 ? -0.12 : 0) });
    for (const [y, r] of [[11.6, 9.6], [24, 9.8]]) a.body((y - 1) * k, (y + 1.2) * k, () => [(16 - r) * k, (16 + r) * k], R.steel, { z: 5 * k, rz: 9 * k, tone: 0.04 });
    a.ball(...P(16, 8.4), 8.2 * k, 2.7 * k, w, { z: 9 * k, rz: 2, tone: 0.1 });
    a.poly([P(16, 13.6), P(20.4, 21.4), P(11.6, 21.4)], f === 1 ? R.lamp : f === 2 ? R.brine : R.coral, { z: 12 * k, shade: (x, y, u) => 0.72 - u * 0.24 });
    a.chain([[...P(17, 8), 0.8 * k], [...P(18, 4.6), 0.8 * k], [...P(22, 3.8), 0.8 * k]], R.bone, { z: 16 * k });
    a.ball(...P(24, 3.8), 2.6 * k, 2.6 * k, f === 2 ? R.brine : R.lamp, { z: 18 * k, tone: 0.4 });
  },
  jelly(a, k, f) {
    const ramp = [['#0e2f3c', '#17596a', '#2f97a0', '#74dccb', '#d9fff2'], ['#8f5f22', '#dd9d2c', '#fbdb74', '#fff4bf', '#ffffff'], ['#20143c', '#46307a', '#7f5cc4', '#c0a4f4', '#f4ecff']][f];
    for (let i = 0; i < 6; i++) { const x = 7 + i * 3.6, l = 26 + (i % 2) * 3.4; a.chain([[x * k, 14 * k, 1.5 * k], [(x + (i % 2 ? 1.6 : -1.6)) * k, 20 * k, 1.2 * k], [(x - (i % 2 ? 1 : -1)) * k, l * k, 0.7 * k]], ramp, { z: -4 + (i % 2) * 2, tone: -0.12 + (i % 2) * 0.1 }); }
    a.ball(16 * k, 13 * k, 12 * k, 10.6 * k, ramp, { z: 0, rz: 9 * k, tone: 0.06, cut: (x, y) => y > 4 * k + Math.sin((x / k) * 0.9) * k });
    for (const [x, y] of [[11, 12.6], [16, 14], [21, 12.6]]) a.ball(x * k, y * k, 1.8 * k, 1.5 * k, ramp, { z: 14 * k, tone: -0.36 });
    a.ball(10.4 * k, 7.4 * k, 1.8 * k, 1.1 * k, ramp, { z: 15 * k, rot: -0.6, tone: 0.6 });
  },
  undertow(a, k, f) {
    const ramp = [['#0b1a2a', '#14384a', '#1f6470', '#46a39b', '#9fe6cf'], ['#6e3a1f', '#c98f2e', '#fbdb74', '#fff4bf', '#ffffff'], ['#120b26', '#2b1c4c', '#5b3f9c', '#a585e0', '#ecdfff']][f];
    const n = Math.ceil(32 * k), part = a.begin();
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const dx = (x + 0.5) / k - 16, dy = ((y + 0.5) / k - 17) * 1.36, d = Math.hypot(dx, dy);
      if (d > 15.4) continue;
      const g = Math.atan2(dy, dx) / TAU, arm = (((g * 3 + d * 0.21) % 1) + 1) % 1;
      a.put(x, y, 0, d < 3.6 ? 0 : 0.2 + (arm < 0.34 ? 0.62 : arm < 0.5 ? 0.3 : 0) * (0.5 + d / 24) + (d > 13.6 ? 0.12 : 0), ramp, part);
    }
    for (let i = 0; i < 6; i++) { const g = (i / 6) * TAU + 0.3; a.poly([[(16 + Math.cos(g - 0.3) * 6.6) * k, (17 + Math.sin(g - 0.3) * 4.8) * k], [(16 + Math.cos(g) * 2.6) * k, (17 + Math.sin(g) * 1.9) * k], [(16 + Math.cos(g + 0.3) * 6.6) * k, (17 + Math.sin(g + 0.3) * 4.8) * k]], f === 1 ? R.lamp : R.bone, { z: 6, shade: i > 3 ? 0.86 : 0.6 }); }
  },
  gull(a, k, f) {
    const ramp = [['#33505f', '#668a98', '#a5c6cf', '#dff0ee', '#ffffff'], ['#8f5f22', '#dd9d2c', '#fbdb74', '#fff4bf', '#ffffff'], ['#1a1130', '#3a2766', '#6a4cb0', '#a585e0', '#e8dcff']][f];
    const P = (x, y) => [x * k, y * k];
    a.poly([P(15, 18), P(8, 9), P(3, 3), P(12, 5.4), P(19, 12)], ramp, { z: -4, shade: (x, y, u) => 0.3 + u * 0.24 });
    a.limb(...P(8, 23.4), 2 * k, ...P(21, 17), 4.4 * k, ramp, { z: 0, tone: 0.16 });
    a.poly([P(9, 21), P(2, 24), P(4, 26), P(2.4, 28.6), P(11, 25.6)], ramp, { z: -1, shade: 0.5 });
    a.ball(...P(24, 14), 3.8 * k, 3.5 * k, ramp, { z: 6, tone: 0.2 });
    a.poly([P(27, 12.6), P(31.6, 15), P(30.4, 17.4), P(27, 16)], f === 2 ? R.brine : R.lamp, { z: 5, shade: 0.56 });
    a.poly([P(12, 20.6), P(10, 11), P(11.6, 2), P(16, 8), P(21.6, 15), P(20, 19.4)], ramp, { z: 10, shade: (x, y, u, v) => 0.62 + v * 0.3 - (((x / k + y / k * 0.4) % 3) < 0.8 ? 0.18 : 0) });
    const e = Math.max(1, Math.round(k * 1.1));
    for (let j = 0; j < e; j++) for (let i = 0; i < e; i++) a.px(24.6 * k + i, 13 * k + j, f === 2 ? '#83e6b8' : '#1a2230');
  },

  powder(a, k) {
    const P = (x, y) => [x * k, y * k];
    a.chain([[...P(6, 8), 5 * k], [...P(9, 17), 4.8 * k], [...P(16, 23), 3.8 * k], [...P(24, 24), 2.4 * k], [...P(29, 21), 1.2 * k]], R.bone, { z: 0, tone: 0.02, tex: (x, y) => (noise(x / k * 0.3, y / k * 0.3, 2) - 0.5) * 0.24 });
    a.ball(...P(6, 6), 5.4 * k, 3 * k, R.brass, { z: 8, rot: -0.2, tone: 0.1 });
    a.limb(...P(20, 27), 1.2 * k, ...P(22, 20), 1.2 * k, R.brass, { z: 9, tone: 0.1 });
    a.chain([[...P(5, 10), 1 * k], [...P(16, 3), 1 * k], [...P(27, 8), 1 * k], [...P(26, 20), 1 * k]], R.leather, { z: 4, tone: 0.14 });
    a.ball(...P(30, 20), 1.9 * k, 1.9 * k, R.lamp, { z: 12, tone: 0.3 });
  },
  glass(a, k) { // the half-hour glass that times the watch
    const P = (x, y) => [x * k, y * k];
    const g = ['#1c3a44', '#3b6a74', '#6fa5a6', '#b5dcd2', '#f0fff8'];
    a.body(6 * k, 26 * k, (v) => { const w = 7.4 * Math.pow(Math.abs(v - 0.5) * 2, 0.7) + 1.3; return [(16 - w) * k, (16 + w) * k]; }, g, { z: 0, rz: 6 * k, tone: -0.14 });
    a.body(9 * k, 15.4 * k, (v) => { const w = 5.4 * Math.pow(1 - v, 0.7) + 0.5; return [(16 - w) * k, (16 + w) * k]; }, R.lamp, { z: 7 * k, rz: 2, tone: -0.02 });
    a.body(20 * k, 25.6 * k, (v) => { const w = 6.2 * Math.pow(v, 0.8) + 0.6; return [(16 - w) * k, (16 + w) * k]; }, R.lamp, { z: 7 * k, rz: 2, tone: 0.04 });
    a.limb(...P(16, 15), 0.6 * k, ...P(16, 21), 0.6 * k, R.lamp, { z: 8 * k, tone: 0.3 });
    for (const y of [4.4, 27.6]) a.body((y - 1.9) * k, (y + 1.7) * k, () => [6 * k, 26 * k], R.wood, { z: 9 * k, rz: 5, tone: 0.12 });
    for (const x of [7.4, 24.6]) a.limb(...P(x, 5), 1 * k, ...P(x, 27), 1 * k, R.wood, { z: 8 * k, tone: 0.1 });
  },
  spyglass(a, k) {
    const P = (x, y) => [(16 + (x * 0.86 + y * 0.5)) * k, (16 + (y * 0.86 - x * 0.5)) * k];
    a.limb(...P(-15, 0), 2.6 * k, ...P(-6, 0), 2.8 * k, R.brass, { z: 0, tone: 0.1 });
    a.limb(...P(-6, 0), 3.7 * k, ...P(3, 0), 3.9 * k, R.leather, { z: 2, tone: 0.16 });
    a.limb(...P(4, 0), 5 * k, ...P(12, 0), 5.4 * k, R.brass, { z: 4, tone: 0.06 });
    for (const [x, r] of [[-14.4, 3.4], [-5.4, 4.4], [4, 5.6], [12.4, 6.2]]) a.limb(...P(x, -r + 1), 1.1 * k, ...P(x, r - 1), 1.1 * k, R.brass, { z: 9, tone: 0.24 });
    a.ball(...P(14.4, 0), 2 * k, 4.6 * k, ['#17596a', '#45b3b0', '#d9fff2'], { z: 11, rot: -0.52, tone: 0.2 });
  },
  boots(a, k) {
    const P = (x, y) => [x * k, y * k];
    for (const [d, z, t] of [[7, -8, -0.16], [0, 0, 0.08]]) {
      a.group(() => {
        a.body(5 * k + d * 0.3, 23 * k, () => [(7 + d) * k, (15.6 + d) * k], R.leather, { z, rz: 4 * k, tone: t + 0.12 });
        a.limb(...P(11 + d, 23.4), 4.4 * k, ...P(18 + d, 24.4), 3.2 * k, R.leather, { z, tone: t + 0.12 });
      });
      a.body(26.6 * k, 29 * k, () => [(6.4 + d) * k, (21.6 + d) * k], R.ink, { z: z + 6, rz: 2, tone: 0.2 });
      a.body(4 * k, 8 * k, () => [(6.2 + d) * k, (16.4 + d) * k], R.oilskin, { z: z + 7, rz: 4 * k, tone: t });
      a.limb(...P(8 + d, 19.6), 0.9 * k, ...P(15.4 + d, 18.8), 0.9 * k, R.brass, { z: z + 9, tone: t + 0.1 });
    }
  },
  compass(a, k) {
    const P = (x, y) => [x * k, y * k];
    a.ball(...P(16, 17.4), 13 * k, 13 * k, R.brass, { z: 0, rz: 5 * k, tone: 0.06 });
    a.ball(...P(16, 17.4), 10.2 * k, 10.2 * k, R.bone, { z: 8, rz: 1, tone: 0.02 });
    a.chain(Array.from({ length: 9 }, (_, i) => [...P(16 + Math.cos((i / 8) * TAU) * 2.6, 3 + Math.sin((i / 8) * TAU) * 2.4), 0.9 * k]), R.brass, { z: 2, tone: 0.1 });
    for (let i = 0; i < 8; i++) { const g = (i / 8) * TAU; a.limb(...P(16 + Math.cos(g) * 8.2, 17.4 + Math.sin(g) * 8.2), 0.6 * k, ...P(16 + Math.cos(g) * 9, 17.4 + Math.sin(g) * 9), 0.6 * k, R.leather, { z: 12, tone: 0 }); }
    a.poly([P(21.6, 10), P(18, 19), P(14, 15.8)], R.coral, { z: 14, shade: 0.62 });
    a.poly([P(10.4, 24.8), P(14, 15.8), P(18, 19)], R.steel, { z: 14, shade: 0.36 });
    a.ball(...P(16, 17.4), 1.6 * k, 1.6 * k, R.brass, { z: 18, tone: 0.2 });
  },
  oilskin(a, k) {
    const P = (x, y) => [x * k, y * k];
    a.ball(...P(17, 13), 9.6 * k, 9 * k, R.oilskin, { z: 0, rz: 9 * k, tone: 0.02, cut: (x, y) => y > 4.6 * k });
    a.poly([P(1.6, 26), P(5, 14), P(26, 12), P(31, 15.6), P(29, 18.4), P(12, 18.6), P(8.6, 22), P(4.6, 28.4)], R.oilskin, { z: 9 * k, shade: (x, y, u, v) => 0.92 - v * 0.62 });
    a.limb(...P(7.8, 14.4), 0.8 * k, ...P(25.6, 13), 0.8 * k, R.oilskin, { z: 10 * k, tone: -0.4 });
    a.chain([[...P(12, 18), 0.9 * k], [...P(14, 25), 0.9 * k], [...P(20, 26.6), 0.9 * k], [...P(24, 18), 0.9 * k]], R.leather, { z: -2, tone: 0.2 });
  },
  kettle(a, k) {
    const P = (x, y) => [x * k, y * k];
    a.ball(...P(15, 20), 10.4 * k, 8.8 * k, R.coral, { z: 0, rz: 9 * k, tone: -0.02 });
    a.chain([[...P(23, 20), 2.6 * k], [...P(27, 17), 2 * k], [...P(29.6, 12), 1.4 * k]], R.coral, { z: 4, tone: 0.02 });
    a.ball(...P(15, 12), 5.6 * k, 2 * k, R.coral, { z: 9 * k, rz: 2, tone: 0.12 });
    a.ball(...P(15, 9.6), 1.6 * k, 1.6 * k, R.brass, { z: 11 * k, tone: 0.14 });
    a.chain(Array.from({ length: 9 }, (_, i) => { const g = Math.PI + (i / 8) * Math.PI; return [...P(15 + Math.cos(g) * 9.4, 12.4 + Math.sin(g) * 9.8), 1.1 * k]; }), R.brass, { z: -2, tone: 0.06 });
    a.ball(...P(15, 28.4), 7.4 * k, 1.6 * k, R.ink, { z: 6 * k, tone: 0.3 });
  },
  knuckle(a, k) {
    const P = (x, y) => [x * k, y * k];
    a.poly([P(4, 11), P(16, 5), P(28, 11), P(16, 17)], R.bone, { z: 4, shade: 0.94 });
    a.poly([P(4, 11), P(16, 17), P(16, 30), P(4, 23)], R.bone, { z: 3, shade: 0.7 });
    a.poly([P(16, 17), P(28, 11), P(28, 23), P(16, 30)], R.bone, { z: 3, shade: 0.44 });
    const pip = (x, y, rx, ry, rot) => a.ball(...P(x, y), rx * k, ry * k, R.coral, { z: 12, rz: 1, rot, tone: -0.2 });
    pip(16, 11, 2.5, 1.5, 0);
    pip(7.4, 16.4, 1.4, 1.8, 0.2); pip(12.6, 24.4, 1.4, 1.8, 0.2); pip(10, 20.4, 1.4, 1.8, 0.2);
    pip(19.6, 20, 1.4, 1.8, -0.2); pip(24.6, 17.4, 1.4, 1.8, -0.2); pip(19.6, 25.6, 1.4, 1.8, -0.2); pip(24.6, 22.8, 1.4, 1.8, -0.2);
  },
  ledger(a, k) {
    const P = (x, y) => [x * k, y * k];
    a.poly([P(6, 6), P(24, 3.4), P(28, 6.4), P(28, 27), P(10, 29.4), P(6, 26)], R.brine, { z: 0, shade: 0.24 });
    a.poly([P(8.6, 27), P(27, 24.4), P(27, 27), P(10, 29)], R.bone, { z: 3, shade: (x, y) => (y % 2 ? 0.8 : 0.6) });
    a.poly([P(5, 5.4), P(23.4, 3), P(24.6, 23.6), P(6.4, 26.6)], R.brine, { z: 5, shade: (x, y, u, v) => 0.56 - u * 0.14 - v * 0.1 });
    a.poly([P(5, 5.4), P(8.6, 5), P(10, 26), P(6.4, 26.6)], R.brine, { z: 6, shade: 0.28 });
    a.ball(...P(16.6, 13.6), 4.4 * k, 4.4 * k, R.brass, { z: 9, rz: 1, tone: 0.06 });
    a.ball(...P(16.6, 13.6), 2.2 * k, 2.2 * k, R.brine, { z: 12, rz: 1, tone: -0.1 });
    a.poly([P(19.6, 23), P(23, 22.6), P(23.4, 31.4), P(21.4, 29.4), P(19.8, 31.6)], R.coral, { z: 8, shade: 0.56 });
  },
  wick(a, k) {
    const P = (x, y) => [x * k, y * k];
    a.body(14 * k, 26 * k, () => [11.4 * k, 20.6 * k], R.bone, { z: 0, rz: 4 * k, tone: 0.06 });
    a.ball(...P(16, 14), 4.6 * k, 1.8 * k, R.bone, { z: 5 * k, tone: 0.16 });
    a.chain([[...P(12, 15), 1.3 * k], [...P(11.6, 20), 1.4 * k]], R.bone, { z: 7 * k, tone: 0.2 });
    a.ball(...P(16, 27), 11 * k, 3.4 * k, R.brass, { z: 3 * k, rz: 2, tone: 0.06 });
    a.chain([[...P(26, 26), 1.1 * k], [...P(30, 23.6), 1.1 * k], [...P(28, 20.6), 1.1 * k]], R.brass, { z: 2, tone: 0.1 });
    a.poly([P(16, 0.8), P(19.6, 6.4), P(19, 11), P(16, 13.4), P(13, 11), P(12.6, 7)], R.lamp, { z: 8 * k, shade: (x, y) => { const d = Math.hypot((x + 0.5) / k - 16, ((y + 0.5) / k - 9.6) * 0.7); return d < 1.5 ? 0.98 : d < 2.8 ? 0.72 : 0.46; } });
  },
  broth(a, k) {
    const P = (x, y) => [x * k, y * k];
    a.body(13 * k, 28.6 * k, (v) => [(5 + v * v * 2) * k, (22 - v * v * 2) * k], R.coral, { z: 0, rz: 8 * k, tone: 0.02 });
    a.chain([[...P(21, 16), 1.7 * k], [...P(27, 17), 1.7 * k], [...P(26, 23), 1.6 * k], [...P(20.6, 25), 1.6 * k]], R.coral, { z: -1, tone: 0.02 });
    a.ball(...P(13.5, 13), 8.4 * k, 2.8 * k, R.bone, { z: 9 * k, rz: 2, tone: 0.06 });
    a.ball(...P(13.5, 13.2), 6.6 * k, 1.8 * k, R.rust, { z: 12 * k, rz: 1, tone: 0.14 });
    for (const x of [10, 16.6]) a.chain([[...P(x, 9.6), 0.8 * k], [...P(x + 1.6, 7), 0.8 * k], [...P(x - 0.6, 4.4), 0.7 * k], [...P(x + 0.8, 1.6), 0.5 * k]], R.bone, { z: 14 * k, tone: 0.2 });
  },
  hoard(a, k) {
    const c = [R.brine, ['#0c2340', '#17467a', '#2b7fc0', '#5bb9ea', '#b4ebff'], ['#3a0f33', '#7a1f56', '#c43f78', '#f27f9c', '#ffc6cf'], R.lamp];
    [[9, 22, 6, 0], [22, 23, 6.4, 1], [15.6, 12, 7, 2], [16, 26, 4.4, 3]].forEach(([x, y, r, i]) => {
      const n = 6, pts = Array.from({ length: n }, (_, j) => { const g = (j / n) * TAU + i, q = r * (j % 2 ? 1 : 0.78); return [(x + Math.cos(g) * q) * k, (y + Math.sin(g) * q) * k]; });
      a.poly(pts, c[i], { z: i * 3, shade: (px, py, u, v) => 0.98 - (u + v) * 0.42 });
    });
  },
  // An oyster, opened
  pearl(a, k, f) {
    const P = (x, y) => [x * k, y * k], shell = [R.shell, R.brass, R.eelskin][f], lining = f === 2 ? R.violet : R.bone;
    const valve = (cy, r, squash, from) => Array.from({ length: 15 }, (_, i) => { const g = from + (i / 14) * Math.PI, q = r * (i % 2 ? 0.93 : 1); return P(16 + Math.cos(g) * q, cy + Math.sin(g) * q * squash); });
    const ribs = (cy, base) => (x, y) => base + Math.cos(Math.atan2(y / k - cy, x / k - 16) * 13) * 0.16;
    a.poly(valve(18, 13, 1.12, Math.PI), shell, { z: 0, shade: ribs(20, 0.52) });
    a.ball(...P(16, 14), 9 * k, 8.4 * k, lining, { z: 3, rz: 1, tone: f === 2 ? -0.34 : -0.2 });
    a.poly(valve(20.6, 13.4, 0.72, 0), shell, { z: 14 * k, shade: ribs(17, 0.6) });
    a.ball(...P(16, 20.6), 13 * k, 1.9 * k, lining, { z: 15 * k, rz: 1, tone: f === 2 ? -0.14 : 0.04 });
    a.ball(...P(16, 15.6), 5.8 * k, 5.8 * k, f === 1 ? R.lamp : R.pearl, { z: 18 * k, rz: 5.8 * k, tone: f === 1 ? 0.06 : 0.02 });
    a.px(13.8 * k, 12.6 * k, '#ffffff', true); a.px(14.8 * k, 12.6 * k, '#ffffff', true); a.px(13.8 * k, 13.6 * k, '#ffffff', true);
  },
};

export const ICONS = Object.keys(draw);
export const CHANGING = ['lamp', 'harpoon', 'anchor', 'storm', 'keg', 'jelly', 'undertow', 'gull', 'pearl']; // drawn in all three forms
export function icon(name, size, form = 0) {
  const a = new Art(size, size), k = size / 32;
  if (name !== 'pearl') backdrop(a, k, form); // the shell fills its square
  draw[name](a, k, form);
  return a.finish({ contact: 0.12 });
}
