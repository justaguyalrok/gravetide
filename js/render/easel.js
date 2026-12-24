// What the painters of the ground share. Every kind of land has one of them (ground.js,
// floe.js), and each works along the rows of the view, one Uint32 to a pixel, from maps
// that cover 1024 by 1024 pixels of the world and then repeat. What the rest of the
// renderer asks of a painter:
//
//   build(seed)     makes its maps, once the rules have made theirs
//   paint(...)      fills a list of pixels with the view whose top-left corner is at (camX, camY)
//   under(run)      a test for a spot of the map, y << 10 | x: whether there is water over it
//   mirror(run)     the same: how well a light shows in it, from 0 to 1
//   ripple          256 by 256 glints, for whoever else needs them
(function (GT) {
  'use strict';

  const SIZE = 1024, MASK = SIZE - 1;
  const { hash } = GT.util;

  const rgb = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const pack = (c) => ((255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0;
  const mix = (a, b, t) => [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t));

  // Glints on water: short level streaks. Two copies sliding across each other make them come and go.
  function ripples(seed) {
    const N = 128, a = new Float32Array(N * N), ease = (t) => t * t * (3 - 2 * t), { fround } = Math;
    for (const [cell, s, amp] of [[32, seed + 51, 0.6], [16, seed + 52, 0.4]]) for (let y = 0; y < N; y++) {
      const high = cell / 8, j = Math.floor(y / high), v = ease(y / high - j);
      for (let x = 0; x < N; x++) {
        const i = Math.floor(x / cell), u = ease(x / cell - i), c = (p, q) => fround(hash(p, q, s));
        const p = c(i, j) + (c(i + 1, j) - c(i, j)) * u, q = c(i, j + 1) + (c(i + 1, j + 1) - c(i, j + 1)) * u;
        a[y * N + x] += (p + (q - p) * v) * amp;
      }
    }
    const out = new Uint8Array(256 * 256);
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) out[y * 256 + x] = 255 * a[(y < N ? y : 255 - y) * N + (x < N ? x : 255 - x)]; // mirrored, so that it repeats every 256
    return out;
  }

  // The ground as it was painted last, in world terms, wherever the camera has gone since.
  const kept = { pixels: null, by: null, time: -9, x: 0, y: 0, W: 0, H: 0, turn: 0 };
  function fetch(out, wx, wy, n, o) { // into the picture at o
    const row = (wy & MASK) << 10, a = wx & MASK, k = Math.min(n, SIZE - a);
    out.set(kept.pixels.subarray(row + a, row + a + k), o);
    if (k < n) out.set(kept.pixels.subarray(row, row + n - k), o + k);
  }
  function store(out, wx, wy, n, o) { // out of the picture at o
    const row = (wy & MASK) << 10, a = wx & MASK, k = Math.min(n, SIZE - a);
    kept.pixels.set(out.subarray(o, o + k), row + a);
    if (k < n) kept.pixels.set(out.subarray(o + k, o + n), row);
  }

  // Calls line(y, waves, before) for the rows of a view: how high the water stands along each, and along the one above it.
  // lit: whether the second of those matters. spare: for slow machines. Works out only every other row, turn about.
  function rows(out, W, H, camX, camY, time, traces, lit, spare, line) {
    const { still } = traces;
    if (!spare) {
      let before = still;
      for (let y = 0; y < H; y++) { const waves = traces.across(camY + y, camX, W); line(y, waves, before); before = waves; }
      return;
    }
    if (!kept.pixels) kept.pixels = new Uint32Array(SIZE * SIZE);
    const recent = kept.by === line && time >= kept.time && time - kept.time < 0.3, l = Math.max(0, kept.x - camX), r = Math.min(W, kept.x + kept.W - camX), top = kept.y - camY, end = top + kept.H;
    kept.turn ^= 1;
    for (let y = 0; y < H; y++) {
      const wy = camY + y, o = y * W;
      if (recent && y > 0 && l < r && y >= top && y < end && (wy & 1) !== kept.turn) {
        fetch(out, camX + l, wy, r - l, o + l);
        // What has just come into view at either side is taken from the row above, until this row's turn comes
        for (let x = 0; x < l; x++) out[o + x] = out[o + x - W];
        for (let x = r; x < W; x++) out[o + x] = out[o + x - W];
        continue;
      }
      const before = lit ? traces.across(wy - 1, camX, W) : still;
      line(y, traces.across(wy, camX, W), before);
      store(out, camX, wy, W, o);
    }
    Object.assign(kept, { by: line, time, x: camX, y: camY, W, H });
  }

  GT.easel = { rgb, pack, mix, ripples, rows };
  GT.grounds = {}; // by the name of the rule: see GT.lands
})(window.GT = window.GT || {});
