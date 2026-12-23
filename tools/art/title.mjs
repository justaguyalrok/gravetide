import { Art, TAU, lerp, clamp, hash, noise, BAYER, rgb } from './pixel.mjs';
import { R } from './palette.mjs';

// The title scene is painted wide and the game crops it around the lighthouse.
const W = 1100, SKY = 340, LX = 660; // LX: the tower stands here in the sky and land layers

const fbm = (x, y, s) => noise(x, y, s) * 0.52 + noise(x * 2.1, y * 2.1, s + 1) * 0.27 + noise(x * 4.3, y * 4.3, s + 2) * 0.14 + noise(x * 8.7, y * 8.7, s + 3) * 0.07;
const image = (w, h) => {
  const o = { w, h, rgba: new Uint8ClampedArray(w * h * 4), glow: null };
  o.set = (x, y, c) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= w || y >= h) return; const p = rgb(c); o.rgba.set([p[0], p[1], p[2], 255], (y * w + x) * 4); };
  return o;
};
const dith = (x, y) => BAYER[(y & 3) * 4 + (x & 3)] - 0.5;

const DUSK = ['#070f17', '#09141d', '#0b1923', '#0d1f2a', '#102631', '#132e39', '#173741', '#1c4149', '#234b50', '#2e5456', '#405a5a', '#58595d', '#70555d', '#8b535b', '#a75558', '#c36157', '#da755a', '#ea9067', '#f5ad7c', '#fbc795'];

function sky() {
  const o = image(W, SKY);
  for (let y = 0; y < SKY; y++) for (let x = 0; x < W; x++) {
    const v = Math.pow(y / SKY, 1.55), warm = Math.max(0, 1 - Math.abs(x - LX + 170) / 560);
    let t = v * (0.72 + warm * 0.3) * (DUSK.length - 0.6) + dith(x, y) * 0.95;
    o.set(x, y, DUSK[clamp(Math.floor(t), 0, DUSK.length - 1)]);
  }
  for (let i = 0; i < 260; i++) {
    const x = hash(i, 1, 50) * W, y = Math.pow(hash(i, 2, 50), 1.6) * SKY * 0.62, b = hash(i, 3, 50);
    o.set(x, y, b > 0.86 ? '#fbf3d6' : b > 0.5 ? '#8fb0ac' : '#3f6a6e');
    if (b > 0.96) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) o.set(x + dx, y + dy, '#4d7b7c');
  }
  // Moon, with a halo that respects the pixel grid
  const mx = LX - 96, my = 176, r = 37;
  for (let y = -110; y <= 110; y++) for (let x = -110; x <= 110; x++) {
    const d = Math.hypot(x, y);
    if (d < r) {
      const n = fbm((x + 60) * 0.055, (y + 60) * 0.055, 30), sh = (x * 0.5 + y * 0.6) / r;
      const t = 0.94 - (n > 0.54 ? 0.24 : 0) - (n > 0.62 ? 0.12 : 0) - clamp(sh, 0, 1) * 0.26 + dith(x + mx, y + my) * 0.1;
      o.set(mx + x, my + y, ['#8a9a94', '#aebaa6', '#cfd0b2', '#e9e1c0', '#fbf5da'][clamp(Math.floor(t * 5), 0, 4)]);
    } else if (d < 108) {
      const k = 1 - (d - r) / (108 - r);
      if (k * k * 0.74 > dith(x + mx, y + my) + 0.5) o.set(mx + x, my + y, k > 0.72 ? '#5d8484' : k > 0.42 ? '#2f5d62' : '#1d444c');
    }
  }
  return o;
}

function parish() {
  const o = image(W, 90), SKY = 90;
  // Up to its eaves in the sea
  const far = '#2c3442', far2 = '#3a3c4a';
  const roof = (x, w, h, c) => { for (let j = 0; j < h; j++) for (let i = -((w / 2) * (j + 1)) / h; i < ((w / 2) * (j + 1)) / h; i++) o.set(x + i, SKY - h + j, c); };
  for (const [x, w, h, c] of [[150, 34, 9, far2], [186, 26, 7, far], [214, 40, 12, far2], [268, 30, 8, far], [310, 24, 10, far2], [352, 46, 9, far], [402, 26, 7, far2], [462, 30, 6, far], [880, 40, 8, far2], [930, 30, 6, far], [1010, 40, 7, far2]]) roof(x, w, h, c);
  for (const [x, h] of [[158, 13], [222, 17], [318, 14], [362, 13]]) for (let j = 0; j < h; j++) { o.set(x, SKY - 1 - j, far); o.set(x + 1, SKY - 1 - j, far); }
  // One tower stands a little too tall
  const tx = 286, tw = 7;
  for (let j = 0; j < 44; j++) for (let i = -tw; i <= tw; i++) { const lean = Math.round(j * 0.07); if (j > 24 && j < 34 && Math.abs(i + 1) < 3) continue; o.set(tx + i - lean, SKY - 1 - j, i > 3 ? '#262d3b' : far); }
  for (let j = 0; j < 24; j++) for (let i = -9 + j * 0.4; i <= 9 - j * 0.4; i++) o.set(tx + i - 3 - j * 0.07, SKY - 45 - j, i > 2 ? '#262d3b' : far);
  for (let j = 0; j < 7; j++) o.set(tx - 5, SKY - 69 - j, far);
  o.set(tx - 6, SKY - 73, far); o.set(tx - 4, SKY - 73, far);
  return o;
}

