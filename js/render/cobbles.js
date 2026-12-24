// The front of the Unlit Mile: a road of setts with tram rails in it, pavements of flagstone, a
// promenade of boards between two bands of tiles, and the sand and weed that the sea has left on all
// of them. The dark comes up out of the drains as black water. It is painted from the same heights
// the rules use, so that it lies exactly where one wades. Every lamp stands in a ring of tiles, and
// whoever is inside that ring is near enough to light it.
//
// Like the other lands it covers 1024 by 1024 pixels and then repeats, and the front twice within that.
(function (GT) {
  'use strict';

  const SIZE = 1024, MASK = SIZE - 1, HALF = 512, ALL = SIZE * SIZE - 1;
  const { makeRng, hash } = GT.util;
  const { BAYER } = GT.paint;
  const { rgb, pack, mix, ripples, rows } = GT.easel;
  const { street } = GT, ROAD = street.ROAD;

  // ------------------------------------------------------------- materials

  const COLOURS = [
    /* 0 setts  */ '#25242d', '#302e39', '#3c3a45', '#494650', '#57535b', '#6f696d',
    /* 6 gaps   */ '#15141a', '#1d1b23',
    /* 8 rail   */ '#0d0c11', '#737c84', '#b6bfc0',
    /* 11 kerb  */ '#1c1a22', '#37343f', '#67626a', '#8c8685', '#aaa49b',
    /* 16 flags */ '#39353e', '#454049', '#534d53', '#615b5d', '#746d6a',
    /* 21 joint */ '#242129', '#877f78',
    /* 23 board */ '#2b1f20', '#3a2b28', '#4a3831', '#5a4639', '#6d5545',
    /* 28 seam  */ '#130e12', '#846a52', '#9a9482',
    /* 31 tiles */ '#a59b85', '#57404f', '#2d5c5b', '#8a4541', '#a3823f',
    /* 36 sand  */ '#463d3b', '#574c45', '#6a5d50', '#82735f',
    /* 40 weed  */ '#14231f', '#20402f', '#3a6140',
    /* 43 bits  */ '#cfc6a6', '#a5534c', '#5b6a6c', '#c2953e',
    /* 47 iron  */ '#07070a', '#3b3e47', '#565b63',
  ];
  const SETT = 0, GAP = 6, RAIL = 8, KERB = 11, FLAG = 16, JOINT = 21, EDGE = 22, BOARD = 23, SEAM = 28, GRAIN = 29, NAIL = 30, CREAM = 31, PLUM = 32, SEA = 33, CORAL = 34, GOLD = 35, SAND = 36, WEED = 40, BITS = 43, IRON = 47;

  const dry = new Uint32Array(64), wet = new Uint32Array(64), shallow = new Uint32Array(64), deep = new Uint32Array(64), black = rgb('#07070d');
  COLOURS.map(rgb).forEach((c, i) => {
    dry[i] = pack(c);
    wet[i] = pack(mix(c, black, 0.36));
    shallow[i] = pack(mix(mix(c, black, 0.42), rgb('#211d2e'), 0.5));
    deep[i] = pack(mix(mix(c, black, 0.5), rgb('#13121d'), 0.74));
  });
  // Stains, each in three strengths. traces.js decides where they lie and for how long.
  const STAINS = [
    /* scorch */ ['#08080c', 0.92, 0.72, 0.38], /* wet    */ ['#0a0c14', 0.54, 0.44, 0.28], /* ink    */ ['#150e29', 0.92, 0.74, 0.42], /* ash    */ ['#8a8577', 0.56, 0.38, 0.2],
    /* gouge  */ ['#0c0a10', 0.84, 0.64, 0.36], /* lip    */ ['#9a9189', 0.5, 0.32, 0.16], /* slime  */ ['#2c4a3c', 0.8, 0.6, 0.34], /* salt   */ ['#b8b0c4', 0.56, 0.36, 0.18],
  ];
  const stained = new Uint32Array(256 * 64);
  STAINS.forEach(([hex, ...depth], kind) => { for (let s = 1; s < 32; s++) COLOURS.forEach((c, i) => { stained[(((kind << 5) | s) << 6) | i] = pack(mix(rgb(c), rgb(hex), depth[s > 18 ? 0 : s > 7 ? 1 : 2])); }); });

  const C = (h) => pack(rgb(h));
  // Black water: its skin where it meets the stones, then itself, a glint and a spark. What shines in it is the fog, not a moon.
  const SKIN = [C('#8f8798'), C('#4f4a5a')], MID = [C('#100f18'), C('#292331'), C('#836750')], LOW = [C('#0a0a12'), C('#1c1925'), C('#5f4a40')];
  // In the last of the dark there is light of its own in it, wherever it is stirred: that of all the lamps that went under
  const GLEAM = [C('#8a5420'), C('#e6a934'), C('#fff3bd')], SHINE = [C('#7d5c34'), C('#d2a562'), C('#ffffff')];

  // ------------------------------------------------------------- the map

  let tile = null, ripple = null;
  const at = (x, y) => ((y & MASK) << 10) | (x & MASK);

  // From the kerb down: where one kind of ground gives way to the next, in each half of the map
  const NEAR = ROAD[1], TILES = [288, 402], BOARDS = [296, 402]; // the bands of tiles are 8 wide
  const PATTERN = ['CCCCCCCCCCCC', 'PPPPPPPPPPPP', 'PPPCCCPPPPPP', 'PPCPPPCPPPPP', 'PCPPCPCPPPPC', 'CPPPCCPPPPCP', 'PPPPPPPPPPPP', 'CCCCCCCCCCCC'], TILE = { C: CREAM, P: PLUM, S: SEA, R: CORAL, G: GOLD };

  const pick = (list, h) => list[(h * list.length) | 0];

  function build(seed) {
    const n = SIZE * SIZE, { layer } = GT.terrain, rng = makeRng(seed + 40), { height } = street;
    const broad = new Float32Array(n), fine = new Float32Array(n), warp = new Float32Array(n);
    layer(broad, 128, seed + 41, 0.6, 2); layer(broad, 32, seed + 42, 0.4, 2);
    layer(fine, 4, seed + 43, 0.55, 1); layer(fine, 8, seed + 44, 0.45, 2);
    layer(warp, 64, seed + 45, 1, 2);
    tile = new Uint8Array(n);

    for (let half = 0; half < 2; half++) {
      setts(half, broad, fine);
      flags(half, NEAR + 5, TILES[0], broad, fine); flags(half, TILES[1] + 8, HALF + ROAD[0] - 4, broad, fine);
      kerbs(half);
      boards(half, fine);
      for (const top of TILES) for (let j = 0; j < 8; j++) for (let x = 0; x < SIZE; x++) if (hash(x >> 1, j, 7 + half) > 0.03) tile[at(x, half * HALF + top + j)] = TILE[PATTERN[j][(x >> 0) % 12]];
      // Medallions let into the pavement, and iron in it
      for (let k = 0; k < 3; k++) star(rng.int(0, MASK), half * HALF + (k ? 232 : 456), 34 + k * 4);
      for (let k = 0; k < 6; k++) lid(rng.int(0, MASK), half * HALF + pick([NEAR + 13, 268, 424, 500], rng()));
      for (let k = 0; k < 7; k++) drain(rng.int(0, MASK), half * HALF + (rng.chance(0.5) ? ROAD[0] + 5 : NEAR - 8));
    }
    for (let i = 0; i < street.LAMPS; i++) ring(street.x[i], street.y[i]);
    drift(broad, fine, warp);
    // Weed, left where each night's black water stopped, and whatever was in it
    for (const line of [84, 112, 141, 168, 193]) for (let k = 0; k < 11000; k++) {
      const x = rng.int(0, MASK), y = rng.int(0, MASK), i = at(x, y);
      if (Math.abs(height[i] + (warp[i] - 0.5) * 6 - line) > 1) continue;
      if (rng() < 0.05) { tile[i] = BITS + rng.int(0, 2); continue; }
      const len = rng.int(2, 6), up = rng.int(-1, 1);
      for (let j = 0; j < len; j++) tile[at(x + j, y + (j > len / 2 ? up : 0))] = WEED + (j === 1 ? 1 + rng.int(0, 1) : rng.int(0, 1));
    }
    for (let k = 0; k < 2600; k++) { const i = at(rng.int(0, MASK), rng.int(0, MASK)); if (warp[i] > 0.56) tile[i] = pick([BITS, BITS + 1, BITS + 3, SEA, CREAM], rng()); } // confetti
    ripple = ripples(seed);
    furnish(makeRng(seed + 46));
  }

  // What stands along the front, as { name, x, y, s, flat }, laid out once for the whole of it. Nothing stands in the ring of
  // a lamp, so that one can always walk up to it, and nothing that one could not see over stands close to another such thing.
  let fittings = [];
  const ROOM = { bandstand: 96, booth: 66, kiosk: 52, swan: 40, luggage: 34, planter0: 30, planter1: 30, automaton: 34, postbox: 34, telescope: 34, milestone: 30, bench0: 36, bench1: 36, deckchair0: 21, deckchair1: 21, deckchair2: 24, rail0: 40, rail1: 40, rail2: 40, bollard: 24 };
  const LETTERED = /milestone|automaton|kiosk|postbox|booth|swan/; // these must not be turned round: there is writing on them
  function furnish(rng) {
    fittings = [];
    const { unwrap } = street, gap = (a, b, x, y) => Math.hypot(unwrap(a, x) - x, (unwrap(b, y) - y) * 1.25);
    const free = (x, y, room) => { for (let i = 0; i < street.LAMPS; i++) if (gap(street.x[i], street.y[i], x, y) < room * 0.5 + 27) return false; return fittings.every((f) => f.flat || gap(f.x, f.y, x, y) > (f.room + room) / 2); };
    const put = (name, x, y, s, force) => { const room = ROOM[name] || 0; if (!force && !free(x, y, room)) return false; fittings.push({ name: room ? 'prop.' + name : name, x: Math.round(x) & MASK, y: Math.round(y) & MASK, s: LETTERED.test(name) ? s / 2 : s, room, flat: !room }); return true; };
    // Somewhere between two heights of the front, wherever there is room
    const some = (name, n, half, from, to) => { for (let tries = 0; n > 0 && tries < 400; tries++) if (put(typeof name === 'string' ? name : pick(name, rng()), rng.int(0, MASK), half * HALF + rng.int(from, to), rng())) n--; };

    some('bandstand', 1, 0, 452, 470);
    for (let tries = 0, done = false; !done && tries < 400; tries++) { // Punch, and an audience that never left
      const x = rng.int(0, MASK), y = HALF + rng.int(424, 434);
      if (!(done = put('booth', x, y, 0.2))) continue;
      for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) if (rng.chance(0.74)) put(pick(['deckchair0', 'deckchair1', 'deckchair0', 'deckchair2'], rng()), x - 58 + c * 27 + (r & 1) * 9 + rng.int(-3, 3), y + 22 + r * 19 + rng.int(-2, 2), 0.2, true);
    }
    for (let half = 0; half < 2; half++) {
      some('kiosk', 1, half, 236, 272);
      some('postbox', 1, half, 172, 196); some('milestone', 1, half, 494, 506); some('automaton', 2, half, 214, 276); some('swan', 1, half, half ? 60 : 432, half ? 130 : 492); some('luggage', 2, half, half ? 200 : 36, half ? 280 : 136);
      some('telescope', 2, half, 386, 398); some(['rail0', 'rail1', 'rail2'], 4, half, 398, 401);
      for (let x = 30 + half * 40; x < SIZE; x += 86) put('bollard', x, half * HALF + NEAR + 3, 0.2);
      some(['bench0', 'bench1', 'bench0'], 6, half, 304, 332); some(['bench0', 'bench1'], 3, half, 420, 500); some(['planter0', 'planter1'], 6, half, 214, 282); some(['planter0', 'planter1'], 3, half, 412, 500);
      some(['deckchair0', 'deckchair1', 'deckchair2'], 9, half, 306, 396);
      for (let k = 0; k < 44; k++) put(`sweeping${rng.int(0, 5)}`, rng.int(0, MASK), half * HALF + rng.int(0, HALF - 1), rng(), true);
    }
  }

  // Setts, five pixels to a course, laid across the way the traffic went, with two lines of rails.
  const RAILS = [52, 68, 100, 116];
  function setts(half, broad, fine) {
    for (let v = ROAD[0]; v < NEAR; v++) {
      const course = ((v - ROAD[0]) / 5) | 0, j = (v - ROAD[0]) % 5, y = half * HALF + v, y0 = y - j, sunk = Math.max(0, 1 - Math.min(v - ROAD[0], NEAR - 1 - v) / 9);
      // Each course is broken up into stones of its own
      let x = (hash(course, half, 21) * 9) | 0;
      const end = x + SIZE;
      for (let k = 0; x < end; k++) {
        const w = Math.min(end - x, 6 + ((hash(course, k, 22 + half) * 4) | 0)), h = hash(course, k, 24 + half), i0 = at(x, y0), shade = Math.max(0, Math.min(4, Math.floor(1.1 + h * 2.1 + broad[i0] * 1.5 - sunk * 1.6)));
        for (let q = 0; q < w; q++) {
          const i = at(x + q, y);
          let c = SETT + shade;
          if (j === 4 || q === w - 1) c = GAP + (h > 0.6 ? 1 : 0);
          else if (j === 0 && q < w - 2) c = SETT + Math.min(5, shade + (h > 0.35 ? 1 : 0)); // worn round, and the light on top of it
          else if (j === 3 || q === w - 2) c = SETT + Math.max(0, shade - 1);
          else if (fine[i] > 0.72) c = SETT + Math.min(5, shade + 1);
          tile[i] = c;
        }
        x += w;
      }
      for (const r of RAILS) if (v >= r - 1 && v < r + 4) {
        const k = v - r;
        for (let q = 0; q < SIZE; q++) tile[at(q, y)] = k === -1 || k === 3 ? GAP : k === 0 ? RAIL + (hash(q >> 3, r, 26) > 0.86 ? 1 : 2) : k === 1 ? RAIL + 1 : RAIL;
      }
    }
  }

  // Slabs, in courses of no great regularity. Some have sunk and some have cracked.
  function flags(half, from, to, broad, fine) {
    for (let v = from, course = from; v < to; course++) {
      const high = Math.min(to - v, 13 + ((hash(course, half, 31) * 7) | 0));
      let x = (hash(course, half, 32) * 30) | 0;
      const end = x + SIZE;
      for (let k = 0; x < end; k++) {
        const left = end - x, w = left < 44 ? left : 20 + ((hash(course, k, 33 + half) * 19) | 0), h = hash(course, k, 35 + half), i0 = at(x + (w >> 1), half * HALF + v + (high >> 1)), shade = Math.max(0, Math.min(3, Math.floor(h * 2.2 + broad[i0] * 2.6 - 0.5))), cracked = hash(course, k, 37 + half) > 0.86;
        let bend = (w * (0.3 + h * 0.4)) | 0;
        for (let j = 0; j < high; j++) {
          if (cracked && j % 3 === 1) bend += hash(j, k, 38) > 0.5 ? 1 : -1;
          for (let q = 0; q < w; q++) {
            const i = at(x + q, half * HALF + v + j), f = fine[i];
            let c = FLAG + shade;
            if (j === high - 1 || q === w - 1) c = JOINT;
            else if (j === 0 || q === 0) c = h > 0.3 && f > 0.36 ? EDGE : FLAG + shade + 1;
            else if (cracked && q === bend) c = JOINT;
            else if (cracked && q === bend + 1) c = FLAG + shade + 1;
            else if (j === high - 2 || q === w - 2) c = FLAG + Math.max(0, shade - 1);
            else if (f > 0.68) c = FLAG + shade + 1; else if (f < 0.27) c = FLAG + Math.max(0, shade - 1);
            tile[i] = c;
          }
        }
        x += w;
      }
      v += high;
    }
  }

  // The far kerb turns its face towards us, the near one its back.
  function kerbs(half) {
    const top = half * HALF;
    for (let x = 0; x < SIZE; x++) {
      const block = Math.floor((x + half * 13) / 31), joint = (x + half * 13) % 31 === 0, h = hash(block, half, 41), chip = hash(x >> 1, half, 42) > 0.93;
      const set = (v, c) => { tile[at(x, top + v)] = c; };
      for (const v of [ROAD[0] - 3, ROAD[0] - 2, ROAD[0] - 1]) set(v, joint ? KERB + 1 : KERB + (v === ROAD[0] - 3 ? 3 : 2) + (h > 0.5 ? 1 : 0) - (chip ? 1 : 0));
      set(ROAD[0] - 4, joint ? KERB + 1 : KERB + 4);
      for (let k = 0; k < 4; k++) set(ROAD[0] + k, joint || k === 3 ? KERB : KERB + (k === 0 && !chip ? 2 : 1) - (k === 2 ? 1 : 0));
      set(NEAR - 2, GAP); set(NEAR - 1, KERB);
      for (let k = 0; k < 5; k++) set(NEAR + k, joint ? KERB + 1 : k === 4 ? KERB + 1 : KERB + (k === 0 ? 4 : 3) - (h > 0.62 ? 1 : 0) - (chip && k > 1 ? 1 : 0));
    }
  }

  // Boards, laid across the front so that one looks along them out to sea; nailed down at every joist, and here and there gone.
  function boards(half, fine) {
    const [from, to] = BOARDS, long = to - from;
    let x = 0;
    for (let k = 0; x < SIZE; k++) {
      const w = SIZE - x < 9 ? SIZE - x : 5 + ((hash(k, half, 51) * 2.4) | 0), cut = 24 + ((hash(k, half, 52) * 3) | 0) * 26;
      for (let j = 0; j < long; j++) {
        const part = j < cut ? 0 : 1, h = hash(k, part, 53 + half), gone = hash(k * 3 + part, (j / 26) | 0, 55 + half) > 0.976, streak = hash(x, (j + h * 40) / 9 | 0, 56), y = half * HALF + from + j;
        for (let q = 0; q < w; q++) {
          const i = at(x + q, y);
          let c = BOARD + Math.floor(h * 3.4);
          if (q === w - 1 || j === cut) c = SEAM;
          else if (gone) c = q === 0 ? BOARD : SEAM;
          else if (j % 26 === 12 && (q === 1 || q === w - 3)) c = NAIL;
          else if (j % 26 === 13 && (q === 1 || q === w - 3)) c = BOARD; // rust below each nail
          else if (q === 0) c = Math.min(BOARD + 4, c + 1) === BOARD + 4 && streak > 0.5 ? GRAIN : Math.min(BOARD + 4, c + 1);
          else if (streak > 0.72 && q === 1 + ((h * 7 + streak * 9) | 0) % Math.max(1, w - 2)) c = BOARD + Math.max(0, Math.floor(h * 3.4) - 1);
          else if (fine[i] > 0.74) c = Math.min(BOARD + 4, c + 1);
          tile[i] = c;
        }
      }
      x += w;
    }
    for (let q = 0; q < SIZE; q++) { tile[at(q, half * HALF + to - 1)] = SEAM; tile[at(q, half * HALF + from)] = BOARD; }
  }

  // The ring a lamp stands in: a band of tiles, and small stones set in circles inside it.
  const RX = 28, RY = 24;
  function ring(cx, cy) {
    for (let j = -RY - 1; j <= RY + 1; j++) for (let i = -RX - 1; i <= RX + 1; i++) {
      const d = Math.hypot(i / RX, j / RY), r = d * RX, a = Math.atan2(j / RY, i / RX) / (Math.PI * 2) + 0.5;
      if (d > 1) { if (d < 1.05) tile[at(cx + i, cy + j)] = JOINT; continue; }
      const p = at(cx + i, cy + j), course = (r / 4.4) | 0, n = Math.max(4, course * 5 + 3), u = (a * n + course * 0.37) % 1, h = hash((a * n + course * 0.37) | 0, course, cx + cy);
      if (r > RX - 1.4) tile[p] = CREAM;
      else if (r > RX - 5) tile[p] = ((a * 32) | 0) & 1 ? PLUM : (h > 0.94 ? JOINT : ((a * 32) | 0) % 8 === 0 ? GOLD : SEA);
      else if (r > RX - 6.2) tile[p] = CREAM;
      else tile[p] = r % 4.4 < 0.9 || u < 0.09 ? JOINT : FLAG + Math.min(4, (h * 3.4) | 0) + (r % 4.4 > 3.5 && j < 0 ? 1 : 0);
    }
  }

  // A star of eight points, as the town had it laid when there was still money for such things.
  function star(cx, cy, r) {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const y = j / 0.86, d = Math.hypot(i, y);
      if (d > r) continue;
      const a = Math.atan2(y, i), eighth = Math.PI / 4, near = Math.abs(((a / eighth) % 1 + 1.5) % 1 - 0.5), big = (Math.round(a / eighth) & 1) === 0, tip = r * (big ? 0.72 : 0.5), side = ((a / eighth) % 1 + 1.5) % 1 > 0.5, p = at(cx + i, cy + j);
      if (hash(i >> 1, j >> 1, cx) > 0.955) { tile[p] = JOINT; continue; } // lost
      if (d > r - 1.5 || Math.abs(d - r * 0.8) < 0.9) tile[p] = CREAM;
      else if (d > r * 0.8) tile[p] = ((a / Math.PI) * 14 + 28 | 0) & 1 ? CORAL : PLUM;
      else if (d < 4) tile[p] = CORAL;
      else if (d / tip < 1 - near * (big ? 1.5 : 1.34)) tile[p] = big ? (side ? GOLD : CREAM) : side ? SEA : PLUM;
      else tile[p] = d < r * 0.3 ? PLUM : (i + j) & 7 ? FLAG + 1 : FLAG + 3;
    }
  }
  // The cover of a coal-hole, and a grating in the gutter: where it all comes up
  function lid(cx, cy) { for (let j = -6; j <= 6; j++) for (let i = -7; i <= 7; i++) { const d = Math.hypot(i, j / 0.86); if (d < 7.4) tile[at(cx + i, cy + j)] = d > 6 ? IRON : d > 5 ? IRON + 2 : (i + j) % 3 === 0 || (i - j) % 3 === 0 ? IRON + 1 : IRON; } }
  function drain(cx, cy) { for (let j = 0; j < 6; j++) for (let i = 0; i < 15; i++) tile[at(cx + i, cy + j)] = j === 0 || i === 0 ? IRON + 2 : j === 5 || i === 14 ? IRON + 1 : i % 3 === 0 ? IRON + 1 : IRON; }

  // Sand, blown up over the front and never swept away: thin in the road, deeper on the boards. It thins out into single
  // grains at the edges, and the wind has combed what is left.
  function drift(broad, fine, warp) {
    const depth = new Float32Array(SIZE * SIZE);
    for (let y = 0, i = 0; y < SIZE; y++) { const v = y & (HALF - 1), least = v >= ROAD[0] && v < NEAR ? 0.9 : v >= BOARDS[0] && v < BOARDS[1] ? 0.73 : 0.78; for (let x = 0; x < SIZE; x++, i++) depth[i] = warp[i] * 0.72 + broad[(i + 5000) & (SIZE * SIZE - 1)] * 0.36 + (fine[i] - 0.5) * 0.2 - least; }
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      const i = at(x, y), d = depth[i];
      if (d < -0.07 || (d < 0 && hash(x, y, 61) > 0.5 + d * 7)) continue;
      const comb = Math.cos(y * 1.02 + warp[i] * 23 + broad[i] * 15 + Math.sin(x * 0.11) * 0.8), lean = d - depth[at(x - 2, y - 2)];
      tile[i] = SAND + (d < 0.02 ? (hash(x, y, 62) > 0.6 ? 2 : 1) : comb > 0.78 && fine[i] > 0.4 ? 3 : comb < -0.72 || lean < -0.035 ? 1 : 2);
    }
  }

  // ------------------------------------------------------------- the picture

  const swash = Float32Array.from({ length: 256 }, (_, i) => Math.sin((i / 256) * Math.PI * 2) * 0.9 + Math.sin((i / 256) * Math.PI * 6 + 1) * 0.5); // it laps, but not much
  const now = { out: null, W: 0, camX: 0, camY: 0, L: 0, t1: 0, t2: 0, ts: 0, tv: 0, lit: false, shine: 0, sea: null, marks: null, still: null, height: null };

  // One row of the view. waves, before: how high the water stands along this row and along the one above it.
  function line(y, waves, before) {
    const { out, W, camX, camY, L, t1, t2, ts, tv, lit, shine, sea, marks, still, height } = now, tiles = tile, glints = ripple, glow = sea && sea.pixels;
    const wy = camY + y, row = (wy & MASK) << 10, lap = (wy << 1) + ts, ra = ((wy + tv) & 255) << 8, rb = ((wy - tv + 91) & 255) << 8, by = (wy & 3) << 2, stirred = waves !== still || before !== still;
    let from = W, to = -1; // the part of the row that shines
    for (let x = 0, o = y * W; x < W; x++, o++) {
      const wx = camX + x, i = row | (wx & MASK), h = L - height[i];
      const d = h > -8 ? h + swash[(wx + lap) & 255] : h;
      if (d <= 0) { const m = marks[i]; out[o] = m ? stained[(m << 6) | tiles[i]] : d > -7 ? wet[tiles[i]] : dry[tiles[i]]; continue; }
      let r = glints[ra | ((wx + t1) & 255)] + glints[rb | ((wx - t2) & 255)];
      if (stirred) {
        const lift = waves[x], steep = lit && x > 1 ? Math.abs(lift - waves[x - 2]) + Math.abs(lift - before[x]) * 1.5 : 0;
        if (steep > 2) {
          const g = steep * (1 + (r - 240) * 0.012) + BAYER[by | (wx & 3)] - shine;
          if (g > 0) { const k = g > 104 ? 2 : g > 30 ? 1 : 0; out[o] = GLEAM[k]; if (glow) { glow[o] = SHINE[k]; if (from > x) from = x; to = x; } continue; }
        }
        r += lift <= 110 ? lift : lift < 200 ? 220 - lift : 20;
      }
      if (d < 1.7) { // its skin, where it ends; but not all over a slab that lies level with it
        const least = L + d - h;
        if (height[i ^ 1] >= least || height[(i + 1) & ALL] >= least || height[(i - SIZE) & ALL] >= least || height[(i + SIZE) & ALL] >= least) { out[o] = SKIN[r > 262 ? 0 : 1]; continue; }
      }
      const e = d + BAYER[by | (wx & 3)] * 0.6;
      if (e < 18) out[o] = r > 374 ? SKIN[1] : shallow[tiles[i]];
      else if (e < 40) out[o] = r > 372 ? MID[2] : r > 330 ? MID[1] : deep[tiles[i]];
      else if (e < 80) out[o] = MID[r > 372 ? 2 : r > 326 ? 1 : 0];
      else out[o] = LOW[r > 372 ? 2 : r > 326 ? 1 : 0];
    }
    if (to >= 0) sea.touch(from, y, to, y);
  }

  const high = (run) => run.tide.level * 0.74 * 255; // see `depth` in street.js
  function paint(out, W, H, camX, camY, run, time, traces, gleam, sea, spare) {
    const { still, marks } = traces;
    Object.assign(now, { out, W, camX, camY, L: high(run), t1: (time * 4) | 0, t2: (time * 2.6) | 0, ts: (time * 14) | 0, tv: (time * 1.1) | 0, lit: gleam > 0.05, shine: 84 - gleam * 60, sea: spare ? null : sea, marks, still, height: street.height });
    rows(out, W, H, camX, camY, time, traces, now.lit, spare, line);
  }

  const under = (run) => { const { height } = street, sea = high(run); return (i) => height[i] < sea; };
  const mirror = (run) => { const { height } = street, sea = high(run); return (i) => { const d = sea - height[i]; return d > 3 ? 1 : d > -7 ? 0.5 : 0; }; }; // wet stone shines a little, too

  GT.grounds.street = { build, paint, under, mirror, get fittings() { return fittings; }, get ripple() { return ripple; } };
})(window.GT = window.GT || {});
