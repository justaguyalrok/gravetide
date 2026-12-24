// The Lamplighter: once round the promenade at dusk to light them, once at dawn to put them out, for
// forty years. On the last night there was no dawn, and so he has gone on putting them out.
//
// He is more than twice as tall as his lamps, so he comes in pieces, and js/render/lamplighter.js puts him together:
//   coat()   from the shoulders down; its anchor lies between his shoulders. open: he shows what he has got in it
//   cape()   goes over the coat and the tops of his arms, on the same anchor
//   head()   a street lantern, with a hat on. mode: lit, out or glare
//   arm()    either half of an arm, pointing along an angle from the middle of the frame
//   hook()   what is on the end of his pole, the same
//   whole()  all of him at once, for the picture postcard and for the end of him
// The stilts and the pole itself are drawn by the game, because they never hold still.
import { Art, TAU, lerp, clamp, hash, noise, BAYER } from './pixel.mjs';
import { R } from './palette.mjs';

const { sin, cos, abs, max, min, floor, round, hypot, PI } = Math;
const speck = (seed, amt, f = 0.5) => (x, y) => (noise(x * f, y * f, seed) - 0.5) * amt;
const HEAT = ['#3a1a10', '#6b3416', '#a5641f', '#e6a934', '#fbdb74', '#fff3bd', '#ffffff'];
export const ELBOW = 25, WRIST = 27; // how long the two halves of his arms are

// One flame that he has put out, in a jar.
function jar(a, x, y, i, t) {
  x = round(x); y = round(y);
  const f = (round(t * 6) + i) % 3;
  for (let j = 0; j < 7; j++) for (let k = -2; k < 3; k++) if (j || abs(k) < 2) a.px(x + k, y + j, abs(k) === 2 || j === 6 ? '#1d2a2c' : j === 0 ? '#c2953e' : '#a5641f', j > 0 && j < 6 && abs(k) < 2);
  const c = i % 3 === 1 ? ['#5a9df0', '#a8d8ff', '#f0fbff'] : ['#e6a934', '#fbdb74', '#ffffff'];
  a.px(x, y + 5, c[1], true); a.px(x, y + 4, c[2], true); a.px(x - 1, y + 5, c[0], true); a.px(x + 1, y + 5, c[0], true); a.px(x + (f === 1 ? 1 : 0), y + 3, c[1], true); if (f) a.px(x, y + 2, c[0], true);
}

