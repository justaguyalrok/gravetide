// Fire, light, ink and smoke, kept as heat and painted pixel by pixel.
//
// A field is a sheet of heat lying over the shore. Things stamp heat into it, and
// every tick it cools, frays at the edges and, if it is the kind that does, rises.
// What is left is looked up in a short ramp of colours. So a blast, a burning crowd
// and a spark all run together and die down as if one hand had drawn them, and
// anything that moves leaves its own trail.
//
// A field covers 1024 by 1024 pixels of the world and then repeats, as the ground
// does. Nothing is moved when the camera is; only the strip left behind is wiped.
(function (GT) {
  'use strict';

  const SIZE = 1024, MASK = SIZE - 1, PAD = 28;
  const HOTTEST = 239; // leaves room for the dither to be added without spilling into the next kind
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

  const pack = (hex, a) => (((Math.round((a === undefined ? 1 : a) * 255)) << 24) | (parseInt(hex.slice(5, 7), 16) << 16) | (parseInt(hex.slice(3, 5), 16) << 8) | parseInt(hex.slice(1, 3), 16)) >>> 0;

  // ------------------------------------------------------------- grain

  // A soft, tiling texture, 128 across, with every value from 0 to 255 equally common.
  // It frays edges, gives draughts to the flames and dust to the lamplight.
  const grain = new Uint8Array(128 * 128);
  (function () {
    const { hash } = GT.util, raw = new Float32Array(grain.length), ease = (t) => t * t * (3 - 2 * t);
    for (const [cell, amp] of [[16, 1], [8, 0.7], [4, 0.4]]) {
      const n = 128 / cell;
      for (let y = 0; y < 128; y++) for (let x = 0; x < 128; x++) {
        const i = (x / cell) | 0, j = (y / cell) | 0, u = ease(x / cell - i), v = ease(y / cell - j), i1 = (i + 1) % n, j1 = (j + 1) % n;
        const a = hash(i, j, cell), b = hash(i1, j, cell), c = hash(i, j1, cell), d = hash(i1, j1, cell);
        raw[y * 128 + x] += (a + (b - a) * u + (c + (d - c) * u - a - (b - a) * u) * v) * amp;
      }
    }
    Array.from(raw.keys()).sort((p, q) => raw[p] - raw[q]).forEach((at, i) => { grain[at] = i >> 6; });
  })();

  // Angle and distance from the middle for every point of a disc, 256 across, so that
  // whirlpools and the like can be drawn without working them out each time.
  const polar = { angle: new Uint16Array(65536), far: new Uint16Array(65536) };
  for (let y = 0, i = 0; y < 256; y++) for (let x = 0; x < 256; x++, i++) {
    const u = (x - 127.5) / 128, v = (y - 127.5) / 128;
    polar.angle[i] = ((Math.atan2(v, u) / (Math.PI * 2) + 1) * 65536) & 65535;
    polar.far[i] = Math.min(65535, Math.hypot(u, v) * 32768); // 32768 is the rim
  }

  // ------------------------------------------------------------- kinds of heat

  // cool   heat lost every tick (there are 60 a second)
  // fray   how much more than that is lost where the grain is strong
  // rise   climbs a pixel once in so many ticks; 0 stays where it is
  // taper  heat lost as it climbs by whatever spreads sideways, and by whatever has nothing beneath to feed it; tongues come to a point
  // light  added to the picture instead of being laid over it
  // ramp   [heat, colour, opacity], coolest first

  // Things that shine by themselves, laid over the darkness.
  const GLOW = {
    flame: { cool: 7, fray: 9, rise: 1, taper: 60, ramp: [[8, '#5a1f1e', 0.62], [30, '#a8391f', 0.86], [66, '#ef7f2e', 1], [112, '#fbc04f', 1], [168, '#ffe58a', 1], [212, '#fffbe0', 1]] },
    blaze: { cool: 5, fray: 7, rise: 2, taper: 40, ramp: [[6, '#2a1218', 0.55], [28, '#5a1f1e', 0.86], [56, '#a8391f', 1], [92, '#e4662b', 1], [130, '#f79c3c', 1], [168, '#fbd05c', 1], [204, '#fff4bf', 1], [228, '#ffffff', 1]] },
    gold: { cool: 9, fray: 5, rise: 0, ramp: [[8, '#8a4c1c', 0.3], [34, '#c27f25', 0.46], [74, '#efb63f', 0.68], [120, '#fbdb74', 0.88], [168, '#fff4bf', 1], [214, '#ffffff', 1]] },
    storm: { cool: 13, fray: 13, rise: 0, ramp: [[8, '#1f4a73', 0.4], [40, '#3f8fc4', 0.66], [86, '#8fd0f0', 0.9], [134, '#d6f3ff', 1], [186, '#ffffff', 1]] },
    deep: { cool: 6, fray: 9, rise: 0, ramp: [[8, '#2b1c4c', 0.5], [36, '#4a3079', 0.72], [78, '#7350b0', 0.88], [126, '#a585e0', 1], [178, '#dcc8ff', 1], [222, '#ffffff', 1]] },
    cold: { cool: 9, fray: 9, rise: 0, ramp: [[6, '#160f2a', 0.6], [30, '#3a1d5e', 0.86], [64, '#6a3fa0', 1], [104, '#a585e0', 1], [148, '#dcc8ff', 1], [200, '#ffffff', 1]] },
    brine: { cool: 8, fray: 7, rise: 0, ramp: [[8, '#0f4a4a', 0.44], [38, '#1c7a6c', 0.64], [82, '#3cb592', 0.84], [130, '#83e6b8', 1], [186, '#dcffe0', 1], [226, '#ffffff', 1]] },
    // Darkness with a lit edge: it glows only where it is thin.
    ink: { cool: 5, fray: 9, rise: 4, ramp: [[6, '#6a3fa0', 0.55], [20, '#a585e0', 0.92], [38, '#4a3079', 0.96], [66, '#1f1238', 1], [112, '#0c0818', 1]] },
    bone: { cool: 12, fray: 6, rise: 0, ramp: [[8, '#41525c', 0.3], [40, '#7f9aa3', 0.5], [88, '#b9d0cf', 0.74], [140, '#e6f0e6', 0.94], [196, '#ffffff', 1]] },
    coral: { cool: 9, fray: 6, rise: 0, ramp: [[8, '#4b1d2e', 0.5], [36, '#a33a40', 0.72], [80, '#e8705c', 0.92], [134, '#f9a784', 1], [190, '#ffe0c4', 1]] },
    gas: { cool: 8, fray: 10, rise: 1, taper: 62, ramp: [[8, '#101f4e', 0.55], [30, '#1b3f96', 0.84], [66, '#2f6fd2', 1], [114, '#5ea6f2', 1], [172, '#b2daff', 1], [218, '#f4fbff', 1]] },
    // Light and nothing else: these are added to whatever is there, so that whoever stands in a beam is lit by it and not hidden. They must stay last.
    ray: { cool: 13, fray: 5, rise: 0, light: true, ramp: [[4, '#150d04'], [18, '#2a1b08'], [36, '#42300f'], [58, '#5d4418'], [82, '#7d5e25'], [108, '#a07c38'], [136, '#c6a158'], [168, '#ecca86'], [204, '#fff0c8']] },
    sun: { cool: 9, fray: 7, rise: 0, light: true, ramp: [[4, '#240a03'], [18, '#451707'], [36, '#6b2a0c'], [58, '#8f4414'], [82, '#b0641f'], [108, '#cf8a36'], [136, '#e8b45e'], [168, '#ffdc98'], [204, '#fffbe6']] },
    fathom: { cool: 7, fray: 8, rise: 0, light: true, ramp: [[4, '#031412'], [18, '#062823'], [36, '#0a4038'], [58, '#11604f'], [82, '#1c8268'], [108, '#33a582'], [136, '#5fcaa0'], [168, '#9cecc6'], [204, '#e6fff0']] },
    pale: { cool: 12, fray: 6, rise: 0, light: true, ramp: [[4, '#0b1012'], [18, '#171f22'], [36, '#273236'], [58, '#3b494d'], [82, '#566568'], [108, '#778688'], [136, '#a0adab'], [168, '#d0d9d2'], [204, '#fafff4']] },
    sky: { cool: 13, fray: 7, rise: 0, light: true, ramp: [[4, '#040d14'], [18, '#091c2b'], [36, '#103049'], [58, '#1a496c'], [82, '#2a6a96'], [108, '#4a92c0'], [136, '#7cbde2'], [168, '#b6e2f8'], [204, '#f2fcff']] },
    blush: { cool: 11, fray: 7, rise: 0, light: true, ramp: [[4, '#14060a'], [18, '#2a0c12'], [36, '#48151a'], [58, '#6c2424'], [82, '#953a32'], [108, '#bf5c49'], [136, '#e0876a'], [168, '#f8ba9c'], [204, '#fff0e2']] },
    dusk: { cool: 8, fray: 8, rise: 0, light: true, ramp: [[4, '#0c0716'], [18, '#180f2c'], [36, '#291a48'], [58, '#3e2968'], [82, '#583c8c'], [108, '#7857b0'], [136, '#9f80d2'], [168, '#ccb4f2'], [204, '#f6eeff']] },
  };

  // Things that only catch the light, laid under the darkness.
  const HAZE = {
    dust: { cool: 3, fray: 5, rise: 7, ramp: [[8, '#4b524c', 0.26], [44, '#5a5f55', 0.44], [92, '#73746a', 0.62], [150, '#908d7d', 0.8]] },
    smoke: { cool: 2, fray: 3, rise: 3, ramp: [[8, '#20232a', 0.3], [40, '#23252b', 0.48], [84, '#2b2a30', 0.66], [136, '#3a353a', 0.82]] },
    spray: { cool: 9, fray: 9, rise: 0, ramp: [[8, '#2f7076', 0.4], [46, '#5fa198', 0.66], [104, '#a9d6c4', 0.86], [164, '#eefbee', 1]] },
    murk: { cool: 4, fray: 6, rise: 5, ramp: [[8, '#26403b', 0.4], [44, '#41635a', 0.56], [96, '#6b8d78', 0.72], [150, '#9cb795', 0.86]] },
  };

  // What dust there is where the ground is not sand. The kind is still called dust.
  const DUST = {
    sand: HAZE.dust.ramp,
    snow: [[8, '#5f7788', 0.3], [44, '#8ba3b0', 0.5], [92, '#b9cdd3', 0.7], [150, '#e6f1f1', 0.88]],
    grime: [[8, '#2c2833', 0.3], [44, '#4a4148', 0.48], [92, '#6e6058', 0.66], [150, '#94846e', 0.82]],
  };

  // And the murk that comes up with the dead.
  const MURK = { sand: HAZE.murk.ramp, snow: HAZE.murk.ramp, grime: [[8, '#1d1628', 0.4], [44, '#35294a', 0.56], [96, '#54436a', 0.72], [150, '#7c6a90', 0.86]] };

  const number = (kinds) => Object.fromEntries(Object.keys(kinds).map((k, i) => [k, i + 1]));

  // ------------------------------------------------------------- a field

  const NONE = 0x3fffffff;

  // Forgets whatever part of a layer falls outside its new window. A layer is a square of cells that
  // wraps every 1 << shift, with the first and last cell in use noted for each row.
  function slide(layer, shift, from, x0, y0, x1, y1) {
    const { cell, lo, hi } = layer, mask = (1 << shift) - 1;
    const wipe = (row, a, b) => { for (let x = a; x <= b; x++) cell[row | (x & mask)] = 0; };
    if (x0 > from.x1 || x1 < from.x0 || y0 > from.y1 || y1 < from.y0) { cell.fill(0); lo.fill(NONE); hi.fill(-NONE); return; }
    for (let y = from.y0; y <= from.y1; y++) {
      const r = y & mask, row = r << shift;
      if (lo[r] > hi[r]) continue;
      if (y < y0 || y > y1) { wipe(row, lo[r], hi[r]); lo[r] = NONE; hi[r] = -NONE; continue; }
      if (lo[r] < x0) { wipe(row, lo[r], Math.min(hi[r], x0 - 1)); lo[r] = x0; }
      if (hi[r] > x1) { wipe(row, Math.max(lo[r], x1 + 1), hi[r]); hi[r] = x1; }
      if (lo[r] > hi[r]) { lo[r] = NONE; hi[r] = -NONE; }
    }
  }

  class Field {
    // still: the grain stays where it is, so that holes torn in a cloud stay torn. Otherwise it streams, and flames lick.
    constructor(kinds, still) {
      const list = [null, ...Object.values(kinds)], n = list.length;
      this.stream = still ? 0 : 1;
      this.cell = new Uint16Array(SIZE * SIZE); // kind << 8 | heat
      this.four = new Float64Array(this.cell.buffer); // the same cells, four to a number: 0 if they are all cold
      this.lo = new Int32Array(SIZE); this.hi = new Int32Array(SIZE); // first and last warm pixel in each row, in world terms
      this.holds = new Uint32Array(SIZE); // which kinds each row may hold, one bit for each
      this.cool = Uint8Array.from(list, (k) => (k ? k.cool : 0));
      this.fray = Uint8Array.from(list, (k) => (k ? k.fray : 0));
      this.rise = Uint8Array.from(list, (k) => (k ? k.rise : 0));
      this.taper = Uint8Array.from(list, (k) => (k && k.taper) || 0);
      this.up = new Uint8Array(n);
      this.lose = [new Uint16Array(n), new Uint16Array(n)];
      this.lut = new Uint32Array(n * 256);
      list.forEach((k, i) => { if (k) for (const [from, hex, a] of k.ramp) this.lut.fill(pack(hex, a), (i << 8) + from + 6, (i + 1) << 8); });
      const first = list.findIndex((k) => k && k.light);
      this.light = (first < 0 ? n : first) << 8; // every kind from here on is only light
      this.x0 = this.y0 = 0; this.x1 = this.y1 = -1; // the window kept alive, both ends included
      this.tick = 0;
      this.wind = 0; // pixels a rising thing is carried sideways, once every few ticks
      this.clear();
    }
    // Changes the colours of one kind.
    dye(kind, ramp) { for (const [from, hex, a] of ramp) this.lut.fill(pack(hex, a), (kind << 8) + from + 6, (kind + 1) << 8); }
    clear() { this.cell.fill(0); this.lo.fill(NONE); this.hi.fill(-NONE); this.holds.fill(0); }

    // Moves the window so that it covers a view W by H with its corner at (ox, oy).
    cover(ox, oy, W, H) {
      const w = Math.min(SIZE - 2, W + PAD * 2), h = Math.min(SIZE - 2, H + PAD * 2);
      const x0 = ox + ((W - w) >> 1), y0 = oy + ((H - h) >> 1), x1 = x0 + w - 1, y1 = y0 + h - 1;
      if (x0 === this.x0 && y0 === this.y0 && x1 === this.x1 && y1 === this.y1) return;
      slide(this, 10, this, x0, y0, x1, y1);
      this.x0 = x0; this.y0 = y0; this.x1 = x1; this.y1 = y1;
    }

    // `n` ticks at once. Each pixel keeps what it had or takes what was below it, whichever is hotter, less a little.
    step(n) {
      const { lo, hi, rise, up, x0, x1, y0, y1, cell, four, holds, taper } = this, was = this.tick, t = (this.tick += n || 1), many = t - was;
      const cool = this.lose[0], fray = this.lose[1];
      let rising = 0; // the kinds that climb a pixel this time
      for (let k = 1; k < up.length; k++) { up[k] = rise[k] && ((t / rise[k]) | 0) !== ((was / rise[k]) | 0) ? 1 : 0; cool[k] = this.cool[k] * many; fray[k] = this.fray[k] * many; if (up[k]) rising |= 1 << k; }
      const gust = this.wind && t % 3 < many ? (this.wind > 0 ? -1 : 1) : 0;
      for (let y = y0; y <= y1; y++) {
        const r = y & MASK, s = (y + 1) & MASK, coming = y !== y1 && (holds[s] & rising) !== 0;
        let a = lo[r], b = hi[r];
        if (coming && lo[s] <= hi[s]) { a = Math.min(a, lo[s] - 2); b = Math.max(b, hi[s] + 2); }
        if (a > b) continue;
        if (a < x0) a = x0;
        if (b > x1) b = x1;
        const row = r << 10, below = s << 10, beneath = ((y + 2) & MASK) << 10, g = ((y + t * this.stream) & 127) << 7;
        let na = NONE, nb = -NONE, left = 0;
        if (!coming) { // each pixel has only itself to think of
          for (let x = a; x <= b; x++) {
            const i = row | (x & MASK), own = cell[i];
            if (own === 0) { if ((x & 3) === 0 && four[i >> 2] === 0) x += 3; continue; }
            const k = own >> 8, v = up[k] ? 0 : (own & 255) - cool[k] - ((grain[g | (x & 127)] * fray[k]) >> 8);
            if (v > 0) { cell[i] = (k << 8) | v; left |= 1 << k; if (na === NONE) na = x; nb = x; } else cell[i] = 0;
          }
          lo[r] = na; hi[r] = nb; holds[r] = left;
          continue;
        }
        const d = (((y >> 1) + (t >> 1)) & 127) << 7;
        for (let x = a; x <= b; x++) {
          const at = x & MASK, i = row | at;
          if ((x & 3) === 0 && four[i >> 2] === 0 && four[(below | at) >> 2] === 0 && four[(below | ((at - 4) & MASK)) >> 2] === 0 && four[(below | ((at + 4) & MASK)) >> 2] === 0) { x += 3; continue; } // nothing here, and nothing coming
          // Draughts: whole tongues lean one way together
          const own = cell[i], q = grain[d | ((x >> 1) & 127)], lean = q > 176 ? 1 : q < 80 ? -1 : 0, from = cell[below | ((x + lean + gust) & MASK)];
          if (own === 0 && from === 0) continue;
          const n = grain[g | (x & 127)];
          let best = 0;
          if (own) { const k = own >> 8; if (!up[k]) { const v = (own & 255) - cool[k] - ((n * fray[k]) >> 8); if (v > 0) best = (k << 8) | v; } }
          if (from) {
            const k = from >> 8;
            if (up[k]) {
              let v = (from & 255) - cool[k] - ((n * fray[k]) >> 8);
              if (taper[k]) { if (lean !== 0 && cell[below | ((x + gust) & MASK)] === 0) v -= taper[k]; if (cell[beneath | ((x + lean + gust) & MASK)] === 0) v -= taper[k] >> 1; }
              if (v > (best & 255)) best = (k << 8) | v;
            }
          }
          cell[i] = best;
          if (best) { left |= 1 << (best >> 8); if (na === NONE) na = x; nb = x; }
        }
        holds[r] = left;
        lo[r] = na; hi[r] = nb;
      }
    }

    // ------------------------------------------------ stamping heat, always in world terms

    span(r, a, b, kind) { if (a < this.lo[r]) this.lo[r] = a; if (b > this.hi[r]) this.hi[r] = b; this.holds[r] |= 1 << kind; }

    dot(x, y, heat, kind) {
      if (heat > HOTTEST) heat = HOTTEST;
      x |= 0; y |= 0;
      if (x < this.x0 || x > this.x1 || y < this.y0 || y > this.y1) return;
      const r = y & MASK, i = (r << 10) | (x & MASK);
      if ((this.cell[i] & 255) < heat) { this.cell[i] = (kind << 8) | heat; this.span(r, x, x, kind); }
    }

    // A soft blob. hard: how much of it is solid (1 fades from the middle). rough: how far the grain eats into it.
    disc(x, y, rx, heat, kind, ry, hard, rough) {
      if (heat > HOTTEST) heat = HOTTEST;
      if (heat <= 0 || rx <= 0) return;
      ry = ry || rx; hard = hard || 1.6; rough = rough || 0;
      const { cell, x0, x1 } = this, top = Math.max(this.y0, Math.ceil(y - ry)), end = Math.min(this.y1, Math.floor(y + ry)), ix = 1 / rx, id = kind << 8, seed = this.tick * 5 * this.stream;
      for (let wy = top; wy <= end; wy++) {
        const v = (wy - y) / ry, q = 1 - v * v;
        if (q <= 0) continue;
        const half = rx * Math.sqrt(q), a = Math.max(x0, Math.ceil(x - half)), b = Math.min(x1, Math.floor(x + half));
        if (a > b) continue;
        const r = wy & MASK, row = r << 10, g = ((wy + seed) & 127) << 7;
        for (let wx = a; wx <= b; wx++) {
          const u = (wx - x) * ix;
          let h = (q - u * u) * hard;
          if (h > 1) h = 1;
          h = (h * heat - (rough ? grain[g | (wx & 127)] * rough : 0)) | 0;
          const i = row | (wx & MASK);
          if (h > (cell[i] & 255)) cell[i] = id | h;
        }
        this.span(r, a, b, kind);
      }
    }

    // A stroke from one point to another, its width and heat changing along the way.
    stroke(xa, ya, xb, yb, wa, wb, ha, hb, kind) {
      if (ha > HOTTEST) ha = HOTTEST;
      if (hb > HOTTEST) hb = HOTTEST;
      const { cell, x0, x1, y0, y1 } = this, dx = xb - xa, dy = yb - ya, flat = Math.abs(dx) >= Math.abs(dy), n = Math.max(1, Math.ceil(flat ? Math.abs(dx) : Math.abs(dy)));
      const lean = Math.sqrt(1 + (flat ? (dy * dy) / (dx * dx || 1) : (dx * dx) / (dy * dy || 1))), id = kind << 8;
      for (let k = 0; k <= n; k++) {
        const t = k / n, cx = xa + dx * t, cy = ya + dy * t, half = (wa + (wb - wa) * t) * lean, heat = ha + (hb - ha) * t;
        if (half <= 0 || heat <= 0) continue;
        if (flat) {
          const x = Math.round(cx);
          if (x < x0 || x > x1) continue;
          for (let y = Math.max(y0, Math.ceil(cy - half)), e = Math.min(y1, Math.floor(cy + half)); y <= e; y++) {
            const u = (y - cy) / half, h = (heat * Math.min(1, (1 - u * u) * 1.7)) | 0, r = y & MASK, i = (r << 10) | (x & MASK);
            if (h > (cell[i] & 255)) { cell[i] = id | h; this.span(r, x, x, kind); }
          }
        } else {
          const y = Math.round(cy);
          if (y < y0 || y > y1) continue;
          const r = y & MASK, row = r << 10, a = Math.max(x0, Math.ceil(cx - half)), b = Math.min(x1, Math.floor(cx + half));
          for (let x = a; x <= b; x++) {
            const u = (x - cx) / half, h = (heat * Math.min(1, (1 - u * u) * 1.7)) | 0, i = row | (x & MASK);
            if (h > (cell[i] & 255)) cell[i] = id | h;
          }
          if (a <= b) this.span(r, a, b, kind);
        }
      }
    }

    // A ring w pixels to either side of radius r. rough breaks it up; from and to (in turns) leave part of it out.
    ring(x, y, r, w, heat, kind, squash, rough, from, to) {
      if (heat > HOTTEST) heat = HOTTEST;
      if (heat <= 0 || r <= 0) return;
      squash = squash || 0.86; rough = rough || 0;
      const { cell, x0, x1 } = this, R = r + w, inner = Math.max(0, r - w), id = kind << 8, seed = this.tick * 3 * this.stream, part = from !== undefined;
      for (let wy = Math.max(this.y0, Math.ceil(y - R * squash)), end = Math.min(this.y1, Math.floor(y + R * squash)); wy <= end; wy++) {
        const v = (wy - y) / squash, q = R * R - v * v;
        if (q <= 0) continue;
        const out = Math.sqrt(q), p = inner * inner - v * v, hole = p > 0 ? Math.sqrt(p) : 0, row = (wy & MASK) << 10, g = ((wy + seed) & 127) << 7;
        for (let side = -1; side <= 1; side += 2) {
          const a = Math.max(x0, side < 0 ? Math.ceil(x - out) : Math.ceil(x + hole)), b = Math.min(x1, side < 0 ? Math.floor(x - hole) : Math.floor(x + out));
          for (let wx = a; wx <= b; wx++) {
            const dx = wx - x, u = (Math.sqrt(dx * dx + v * v) - r) / w, h = (heat * Math.min(1, (1 - u * u) * 1.6) - (rough ? grain[g | (wx & 127)] * rough : 0)) | 0, i = row | (wx & MASK);
            if (h <= (cell[i] & 255)) continue;
            if (part) { let t = Math.atan2(v, dx) / (Math.PI * 2) - from; t -= Math.floor(t); if (t > to - from) continue; }
            cell[i] = id | h;
          }
          if (a <= b) this.span(wy & MASK, a, b, kind);
        }
      }
    }

    // A beam `half` to either side of angle a, from r0 to r1, with motes drifting outwards along it.
    // flow: how far they have drifted; rough: how much of the beam they eat into.
    beam(x, y, a, half, r0, r1, heat, kind, rough, flow) {
      if (heat > HOTTEST) heat = HOTTEST;
      const { cell } = this, c = Math.cos(a), s = Math.sin(a), wide = Math.tan(Math.min(1.35, half)), id = kind << 8, drift = flow | 0;
      const el = a - half, er = a + half, ys = [s * r0, Math.sin(el) * r1, Math.sin(er) * r1, s * r1];
      const ay = Math.max(this.y0, Math.floor(y + Math.min(...ys)) - 2), by = Math.min(this.y1, Math.ceil(y + Math.max(...ys)) + 2);
      const p1 = -c, p2 = -s - c * wide, p3 = s - c * wide;
      for (let wy = ay; wy <= by; wy++) {
        const dy = wy - y, row = (wy & MASK) << 10, q = r1 * r1 - dy * dy;
        if (q < 0) continue;
        // Which part of the row lies within reach, in front of the lamp, and between the two edges. Each is of the form p * dx <= m
        let l = -Math.sqrt(q), r = -l;
        const m1 = dy * s - r0, m2 = 1.6 + dy * (s * wide - c), m3 = 1.6 + dy * (s * wide + c);
        if (p1 > 1e-9) r = Math.min(r, m1 / p1); else if (p1 < -1e-9) l = Math.max(l, m1 / p1); else if (m1 < 0) continue;
        if (p2 > 1e-9) r = Math.min(r, m2 / p2); else if (p2 < -1e-9) l = Math.max(l, m2 / p2); else if (m2 < 0) continue;
        if (p3 > 1e-9) r = Math.min(r, m3 / p3); else if (p3 < -1e-9) l = Math.max(l, m3 / p3); else if (m3 < 0) continue;
        let from = NONE, to = -NONE;
        for (let wx = Math.max(this.x0, Math.ceil(x + l)), end = Math.min(this.x1, Math.floor(x + r)); wx <= end; wx++) {
          const dx = wx - x, along = dx * c + dy * s, across = dy * c - dx * s, u = Math.abs(across) / (along * wide + 1.6), far = Math.sqrt(dx * dx + dy * dy) / r1;
          const n = grain[(((across * 1.3) & 127) << 7) | ((along * 0.6 - drift) & 127)], h = (heat * (1 - 0.55 * far) * (u < 0.34 ? 1 : 0.62) - n * rough - (far > 0.84 ? (far - 0.84) * 420 : 0)) | 0, i = row | (wx & MASK);
          if (h <= 0) continue;
          if (wx < from) from = wx;
          to = wx;
          if (h > (cell[i] & 255)) cell[i] = id | h;
        }
        if (from <= to) this.span(wy & MASK, from, to, kind);
      }
    }

    // A chain of strokes through [x0, y0, x1, y1, ...].
    path(p, w, heat, kind, taper) {
      const n = p.length / 2 - 1;
      for (let i = 0; i < n; i++) {
        const a = taper ? 1 - (i / n) * taper : 1, b = taper ? 1 - ((i + 1) / n) * taper : 1;
        this.stroke(p[i * 2], p[i * 2 + 1], p[i * 2 + 2], p[i * 2 + 3], w * a, w * b, heat * a, heat * b, kind);
      }
    }

    // Lays the colours into a sheet whose corner is at (ox, oy), and whatever is only light into another.
    paint(sheet, ox, oy, rays) {
      const { W, H, pixels } = sheet, { cell, four, lo, hi, lut, light } = this, beams = rays && rays.pixels;
      for (let wy = Math.max(oy, this.y0), end = Math.min(oy + H - 1, this.y1); wy <= end; wy++) {
        const r = wy & MASK, a = Math.max(lo[r], ox), b = Math.min(hi[r], ox + W - 1);
        if (a > b) continue;
        const row = r << 10, by = (wy & 3) << 2, shift = (wy - oy) * W - ox;
        let from = NONE, to = -NONE;
        for (let x = a; x <= b; x++) {
          const i = row | (x & MASK), v = cell[i];
          if (v === 0) { if ((x & 3) === 0 && four[i >> 2] === 0) x += 3; continue; }
          if (v < light) pixels[shift + x] = lut[v + BAYER[by | (x & 3)]];
          else { beams[shift + x] = lut[v + BAYER[by | (x & 3)]]; if (from === NONE) from = x; to = x; }
        }
        sheet.touch(a - ox, wy - oy, b - ox, wy - oy);
        if (from <= to) rays.touch(from - ox, wy - oy, to - ox, wy - oy);
      }
    }
  }

  // ------------------------------------------------------------- a sheet

  // Two lights falling on the same spot
  const add = (p, q) => (0xff000000 | (Math.min(255, ((p >> 16) & 255) + ((q >> 16) & 255)) << 16) | (Math.min(255, ((p >> 8) & 255) + ((q >> 8) & 255)) << 8) | Math.min(255, (p & 255) + (q & 255))) >>> 0;

  // A see-through picture the size of the view, painted afresh each frame and laid over the canvas in one go.
  class Sheet {
    constructor() {
      this.canvas = document.createElement('canvas');
      this.g = this.canvas.getContext('2d');
      this.W = this.H = 0;
    }
    fit(W, H) {
      if (this.W === W && this.H === H) return;
      this.W = this.canvas.width = W; this.H = this.canvas.height = H;
      this.image = this.g.createImageData(W, H);
      this.pixels = new Uint32Array(this.image.data.buffer);
      this.ax = this.ay = NONE; this.bx = this.by = -1;
      this.old = null;
    }
    begin() {
      const { W, pixels, ax, ay, bx, by } = this;
      if (bx >= ax && by >= ay) { for (let y = ay; y <= by; y++) pixels.fill(0, y * W + ax, y * W + bx + 1); this.old = [ax, ay, bx, by]; } else this.old = null;
      this.ax = this.ay = NONE; this.bx = this.by = -1;
    }
    // Notes which part has been painted on. Never call it with anything outside the picture.
    touch(ax, ay, bx, by) { if (ax < this.ax) this.ax = ax; if (ay < this.ay) this.ay = ay; if (bx > this.bx) this.bx = bx; if (by > this.by) this.by = by; }
    // how: a way of compositing, if it is not simply to lie on top.
    lay(ctx, how) {
      const { ax, ay, bx, by, old } = this, any = bx >= ax && by >= ay;
      if (!any && !old) return;
      const l = any ? (old ? Math.min(ax, old[0]) : ax) : old[0], t = any ? (old ? Math.min(ay, old[1]) : ay) : old[1], r = any ? (old ? Math.max(bx, old[2]) : bx) : old[2], b = any ? (old ? Math.max(by, old[3]) : by) : old[3];
      this.g.putImageData(this.image, 0, 0, l, t, r - l + 1, b - t + 1);
      if (!any) return;
      if (how) ctx.globalCompositeOperation = how;
      ctx.drawImage(this.canvas, ax, ay, bx - ax + 1, by - ay + 1, ax, ay, bx - ax + 1, by - ay + 1);
      if (how) ctx.globalCompositeOperation = 'source-over';
    }

    // One pixel, if it is in the picture.
    dot(x, y, colour) {
      x |= 0; y |= 0;
      if (x < 0 || y < 0 || x >= this.W || y >= this.H) return;
      this.pixels[y * this.W + x] = colour;
      this.touch(x, y, x, y);
    }
    // The same, but as light: whatever is there already stays, and grows brighter.
    lit(x, y, colour) {
      if (x < 0 || y < 0 || x >= this.W || y >= this.H) return;
      const o = y * this.W + x, was = this.pixels[o];
      this.pixels[o] = was === 0 ? colour : add(was, colour);
      this.touch(x, y, x, y);
    }
    block(x, y, s, colour) {
      for (let j = Math.max(0, y), e = Math.min(this.H, y + s); j < e; j++) for (let i = Math.max(0, x), f = Math.min(this.W, x + s); i < f; i++) { this.pixels[j * this.W + i] = colour; this.touch(i, j, i, j); }
    }
  }

  GT.Field = Field;
  GT.Sheet = Sheet;
  GT.KINDS = { glow: GLOW, haze: HAZE };
  GT.DUST = DUST; GT.MURK = MURK;
  GT.G = number(GLOW); // the kinds by name: GT.G.flame, GT.Z.smoke
  GT.Z = number(HAZE);
  GT.paint = { pack, grain, polar, BAYER, NONE, slide, add };
})(window.GT = window.GT || {});
