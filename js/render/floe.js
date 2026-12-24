// The frozen sea of the Winter Hulks: snow and pale ice where it bears, dark glass where it is
// thin, and black water where it has gone. Painted plate by plate from the very maps the rules
// use, so that whatever looks as if it would hold does hold, and nothing else.
(function (GT) {
  'use strict';

  const SIZE = 1024, MASK = SIZE - 1;
  const { makeRng, hash, clamp, TAU } = GT.util;
  const { BAYER, add } = GT.paint;
  const { rgb, pack, mix, ripples, rows } = GT.easel;
  const { ice } = GT, FINE = ice.FINE, PLATES = ice.PLATES;

  // ------------------------------------------------------------- materials

  // What there is on the ice, and its colour where the ice is thick, and where it is thin.
  const STUFF = [
    /* 0 snow  */ ['#677b8c', '#0f1f2a'], ['#778b99', '#12242f'], ['#8699a4', '#152a35'], ['#97a9b0', '#19313d'], ['#b1c1c3', '#1f3a46'],
    /* 5 ice   */ ['#4a6878', '#0a1822'], ['#587988', '#0d1e29'], ['#698a96', '#112630'], ['#7f9ea6', '#17303b'],
    /* 9 worn  */ ['#93b2b6', '#244550'],
    /* 10 air  */ ['#8ba4ad', '#4f8088'], ['#6d8a97', '#2a5059'],
    /* 12 rim  */ ['#5b7080', '#03080d'], ['#a3b6bb', '#38636f'], ['#70858f', '#0a1720'],
    /* 15 hair */ ['#5d7a88', '#1e3b47'],
    /* 16 soot */ ['#33434f', '#08131b'],
    /* 17 deck */ ['#5b4a43', '#131316'], ['#6b574b', '#181617'], ['#7c6554', '#1e1a1a'], ['#8f7861', '#28211f'],
    /* 21 seam */ ['#43373a', '#0a0c10'], /* rail  */ ['#352b30', '#07080c'], ['#a18869', '#3a2e29'],
  ];
  const SNOW = 0, BARE = 5, WORN = 9, AIR = 10, RIM = 12, SOOT = 16, DECK = 17, SEAM = 21, RAIL = 22;

  // Colours by look << 5 | stuff. A look is how dark the ice is, 0 to DARK, and after that the same again in three shades of alarm.
  const DARK = 13, LOOKS = DARK + 1;
  const table = new Uint32Array(LOOKS * 4 * 32), alarm = ['#7a2f3c', '#b8434a', '#f08068'].map(rgb);
  for (let k = 0; k < LOOKS; k++) STUFF.forEach(([thick, thin], i) => {
    const t = Math.min(1, k / 11), c = mix(mix(rgb(thick), rgb(thin), t), rgb('#04090e'), k > 11 ? (k - 11) * 0.17 : 0);
    table[(k << 5) | i] = pack(c);
    alarm.forEach((a, j) => { table[((LOOKS * (j + 1) + k) << 5) | i] = pack(mix(c, a, [0.34, 0.5, 0.66][j] * (0.72 + 0.28 * (1 - t)))); });
  });
  const GLASS = 9; // looks from here on are clear enough to see cracks in, and the sky

  const C = (h) => pack(rgb(h));
  const CRACK = [C('#4f7e89'), C('#8fb9bf'), C('#e2f2ef')], CLEFT = C('#02060a'), HOT = [C('#a33a40'), C('#f08068'), C('#ffd0a8')];
  const FROST = [C('#5d8c94'), C('#a6c9cb')], LIP = [C('#dbe8e6'), C('#5b8f99')];
  const SHEEN = [C('#12363a'), C('#1a4f4b'), C('#27315a')]; // the sky in the ice
  const WALL = [C('#a8c6c9'), C('#5f939f'), C('#386675'), C('#1f4351'), C('#122b38')]; // the cut edge of a hole, from the top down
  // Open water: itself, a glint, a spark; then the sky in it
  const SEA = [C('#050c14'), C('#0c2230'), C('#2f6a76')], SKY = [C('#08262a'), C('#114642'), C('#46b796')], FOAM = [C('#6fa0a6'), C('#cfe4e0')];
  const GLEAM = [C('#1c7f74'), C('#3fc7a8'), C('#d8fff0')], SHINE = [C('#4a8478'), C('#93cdbb'), C('#ffffff')];

  // Stains: a colour, and how much of it there is at each strength. traces.js decides where they lie.
  const STAINS = [
    /* scorch */ ['#0b0c12', 0.86], /* wet    */ ['#1b3442', 0.6], /* ink    */ ['#150e29', 0.92], /* ash    */ ['#4d4f55', 0.7],
    /* gouge  */ ['#22384a', 0.78], /* lip    */ ['#dfeae8', 0.6], /* slime  */ ['#2c4a3c', 0.8], /* salt   */ ['#d3f2e6', 0.66],
  ].map(([hex, most]) => [C(hex), most]);
  const many = Uint16Array.from({ length: 256 }, (_, m) => { const s = m & 31; return s ? 256 * STAINS[m >> 5][1] * (s > 18 ? 1 : s > 7 ? 0.72 : 0.38) : 0; });
  function stained(p, m) { // p, with so many parts in 256 of the stain over it
    const q = STAINS[m >> 5][0], k = many[m], n = 256 - k;
    return (0xff000000 | (((p & 0xff00ff) * n + (q & 0xff00ff) * k) >>> 8 & 0xff00ff) | ((((p >>> 8) & 0xff) * n + ((q >>> 8) & 0xff) * k) & 0xff00)) >>> 0;
  }

  // ------------------------------------------------------------- maps

  let tile = null, crack = null, ripple = null, bits = null, veil = null;
  let up = null; // how many rows of its own plate each pixel has above it, up to 7
  const at = (x, y) => ((y & MASK) << 10) | (x & MASK);

  // Soft values from 0 to 255 in a square of side n that repeats, from cells w wide and h high.
  function soft(n, w, h, seed) {
    const out = new Float32Array(n * n), nx = n / w, ny = n / h, ease = (t) => t * t * (3 - 2 * t);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const i = Math.floor(x / w), j = Math.floor(y / h), u = ease(x / w - i), v = ease(y / h - j), i1 = (i + 1) % nx, j1 = (j + 1) % ny;
      const a = hash(i, j, seed), b = hash(i1, j, seed), c = hash(i, j1, seed), d = hash(i1, j1, seed);
      out[y * n + x] = 255 * (a + (b - a) * u + (c + (d - c) * u - a - (b - a) * u) * v);
    }
    return out;
  }

  function build(seed) {
    const n = SIZE * SIZE, { layer } = GT.terrain, { plate } = ice, rng = makeRng(seed + 60);
    const high = new Float32Array(n), cover = new Float32Array(n);
    layer(high, 64, seed + 61, 0.6, 2); layer(high, 16, seed + 62, 0.3, 2); layer(high, 8, seed + 63, 0.13, 2);
    layer(cover, 128, seed + 64, 0.45, 2); layer(cover, 32, seed + 65, 0.4, 2); layer(cover, 8, seed + 66, 0.15, 2);
    tile = new Uint8Array(n); crack = new Uint8Array(n); up = new Uint8Array(n);
    for (let y = -8; y < SIZE; y++) for (let x = 0, i = at(0, y), j = at(0, y - 1); x < SIZE; x++, i++, j++) up[i] = plate[i] === plate[j] ? Math.min(7, up[j] + 1) : 0;

    // Snow lies in low drifts with the light on their upper left; between them the wind has swept the ice bare.
    const covered = Uint8Array.from(cover, (v) => (v > 0.43 ? 1 : 0));
    for (let y = 0, i = 0; y < SIZE; y++) {
      const y1 = ((y - 1) & MASK) << 10, y2 = ((y - 2) & MASK) << 10, z1 = ((y + 1) & MASK) << 10, z2 = ((y + 2) & MASK) << 10;
      for (let x = 0; x < SIZE; x++, i++) {
        const lean = high[i] - high[y2 | ((x - 2) & MASK)], shaded = covered[y1 | ((x - 1) & MASK)];
        if (covered[i]) {
          let s = lean > 0.036 ? 4 : lean > 0.01 ? 3 : lean > -0.022 ? 2 : lean > -0.05 ? 1 : 0;
          if (!covered[z1 | ((x + 1) & MASK)] || !covered[z2 | x]) s = 0; else if (!shaded) s = 4;
          tile[i] = SNOW + s;
        } else tile[i] = shaded || covered[y2 | x] ? BARE : BARE + (cover[i] < 0.31 ? 1 : 2) + (lean > 0.03 ? 1 : 0);
      }
    }
    // Scratches, all the one way
    for (let k = 0; k < 5200; k++) {
      const x = rng.int(0, MASK), y = rng.int(0, MASK), long = rng.int(4, 17), fall = rng.range(-0.12, 0.3);
      for (let j = 0; j < long; j++) { const i = at(x + j, y + Math.round(j * fall)); if (tile[i] >= BARE && tile[i] < WORN) tile[i] = WORN; }
    }
    // Air that was on its way up when the sea froze, in strings and clusters
    for (let k = 0; k < 1500; k++) {
      let x = rng.int(0, MASK), y = rng.int(0, MASK);
      for (let j = rng.int(2, 7); j > 0; j--) {
        const r = rng.int(0, 2);
        for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (u * u + v * v <= r * r + 0.5) tile[at(x + u, y + v)] = AIR + (r && u + v > 0 ? 1 : 0);
        x += rng.int(-6, 7); y += rng.int(-5, 6);
      }
    }
    for (let k = 0; k < 900; k++) tile[at(rng.int(0, MASK), rng.int(0, MASK))] = SOOT;
    beset(rng);
    for (const s of ships) deck(s, cover);
    // Where one plate ends and the next begins
    for (let y = 0, i = 0; y < SIZE; y++) {
      const y1 = ((y - 1) & MASK) << 10, z1 = ((y + 1) & MASK) << 10, z2 = ((y + 2) & MASK) << 10;
      for (let x = 0; x < SIZE; x++, i++) {
        const p = plate[i];
        if ((covered[i] || tile[i] >= DECK) && ice.thick[p] > 0.7) continue; // the snow has closed over it, or there is a ship across it
        if (plate[y << 10 | ((x + 1) & MASK)] !== p || plate[z1 | x] !== p) tile[i] = RIM;
        else if (plate[y << 10 | ((x - 1) & MASK)] !== p || plate[y1 | x] !== p) tile[i] = RIM + 1;
        else if (plate[y << 10 | ((x + 2) & MASK)] !== p || plate[z2 | x] !== p) tile[i] = RIM + 2;
      }
    }

    for (let p = 0; p < PLATES; p++) shatter(p, rng);
    ripple = ripples(seed);
    pieces(seed);
    const a = soft(256, 16, 64, seed + 71), b = soft(256, 8, 32, seed + 72);
    veil = Uint8Array.from(a, (v, i) => v * 0.68 + b[i] * 0.32);
    run = null;
  }

  // Where the ships were when the sea closed: on the thickest ice there is, and none too near another.
  // Wherever it might still give way, it has long since had whatever lay on it.
  const BEARS = 0.7; // thicker than the swell is ever high
  let ships = [], fittings = [];
  const LONG = 98, WIDE = 25, LEAN = 0.84; // half as long, half as wide, and how much shorter things look away from us
  const width = (u) => (u > 0.3 ? WIDE * (1 - ((u - 0.3) / 0.7) ** 1.9) : u < -0.84 ? WIDE * (1 - ((-0.84 - u) / 0.16) ** 2 * 0.34) : WIDE);
  const spot = (s, u, v) => [s.x + Math.cos(s.a) * u * LONG - Math.sin(s.a) * v, s.y + (Math.sin(s.a) * u * LONG + Math.cos(s.a) * v) * LEAN];
  function beset(rng) {
    ships = []; fittings = [];
    const tries = [];
    for (let i = 0; i < 700; i++) {
      const s = { x: rng.int(0, MASK), y: rng.int(0, MASK), a: rng.range(0, TAU), bears: 0 };
      for (let u = -1; u <= 1.01; u += 0.2) for (const v of [-0.7, 0, 0.7]) s.bears += Math.min(0.8, ice.thick[ice.at(...spot(s, u, v * width(u)).map(Math.round))]);
      tries.push(s);
    }
    tries.sort((a, b) => b.bears - a.bears);
    for (const s of tries) if (ships.length < 6 && ships.every((o) => Math.hypot(ice.unwrap(s.x, o.x) - o.x, ice.unwrap(s.y, o.y) - o.y) > 250)) ships.push(s);
    ships.forEach((s, n) => {
      const fit = (name, u, v, seed) => { const [x, y] = spot(s, u, v); if (ice.thick[ice.at(Math.round(x), Math.round(y))] > BEARS) fittings.push({ name, x: Math.round(x) & MASK, y: Math.round(y) & MASK, s: seed }); };
      ['prop.mast0', 'prop.mast2', 'prop.mast1'].forEach((name, i) => fit(name, [0.46, -0.06, -0.58][(i + n) % 3], 0, (n * 0.37 + i * 0.31) % 1));
      fit('prop.capstan', 0.7, 0, 0.3); fit('prop.lantern', -0.9, n & 1 ? 9 : -9, 0.2); fit(n & 1 ? 'prop.crates0' : 'prop.crates1', -0.3, n & 1 ? -12 : 13, 0.4);
      // The ice has never stopped pushing
      for (let i = 0; i < 5; i++) { const u = -0.8 + i * 0.42 + rng.range(-0.08, 0.08), side = rng.chance(0.5) ? 1 : -1; fit(`prop.ridge${rng.int(0, 2)}`, u, side * (width(u) + 9), rng()); }
    });
  }
  // Her deck, plank by plank.
  function deck(s, cover) {
    const c = Math.cos(s.a), n = Math.sin(s.a), far = LONG + 4, { plate, thick } = ice, holds = (x, y) => thick[plate[at(x, y)]] > BEARS;
    for (let dy = -far; dy <= far; dy++) for (let dx = -far; dx <= far; dx++) {
      const l = dy / LEAN, u = (dx * c + l * n) / LONG, v = -dx * n + l * c;
      if (u < -1 || u >= 1) continue;
      const d = width(u) - Math.abs(v), i = at(s.x + dx, s.y + dy);
      if (d < 0 || !holds(s.x + dx, s.y + dy)) continue;
      const lit = (v > 0 ? -n : n) * -0.6 + (v > 0 ? c : -c) * -0.8, drifted = cover[i] > 0.56 + hash(dx, dy, 5) * 0.03; // which rail looks towards the light; and where the snow has come aboard
      if (d < 1.3 || u < -0.985) { tile[i] = RAIL; continue; }
      if (d < 3) { tile[i] = cover[i] > 0.4 ? SNOW + (lit > 0 ? 4 : 3) : RAIL + 1; continue; }
      if (drifted) continue;
      if (!holds(s.x + dx + 1, s.y + dy + 1) || !holds(s.x + dx, s.y + dy + 2) || !holds(s.x + dx - 2, s.y + dy)) { tile[i] = hash(dx, dy, 9) > 0.4 ? RAIL : DECK + 3; continue; } // splintered
      const plank = Math.floor((v + 60) / 4), along = Math.floor(u * 6 + hash(plank, 1, 6) * 3), hatch = u > -0.36 && u < -0.14 ? 9 : u > 0.12 && u < 0.24 ? 7 : 0, h = hatch - Math.abs(v);
      if (h > 0) { tile[i] = h < 1.4 ? RAIL + 1 : ((dx + dy * 2) % 4 + 4) % 4 < 1 || ((dx * 2 - dy) % 4 + 4) % 4 < 1 ? DECK + 1 : RAIL; continue; } // gratings
      if (d < 5.4 && lit > 0) { tile[i] = SEAM; continue; } // the shadow of the rail
      const seam = Math.floor((v + 60) / 4) !== Math.floor((v + 61) / 4) || Math.floor(u * 6 + hash(plank, 1, 6) * 3) !== Math.floor((u + 1 / LONG) * 6 + hash(plank, 1, 6) * 3);
      tile[i] = seam ? SEAM : DECK + Math.min(3, Math.floor(hash(plank, along, 7) * 2.6 + hash(dx, dy, 8) * 0.9));
    }
  }

  // How a plate will crack: rays out of its middle, with branches, and at the last rings that join them.
  // Each pixel of it is marked with the stage at which it shows, 1 to 8.
  function shatter(p, rng) {
    const { plate, x: X, y: Y, span } = ice, reach = span[p] * 1.7, n = 4 + Math.round(span[p] / 5) + rng.int(0, 1), a0 = rng.range(0, TAU);
    const mark = (x, y, stage) => {
      const i = at(Math.floor(x), Math.floor(y));
      if (plate[i] !== p) return false;
      if (crack[i] === 0 || crack[i] > stage) crack[i] = stage;
      return true;
    };
    const stage = (d) => 1 + Math.min(7, Math.floor((d / reach) * 7));
    const ends = [];
    const ray = (x, y, a, far, d, late) => {
      const ring = [];
      for (; d < far; d++) {
        a += rng.range(-0.26, 0.26);
        x += Math.cos(a); y += Math.sin(a) * 0.86;
        if (!mark(x, y, Math.min(8, stage(d) + late))) break;
        if (Math.abs(d - Math.round(span[p] * 0.5)) < 1) ring[0] = [x, y];
        if (Math.abs(d - Math.round(span[p] * 0.95)) < 1) ring[1] = [x, y];
        if (!late && d > 4 && rng.chance(0.075)) ray(x, y, a + (rng.chance(0.5) ? 1 : -1) * rng.range(0.5, 0.95), d + span[p] * rng.range(0.3, 0.8), d, 1);
      }
      if (!late) ends.push(ring);
    };
    mark(X[p], Y[p], 1);
    for (let i = 0; i < n; i++) ray(X[p], Y[p], a0 + ((i + rng.range(-0.3, 0.3)) / n) * TAU, reach * 1.3, 1, 0);
    for (let i = 0; i < ends.length; i++) for (const [ring, late] of [[0, 6], [1, 8]]) {
      const a = ends[i][ring], b = ends[(i + 1) % ends.length][ring];
      if (!a || !b || rng.chance(0.25)) continue;
      const m = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1])), bow = rng.range(0.4, 2.6);
      for (let k = 0; k <= m; k++) { const t = k / m, o = Math.sin(t * Math.PI) * bow, dx = (b[1] - a[1]) / (m || 1), dy = (a[0] - b[0]) / (m || 1); mark(a[0] + (b[0] - a[0]) * t + dx * o, a[1] + (b[1] - a[1]) * t + dy * o, late); }
    }
  }

  // The bits it falls into, 128 across, each with a number of its own that says when it goes under. 0 lies between them.
  function pieces(seed) {
    const N = 128, G = 14, cell = N / G;
    bits = new Uint8Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      let d1 = Infinity, d2 = Infinity, id = 0;
      const i = Math.floor(x / cell), j = Math.floor(y / cell);
      for (let v = j - 1; v <= j + 1; v++) for (let u = i - 1; u <= i + 1; u++) {
        const p = (u + G) % G, q = (v + G) % G, d = Math.hypot((u + 0.15 + hash(p, q, seed + 81) * 0.7) * cell - x, ((v + 0.15 + hash(p, q, seed + 82) * 0.7) * cell - y) * 1.2);
        if (d < d1) { d2 = d1; d1 = d; id = 24 + hash(p, q, seed + 83) * 231; } else if (d < d2) d2 = d;
      }
      bits[y * N + x] = d2 - d1 < 1.1 ? 0 : id;
    }
  }

  // ------------------------------------------------------------- how each plate looks just now

  const look = new Int32Array(PLATES); // where its colours begin, or -1 if it is open
  const was = new Int32Array(PLATES); // the same, from before it broke
  const shade = new Float32Array(PLATES); // 0 pale to 1 dark; it takes a moment to change
  const stages = new Uint8Array(PLATES), rim = new Int32Array(PLATES), age = new Int32Array(PLATES), red = new Uint8Array(PLATES);
  let run = null, last = 0, watched = -1;

  function ready(r, time) {
    const { open, long, warm, strain } = r.land, { thick, span } = ice, { level } = r.tide;
    const fresh = run !== r || time < last || time - last > 1, most = fresh ? 1 : (time - last) * 0.9;
    run = r; last = time;
    watched = r.keeper ? ice.at(r.keeper.x, r.keeper.y) : -1;
    for (let p = 0; p < PLATES; p++) {
      if (open[p] > 0) {
        look[p] = -1; shade[p] = 1;
        age[p] = Math.min(256, ((long[p] - open[p]) * 300) | 0);
        rim[p] = open[p] < ice.FREEZE ? (1 - open[p] / ice.FREEZE) * span[p] * FINE : 0;
        continue;
      }
      const slack = level + warm[p] - thick[p], to = clamp((slack + 0.052) / 0.06, 0, 1);
      shade[p] += clamp(to - shade[p], -most, most);
      const k = Math.round(shade[p] * 11) + (slack > 0.3 ? 2 : slack > 0.14 ? 1 : 0);
      was[p] = look[p] = (k + LOOKS * red[p]) << 5;
      stages[p] = strain[p] > 0.02 ? 1 + Math.min(7, Math.floor(strain[p] * 7.6)) : 0;
    }
    red.fill(0);
  }
  // Ice that something is about to come up through, or a crack about to open: it is reddened in the next picture. k: 0 far off, 1 any moment.
  function warn(plates, k) { const to = k > 0.75 ? 3 : k > 0.35 ? 2 : 1; for (const p of plates) if (red[p] < to) red[p] = to; }

  // ------------------------------------------------------------- the picture

  const now = { out: null, W: 0, camX: 0, camY: 0, t1: 0, t2: 0, tv: 0, v1: 0, v2: 0, beat: 0, lit: false, shine: 0, sea: null, marks: null, still: null };

  function line(y, waves, before) {
    const { out, W, camX, camY, t1, t2, tv, v1, v2, lit, shine, sea, marks, still, beat } = now, { plate, edge, thick } = ice, tiles = tile, cracks = crack, glints = ripple, ups = up, glow = sea && sea.pixels;
    const wy = camY + y, row = (wy & MASK) << 10, by = (wy & 3) << 2, ra = ((wy + tv) & 255) << 8, rb = ((wy - tv + 91) & 255) << 8, va = ((wy + v1) & 255) << 8, vb = ((wy * 2 - v1) & 255) << 8, bit = (wy & 127) << 7, stirred = waves !== still || before !== still;
    let from = W, to = -1;
    for (let x = 0, o = y * W; x < W; x++, o++) {
      const wx = camX + x, i = row | (wx & MASK), p = plate[i], k = look[p], d = ups[i];

      if (k >= 0) { // it holds
        const stuff = tiles[i], dark = (k >> 5) % LOOKS >= GLASS;
        let c = table[k | stuff];
        if (dark) {
          const s = cracks[i], most = stages[p];
          if (s !== 0 && s <= most) c = p === watched && most > 4 ? HOT[s === most ? 2 : beat] : CRACK[s === most ? 2 : most > 5 ? 1 : s + 2 < most ? 1 : 0];
          else if (most > 4 && cracks[row | ((wx - 1) & MASK)] > 0 && cracks[row | ((wx - 1) & MASK)] <= most) c = CLEFT; // and the dark of it, to the right
          else if (stuff < WORN) { // the sky in it
            const a = veil[va | ((wx + v2) & 255)] + veil[vb | ((wx * 2 - v2) & 255)] + BAYER[by | (wx & 3)] * 3;
            if (a > 356) c = SHEEN[a > 404 ? 1 : 0]; else if (a < 130) c = SHEEN[2];
          }
        }
        const m = marks[i];
        if (m !== 0) c = stained(c, m);
        if (d === 0) { // the near edge of a hole
          const q = plate[((wy - 1) & MASK) << 10 | (wx & MASK)];
          if (look[q] < 0 && rim[q] === 0) c = LIP[dark ? 1 : 0];
        }
        out[o] = c;
        continue;
      }

      const e = edge[i];
      if (e < rim[p]) { // freezing over, from the rim
        out[o] = e > rim[p] - 11 ? FROST[(tiles[i] ^ wx ^ wy) & 1] : table[(DARK << 5) | tiles[i]];
        continue;
      }
      const c = bits[bit | (wx & 127)];
      if (age[p] < 256 && c > age[p]) { // still going under, bit by bit
        let q = table[was[p] % (LOOKS << 5) | tiles[i]];
        const gone = age[p] / c;
        if (gone > 0.3) q = q - ((q >>> 2) & 0x3f3f3f) - ((q >>> 3) & 0x1f1f1f);
        if (gone > 0.62) q = q - ((q >>> 2) & 0x3f3f3f) - ((q >>> 3) & 0x1f1f1f);
        out[o] = q;
        continue;
      }
      if (d < 5 && rim[p] === 0) { // under the far edge: the ice has been cut through, and one can see how thick it is
        const q = plate[((wy - d - 1) & MASK) << 10 | (wx & MASK)], tall = look[q] < 0 ? 0 : thick[q] > 0.62 ? 5 : thick[q] > 0.36 ? 4 : 3;
        if (d < tall) { out[o] = WALL[d]; continue; }
      }
      if (c > 251) { out[o] = table[(4 << 5) | tiles[i]]; continue; } // a bit here and there stays afloat

      let r = glints[ra | ((wx + t1) & 255)] + glints[rb | ((wx - t2) & 255)];
      if (stirred) {
        const lift = waves[x], steep = lit && x > 1 ? Math.abs(lift - waves[x - 2]) + Math.abs(lift - before[x]) * 1.5 : 0;
        if (steep > 2) {
          const g = steep * (1 + (r - 240) * 0.012) + BAYER[by | (wx & 3)] - shine;
          if (g > 0) { const j = g > 104 ? 2 : g > 30 ? 1 : 0; out[o] = GLEAM[j]; if (glow) { glow[o] = SHINE[j]; if (from > x) from = x; to = x; } continue; }
        }
        r += lift <= 110 ? lift : lift < 200 ? 220 - lift : 20;
        if (lift > 60 && r > 330) { out[o] = FOAM[r > 390 ? 1 : 0]; continue; }
      }
      const a = veil[va | ((wx + v2 + (r >> 4)) & 255)] + BAYER[by | (wx & 3)] * 2;
      if (a > 178) out[o] = SKY[r > 352 ? 2 : r > 300 ? 1 : 0]; else out[o] = SEA[r > 372 ? 2 : r > 318 ? 1 : 0];
    }
    if (to >= 0) sea.touch(from, y, to, y);
  }

  function paint(out, W, H, camX, camY, r, time, traces, gleam, sea, spare) {
    const { still, marks } = traces;
    ready(r, time);
    Object.assign(now, {
      out, W, camX, camY, t1: (time * 5) | 0, t2: (time * 3) | 0, tv: (time * 1.2) | 0, v1: (time * 2.4) | 0, v2: (time * 7) | 0, beat: ((time * 9) | 0) & 1,
      lit: gleam > 0.05, shine: 84 - gleam * 60, sea: spare ? null : sea, marks, still,
    });
    rows(out, W, H, camX, camY, time, traces, now.lit, spare, line);
  }

  const under = (r) => { const { land } = r, { plate, edge, span } = ice; return (i) => { const t = land.open[plate[i]]; return t > 0 && !(t < ice.FREEZE && edge[i] < (1 - t / ice.FREEZE) * span[plate[i]] * FINE); }; };
  const mirror = (r) => { const { land } = r, wetAt = under(r), { plate } = ice; return (i) => (wetAt(i) ? 1 : land.slack(plate[i]) > 0 ? 0.55 : 0); };

  // fittings: what stands on the ships and about them, as { name, x, y, s }. aboard: whether a spot is on one of their decks.
  GT.grounds.ice = { build, paint, under, mirror, warn, aboard: (x, y) => tile[at(x, y)] >= DECK, get fittings() { return fittings; }, get ripple() { return ripple; } };
})(window.GT = window.GT || {});