export function coat(a, X, Y, { t = 0, hurt = false, open = 0 } = {}) {
  const ph = t * TAU, w = sin(ph) * 2, cloth = R.soot;
  const fold = (x, y) => sin((x - X) * 0.42 + (y - Y) * 0.05 + w * 0.3) * 0.13 * clamp((y - Y - 14) / 30, 0, 1) + (noise(x * 0.3, y * 0.3, 4) > 0.72 ? -0.1 : 0);
  if (open) { // held wide, and hung all over inside
    const W = 15 + open * 29;
    for (const s of [-1, 1]) {
      a.group(() => {
        a.poly([[X + s * 5, Y - 3], [X + s * (W * 0.72), Y - 5 - open * 6], [X + s * W, Y + 14], [X + s * (W * 0.94) + w, Y + 60], [X + s * 6, Y + 54]], cloth, { z: -6, shade: (x, y, u, v) => 0.5 - v * 0.2 + fold(x, y) });
        for (let i = 0; i < 6; i++) { const x = X + s * lerp(9, W * 0.92, i / 5) + w * 0.6; a.poly([[x - 4, Y + 53], [x + 4, Y + 55], [x + w * 0.4 + s, Y + 62 + hash(i, s + 3, 2) * 11]], cloth, { z: -6, shade: 0.24 }); }
      });
      a.poly([[X + s * 5, Y], [X + s * (W * 0.7), Y - 2 - open * 5], [X + s * (W * 0.94), Y + 15], [X + s * (W * 0.86) + w * 0.8, Y + 53], [X + s * 6, Y + 48]], R.coral, { z: 0, shade: (x, y, u, v) => 0.34 - v * 0.16 + sin((x - X) * 0.6) * 0.08 - ((floor(x) + floor(y)) % 6 === 0 ? 0.14 : 0) });
      for (let row = 0; row < 4; row++) for (let i = 0; i < 3; i++) { // gas mantles, in rows, like watches
        const x = round(X + s * lerp(10, W * 0.78, (i + 0.5 + (row & 1) * 0.24) / 3)), y = round(Y + 6 + row * 11), hot = hash(i, row, s + 5) > (hurt ? 0.5 : 0.12);
        a.px(x, y - 1, '#c2953e'); for (let j = 0; j < 6; j++) for (let k = -1; k < 2; k++) { if (j === 5 && k) continue; a.px(x + k, y + j, hot ? ((j + k + round(t * 6)) % 3 === 0 ? '#ffffff' : j < 2 ? '#fbdb74' : '#fff3bd') : (j + k) & 1 ? '#9c8a88' : '#6a5c66', hot); }
      }
    }
    a.body(Y - 4, Y + 46, (v) => [X - 7 + v * 1.6, X + 7 - v * 1.6], R.ink, { z: 4, rz: 4, tone: -0.22 }); // and there is nobody in it
    for (let i = 0; i < 5; i++) a.chain([[X - 5 + i * 0.3, Y + 5 + i * 5, 0.8], [X + 0.4, Y + 6.6 + i * 5, 0.9], [X + 5.4 - i * 0.3, Y + 4.6 + i * 5, 0.8]], R.soot, { z: 9, tone: 0.02 });
    return;
  }
  const half = (v) => (v < 0.4 ? lerp(10.6, 8.6, v / 0.4) : lerp(8.6, 17.4, (v - 0.4) / 0.6));
  a.group(() => {
    a.body(Y - 4, Y + 53, (v) => [X - half(v) - max(0, v - 0.4) * 9 + w * v * v * 1.2, X + half(v) * (0.98 - max(0, v - 0.4) * 0.1) + w * v * v], cloth, { z: 0, rz: 9, tone: -0.02, tex: fold });
    for (let i = 0; i < 9; i++) { const x = X + lerp(-21, 14, i / 8) + w * 1.1, l = 6 + hash(i, 4, 7) * (hurt ? 15 : 10); a.poly([[x - 3.6, Y + 50], [x + 3.4, Y + 51], [x + w * 0.5 - 1, Y + 54 + l]], cloth, { z: 9, shade: (px, py, u, v) => 0.52 - v * 0.22 - i * 0.034 }); }
  });
  // It falls open below the belt, and is lined with red
  a.poly([[X + 2, Y + 27], [X - 2 + w, Y + 60], [X + 13 + w, Y + 58]], R.ink, { z: 12, shade: 0.06 });
  a.poly([[X + 1.4, Y + 27], [X - 6.4 + w, Y + 63], [X - 1 + w, Y + 60], [X + 2.6, Y + 30]], R.coral, { z: 13, shade: (x, y, u, v) => 0.5 - v * 0.22 }); a.poly([[X + 3, Y + 28], [X + 13 + w, Y + 58], [X + 9.6 + w, Y + 59]], R.coral, { z: 13, shade: 0.24 });
  for (let i = 0; i < 4; i++) for (const x of [-3, 5]) { if (hurt && (i * 2 + x) % 3 === 0) continue; a.px(X + x, Y + 5 + i * 5, '#ffe58a'); a.px(X + x + 1, Y + 5 + i * 5, '#bd7f25'); a.px(X + x, Y + 6 + i * 5, '#bd7f25'); }
  a.line(X + 1.4, Y - 2, X + 2, Y + 27, cloth, { z: 14, tone: 0.1 });
  a.limb(X - 9, Y + 25.4, 1.7, X + 9, Y + 25.4, 1.7, R.leather, { z: 12, tone: 0.12 }); for (const [x, y] of [[1, -1], [2, -1], [3, -1], [1, 0], [3, 0], [1, 1], [2, 1], [3, 1]]) a.px(X + x, Y + 25 + y, '#ecce73');
  // What he has collected so far this evening
  [[-13, 31], [-7, 35], [8, 33], [14, 30]].forEach(([x, y], i) => { if (hurt && i % 2) return; const s = w * 0.5 + sin(ph + i) * 0.7; a.line(X + x * 0.66, Y + 26, X + x + s, Y + y, R.iron, { z: 15, tone: 0.8 }); jar(a, X + x + s, Y + y, i, t); });
  if (hurt) for (let i = 0; i < 26; i++) { const x = X + lerp(-18, 14, hash(i, 1, 3)) + w, y = Y + 36 + hash(i, 2, 3) * 20; a.px(x, y, i % 3 ? '#a5641f' : '#fbdb74', true); if (i % 3 === 0) a.px(x + 1, y, '#e8604c', true); } // smouldering
  a.chain([[X - 17 + w, Y + 50, 0.9], [X - 18 + w * 1.4, Y + 60, 0.8], [X - 17 + w * 1.8, Y + 69, 0.45]], R.kelp, { z: 16, tone: 0.06 });
}

