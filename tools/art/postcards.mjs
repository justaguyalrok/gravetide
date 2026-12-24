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

export const postcards = () => ({ parish: parish(), hulks: hulks() });