function clouds() {
  const w = 768, h = 210, o = image(w, h); // tiles sideways
  const body = ['#10252f', '#173640', '#214a52', '#356469', '#5f8883', '#a9baa0'], low = ['#2b2c3b', '#46384a', '#6d4553', '#9d5358', '#cf6e5b', '#f3a779'];
  const wrap = (x, y, s) => { const u = x / w, a = lerp(fbm(x / 74, y, s), fbm((x - w) / 74, y, s), Math.max(0, (u - 0.7) / 0.3)); return a; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = y / h, yy = y / lerp(26, 11, v);
    const band = 0.6 - 0.1 * Math.sin(v * 11 + 0.6) - 0.03 * v;
    const d = wrap(x, yy, 60);
    const thin = Math.max(0, 1 - y / 44); // so that the sheet has no upper edge
    if (d < band + thin * thin * 0.34 + dith(x, y) * 0.016) continue;
    const up = wrap(x - 4, yy - 0.26, 60), t = clamp(0.34 + (d - up) * 5.4 + (d - band) * -0.6, 0, 0.999);
    o.set(x, y, (v > 0.66 + dith(x, y) * 0.12 ? low : body)[Math.floor(clamp(t + dith(x, y) * 0.1, 0, 0.999) * 6)]);
  }
  return o;
}

function land() {
  const w = 380, h = 250, a = new Art(w, h), cx = 190, base = h - 8;
  const relief = (x, y, s) => noise(x * 0.075 + y * 0.03, y * 0.12, s) + noise(x * 0.17, y * 0.24 + x * 0.05, s + 1) * 0.5;
  const rockTex = (s) => (x, y) => (relief(x, y, s) - relief(x - 3, y - 4, s)) * -1.5 + (noise(x * 0.4, y * 0.5, s + 2) - 0.5) * 0.16 - Math.max(0, (y - base + 30) * 0.011);
  // Rock
  a.group(() => {
    for (const [x, y, rx, ry, z] of [[190, 236, 118, 34, 0], [150, 222, 58, 36, 2], [214, 208, 66, 40, 3], [250, 230, 60, 30, 5], [186, 196, 40, 26, 4], [118, 240, 44, 18, 6], [298, 244, 40, 14, 6]]) a.ball(x, y, rx, ry, R.cliff, { z, rz: 16, tone: -0.06, tex: rockTex(z), cut: (px, py) => y + py > base + 5 });
  });
  // Cottage
  a.poly([[236, 190], [286, 194], [286, 214], [236, 214]], R.church, { z: 40, shade: (x, y, u) => 0.6 - u * 0.12 + (noise(x * 0.3, y * 0.5, 4) - 0.5) * 0.18 });
  a.poly([[231, 191], [242, 176], [282, 180], [291, 196]], R.spire, { z: 42, shade: (x, y, u, v) => 0.66 - v * 0.24 + ((y + (x >> 2)) % 3 === 0 ? -0.14 : 0) });
  a.poly([[268, 170], [275, 170], [275, 181], [268, 181]], R.church, { z: 44, shade: (x, y, u) => 0.6 - u * 0.3 });
  for (const x of [244, 270]) a.map(x, 199, ['kkkkkk', 'kyyykk', 'kywykk', 'kyyykk', 'kkkkkk'].map((r) => r.replace('ykk', 'yyk')), { k: '#1a1118', y: '#fbdb74', w: '#fff4bf' }, 'yw');
  a.poly([[257, 201], [265, 201], [265, 214], [257, 214]], R.coral, { z: 45, shade: 0.34 });
  // Tower
  const top = 84, foot = 202;
  a.body(top, foot, (v) => { const r = lerp(13.4, 21, Math.pow(v, 1.35)); return [cx - r, cx + r]; }, R.bone, {
    z: 60, rz: 18, tone: -0.02,
    tex: (x, y) => (noise(x * 0.22, y * 0.1, 11) - 0.5) * 0.18 + ((y % 9) === 0 ? -0.06 : 0) - Math.max(0, (y - 176) * 0.008),
  });
  for (const [y0, y1] of [[102, 121], [146, 167]]) a.body(y0, y1, (v) => { const q = (lerp(y0, y1, v) - top) / (foot - top), r = lerp(13.4, 21, Math.pow(q, 1.35)); return [cx - r, cx + r]; }, R.coral, { z: 61, rz: 18, tone: -0.08, tex: (x, y) => (noise(x * 0.3, y * 0.24, 12) - 0.5) * 0.24 });
  for (const [x, y] of [[186, 129], [192, 153], [186, 174]]) a.map(x, y, ['.kkk.', 'kyyyk', 'kywyk', 'kyyyk', 'kyyyk', 'kkkkk'], { k: '#2a1220', y: '#fbdb74', w: '#fff4bf' }, 'yw');
  a.poly([[184, 186], [196, 186], [196, 203], [184, 203]], R.wood, { z: 90, shade: (x, y) => (x % 4 === 0 ? 0.24 : 0.46) });
  // Gallery and lantern room
  a.oy = 22;
  a.body(57, 63, () => [cx - 20, cx + 20], R.steel, { z: 90, rz: 16, tone: -0.06 });
  for (let i = -5; i <= 5; i++) a.line(cx + i * 3.7, 49, cx + i * 3.7, 57, R.steel, { z: 96, tone: 0.44 });
  a.line(cx - 19, 48, cx + 19, 48, R.steel, { z: 97, tone: 0.7 });
  a.body(33, 57, () => [cx - 10.6, cx + 10.6], R.lamp, { z: 80, rz: 9, tone: 0.24, tex: (x, y) => (Math.abs(x + 0.5 - cx) < 4.6 && Math.abs(y - 44) < 7 ? 0.5 : 0) });
  for (const x of [-10, -4, 3, 9]) a.line(cx + x, 33, cx + x, 57, R.steel, { z: 92, tone: 0.24 });
  a.emit(cx, 45, 12.4);
  a.poly([[cx - 14, 34], [cx - 11, 27], [cx - 5, 21], [cx + 5, 21], [cx + 11, 27], [cx + 14, 34]], R.coral, { z: 95, shade: (x, y, u, v) => 0.66 - u * 0.4 + v * 0.06 });
  a.ball(cx, 19, 2.6, 2.6, R.brass, { z: 98 });
  a.line(cx, 8, cx, 17, R.steel, { z: 99, tone: 0.5 });
  a.oy = 0;
  // Steps down to the water, and a boat that has not been used for some time
  for (let i = 0; i < 15; i++) a.poly([[182 - i * 5.6, 204 + i * 2.5], [191 - i * 5.6, 204 + i * 2.5], [191 - i * 5.6, 207 + i * 2.5], [182 - i * 5.6, 207 + i * 2.5]], R.church, { z: 100, shade: 0.72 - (i & 1) * 0.12 });
  a.line(186, 196, 104, 232, R.wood, { z: 110, tone: 0.4 });
  for (let i = 0; i < 6; i++) a.line(180 - i * 14.6, 199 + i * 6.4, 180 - i * 14.6, 206 + i * 6.4, R.wood, { z: 110, tone: 0.34 });
  a.poly([[58, 238], [98, 236], [98, 240], [58, 242]], R.wood, { z: 60, shade: (x) => (x % 5 === 0 ? 0.2 : 0.5) });
  for (const x of [62, 80, 95]) a.limb(x, 234, 1.4, x, 249, 1.4, R.wood, { z: 62, tone: -0.1 });
  return a.finish({ outline: null, contact: 0.1, dither: 0.1 });
}

