import { Art, TAU, lerp, clamp, hash, noise, BAYER, rgb } from './pixel.mjs';
import { R } from './palette.mjs';

// A view of each place for the screen that asks where to go. js/ui/postcards.js puts them together:
// `back` lies behind whatever moves (light on the water, the aurora), `front` before it, and the keeper
// stands at `x`, `y` in the one that is in hand. The game shows as much of a view as there is room for,
// from `mid` outwards, so nothing that matters should stand near an edge.
export const VIEW = { w: 196, h: 104 };
const W = VIEW.w, H = VIEW.h;

const dith = (x, y) => BAYER[(y & 3) * 4 + (x & 3)] - 0.5;
const fbm = (x, y, s) => noise(x, y, s) * 0.52 + noise(x * 2.1, y * 2.1, s + 1) * 0.27 + noise(x * 4.3, y * 4.3, s + 2) * 0.14 + noise(x * 8.7, y * 8.7, s + 3) * 0.07;

class Sheet {
  constructor() { this.w = W; this.h = H; this.rgba = new Uint8ClampedArray(W * H * 4); }
  set(x, y, c) { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const p = Array.isArray(c) ? c : rgb(c); this.rgba.set([p[0], p[1], p[2], 255], (y * W + x) * 4); }
  get(x, y) { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= W || y >= H) return null; const i = (y * W + x) * 4; return this.rgba[i + 3] ? [this.rgba[i], this.rgba[i + 1], this.rgba[i + 2]] : null; }
  // t: 0 to 1 along the ramp
  tone(x, y, ramp, t, rough = 0.95) { this.set(x, y, ramp[clamp(Math.floor(t * ramp.length + dith(Math.floor(x), Math.floor(y)) * rough), 0, ramp.length - 1)]); }
  fill(y0, y1, fn) { for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) fn(x, y); }
  lay(art) { for (let i = 0; i < art.rgba.length; i += 4) if (art.rgba[i + 3]) this.rgba.set(art.rgba.subarray(i, i + 4), i); return this; }
}
const over = (a, b, k) => [0, 1, 2].map((i) => Math.round(lerp(a[i], b[i], k)));

// ------------------------------------------------------------- The Drowned Parish