export function cape(a, X, Y, { t = 0, hurt = false } = {}) {
  const ph = t * TAU, w = sin(ph - 0.6) * 1.4, cloth = R.soot;
  for (const [s, z] of [[-1, 19], [1, 18]]) a.poly([[X + s * 6, Y - 6], [X + s * 11, Y - 13], [X + s * 17.4, Y - 8.4], [X + s * 13, Y + 3], [X + s * 7, Y + 1]], cloth, { z, shade: (x, y, u, v) => 0.62 - v * 0.24 - (s > 0 ? 0.16 : 0) }); // collar, turned up
  a.group(() => {
    a.body(Y - 6, Y + 15, (v) => { const b = 8.6 + sin(min(1, v * 1.2) * PI / 2) * 8.4 + v * 1.4; return [X - b + w * v * 0.7, X + b * 0.94 + w * v * 0.7]; }, cloth, { z: 6, rz: 9, tone: 0.05, tex: (x, y, u, v) => sin(u * 9 + w * 0.3) * 0.1 * v + (noise(x * 0.3, y * 0.3, 9) > 0.74 ? -0.12 : 0) });
    for (let i = 0; i < 7; i++) { const x = X + lerp(-15.4, 14, i / 6) + w * 0.7, l = 3 + hash(i, 8, 1) * (hurt ? 8 : 5); a.poly([[x - 3.2, Y + 13], [x + 3.2, Y + 13], [x + w * 0.3, Y + 16 + l]], cloth, { z: 15.4, shade: 0.56 - i * 0.05 }); }
  });
  a.line(X - 16 + w * 0.6, Y + 12, X + 15 + w * 0.6, Y + 12, R.gold, { z: 19, tone: (q) => 0.62 - q * 0.3 });
  // The muffler: she knitted it for him, and it has got longer
  const stripe = (x, y) => (((x + y * 0.5) / 4) & 1 ? 0.1 : -0.14);
  a.chain([[X - 8, Y - 7, 3.2], [X - 2, Y - 4.4, 3.6], [X + 5, Y - 4.8, 3.6], [X + 9, Y - 8, 3]], R.coral, { z: 18, tone: 0, tex: stripe });
  a.chain([[X - 6, Y - 5, 3.2], [X - 15, Y - 3 + w, 3], [X - 24, Y - 5 - w * 1.4, 2.7], [X - 32, Y - 1 + w * 1.6, 2.4], [X - 38, Y + 2 - w * 1.4, 1.8]], R.coral, { z: 14, tone: -0.04, tex: stripe });
  for (let i = 0; i < 3; i++) a.line(X - 38 - i * 0.4, Y + 1 + i * 1.4 - w * 1.4, X - 42 - i, Y + 2 + i * 2 - w * 1.8, R.coral, { z: 15, tone: 0.5 });
}

