// The lie of the land: one tiling height map, shared by the rules and the renderer.
//
// Heights are spread evenly over 0..255, so a tide level of 0.4 floods exactly
// 40% of the shore wherever you stand.
(function (GT) {
  'use strict';

  const SIZE = 1024, MASK = SIZE - 1;
  const { hash } = GT.util;

  // Tiling value noise, added to what is in `out` already: cells `cell` wide, and so many times less high.
  function layer(out, cell, seed, amp, stretch) {
    const nx = SIZE / cell, cy = cell / stretch, ny = SIZE / cy, ease = (t) => t * t * (3 - 2 * t);
    const rows = Array.from({ length: ny }, (_, j) => Float32Array.from({ length: nx }, (__, i) => hash(i, j, seed)));
    const across = Float64Array.from({ length: cell }, (_, k) => ease(k / cell));
    for (let y = 0, o = 0; y < SIZE; y++) {
      const j = Math.floor(y / cy), v = ease(y / cy - j), a = rows[j], b = rows[(j + 1) % ny];
      for (let i = 0; i < nx; i++) {
        const i1 = (i + 1) % nx, a0 = a[i], da = a[i1] - a0, b0 = b[i], db = b[i1] - b0;
        for (let k = 0; k < cell; k++, o++) { const u = across[k], p = a0 + da * u; out[o] += (p + (b0 + db * u - p) * v) * amp; }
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

  // The rule of each place, made afresh for every night. What a run asks of it:
  //
  //   depth(x, y)       how deep the water is there, from 0 to 1; zero or less is firm ground
  //   step(dt)          whatever goes on by itself
  //   blow(x, y, r, k)  a blow that knocks bodies back with a force of k has struck the ground
  //   peril()           how near the ground under the keeper is to giving way, from 0 to 1
  //   lesson()          which of the place's lessons there is a use for now, if any
  //   firm(def, x, y)   where to put somebody instead who cannot arrive there, or nothing if they can
  //   smash(x, y, r)    something breaks through it from below
  //   trample(x, y)     something heavy goes over it at a run
  //   heat(x, y, r, by) something burns on it
  //   sung(x, y, r, s)  a sound that breaks ice has spread from r to s
  //   steer(e, vx, vy, dt)   may change the way somebody is about to walk
  //   morning(dt)       if it has any: what still goes on in the last moments of a night that has been won
  GT.lands = {
    // The parish: a sea that climbs and falls, and quickens whoever stands in it.
    shore: (run) => ({ step() {}, blow() {}, smash() {}, trample() {}, heat() {}, sung() {}, steer() {}, peril: () => 0, lesson: () => null, firm: () => null, depth: (x, y) => terrain.depth(x, y, run.tide.level) }),
  };
})(window.GT = window.GT || {});