function parish() {
  const back = new Sheet(), front = new Sheet(), LINE = 63, KEEPER = 157, moon = [54, 27, 16];
  const NIGHT = ['#070e16', '#09151f', '#0c1d28', '#102733', '#16333f', '#1d424b', '#285558', '#3b6b68', '#5b8779'];
  const SEA = ['#050f16', '#081a22', '#0d2831', '#143a41', '#1e5052', '#336b66', '#5f9484', '#a9c9a9'];
  back.fill(0, LINE, (x, y) => {
    const near = Math.max(0, 1 - Math.hypot(x - moon[0], (y - moon[1]) * 1.25) / 92);
    back.tone(x, y, NIGHT, 0.06 + Math.pow(y / LINE, 1.9) * 0.52 + near * near * 0.42);
  });
  for (let i = 0; i < 46; i++) { const x = hash(i, 1, 5) * W, y = Math.pow(hash(i, 2, 5), 1.4) * 44; back.set(x, y, hash(i, 3, 5) > 0.75 ? '#e9e6c8' : '#5d8a8a'); }
  // Moon, with a halo made of dots
  for (let y = -44; y <= 44; y++) for (let x = -44; x <= 44; x++) {
    const d = Math.hypot(x, y), X = moon[0] + x, Y = moon[1] + y, r = moon[2];
    if (Y >= LINE) continue;
    if (d < r) back.tone(X, Y, ['#8a9a94', '#aebaa6', '#cfd0b2', '#e9e1c0', '#fbf5da'], 0.96 - (fbm((x + 40) * 0.11, (y + 40) * 0.11, 30) > 0.54 ? 0.26 : 0) - clamp((x * 0.5 + y * 0.6) / r, 0, 1) * 0.24, 0.4);
    else if (d < r + 23 && Math.pow(1 - (d - r) / 23, 1.7) * 0.9 > dith(X, Y) + 0.5) back.set(X, Y, d < r + 6 ? '#6f938c' : '#3d6d69');
  }
  // Long clouds, lit from behind where they pass the moon
  for (let y = 4; y < LINE - 4; y++) for (let x = 0; x < W; x++) {
    const v = fbm(x / 38 + 3, y / 5.2, 61) - 0.115 * Math.sin(y * 0.28 + 1.2), up = fbm(x / 38 + 3, (y - 1) / 5.2, 61) - 0.115 * Math.sin((y - 1) * 0.28 + 1.2);
    const across = Math.hypot(x - moon[0], y - moon[1]) < moon[2] + 1; // only a thread of it may cross the moon
    if (v < (across ? 0.7 : 0.585) + dith(x, y) * 0.02) continue;
    const near = Math.max(0, 1 - Math.hypot(x - moon[0], (y - moon[1]) * 1.4) / 70);
    back.tone(x, y, ['#0c1a24', '#132835', '#1f3d48', '#376064', '#719288', '#c9cfae'], clamp(0.12 + near * 0.42 + (up < 0.585 ? 0.24 + near * 0.3 : 0), 0, 0.99), 0.6);
  }
  // The sea
  back.fill(LINE, H, (x, y) => {
    const d = y - LINE, path = Math.max(0, 1 - Math.abs(x - moon[0] - (noise(y * 0.7, 3, 8) - 0.5) * 8) / (7 + d * 0.55)), rip = Math.sin(y * 2.2 + noise(x * 0.05, y * 0.32, 71) * 16);
    back.tone(x, y, SEA, clamp(0.3 - d * 0.0045 + (rip > 0.45 ? 0.1 : 0) + path * (rip > -0.15 ? 0.5 : 0.12) + (noise(x * 0.04, y * 0.16, 72) - 0.5) * 0.16, 0, 0.99));
  });

  // The church, up to its windows in it
  const a = new Art(W, H), WEST = 9, stone = (s) => (x, y, u) => 0.7 - u * 0.44 + (noise(x * 0.5, y * 0.55, s) - 0.5) * 0.3 + (y % 4 === 0 ? -0.07 : 0) - Math.max(0, y - 55) * 0.02;
  a.ox = -WEST;
  a.poly([[121, 47], [160, 48], [160, 64], [122, 64]], R.church, { z: 4, shade: (x, y, u, v) => stone(3)(x, y, u * 0.4) - 0.16 });
  a.poly([[118, 48], [123, 36], [151, 37], [155, 40], [157, 44], [160, 45], [163, 50]], R.spire, { z: 6, shade: (x, y, u, v) => 0.6 - v * 0.26 - u * 0.1 + (((x >> 1) + y) % 3 === 0 ? -0.15 : 0) });
  a.group(() => { // the porch side, broken open
    a.poly([[151, 38], [156, 42], [153, 47], [148, 44]], R.ink, { z: 7, shade: 0.5 });
  });
  a.poly([[100, 27], [115, 26], [120, 64], [104, 64]], R.church, { z: 12, shade: stone(4) });
  a.poly([[98, 28], [116.6, 26], [116.8, 28.4], [98.4, 30.4]], R.church, { z: 14, shade: (x, y, u) => 0.84 - u * 0.36 });
  a.poly([[102, 45], [117.6, 43.6], [118, 45.6], [102.4, 47]], R.church, { z: 14, shade: (x, y, u) => 0.76 - u * 0.36 });
  a.poly([[99, 28], [116, 26], [105.4, 8]], R.spire, { z: 13, shade: (x, y, u) => 0.82 - u * 0.62 + (y % 3 === 0 ? -0.09 : 0) });
  a.line(105, 9, 104.6, 2, R.steel, { z: 15, tone: 0.5 }); a.line(103, 4, 107, 4, R.steel, { z: 15, tone: 0.5 });
  // The belfry, and something in it that ought not to be lit
  a.map(104, 31, ['..kkkk...', '.kkkkkk..', '.kkkkkk..', '.kybbyk..', '.kkbbkk..', '.kbbbbk..', '.kkwwkk..', '.kkkkkk..', '.kkkkkk..'], { k: '#0a1016', b: '#c2953e', w: '#ffe58a', y: '#ffe58a' });
  for (const x of [128, 136, 144]) a.map(x, 52, ['.k.', 'kyk', 'kyk', 'kyk', 'kkk'], { k: '#0d151c', y: x === 136 ? '#f7c65e' : '#243a44' });
  a.map(107, 51, ['.k.', 'kkk', 'kkk', 'kkk', 'kkk'], { k: '#0d151c' });
  a.ox = 0;
  // Its neighbours
  for (const [x, w, h] of [[176, 26, 9], [192, 18, 6], [14, 24, 7], [30, 13, 4], [84, 12, 4]]) a.poly([[x - w / 2, 64], [x - w / 5, 64 - h], [x + w / 5, 64 - h], [x + w / 2, 64]], R.spire, { z: 1, shade: (px, py, u, v) => 0.4 - u * 0.12 - v * 0.1 });
  const church = a.finish({ outline: null, dither: 0.14 });
  for (let y = LINE; y < H; y++) for (let x = 0; x < W; x++) church.rgba[(y * W + x) * 4 + 3] = 0; // cut off by the water...
  front.lay(church);
  for (let y = LINE; y < 86; y++) for (let x = 0; x < W; x++) { // ...and mirrored in it
    const wob = Math.sin(y * 1.9 + noise(x * 0.07, y * 0.3, 71) * 9) * (0.5 + (y - LINE) * 0.09), i = (((2 * LINE - 1 - y) * W) + Math.round(clamp(x + wob, 0, W - 1))) * 4;
    if (2 * LINE - 1 - y >= 0 && church.rgba[i + 3] && Math.sin(y * 2.2 + x * 0.05) < 0.86) back.set(x, y, over(back.get(x, y), [church.rgba[i], church.rgba[i + 1], church.rgba[i + 2]].map((c) => c * 0.5), 0.74));
    if (y === LINE && church.rgba[((LINE - 1) * W + x) * 4 + 3]) back.set(x, y, hash(x >> 1, 1, 4) > 0.5 ? '#336b66' : '#143a41');
  }

  // Stones that still stand in the shallows, and the bank in front
  const ridge = (x) => 88 - 5 * Math.sin((x - 34) * 0.019) + Math.sin(x * 0.09 + 2) * 1.3 + noise(x * 0.13, 1, 70) * 3;
  const g = new Art(W, H), slab = (x, y, w, h, lean, z, dark = 0) => g.poly([[x - w / 2, y], [x - w / 2 + lean, y - h + 1.6], [x - w / 4 + lean, y - h], [x + w / 4 + lean, y - h], [x + w / 2 + lean, y - h + 1.6], [x + w / 2, y]], R.church, { z, shade: (px, py, u, v) => 0.8 - dark - u * 0.42 - v * 0.2 + (noise(px * 0.8, py * 0.8, z) - 0.5) * 0.24 });
  const cross = (x, y, h, z, dark = 0) => { g.limb(x, y, 0.95, x, y - h, 0.95, R.church, { z, tone: -dark }); g.limb(x - h * 0.28, y - h * 0.68, 0.9, x + h * 0.28, y - h * 0.68, 0.9, R.church, { z, tone: -dark }); };
  slab(78, 74, 5, 7, 0.6, 3, 0.2); slab(92, 78, 6, 8, -0.8, 5, 0.16); cross(69, 79, 10, 6, 0.14); slab(26, 75, 5, 6, -0.4, 3, 0.2); slab(126, 77, 5, 6, 0.5, 4, 0.2); cross(178, 76, 8, 4, 0.2);
  front.lay(g.finish({ outline: null }));
  const SAND = ['#04090d', '#070f14', '#0c181e', '#13222a', '#1c3037', '#2d4446', '#51635a', '#8a9478'];
  for (let x = 0; x < W; x++) for (let y = Math.round(ridge(x)); y < H; y++) {
    const d = y - ridge(x), rip = Math.sin(y * 1.7 + noise(x * 0.04, y * 0.08, 71) * 20);
    front.tone(x, y, SAND, clamp((d < 1 ? 0.86 : d < 2 ? 0.66 : 0.46 - d * 0.018) + rip * 0.07 + (noise(x * 0.1, y * 0.3, 72) - 0.5) * 0.2, 0, 0.99));
  }
  const n = new Art(W, H), big = (x, y, w, h, lean, z) => n.poly([[x - w / 2, y], [x - w / 2 + lean, y - h + 2], [x - w / 4 + lean, y - h], [x + w / 4 + lean, y - h], [x + w / 2 + lean, y - h + 2], [x + w / 2, y]], R.church, { z, shade: (px, py, u, v) => 0.84 - u * 0.46 - v * 0.24 + (noise(px * 0.6, py * 0.6, z) - 0.5) * 0.28 });
  big(52, 98, 10, 15, -1.4, 6); big(98, 95, 9, 12, 1.2, 5); big(18, 99, 9, 11, 0.8, 4);
  n.limb(76, 97, 1.5, 77.4, 79, 1.5, R.church, { z: 8 }); n.limb(71, 84.6, 1.4, 82.8, 85.6, 1.4, R.church, { z: 8 });
  for (const [x, y, w] of [[50, 88, 5], [50, 91, 4], [98, 87, 4], [99, 90, 3]]) n.line(x - w / 2, y, x + w / 2, y, R.church, { z: 12, tone: 0.18 });
  front.lay(n.finish({ outline: '#05090d' }));
  for (let i = 0; i < 74; i++) {
    const x = hash(i, 1, 80) * W, y = ridge(x) + 1 + hash(i, 4, 80) * 7, l = 2 + hash(i, 2, 80) * 6, lean = (hash(i, 3, 80) - 0.3) * 1.1;
    if (Math.abs(x - KEEPER) < 12) continue;
    for (let j = 0; j < l; j++) front.set(x + lean * j * j * 0.12, y - j, j > l * 0.6 ? '#5b7360' : '#1b2f2e');
  }
  return { back, front, x: KEEPER, y: Math.round(ridge(KEEPER)) + 6, mid: 112, moon: [moon[0], LINE], bell: [105 - WEST, 32] };
}