export function head(a, X, Y, { t = 0, mode = 'lit', hurt = false } = {}) {
  const lit = mode === 'lit', glare = mode === 'glare', f = round(t * 6) % 6, iron = R.post, FX = X + 3, FY = Y - 18;
  const L = (y) => X - lerp(7, 13, (Y - 8 - y) / 24), Rt = (y) => X + lerp(7, 13, (Y - 8 - y) / 24), M = (y) => X - lerp(3, 5.4, (Y - 8 - y) / 24);
  a.body(Y - 8, Y - 1, (v) => [X - 8 + v * 3, X + 8 - v * 3], iron, { z: 0, rz: 5, tone: 0.06 }); a.limb(X - 8, Y - 8, 1.3, X + 8, Y - 8, 1.3, R.brass, { z: 4, tone: 0.06 });
  // Glass
  const flameAt = (x, y) => { // how deep inside the flame this is, below 0 outside it
    const v = (y - (Y - 29 - (f % 3) + (glare ? -1 : 0))) / 20, sway = sin(t * TAU + v * 3) * (1 - v) * 1.6; if (v < 0 || v > 1) return -1;
    return (glare ? 7.6 : 5.6) * sin(min(1, v * 1.24) * PI * 0.62) ** 1.3 - abs(x - FX - sway);
  };
  for (let y = round(Y - 31); y < Y - 8; y++) for (let x = Math.ceil(L(y)); x <= Rt(y); x++) {
    const d = hypot((x - FX) * 1.05, (y - FY) * 0.8), side = x < M(y), b = BAYER[(y & 3) * 4 + (x & 3)] - 0.5;
    if (mode === 'out') { a.px(x, y, (x - X + (y - Y) * 0.6 + 60) % 13 < 2 ? '#223c3c' : side ? '#0d1719' : '#12201f'); continue; }
    if (hurt && side && hash(x >> 1, y >> 1, 6) > 0.4) { a.px(x, y, y > FY ? '#6b3416' : '#3a1a10', true); continue; }
    const k = clamp(floor((glare ? 7.4 : 5.5) - d * (glare ? 0.22 : 0.29) + b * 1.3 - (side ? 1 : 0)), glare ? 3 : 1, glare ? 6 : 4), q = flameAt(x, y);
    a.px(x, y, HEAT[q > 1.4 ? 6 : q > 0 ? 5 : k], true);
  }
  // It looks at you
  const eye = (x, y, rows, c, g) => rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '#') a.px(x + i, y + j, c, g); }));
  if (mode === 'out') for (const x of [0, 5]) { a.px(FX - 3 + x, FY + 1, '#ffb27a', true); a.px(FX - 2 + x, FY + 1, '#e8604c', true); a.px(FX - 3 + x, FY + 2, '#7a2a2a', true); }
  else if (glare) { eye(round(FX - 5), FY - 3, ['##..', '####', '####', '.##.'], '#6b2410'); eye(round(FX + 2), FY - 3, ['..##', '####', '####', '.##.'], '#6b2410'); eye(round(FX - 3), FY + 3, ['.#####.', '#######', '#######', '.#####.', '..###..'], '#6b2410'); eye(round(FX - 1), FY + 4, ['###', '###'], '#e8604c', true); }
  else { eye(round(FX - 4), FY - 1, ['#..', '###', '.##'], '#6b2410'); eye(round(FX + 1), FY - 1, ['..#', '###', '##.'], '#6b2410'); eye(round(FX - 2), FY + 4, f % 3 ? ['#####', '.###.'] : ['.###.'], '#8a3a18'); }
  if (hurt) { // cracked, right across
    let x = Rt(Y - 26) - 1, y = Y - 26; for (let i = 0; i < 15; i++) { a.px(x, y, i % 4 ? '#dce8df' : '#ffffff', true); x -= hash(i, 3, 1) > 0.3 ? 1 : 0; y += hash(i, 5, 1) > 0.36 ? 1 : -1; if (i === 6) { a.px(x + 1, y + 2, '#ffffff', true); a.px(x + 2, y + 3, '#dce8df', true); a.px(x + 3, y + 5, '#dce8df', true); } }
    if (mode !== 'out') for (let i = 0; i < 8; i++) { const q = hash(i, f, 2); a.px(L(Y - 20) - 1 - i * 0.8, Y - 19 - i * 1.3 + round(q * 2), i < 3 ? '#fff3bd' : i < 6 ? '#fbdb74' : '#e6a934', true); a.px(L(Y - 20) - 1 - i * 0.6, Y - 17 - i * 1.4, i < 4 ? '#fbdb74' : '#e6a934', true); } // and leaking
  }
  // Four bars: one at each corner, of which three show
  const bar = (at, tone) => { for (let y = round(Y - 32); y < Y - 7; y++) for (let i = 0; i < 2; i++) a.px(at(y) + i - 0.5, y, R.post[clamp(tone - i, 0, 5)]); };
  bar(L, 4); bar(M, 3); bar((y) => Rt(y) - 1, 2);
  if (glare) { a.poly([[X + 13, Y - 32], [X + 8, Y - 8], [X + 17, Y - 4], [X + 24, Y - 29]], iron, { z: 40, shade: 0.5 }); a.poly([[X + 14.6, Y - 28.6], [X + 10.6, Y - 10], [X + 15.8, Y - 7.4], [X + 21.4, Y - 27]], R.gold, { z: 42, shade: (x, y, u, v) => 0.95 - v * 0.3 }); } // the pane is a door
  // Its hood, and his hat, which he has never taken off to anybody
  a.poly([[X - 16, Y - 31], [X + 16, Y - 31], [X + 10, Y - 38], [X - 10, Y - 38]], iron, { z: 120, shade: (x, y, u, v) => 0.86 - u * 0.4 - v * 0.3 }); a.limb(X - 15.6, Y - 31, 1, X + 15.6, Y - 31, 1, R.brass, { z: 121, tone: -0.02 });
  if (mode !== 'out') for (let i = 0; i < 5; i++) a.px(X - 8 + i * 4, Y - 35, i % 2 ? '#e6a934' : '#fbdb74', true);
  a.ball(X - 1, Y - 39, 16, 2.7, R.soot, { z: 124, rz: 2, tone: 0.12 });
  a.group(() => { a.body(Y - 62, Y - 39, (v) => { const q = (1 - v) * 3.4 + (hurt ? sin(v * PI) * 1.6 : 0); return [X - 9.4 - (1 - v) * 0.8 - q, X + 8.4 + (1 - v) * 0.8 - q]; }, R.soot, { z: 126, rz: 8, tone: 0.1, tex: (x, y) => (noise(x * 0.4, y * 0.3, 5) > 0.7 ? -0.14 : 0) }); if (!hurt) a.ball(X - 4.4, Y - 61.6, 10, 2.2, R.soot, { z: 128, rz: 1, tone: 0.24 }); });
  if (hurt) { // the lid is off
    a.ball(X - 4.4, Y - 61, 9, 2, R.ink, { z: 134, rz: 1, tone: -0.2 }); a.poly([[X - 13, Y - 62], [X - 15, Y - 68], [X - 2, Y - 74], [X + 3, Y - 70]], R.soot, { z: 122, shade: (x, y, u) => 0.7 - u * 0.4 });
    if (mode !== 'out') for (let i = 0; i < 9; i++) { const h = 3 + hash(i, f, 7) * 6 * sin((i + 0.5) / 9 * PI); for (let j = 0; j < h; j++) a.px(X - 9 + i, Y - 62 - j, j < h * 0.3 ? '#fff3bd' : j < h * 0.7 ? '#fbdb74' : '#e6a934', true); }
  }
  a.limb(X - 10, Y - 42.6, 1.5, X + 8, Y - 42.6, 1.5, R.coral, { z: 135, tone: -0.06 }); a.limb(X + 4.4, Y - 42, 0.7, X + 7.6, Y - 51, 0.6, R.wood, { z: 146, tone: 0.2 }); a.px(X + 8, Y - 53, '#ffffff', mode !== 'out'); a.px(X + 8, Y - 54, mode === 'out' ? '#3a1a10' : '#fbdb74', mode !== 'out'); a.px(X + 8, Y - 52, mode === 'out' ? '#1a1014' : '#e6a934', mode !== 'out'); // a taper, in the band
}

