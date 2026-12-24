// The walls that run across the ground at the keeper, worked out afresh for every
// picture: the sound of the bell, which has gaps to stand in; the earth (or the
// water) that a great foot throws up; and the dark itself, which runs inwards.
// Whatever else they do, the bright line at the front of each is exactly where it hurts.
(function (GT) {
  'use strict';

  const { TAU, turn } = GT.util;
  const { pack, grain, BAYER } = GT.paint;
  const { round } = GT.waves;

  const TAIL = 27;
  const TONE = ['#4a1a2a', '#7a2c33', '#a33a40', '#e8705c', '#f9a784', '#ffe8d2'].map((h) => pack(h));
  const SEA = ['#0d2c3c', '#1f5c70', '#7e4650', '#e8705c', '#f9a784', '#ffe8d2'].map((h) => pack(h)); // the same, with the sea behind it
  const GLARE = ['#3a2410', '#8a5a1c', '#e6a934', '#e8705c', '#ffe58a', '#fffbe0'].map((h) => pack(h)); // and with a lantern behind it
  const EARTH = ['#1c1517', '#4a2c22', '#7d4a30', '#b97a4c', '#ffd0a8'].map((h) => pack(h)), WATER = ['#0f2f3a', '#2f7076', '#5fa198', '#a9d6c4', '#ffe8d2'].map((h) => pack(h));

  // For each of 1024 directions: how far it is, in turns of the table, to the nearest gap. 0 is inside one.
  const open = new Float32Array(1024);
  function part(gaps, half) {
    if (!gaps) { open.fill(1024); return; }
    for (let i = 0; i < 1024; i++) {
      let far = 1024;
      for (const g of gaps) far = Math.min(far, (Math.abs(turn((i / 1024) * TAU, g)) - half) * (1024 / TAU));
      open[i] = Math.max(0, far);
    }
  }

  // A crest at radius r, and the air still shivering behind it. fade: it is nearly spent. tone: its six colours, for one that does no harm by itself.
  function sound(sheet, x, y, r, gaps, half, fade, tail, time, ox, oy, lip = 1, tone = TONE) {
    const { pixels, W, H } = sheet, out = r + 4, inner = Math.max(0, r - tail);
    part(gaps, half);
    x = Math.round(x) - ox; y = Math.round(y) - oy;
    const px1 = TAU / 1024 * r; // pixels to one step of the table
    let l = W, e = -1, t = H, b = -1;
    for (let py = Math.max(0, Math.ceil(y - out)), end = Math.min(H - 1, Math.floor(y + out)); py <= end; py++) {
      const v = py - y, q = out * out - v * v;
      if (q <= 0) continue;
      const far = Math.sqrt(q), p = inner * inner - v * v, hole = p > 0 ? Math.sqrt(p) : 0, row = py * W, by = ((py + oy) & 3) << 2;
      for (let side = 0; side < 2; side++) {
        const a = Math.max(0, side ? Math.ceil(x + hole) : Math.ceil(x - far)), z = Math.min(W - 1, side ? Math.floor(x + far) : Math.floor(x - hole) - (hole === 0 ? 1 : 0));
        if (a > z) continue;
        for (let px = a; px <= z; px++) {
          const dx = px - x, at = round(dx, v), gap = open[at];
          if (gap === 0) continue;
          const u = r + Math.sin(at * 0.147 + time * 24) * 0.8 - Math.sqrt(dx * dx + v * v), end = gap * px1; // end: pixels to the nearest gap
          if (u < -2 || u > tail) continue;
          const d = BAYER[by | ((px + ox) & 3)];
          if (fade && d < 8) continue;
          let c;
          if (u < lip) c = 5; else if (end < 2 && u < 8) c = 5; else if (u < 4) c = end < 5 ? 4 : 3; else if (u < 7) c = 2;
          else {
            // Ripples, each thinner than the last, that stop short of the gaps
            const k = 1 - (u - 7) / (tail - 7), s = Math.sin(u * 0.95 - time * 11) * 0.5 + 0.5, h = k * (0.35 + 0.65 * s) * Math.min(1, end / 12) * 16;
            if (h <= d + 1) continue;
            c = h > 9 + d * 0.3 ? 1 : 0;
          }
          pixels[row + px] = tone[c];
        }
        if (a < l) l = a; if (z > e) e = z; if (py < t) t = py; if (py > b) b = py;
      }
    }
    if (b >= t) sheet.touch(l, t, e, b);
  }

  // Earth heaved up all the way round, the far side first. old: how nearly spent it is, from 0 to 1.
  function quake(sheet, x, y, r, old, wet, time, ox, oy) {
    const { pixels, W, H } = sheet, n = Math.ceil(r * 1.3), sink = 1 - old * old * 0.75;
    sound(sheet, x, y, r, null, 0, old > 0.86, 7, time, ox, oy, -0.4);
    for (let i = 0; i <= n; i++) for (let side = -1; side <= 1; side += 2) {
      const a = -Math.PI / 2 + (side * i * Math.PI) / n, wx = x + Math.cos(a) * (r - 2), wy = y + Math.sin(a) * (r - 2), px = Math.round(wx) - ox, base = Math.round(wy) - oy;
      if (px < 1 || px > W - 2 || base < 0 || base > H + 16) continue;
      const q = grain[(((i * side * 23) & 127) << 7) | ((r * 1.1 + i * 7) & 127)] / 255, clod = grain[(((i * side * 41) & 127) << 7) | ((r * 0.4) & 127)] / 255;
      const tall = Math.round((1.5 + q * q * 13 + (clod > 0.8 ? 4 : 0)) * sink * Math.min(1, r / 26)), c = wet(wx, wy) ? WATER : EARTH, wide = clod > 0.5 ? 1 : 0;
      for (let j = 0; j <= tall; j++) {
        const py = base - j, k = j / (tall + 1), w = k > 0.6 ? 0 : wide;
        if (py < 0 || py >= H) continue;
        for (let s = -w; s <= 1; s++) { const o = py * W + px + s; if (px + s < W) pixels[o] = c[j >= tall - 1 && tall > 3 ? 4 : k > 0.62 ? 3 : s === 1 || k < 0.2 ? 1 : 2]; }
      }
      sheet.touch(Math.max(0, px - 1), Math.max(0, base - tall), Math.min(W - 1, px + 1), Math.min(H - 1, Math.max(0, base)));
    }
  }

  // The dark, closing in on (x, y): it lies from r - half to r + half, and smokes away behind. gaps, wide: where it is torn, and how
  // far to each side; lit(x, y): whether there is lamplight at a place in the world, where it does not come.
  const VEIL = ['#0b0817', '#1a1030', '#33215a', '#5a3f96', '#a78cf0', '#e8705c', '#ffb09a'].map((h) => pack(h)), SMOKE = 44;
  const cut = new Uint8Array(1024); // the directions in which the edge of the light runs across it, where every pixel has to be asked
  function closing(sheet, x, y, r, half, gaps, wide, lit, time, ox, oy) {
    const { pixels, W, H } = sheet, front = Math.max(0, r - half), out = front + half * 2 + SMOKE, px1 = (TAU / 1024) * r;
    for (let i = 0; i < 1024; i++) {
      const a = (i / 1024) * TAU, c = Math.cos(a), s = Math.sin(a), n = lit(x + c * front, y + s * front) + lit(x + c * r, y + s * r) + lit(x + c * (r + half), y + s * (r + half));
      open[i] = n === 3 || gaps.some((g) => Math.abs(turn(a, g)) < wide) ? 0 : 1024;
      cut[i] = n > 0;
    }
    for (const step of [1, -1]) for (let n = 0, i = 0, far = 1024; n < 2048; n++, i = (i + step) & 1023) { far = open[i] === 0 ? 0 : far + 1; if (far < open[i]) open[i] = far; }
    x = Math.round(x) - ox; y = Math.round(y) - oy;
    let l = W, e = -1, t = H, b = -1;
    for (let py = Math.max(0, Math.ceil(y - out)), end = Math.min(H - 1, Math.floor(y + out)); py <= end; py++) {
      const v = py - y, q = out * out - v * v;
      if (q <= 0) continue;
      const far = Math.sqrt(q), p = front * front - v * v, hole = p > 0 ? Math.sqrt(p) : 0, row = py * W, by = ((py + oy) & 3) << 2, line = ((py + oy) & 127) << 7;
      for (let side = 0; side < 2; side++) {
        const a = Math.max(0, side ? Math.ceil(x + hole) : Math.ceil(x - far)), z = Math.min(W - 1, side ? Math.floor(x + far) : Math.floor(x - hole) - (hole === 0 ? 1 : 0));
        for (let px = a; px <= z; px++) {
          const dx = px - x, at = round(dx, v), gap = open[at];
          if (gap === 0) continue;
          const u = Math.sqrt(dx * dx + v * v) - front, d = BAYER[by | ((px + ox) & 3)], wx = px + ox, wy = py + oy;
          let c, end = gap * px1;
          if (cut[at]) { if (lit(wx, wy)) continue; if (lit(wx - 2, wy) || lit(wx + 2, wy) || lit(wx, wy - 2) || lit(wx, wy + 2)) end = 0; }
          if (u < 2 || end < 2 && u < half * 2) c = (at + ((time * 160) | 0)) & 15 ? 5 : 6;
          else {
            const n = grain[(((u * 1.6 - time * 30) & 127) << 7) | ((at * px1 * 0.8 + u * 0.9) & 127)] / 16, back = (u - half * 2) / SMOKE; // it comes on in folds, like smoke
            if (back > 0 && (1 - back) * (1 - back) * Math.min(1, end / 14) * 22 <= d + n * 0.6) continue;
            c = u < 3 ? 4 : u < 6 ? (d < 8 ? 4 : 3) : u < 9 ? (d < 6 ? 3 : 2) : n + d * 0.2 > 13.4 ? 3 : n + d * 0.3 > 11 ? 2 : n > 7 ? 1 : 0;
          }
          pixels[row + px] = VEIL[c];
        }
        if (a <= z) { if (a < l) l = a; if (z > e) e = z; if (py < t) t = py; if (py > b) b = py; }
      }
    }
    if (b >= t) sheet.touch(l, t, e, b);
  }

  GT.walls = { sound, quake, closing, TAIL, SEA, GLARE };
})(window.GT = window.GT || {});