// ------------------------------------------------------------- The Winter Hulks

function hulks() {
  const back = new Sheet(), front = new Sheet(), LINE = 62;
  const NIGHT = ['#050a14', '#07101d', '#0a1829', '#0e2237', '#132d46', '#1a3b56', '#234a66'];
  back.fill(0, H, (x, y) => back.tone(x, y, NIGHT, 0.04 + Math.pow(Math.min(1, y / LINE), 1.7) * 0.86));
  for (let i = 0; i < 90; i++) { const x = hash(i, 1, 15) * W, y = Math.pow(hash(i, 2, 15), 1.2) * 54, b = hash(i, 3, 15); back.set(x, y, b > 0.86 ? '#f4fbff' : b > 0.5 ? '#8fb4cc' : '#3c5f7c'); }

  // The plain: plates of ice that grow smaller towards the edge of the world. The dark ones are thin.
  const PALE = ['#1a3246', '#294b62', '#3f6b81', '#5f8ea0', '#8bb3bd', '#bcd8da', '#eaf7f4'], DARK = ['#061019', '#0a1a27', '#0f2738', '#17384c', '#234f64', '#3a7186'];
  const cell = (u, v) => { // the two nearest of a scatter of points
    let a = 9, b = 9, id = 0;
    const i0 = Math.floor(u), j0 = Math.floor(v);
    for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) { const d = Math.hypot(i + 0.15 + hash(i, j, 21) * 0.7 - u, j + 0.15 + hash(i, j, 22) * 0.7 - v); if (d < a) { b = a; a = d; id = i * 57 + j; } else if (d < b) b = d; }
    return [b - a, id];
  };
  for (let y = LINE; y < H; y++) for (let x = 0; x < W; x++) {
    const depth = 1 / (y - LINE + 2.4), u = (x - 98) * depth * 0.62 + 20, v = depth * 34 + 3, [gap, id] = cell(u, v), wide = 0.03 + depth * 0.1;
    const thin = hash(id, 5, 23) < 0.3 && y > LINE + 6, up = cell(u, (1 / (y - 1 - LINE + 2.4)) * 34 + 3)[0];
    const far = clamp(1 - (y - LINE) / 15, 0, 1), snow = fbm(x * 0.05, y * 0.19, 31);
    if (y > LINE + 3 && gap < wide * 1.5) front.set(x, y, gap < wide ? '#040b12' : '#0b1c29');
    else if (thin) front.tone(x, y, DARK, 0.34 + far * 0.3 + (up < wide * 1.6 ? 0.4 : 0) + (snow - 0.5) * 0.5);
    else front.tone(x, y, PALE, clamp(0.5 + far * 0.2 - (y - LINE) * 0.004 + (up < wide * 1.6 && y > LINE + 4 ? 0.36 : 0) + (snow - 0.5) * 0.85, 0, 0.99));
  }
  front.fill(LINE - 1, LINE, (x, y) => { if (noise(x * 0.12, 4, 9) > 0.35) front.tone(x, y, PALE, 0.62); });

  const a = new Art(W, H);
  // A ship seen from the side, frozen in with a list. (X, Y): along her keel from amidships, and up from the ice.
  function ship(cx, cy, k, list, z, o = {}) {
    const c = Math.cos(list), s = Math.sin(list), dir = o.dir || 1, at = (X, Y) => [cx + dir * (X * c + Y * s) * k, cy + (X * s - Y * c) * k], tone = o.tone || 0;
    const pts = (l) => l.map(([X, Y]) => at(X, Y)), limb = (X0, Y0, r0, X1, Y1, r1, ramp, opt) => a.limb(...at(X0, Y0), r0 * k, ...at(X1, Y1), r1 * k, ramp, opt), line = (X0, Y0, X1, Y1, ramp, opt) => a.line(...at(X0, Y0), ...at(X1, Y1), ramp, opt);
    const sheer = (X) => 11.5 + Math.pow(X / 46, 2) * 5.5, inv = (x, y) => { const p = (dir * (x - cx)) / k, q = (y - cy) / k; return [p * c + q * s, p * s - q * c]; };
    // Standing rigging, thin as a hair
    for (const [X, h] of o.masts) { if (h < 30) continue; for (const d of [-9, -5, 6, 10]) line(X + d, sheer(X + d), X - h * 0.02, h * 0.62, R.navy, { z: z - 3, tone: 0.5 + tone }); }
    for (let i = 0; i + 1 < o.masts.length; i++) line(o.masts[i][0], o.masts[i][1] * 0.94, o.masts[i + 1][0], o.masts[i + 1][1] * 0.6, R.navy, { z: z - 3, tone: 0.44 + tone });
    if (!o.stub) { limb(47, 16, 1.3, 67, 25, 0.7, R.wood, { z: z - 1, tone: 0.1 + tone }); for (const [X, h] of o.masts.slice(-1)) { line(66, 25, X, h * 0.94, R.navy, { z: z - 3, tone: 0.5 + tone }); line(60, 22, X, h * 0.62, R.navy, { z: z - 3, tone: 0.5 + tone }); } }
    for (const [X, h, torn] of o.masts) {
      limb(X, 9, 1.35, X - h * 0.02, h, 0.6, R.wood, { z: z - 2, tone: 0.16 + tone });
      [[0.42, 14.5], [0.64, 11], [0.83, 7.5]].forEach(([q, half], j) => {
        if (torn && j >= 3 - torn) return;
        const Y = h * q, tilt = (hash(X + 50, j, 41) - 0.5) * 3.4, x0 = X - half, x1 = X + half;
        // What is left of a sail, stiff as a board
        if (hash(X + 50, j, 42) > 0.36) { const l = X - half * (0.9 - hash(X + 50, j, 43) * 0.5), r = X + half * (0.2 + hash(X + 50, j, 44) * 0.7), d = 3 + hash(X + 50, j, 45) * 6; a.poly(pts([[l, Y - tilt * 0.4], [r, Y + tilt * 0.4], [r - 1.4, Y - d * 0.5], [(l + r) / 2, Y - d], [l + 1, Y - d * 0.72]]), R.canvas, { z: z - 1.5, shade: (x, y, u, v) => 0.5 - u * 0.2 - v * 0.2 + tone + (Math.floor(x) % 4 === 0 ? -0.08 : 0) }); }
        limb(x0, Y - tilt, 0.65, x1, Y + tilt, 0.65, R.wood, { z, tone: 0.1 + tone });
        line(x0 + 1, Y - tilt + 1.1, x1 - 1, Y + tilt + 1.1, R.snow, { z: z + 1, tone: 0.86 + tone });
        for (let i = 0; i < half; i++) if (hash(i, X + j * 9, 46) > 0.62) { const xx = x0 + 2 + i * 2, l = 1.4 + hash(i, X + j, 47) * 3; line(xx, Y - 1, xx, Y - 1 - l, R.ice, { z: z + 1, tone: 0.7 + tone }); }
      });
    }
    // Her side: tarred planks, and a pale strake with painted gun-ports, which never fooled anybody
    const rail = [], keel = []; for (let X = -46; X <= 50; X += 4) rail.push([X, sheer(X)]);
    keel.push([50.5, 14], [47, 5], [42, -4], [-42, -4], [-46, 6]);
    a.poly(pts([...rail, ...keel]), R.navy, { z: z + 2, shade: (x, y) => {
      const [X, Y] = inv(x + 0.5, y + 0.5), d = sheer(X) - Y;
      return 0.5 + tone - (d % 3 < 1 ? 0.13 : 0) - d * 0.012 + (noise(X * 0.24, Y * 0.9, 48) - 0.5) * 0.28;
    } });
    a.poly(pts([...rail.filter(([X]) => X > -45 && X < 48).map(([X, Y]) => [X, Y - 3.1]), ...rail.filter(([X]) => X > -45 && X < 48).map(([X, Y]) => [X, Y - 6.4]).reverse()]), R.canvas, { z: z + 3, shade: (x, y) => { const [X] = inv(x + 0.5, y + 0.5); return ((X + 460) % 9.2) < 3 ? 0.06 : 0.6 + tone * 0.8 + (noise(X * 0.4, y, 49) - 0.5) * 0.4; } });
    rail.forEach(([X, Y], i) => { if (i) line(rail[i - 1][0], rail[i - 1][1] + 0.6, X, Y + 0.6, R.snow, { z: z + 6, tone: 0.84 + tone }); });
    if (o.boats) for (const X of [-20, 6]) { // a boat still hangs in its falls
      a.poly(pts([[X - 8, 17.5], [X + 8, 17.5], [X + 5, 13.4], [X - 5, 13.4]]), R.canvas, { z: z + 7, shade: (x, y, u, v) => 0.74 - v * 0.44 });
      line(X - 6.5, 17, X - 6.5, 21, R.wood, { z: z + 7, tone: 0.6 }); line(X + 6.5, 17, X + 6.5, 21, R.wood, { z: z + 7, tone: 0.6 }); line(X - 7, 18.4, X + 7, 18.4, R.snow, { z: z + 8, tone: 0.9 });
    }
    if (o.lit) { for (const [X, Y] of [[-43, 9], [-40, 8.6], [-37, 8.4]]) { const [x, y] = at(X, Y); for (const j of [0, 1]) a.px(Math.round(x), Math.round(y) + j, '#f7c65e'); } }
    // The ice has pushed up along her
    for (let i = 0; i < 26 * k; i++) {
      const X = -52 + (i / (26 * k)) * 108 + (hash(i, 1, 51) - 0.5) * 4, h = (2.5 + hash(i, 2, 51) * 7.5) * k, w = (4 + hash(i, 3, 51) * 6) * k, l = (hash(i, 4, 51) - 0.5) * 7 * k, [x] = at(X, 0), y = cy + 2.5 * k + X * s * k * 0.25 + hash(i, 5, 51) * 3 * k;
      a.poly([[x - w / 2, y + 1], [x - w / 3 + l, y - h * 0.8], [x + w / 3 + l, y - h], [x + w / 2, y + 1]], R.frost, { z: z + 9 + i % 3, shade: (px, py, u, v) => 0.86 - u * 0.36 - v * 0.34 + tone });
    }
    return at;
  }
  ship(178, 63, 0.36, -0.16, 0, { dir: -1, masts: [[-26, 40, 1], [2, 54], [28, 47]], tone: -0.08 });
  ship(14, 63, 0.3, 0.2, 0, { masts: [[-22, 26, 3], [6, 50]], stub: true, tone: -0.12 });
  const at = ship(86, 68, 0.98, 0.085, 20, { masts: [[-28, 46], [0, 60], [27, 53]], boats: true, lit: true });
  front.lay(a.finish({ outline: null, dither: 0.1 }));

  // Close by: blocks that a swell has thrown up, a harpoon that somebody left standing, and a cask
  const n = new Art(W, H), block = (x, y, w, h, l, z) => { n.poly([[x - w / 2, y], [x - w / 2 + l, y - h * 0.7], [x - w / 6 + l, y - h], [x + w / 2 + l * 0.4, y - h * 0.62], [x + w / 2, y]], R.frost, { z, shade: (px, py, u, v) => 0.94 - u * 0.44 - v * 0.42 + (noise(px * 0.4, py * 0.4, z) - 0.5) * 0.2 }); };
  block(18, 101, 24, 15, -3, 4); block(36, 104, 22, 11, 3, 7); block(4, 104, 18, 19, 2, 6); block(188, 103, 22, 15, -2, 5); block(174, 106, 16, 9, 2, 8);
  n.limb(98, 98, 0.8, 103, 76, 0.8, R.wood, { z: 3, tone: 0.14 }); n.poly([[101, 77], [103.8, 70], [105.4, 77.6]], R.steel, { z: 4, shade: (x, y, u) => 0.86 - u * 0.3 });
  front.lay(n.finish({ outline: '#07131d' }));
  const [lx, ly] = at(-45, 20);
  return { back, front, x: 152, y: 95, mid: 100, lantern: [Math.round(lx), Math.round(ly)] };
}