// part: 0 from the shoulder to the elbow, 1 from there to the hand
export function arm(a, X, Y, g, part, hurt = false) {
  const c = cos(g), s = sin(g), P = (d, o = 0) => [X + c * d - s * o, Y + s * d + c * o];
  if (!part) { a.limb(...P(0), 6, ...P(ELBOW), 5, R.soot, { z: 0, tone: 0.08, tex: speck(3, 0.14) }); return; }
  a.group(() => { a.limb(...P(0), 5, ...P(WRIST - 9), 4.6, R.soot, { z: 0, tone: 0.1, tex: speck(5, 0.14) }); a.limb(...P(WRIST - 10), 5.2, ...P(WRIST - 7), 5.4, R.soot, { z: 1, tone: 0.18 }); });
  a.limb(...P(WRIST - 6, -4.6), 0.8, ...P(WRIST - 6, 4.6), 0.8, R.gold, { z: 9, tone: 0.06 });
  a.limb(...P(WRIST - 6), 2.6, ...P(WRIST - 2), 2.9, R.canvas, { z: 5, tone: hurt ? -0.2 : 0.1 }); // white gloves, once
  for (let i = 0; i < 4; i++) { const o = -2.7 + i * 1.8; a.chain([[...P(WRIST - 1.4, o), 1.15], [...P(WRIST + 2.6, o * 1.04), 1.05], [...P(WRIST + 1.6, o * 0.9 + 0.4), 0.9]], R.canvas, { z: 8 + i * 0.4, tone: (hurt ? -0.2 : 0.1) - i * 0.05 }); }
}

