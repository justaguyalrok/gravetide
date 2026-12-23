// The lie of the land: one tiling height map, shared by the rules and the renderer.
//
// Heights are spread evenly over 0..255, so a tide level of 0.4 floods exactly
// 40% of the shore wherever you stand.
(function (GT) {
  'use strict';

  const SIZE = 1024, MASK = SIZE - 1;
  const { hash } = GT.util;

  // Tiling value noise: cells wrap after `period`.
  function layer(out, cell, seed, amp, stretch) {
    const nx = SIZE / cell, ny = SIZE / (cell / stretch);
    const rows = [];
    for (let j = 0; j < ny; j++) {
      const row = new Float32Array(nx);
      for (let i = 0; i < nx; i++) row[i] = hash(i, j, seed);
      rows.push(row);
    }
    const ease = (t) => t * t * (3 - 2 * t);
    const cy = cell / stretch;
    for (let y = 0; y < SIZE; y++) {
      const fy = y / cy, j = Math.floor(fy), v = ease(fy - j);
      const a = rows[j], b = rows[(j + 1) % ny];
      for (let x = 0; x < SIZE; x++) {
        const fx = x / cell, i = Math.floor(fx), u = ease(fx - i), i1 = (i + 1) % nx;
        const p = a[i] + (a[i1] - a[i]) * u, q = b[i] + (b[i1] - b[i]) * u;
        out[y * SIZE + x] += (p + (q - p) * v) * amp;
      }
    }
  }

  function build(seed) {
    const raw = new Float32Array(SIZE * SIZE), broad = new Float32Array(SIZE * SIZE);
    layer(broad, 256, seed + 1, 1, 2);
    layer(broad, 128, seed + 2, 0.62, 2);
    layer(broad, 64, seed + 3, 0.34, 2);
    // Bend it, or the grid it was made on shows through as straight shores.
    const bx = new Float32Array(SIZE * SIZE), by = new Float32Array(SIZE * SIZE);
    layer(bx, 64, seed + 6, 62, 1);
    layer(by, 64, seed + 7, 34, 1);
    for (let y = 0, i = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++, i++) raw[i] = broad[(((y + by[i]) & MASK) << 10) | ((x + bx[i]) & MASK)];
    layer(raw, 32, seed + 4, 0.15, 2);
    layer(raw, 8, seed + 5, 0.035, 2);

    // Equalise, so that height is a rank rather than an arbitrary number.
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < raw.length; i++) { if (raw[i] < lo) lo = raw[i]; if (raw[i] > hi) hi = raw[i]; }
    const N = 4096, bins = new Uint32Array(N), k = (N - 1) / (hi - lo);
    for (let i = 0; i < raw.length; i++) bins[((raw[i] - lo) * k) | 0]++;
    const rank = new Uint8Array(N);
    let sum = 0;
    for (let i = 0; i < N; i++) { sum += bins[i]; rank[i] = Math.min(255, (sum / raw.length) * 256); }
    const height = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) height[i] = rank[((raw[i] - lo) * k) | 0];
    return height;
  }

  const terrain = {
    SIZE,
    MASK,
    layer,
    height: null,
    init(seed) {
      terrain.height = build(seed || 11);
    },
    // How deep the water is at a point, in 0..1; zero or less is dry ground.
    depth(x, y, level) {
      return level - terrain.height[((y & MASK) << 10) | (x & MASK)] / 255;
    },
  };

  GT.terrain = terrain;
})(window.GT = window.GT || {});