// ------------------------------------------------------------- The Unlit Mile

function mile() {
  const back = new Sheet(), front = new Sheet(), LINE = 58, VX = 64, HIM = [54, 72], glowing = [HIM[0], HIM[1] - 43];
  const mix = (sheet, art, k) => { for (let i = 0; i < art.rgba.length; i += 4) if (art.rgba[i + 3]) { const x = (i / 4) % W, y = Math.floor(i / 4 / W); sheet.set(x, y, over(sheet.get(x, y) || [0, 0, 0], [art.rgba[i], art.rgba[i + 1], art.rgba[i + 2]], k)); } };
  // Fog, with one light in it
  const AIR = ['#0a0610', '#120a16', '#1c101d', '#291824', '#3a2229', '#51312d', '#6f4732', '#93643b', '#bd8c4a', '#e2bd70'];
  const fog = (x, y) => { const near = Math.max(0, 1 - Math.hypot(x - glowing[0], (y - glowing[1] - 8) * 1.1) / 84); return 0.06 + Math.pow(Math.min(1, y / LINE), 2.2) * 0.26 + Math.pow(near, 1.6) * 0.66 + (fbm(x / 34, y / 7.5, 141) - 0.5) * (0.22 + near * 0.3); };
  back.fill(0, H, (x, y) => back.tone(x, y, AIR, clamp(fog(x, Math.min(y, LINE)), 0, 0.96)));

  // The sea, on the other side of the rail: as flat and as black as a slate
  const SEA = ['#08060d', '#0f0a14', '#19101c', '#291a24', '#46302d', '#7d5636', '#c99a55'];
  back.fill(LINE, H, (x, y) => {
    const d = y - LINE, rip = Math.sin(y * 2.3 + noise(x * 0.06, y * 0.4, 151) * 15), path = Math.max(0, 1 - Math.abs(x - glowing[0] + 20 + d * 0.7) / (12 + d * 0.9));
    back.tone(x, y, SEA, clamp(0.46 - d * 0.018 + path * (rip > 0 ? 0.42 : 0.1) + (rip > 0.5 ? 0.09 : 0) + (noise(x * 0.05, y * 0.2, 152) - 0.5) * 0.14, 0, 0.99));
  });
  // The pier, as much of it as the winter left
  const p = new Art(W, H), DUSK = ['#0c0711', '#160d18', '#241624', '#352130', '#4a3038'], dim = (k) => (x, y, u, v) => k - (v || 0) * 0.3;
  p.poly([[0, 50], [37, 51.6], [37, 53.2], [0, 52.4]], DUSK, { z: 3, shade: dim(0.66) });
  for (const [x, lean] of [[2, 0], [8, 0], [14, 0], [20, 0], [26, 0.6], [31, 1.4], [36, 4]]) { p.line(x, 52, x + lean, LINE + 1, DUSK, { z: 2, tone: 0.3 }); if (x < 30) p.line(x, LINE, x + 6, 53, DUSK, { z: 1, tone: 0.24 }); }
  p.poly([[13, 51], [13, 43], [29, 43], [29, 51]], DUSK, { z: 4, shade: (x, y) => (x % 4 < 1.6 && y > 44 && y < 50 ? 0.05 : 0.5) }); // where they danced
  p.poly([[11.4, 43.4], [14, 39.4], [28, 39.4], [30.6, 43.4]], DUSK, { z: 5, shade: dim(0.86) });
  p.poly([[16, 39.6], [16.6, 36], [19, 33.4], [21, 32.6], [23, 33.4], [25.4, 36], [26, 39.6]], DUSK, { z: 5, shade: (x, y) => (x < 20 ? 0.86 : 0.6) - (y - 32) * 0.03 }); p.line(21, 33, 21, 28, DUSK, { z: 5, tone: 0.6 }); p.px(22, 28, '#4a3038'); p.px(23, 29, '#4a3038');
  mix(back, p.finish({ outline: null, dither: 0.12 }), 0.86);

  // Boarding houses, all along the landward side. Vacancies.
  const HOUSE = ['#0c0711', '#150c18', '#201322', '#2e1c2c', '#402836', '#573a3f', '#755147'], open = [], foot = (x) => LINE + ((x - VX) / (W - VX)) * 23;
  for (let x = VX + 7; x < W; x++) {
    const s = (x - VX) / (W - VX), q = (1 / s - 1) / 0.62, id = Math.floor(q), u = q - id, low = foot(x), top = LINE - s * (84 + (hash(id, 1, 161) - 0.5) * 22), far = clamp((x - VX - 7) / 62, 0, 1);
    const bay = u > 0.14 && u < 0.66, side = bay ? (u < 0.27 ? 0.12 : u > 0.53 ? -0.1 : 0.04) : -0.04; // each has a bay window, three storeys high
    for (let y = Math.max(0, Math.floor(top - s * 5)); y < low; y++) {
      const v = (low - y) / (low - top), storey = v * 4.3, f = storey - Math.floor(storey);
      if (v > 1 && !(bay ? v < 1.05 : u > 0.8 && u < 0.94 && v < 1.09)) continue; // roofs, and chimneys
      let t = 0.38 + side + (hash(id, 2, 161) - 0.5) * 0.12 - v * 0.05;
      const pane = (bay ? (u > 0.17 && u < 0.25) || (u > 0.31 && u < 0.49) || (u > 0.55 && u < 0.63) : u > 0.72 && u < 0.88) && f > 0.26 && f < 0.8 && storey < 4 && storey > (bay ? 0 : 1);
      if (f < 0.07 && s > 0.16) t += 0.16; else if (pane) t = 0.07 + (f > 0.68 ? 0.1 : 0);
      if (!bay && u > 0.72 && u < 0.88 && storey < 0.86) t = 0.05; // a door
      if (pane && id === 1 && Math.floor(storey) === 2 && u > 0.31 && u < 0.49) open.push([x, y]);
      const c = HOUSE[clamp(Math.floor(clamp(t, 0, 0.99) * HOUSE.length + dith(x, y) * 0.7), 0, HOUSE.length - 1)], air = back.get(x, Math.min(y, LINE - 1));
      back.set(x, y, over(y >= LINE ? AIR[3].match(/\w\w/g).map((h) => parseInt(h, 16)) : air, rgb(c), 0.3 + far * 0.66)); // the fog has eaten the far end of the street
    }
  }

  // The promenade, flag after flag, and wet
  const edge = (y) => VX - 9 - (y - LINE) * 2.05, FLAG = ['#0b0810', '#150e1a', '#211725', '#30222e', '#443137', '#5e4643', '#82634e', '#b08a5c'];
  for (let y = LINE; y < H; y++) for (let x = Math.max(0, Math.round(edge(y))); x < W; x++) {
    if (x > VX + 8 && y < foot(x) - 0.5) continue;
    const d = y - LINE + 0.8, w = 1 / d, v = 190 * w, row = Math.floor(v), along = (x - VX) * w * 1.8 + 40 + (row & 1) * 0.5, slab = hash(Math.floor(along), row, 171);
    const cross = d > 17 && v - row > 1 - 190 * w * w * 1.05, under = d > 20 && v - row < 1 - 190 * w * w * 1.05 && v - row > 1 - 190 * w * w * 2.1, joint = d > 5 && Math.abs(along - Math.round(along)) < w * 0.95;
    const near = Math.max(0, 1 - Math.hypot(x - glowing[0] - d * 0.4, (y - LINE) * 1.3) / 92), pool = fbm(x * 0.03 + d * 0.004, d * 0.085, 172) + (d < 6 ? 0.1 : 0), rip = Math.sin(y * 2.4 + noise(x * 0.08, y * 0.5, 173) * 12);
    const path = Math.max(0, 1 - Math.abs(x - HIM[0] - (noise(y * 0.6, 2, 174) - 0.5) * 5) / (3.5 + d * 0.24));
    let t = 0.3 + (slab - 0.5) * 0.17 + near * 0.34 - (d / 46) * 0.04;
    if (cross || joint) t -= 0.17; else if (under) t += 0.09;
    const wet = pool > 0.53, seen = back.get(clamp(Math.round(x + rip * (0.4 + d * 0.03)), 0, W - 1), Math.max(0, Math.round(LINE - 1 - d * 1.15)));
    const c = FLAG[clamp(Math.floor(clamp(t + (wet ? 0 : path * 0.16), 0, 0.99) * FLAG.length + dith(x, y) * 0.7), 0, FLAG.length - 1)];
    front.set(x, y, over(rgb(c), path > 0.3 && wet && rip > -0.3 ? rgb(rip > 0.5 ? '#e2bd70' : '#93643b') : seen, wet ? 0.74 : 0.14)); // standing water, and what is upside down in it
  }
  const a = new Art(W, H);
  // The kerb in front of the houses
  for (let x = VX + 10; x < W; x++) { const y = Math.round(foot(x)); front.set(x, y, over(rgb('#5e4643'), rgb('#211725'), clamp((x - VX) / 110, 0, 0.8))); }
  // The rail, and beyond it a drop
  for (let y = LINE + 1; y < H; y++) { const x = Math.round(edge(y)); for (let i = 0; i < 1 + (y - LINE) / 9; i++) front.set(x + i, y, i ? '#4a3438' : '#8f6b52'); }
  let last = null;
  for (const z of [14, 9.6, 6.8, 4.9, 3.6, 2.65, 1.98, 1.5, 1.14]) {
    const y = LINE + 50 / z, x = edge(y) + 1, h = 27 / z, r = clamp(1.5 / z, 0.55, 1.3), far = clamp(z / 12, 0, 1) * 0.2;
    if (z > 2.4) a.line(x, y, x, y - h, R.post, { z: 60 / z, tone: 0.34 - far }); else a.limb(x, y, r, x, y - h, r, R.post, { z: 60 / z, tone: -0.12 - far });
    if (z < 5) a.ball(x, y - h - r, r * 1.5, r * 1.5, R.post, { z: 60 / z + 1, tone: 0.02 });
    if (last) for (const k of [0.94, 0.5]) a.line(last[0], last[1] - last[2] * k, x, y - h * k, R.post, { z: 60 / z - 1, tone: k > 0.9 ? 0.4 : 0.22 });
    last = [x, y, h];
  }

  // Gas lamps, every one of them out
  const lamps = [], post = (z) => {
    const x = VX + 60 / z, y = LINE + 42 / z, s = 1 / z, h = 76 * s, X = Math.round(x), Y = Math.round(y), top = Math.round(y - h), far = -clamp(z / 16, 0, 0.3), deep = 70 * s;
    if (s < 0.17) { a.line(X, Y, X, top + 1, R.post, { z: deep, tone: 0.24 }); a.px(X, top, '#2e1c2c'); lamps.push([X, top, 1, Y]); return; }
    if (s < 0.6) { a.line(X, Y, X, top + 9 * s, R.post, { z: deep, tone: 0.42 + far }); if (s > 0.35) a.line(X + 1, Y, X + 1, Y - 11 * s, R.post, { z: deep, tone: 0.3 + far }); a.line(X - 1, Y, X + 1, Y, R.post, { z: deep, tone: 0.4 + far }); }
    else { a.limb(X, y, 2.6 * s, X, y - 12 * s, 1.9 * s, R.post, { z: deep, tone: far }); a.limb(X, y - 12 * s, 1.3 * s, X, top + 9 * s, 0.95 * s, R.post, { z: deep + 1, tone: far + 0.04 }); a.ball(X, y - 13 * s, 2.6 * s, 1.5 * s, R.post, { z: deep + 2, tone: far }); a.ball(X, y - 1.4 * s, 4.4 * s, 2 * s, R.post, { z: deep + 2, tone: far - 0.04 }); }
    if (s > 0.3) a.line(X - 6 * s, top + 13 * s, X + 6 * s, top + 13 * s, R.post, { z: deep + 2, tone: 0.42 + far }); // for the ladder
    const w = Math.max(1, 5.4 * s), tall = Math.max(2, 11 * s);
    a.poly([[X - w, top], [X + w, top], [X + w * 0.56, top + tall], [X - w * 0.56, top + tall]], R.soot, { z: deep + 3, shade: (px, py, u, v) => 0.3 + far * 0.3 + (u > 0.24 && u < 0.4 ? 0.3 : 0) });
    a.poly([[X - w * 1.24, top], [X - w * 0.5, top - 4 * s], [X + w * 0.5, top - 4 * s], [X + w * 1.24, top]], R.post, { z: deep + 4, shade: (px, py, u) => 0.62 + far - u * 0.4 });
    if (s > 0.3) a.limb(X, top - 4 * s, 0.9 * s, X, top - 7.5 * s, 0.6 * s, R.post, { z: deep + 4, tone: 0.1 + far });
    lamps.push([X, Math.round(top + tall * 0.5), Math.max(1, Math.round(w * 0.55)), Y]);
  };
  for (const z of [1, 1.5, 2.2, 3.3, 5, 7.8]) post(z);
  // What used to be hung between them, all summer long: strings of coloured lights
  const string = [];
  for (let i = 0; i + 1 < lamps.length; i++) {
    const [x0, y0] = lamps[i], [x1, y1] = lamps[i + 1], sag = (x0 - x1) * 0.2, many = Math.round((x0 - x1) / 3), at = (t) => [Math.round(lerp(x0, x1, t)), Math.round(lerp(y0 - 4 / (i + 1), y1 - 4 / (i + 2), t) + sag * 4 * t * (1 - t))];
    for (let j = 0; j <= 24; j++) a.px(...at(j / 24), '#1f2a2c');
    for (let j = 1; j < many; j++) string.push([...at(j / many), i]);
  }
  front.lay(a.finish({ outline: null, dither: 0.12 }));

  // He, on his round
  const n = new Art(W, H), [hx, hy] = HIM, INK = ['#0a0610', '#140b16', '#20131f', '#32202a', '#4a2f33', '#6f4a3c'], RED = ['#7a2f30', '#a8493c', '#d0705a'];
  n.line(hx - 1, hy - 24, hx - 5, hy, INK, { z: 1, tone: 0.72 }); n.line(hx, hy - 24, hx - 4, hy, INK, { z: 1, tone: 0.4 }); n.line(hx + 2, hy - 24, hx + 5, hy - 2, INK, { z: 1, tone: 0.5 }); n.line(hx - 4, hy - 10, hx + 3, hy - 11, INK, { z: 1, tone: 0.3 });
  n.poly([[hx - 4, hy - 38], [hx + 4.4, hy - 38], [hx + 7.4, hy - 20], [hx + 4.6, hy - 22.6], [hx + 2.6, hy - 19.4], [hx, hy - 22.4], [hx - 2.8, hy - 19], [hx - 4.4, hy - 22], [hx - 7, hy - 19]], INK, { z: 3, shade: (x, y, u, v) => 0.52 - Math.abs(u - 0.46) * 0.5 - v * 0.2 });
  n.limb(hx + 3.4, hy - 35, 1.3, hx + 7.6, hy - 31, 1.1, INK, { z: 4, tone: 0.02 }); n.limb(hx + 7.6, hy - 31, 1, hx + 10, hy - 34, 0.9, INK, { z: 4, tone: 0.04 }); n.limb(hx - 3.6, hy - 35, 1.3, hx - 6.4, hy - 26, 1, INK, { z: 4, tone: -0.04 });
  n.line(hx + 10, hy + 1, hx + 10, hy - 54, INK, { z: 5, tone: 0.9 }); for (const [x, y] of [[11, 55], [12, 55], [13, 54], [13, 53], [12, 52]]) n.px(hx + x, hy - y, '#8f6b52');
  const lit = ['#7a4a26', '#e6a934', '#ffe58a', '#fffbe0'];
  n.poly([[hx - 4.6, hy - 48], [hx + 4.8, hy - 48], [hx + 3, hy - 39], [hx - 2.8, hy - 39]], lit, { z: 6, shade: (x, y, u, v) => 0.94 - Math.abs(u - 0.5) * 1.1 - Math.abs(v - 0.5) * 0.3 });
  n.line(hx - 4, hy - 38.6, hx + 4, hy - 38.6, RED, { z: 7, tone: 0.6 }); n.line(hx - 3, hy - 37.6, hx + 3, hy - 37.6, RED, { z: 7, tone: 0.2 });
  for (let i = 0; i < 8; i++) { const y = Math.round(hy - 38 + Math.sin(i * 0.9) * 1.1 - i * 0.24); n.px(hx - 4 - i, y, i & 1 ? '#a8493c' : '#d0705a'); if (i < 6) n.px(hx - 4 - i, y + 1, '#7a2f30'); } // his scarf
  n.poly([[hx - 6.4, hy - 49.6], [hx + 6.8, hy - 49.6], [hx + 6.8, hy - 48], [hx - 6.4, hy - 48]], INK, { z: 8, shade: 0.34 }); n.poly([[hx - 3.4, hy - 56], [hx + 3.8, hy - 56], [hx + 4, hy - 49], [hx - 3.2, hy - 49]], INK, { z: 7, shade: (x, y, u) => 0.5 - u * 0.3 }); n.line(hx - 3, hy - 51, hx + 3, hy - 51, RED, { z: 9, tone: 0.1 });
  front.lay(n.finish({ outline: null, dither: 0.1 }));
  const xs = open.map((o) => o[0]), ys = open.map((o) => o[1]);
  return { back, front, x: 156, y: 98, mid: 104, sky: 0.3, him: [hx, hy - 43], lamps, string, open: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
}

export const postcards = () => ({ parish: parish(), hulks: hulks(), mile: mile() });