export function hook(a, X, Y, g) {
  const c = cos(g), s = sin(g), P = (d, o = 0) => [X + c * d - s * o, Y + s * d + c * o];
  a.limb(...P(-6), 2, ...P(3), 2, R.iron, { z: 2, tone: 0.24 }); a.limb(...P(-3.4, -2.4), 0.9, ...P(-3.4, 2.4), 0.9, R.brass, { z: 6, tone: 0.1 });
  a.chain([[...P(2, 0), 1.7], [...P(8, 0.6), 1.7], [...P(12.6, 3.6), 1.6], [...P(13.4, 8.4), 1.5], [...P(10, 11.6), 1.3], [...P(5.4, 10.8), 0.8]], R.steel, { z: 4, tone: 0.1 }); // for pulling down
  a.poly([P(3, -1.6), P(9.4, -10.6), P(3, -15), P(-3.4, -3.4)], R.brass, { z: 5, shade: (x, y) => { const d = (x - X) * c + (y - Y) * s; return d > 5 ? 0.86 : d > 1 ? 0.6 : 0.4; } }); a.limb(...P(9.4, -10.6), 1.2, ...P(3, -15), 1.2, R.brass, { z: 7, tone: 0.16 }); // and for putting over
}

// The boot that is strapped to each of his stilts
export function boot() { const a = new Art(20, 18); a.group(() => { a.limb(8, 4, 3.4, 7.4, 11, 3, R.leather, { tone: 0.02 }); a.limb(7, 12, 2.6, 14.4, 12.6, 2, R.leather, { z: 1, tone: 0.06 }); }); a.limb(3, 15, 1, 16, 15, 1, R.iron, { z: 2, tone: 0.16 }); a.limb(4.6, 6.6, 0.9, 11, 6, 0.9, R.brass, { z: 7, tone: 0 }); return a.finish(); }