// Top edge of the near shore, measured from the top of its layer.
const ridge = (x) => 34 + Math.sin(x * 0.011 + 1) * 9 + Math.sin(x * 0.031) * 4 + noise(x * 0.09, 1, 70) * 5;

function shore() {
  const w = W, h = 104, o = image(w, h);
  const sand = ['#060c11', '#0a1319', '#0f1b22', '#16252c', '#203339', '#34494a', '#5a6a60'];
  for (let x = 0; x < w; x++) {
    const y0 = Math.round(ridge(x));
    for (let y = y0; y < h; y++) {
      const d = y - y0, rip = Math.sin((y * 1.5 + noise(x * 0.03, y * 0.05, 71) * 26)) * 0.5;
      let t = d < 1 ? 5.6 : d < 2 ? 4.4 : 3.4 - d * 0.045 + rip * 0.7 + (noise(x * 0.06, y * 0.2, 72) - 0.5) * 1.6;
      o.set(x, y, sand[clamp(Math.floor(t + dith(x, y) * 0.8), 0, 6)]);
    }
  }
  // Marram grass along the ridge
  for (let i = 0; i < 190; i++) {
    const x = hash(i, 1, 80) * w, y = ridge(x) + 2, n = 3 + hash(i, 2, 80) * 7, lean = (hash(i, 3, 80) - 0.3) * 0.9;
    for (let j = 0; j < n; j++) o.set(x + lean * j * j * 0.12, y - j, j > n * 0.6 ? '#4a6052' : '#1b2f2e');
  }
  return o;
}

export function titleLayers() {
  return { images: { sky: sky(), clouds: clouds(), parish: parish(), land: land(), shore: shore() }, meta: { towerX: LX, skyH: SKY, landX: 190, landBase: 242, lampY: 67, eyesX: 283, ridge: Array.from({ length: Math.ceil(W / 10) }, (_, i) => Math.round(ridge(i * 10))) } };
}
