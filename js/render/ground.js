// The shore itself: turf on the high ground, black sand below it, and the sea
// that comes and goes over both. Painted pixel by pixel from the same height map
// the rules use, so the waterline you see is exactly the one that quickens the drowned.
(function (GT) {
  'use strict';

  const SIZE = 1024, MASK = SIZE - 1;
  const { makeRng } = GT.util;
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const TURF = 182; // heights above this are grown over

  const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const pack = (c) => ((255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0;
  const mix = (a, b, t) => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t));

  // Everything the ground is made of. The tile stores an index into this list, and each
  // colour also has a wet, a shallow and a deep version for when the sea is over it.
  const COLOURS = [
    /* 0 sand  */ '#1e252a', '#272f33', '#31393b', '#3c4443', '#4b524c', '#63645a',
    /* 6 turf  */ '#131d1c', '#1a2a26', '#22382f', '#2e4a38', '#416044', '#5f7d52',
    /* 12 bank */ '#0e1518', '#171f21', '#2b2a28',
    /* 15 kelp */ '#14231f', '#20402f', '#3a6140',
    /* 18 bits */ '#8d8a78', '#cfc6a6', '#a5534c', '#5b6a6c',
  ];
  const SAND = 0, GRASS = 6, BANK = 12, KELP = 15, BITS = 18;
  const dry = new Uint32Array(COLOURS.length), wet = new Uint32Array(COLOURS.length), shallow = new Uint32Array(COLOURS.length), deep = new Uint32Array(COLOURS.length);
  COLOURS.map(rgb).forEach((c, i) => {
    const black = rgb('#0a1218');
    dry[i] = pack(c);
    wet[i] = pack(mix(c, black, 0.42));
    shallow[i] = pack(mix(mix(c, black, 0.1), rgb('#1f6466'), 0.52));
    deep[i] = pack(mix(mix(c, black, 0.3), rgb('#0f3a43'), 0.76));
  });
  // Stains on the sand, each in three strengths. traces.js decides where they lie and for how long.
  const STAINS = [
    /* scorch */ ['#08080c', 0.92, 0.72, 0.38],
    /* wet    */ ['#0a1218', 0.54, 0.44, 0.28],
    /* ink    */ ['#150e29', 0.92, 0.74, 0.42],
    /* ash    */ ['#8a8577', 0.56, 0.38, 0.2],
    /* gouge  */ ['#070c11', 0.84, 0.64, 0.36],
    /* lip    */ ['#8d8a78', 0.5, 0.32, 0.16],
    /* slime  */ ['#2c4a3c', 0.8, 0.6, 0.34],
    /* salt   */ ['#a9d9c8', 0.56, 0.36, 0.18],
  ];
  const stained = new Uint32Array(256 * 32);
  STAINS.forEach(([hex, ...depth], kind) => {
    for (let s = 1; s < 32; s++) COLOURS.forEach((c, i) => { stained[(((kind << 5) | s) << 5) | i] = pack(mix(rgb(c), rgb(hex), depth[s > 18 ? 0 : s > 7 ? 1 : 2])); });
  });
  const W0 = (h) => pack(rgb(h));
  const FOAM = W0('#d3e6d4'), FOAM2 = W0('#7fb0a4');
  const MID = W0('#113840'), MID_LIT = W0('#1e5659'), MID_SPARK = W0('#5aa193');
  const LOW = W0('#0c2833'), LOW_LIT = W0('#153e47'), LOW_SPARK = W0('#357471');
  // When the water has light of its own: its colour there, and the light it gives to whatever stands in it
  const GLEAM = [W0('#1c7f74'), W0('#3fc7a8'), W0('#d8fff0')], SHINE = [W0('#4a8478'), W0('#93cdbb'), W0('#ffffff')];

  let tile = null, ripple = null;

  // Small hand-drawn marks stamped all over the tile. Digits are offsets into a colour group.
  const TUFTS = [['.3.', '13.', '.22', '.1.'], ['3..', '.4.', '12.', '.1.'], ['..4', '3.3', '.2.', '.1.'], ['.2', '2.', '1.'], ['4...', '.3.3', '.12.', '..1.'], ['.3', '.2', '1.']];
  const STONES = [['45', '34', '00'], ['454', '333', '000'], ['5', '3', '0'], ['.44.', '4533', '3332', '.00.']];

  function stamp(rows, x, y, group) {
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) {
      const c = rows[j].charCodeAt(i) - 48;
      if (c >= 0) tile[(((y + j) & MASK) << 10) | ((x + i) & MASK)] = group + c;
    }
  }

  function build(seed) {
    const height = GT.terrain.height, n = SIZE * SIZE, layer = GT.terrain.layer, rng = makeRng(seed + 7);
    const broad = new Float32Array(n), fine = new Float32Array(n), warp = new Float32Array(n);
    layer(broad, 128, seed + 21, 0.6, 2); layer(broad, 32, seed + 22, 0.4, 2);
    layer(fine, 4, seed + 23, 0.55, 1); layer(fine, 8, seed + 24, 0.45, 2);
    layer(warp, 64, seed + 25, 1, 2);
    tile = new Uint8Array(n);
    const at = (x, y) => ((y & MASK) << 10) | (x & MASK);
    const turf = (x, y) => { const i = at(x, y); return height[i] + (fine[i] - 0.5) * 9 > TURF; };

    // Sand and turf in broad flat patches
    for (let y = 0, i = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++, i++) {
      const h = height[i], f = fine[i] - 0.5;
      if (h + f * 9 > TURF) { tile[i] = GRASS + (broad[i] + f * 0.34 > 0.52 ? 1 : 0) + (broad[i] + f * 0.3 > 0.68 ? 1 : 0); continue; }
      const t = broad[i] + f * 0.22;
      let c = t < 0.34 ? 0 : t < 0.56 ? 1 : t < 0.72 ? 2 : 3;
      // Ripple marks, where the ebb has combed the lower sand
      if (h < 158 && warp[i] > 0.4) {
        const p = Math.cos(y * 0.62 + warp[i] * 17 + broad[i] * 11);
        if (p > 0.9) c = Math.max(0, c - 1); else if (p > 0.52 && p < 0.7 && f > -0.2) c++;
      }
      // The turf ends in a little bank, dark beneath its lip
      if (h > TURF - 34) {
        if (turf(x, y - 1)) c = BANK + 2; else if (turf(x, y - 2)) c = BANK + 1; else if (turf(x, y - 3) || turf(x, y - 4)) c = BANK;
      }
      tile[i] = c;
    }

    // Grass, a tuft to every few pixels, drawn from the back forwards
    for (let y = 0; y < SIZE; y += 3) for (let x = 0; x < SIZE; x += 5) {
      const gx = x + rng.int(0, 4), gy = y + rng.int(0, 2), i = at(gx, gy);
      if (!turf(gx, gy + 3) || !turf(gx + 2, gy + 3)) continue;
      if (rng() < 0.35 + broad[i] * 0.55) stamp(TUFTS[rng.int(0, TUFTS.length - 1)], gx, gy, GRASS + (broad[i] > 0.6 && rng() < 0.5 ? 1 : 0));
    }
    // Stones gather in drifts
    for (let k = 0; k < 9000; k++) {
      const x = rng.int(0, MASK), y = rng.int(0, MASK), i = at(x, y);
      if (height[i] > TURF - 12 || warp[i] + fine[i] * 0.3 < 0.62) continue;
      stamp(STONES[rng() < 0.55 ? 2 : rng.int(0, 3)], x, y, SAND);
    }
    // Wrack lines: weed and shell left where each night's high water stopped
    for (const line of [92, 115, 138, 163]) for (let k = 0; k < 15000; k++) {
      const x = rng.int(0, MASK), y = rng.int(0, MASK), i = at(x, y);
      if (Math.abs(height[i] + (warp[i] - 0.5) * 6 - line) > 1.1) continue;
      if (rng() < 0.05) { tile[i] = BITS + rng.int(0, 3); continue; }
      const len = rng.int(2, 6), up = rng.int(-1, 1);
      for (let j = 0; j < len; j++) tile[at(x + j, y + (j > len / 2 ? up : 0))] = KELP + (j === 1 ? 1 + rng.int(0, 1) : rng.int(0, 1));
    }

    // Glints on the water: short level streaks. Two copies sliding across each other make them come and go.
    const a = new Float32Array(n);
    layer(a, 32, seed + 51, 0.6, 8); layer(a, 16, seed + 52, 0.4, 8);
    ripple = new Uint8Array(256 * 256);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      const mx = x < 128 ? x : 255 - x, my = y < 128 ? y : 255 - y; // mirrored, so that it repeats every 256
      ripple[y * 256 + x] = 255 * a[my * SIZE + mx];
    }
  }

  // How far the sea laps up and back, by place and time
  const swash = new Float32Array(256);
  for (let i = 0; i < 256; i++) swash[i] = Math.sin((i / 256) * Math.PI * 2) * 1.5 + Math.sin((i / 256) * Math.PI * 6 + 1) * 0.6;

  // The picture being painted, for `line` below.
  const now = { out: null, W: 0, camX: 0, camY: 0, L: 0, t1: 0, t2: 0, ts: 0, tv: 0, lit: false, shine: 0, sea: null, marks: null, still: null };

  // Pixels a to b of row y. waves, before: how high the water stands along this row and along the one above it.
  function line(y, a, b, waves, before) {
    const { out, W, camX, camY, L, t1, t2, ts, tv, lit, shine, sea, marks, still } = now, height = GT.terrain.height, tiles = tile, glints = ripple, glow = sea && sea.pixels;
    const wy = camY + y, row = (wy & MASK) << 10, lap = (wy << 1) + ts, ra = ((wy + tv) & 255) << 8, rb = ((wy - tv + 91) & 255) << 8, by = (wy & 3) << 2, stirred = waves !== still || before !== still;
    let from = W, to = -1; // the part of the row that shines
    for (let x = a, o = y * W + a; x <= b; x++, o++) {
      const wx = camX + x, i = row | (wx & MASK);
      const d = L + swash[(wx + lap) & 255] - height[i];
      if (d <= 0) { const m = marks[i]; out[o] = m ? stained[(m << 5) | tiles[i]] : d > -7 ? wet[tiles[i]] : dry[tiles[i]]; continue; }
      let r = glints[ra | ((wx + t1) & 255)] + glints[rb | ((wx - t2) & 255)];
      if (stirred) {
        const lift = waves[x], steep = lit && x > 1 ? Math.abs(lift - waves[x - 2]) + Math.abs(lift - before[x]) * 1.5 : 0;
        if (steep > 2) { // it is the stirring of the water that lights it: the slopes of a wave, and more where the ripples cross them
          const g = steep * (1 + (r - 240) * 0.012) + BAYER[by | (wx & 3)] - shine;
          if (g > 0) { const k = g > 104 ? 2 : g > 30 ? 1 : 0; out[o] = GLEAM[k]; if (glow) { glow[o] = SHINE[k]; if (from > x) from = x; to = x; } continue; }
        }
        r += lift <= 110 ? lift : lift < 200 ? 220 - lift : 20; // a crest is a line of light, and not everything inside it
      }
      if (d < 2.4) { out[o] = r > 225 || d < 1.1 ? FOAM : FOAM2; continue; }
      const e = d + BAYER[by | (wx & 3)] * 0.6;
      if (e < 24) out[o] = (d > 5.6 && d < 6.8 && r > 250) || r > 372 ? FOAM2 : shallow[tiles[i]];
      else if (e < 48) out[o] = r > 366 ? MID_SPARK : r > 326 ? MID_LIT : deep[tiles[i]];
      else if (e < 92) out[o] = r > 366 ? MID_SPARK : r > 322 ? MID_LIT : MID;
      else out[o] = r > 366 ? LOW_SPARK : r > 322 ? LOW_LIT : LOW;
    }
    if (to >= 0) sea.touch(from, y, to, y);
  }

  // The ground as it was painted last, in world terms, wherever the camera has gone since.
  const kept = { pixels: null, time: -9, x: 0, y: 0, W: 0, H: 0, turn: 0 };
  function fetch(wx, wy, n, o) { // into the picture at o
    const row = (wy & MASK) << 10, a = wx & MASK, k = Math.min(n, SIZE - a);
    now.out.set(kept.pixels.subarray(row + a, row + a + k), o);
    if (k < n) now.out.set(kept.pixels.subarray(row, row + n - k), o + k);
  }
  function store(wx, wy, n, o) { // out of the picture at o
    const row = (wy & MASK) << 10, a = wx & MASK, k = Math.min(n, SIZE - a);
    kept.pixels.set(now.out.subarray(o, o + k), row + a);
    if (k < n) kept.pixels.set(now.out.subarray(o + k, o + n), row);
  }

  // Fills `out` (one Uint32 a pixel) with the view whose top-left corner is at (camX, camY).
  // gleam: how readily moving water shines by itself, from 0 to 1. The light it gives goes into the sheet `sea`.
  // spare: for slow machines. Works out only every other row, turn about, and the water keeps its light to itself.
  function paint(out, W, H, camX, camY, level, time, traces, gleam, sea, spare) {
    const { still, marks } = traces;
    Object.assign(now, { out, W, camX, camY, L: level * 255, t1: (time * 7) | 0, t2: (time * 4.4) | 0, ts: (time * 22) | 0, tv: (time * 1.6) | 0, lit: gleam > 0.05, shine: 84 - gleam * 60, sea: spare ? null : sea, marks, still });
    if (!spare) {
      let before = still;
      for (let y = 0; y < H; y++) { const waves = traces.across(camY + y, camX, W); line(y, 0, W - 1, waves, before); before = waves; }
      return;
    }
    if (!kept.pixels) kept.pixels = new Uint32Array(SIZE * SIZE);
    const recent = time >= kept.time && time - kept.time < 0.3, l = Math.max(0, kept.x - camX), r = Math.min(W, kept.x + kept.W - camX), top = kept.y - camY, end = top + kept.H;
    kept.turn ^= 1;
    for (let y = 0; y < H; y++) {
      const wy = camY + y, o = y * W;
      if (recent && y > 0 && l < r && y >= top && y < end && (wy & 1) !== kept.turn) {
        fetch(camX + l, wy, r - l, o + l);
        // What has just come into view at either side is taken from the row above, until this row's turn comes
        for (let x = 0; x < l; x++) out[o + x] = out[o + x - W];
        for (let x = r; x < W; x++) out[o + x] = out[o + x - W];
        continue;
      }
      const before = now.lit ? traces.across(wy - 1, camX, W) : still;
      line(y, 0, W - 1, traces.across(wy, camX, W), before);
      store(camX, wy, W, o);
    }
    Object.assign(kept, { time, x: camX, y: camY, W, H });
  }

  GT.ground = { build, paint, TURF, get ripple() { return ripple; } };
})(window.GT = window.GT || {});