// The frames of each, with the point that they hang by.
export const FRAMES = {
  coat: { w: 104, h: 98, x: 52, y: 22, draw: coat },
  cape: { w: 82, h: 50, x: 50, y: 24, draw: cape },
  head: { w: 58, h: 82, x: 27, y: 78, draw: head },
};
export function frame(what, o) { const f = FRAMES[what], a = new Art(f.w, f.h); f.draw(a, f.x, f.y, o); return a.finish(); }
export function turning(what, g, part, hurt) { const n = what === 'hook' ? 44 : part ? 72 : 66, a = new Art(n, n); if (what === 'hook') hook(a, n / 2, n / 2, g); else arm(a, n / 2, n / 2, g, part, hurt); return a.finish(); }

export const WHOLE = [150, 206];
export function whole({ hurt = false, mode = 'lit' } = {}) {
  const a = new Art(...WHOLE), gx = 74, gy = WHOLE[1] - 4, X = gx, Y = gy - 124;
  const under = (z, fn) => { const b = new Art(...WHOLE); fn(b); for (let i = 0; i < b.z.length; i++) if (b.ramp[i] || b.flat[i]) { a.z[i] = z; a.tone[i] = b.tone[i]; a.ramp[i] = b.ramp[i]; a.flat[i] = b.flat[i]; a.glow[i] = b.glow[i]; a.part[i] = b.part[i] + z * 100; } };
  const joint = (sx, sy, hx, hy, bend) => { const d = min(ELBOW + WRIST - 1, hypot(hx - sx, hy - sy)), g = Math.atan2(hy - sy, hx - sx), q = Math.acos(clamp((ELBOW * ELBOW + d * d - WRIST * WRIST) / (2 * ELBOW * d), -1, 1)) * bend, ex = sx + cos(g + q) * ELBOW, ey = sy + sin(g + q) * ELBOW; return [g + q, Math.atan2(hy - ey, hx - ex), ex, ey]; };
  const near = [X - 8, Y + 4], far = [X + 9, Y + 3], h1 = [X + 24, Y + 26], h2 = [X + 27, Y + 4], n = joint(...near, ...h1, 1), f = joint(...far, ...h2, 1), pole = Math.atan2(h2[1] - h1[1], h2[0] - h1[0]);
  under(1, (b) => { for (const [hx, fx] of [[X + 6, X + 17], [X - 5, X - 16]]) { b.limb(hx, gy - 66, 2.4, fx, gy - 3, 2, R.wood, { z: hx > X ? 0 : 6, tone: hx > X ? -0.14 : 0.08 }); b.limb(fx, gy - 7, 2.8, fx, gy - 1.4, 2.8, R.iron, { z: 8, tone: 0.14 }); b.ball(lerp(hx, fx, 0.24) + 2, gy - 50, 5, 3, R.leather, { z: 9, tone: 0.06 }); } });
  under(2, (b) => { arm(b, ...far, f[0], 0, hurt); arm(b, f[2], f[3], f[1], 1, hurt); });
  under(3, (b) => coat(b, X, Y, { t: 0.1, hurt }));
  under(4, (b) => arm(b, ...near, n[0], 0, hurt));
  under(5, (b) => cape(b, X, Y, { t: 0.1, hurt }));
  under(6, (b) => head(b, X + 1, Y - 8, { t: 0.2, mode, hurt }));
  under(7, (b) => { const c = cos(pole), s = sin(pole); b.limb(h1[0] - c * 60, h1[1] - s * 60, 1.7, h1[0] + c * 78, h1[1] + s * 78, 1.5, R.wood, { z: 0, tone: 0.12 }); for (const d of [-52, 8, 60]) b.ball(h1[0] + c * d, h1[1] + s * d, 2.4, 2.4, R.brass, { z: 2, tone: 0.04 }); hook(b, h1[0] + c * 80, h1[1] + s * 80, pole); });
  under(8, (b) => arm(b, n[2], n[3], n[1], 1, hurt));
  return a.finish({ contact: 0 });
}
