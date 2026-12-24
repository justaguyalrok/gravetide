// What the night leaves behind on the ground: scorched sand, puddles, gouges and
// footprints, which fade or are washed away; and the waves that run across the water.
// Like the ground, both cover 1024 by 1024 pixels of the world and then repeat.
(function (GT) {
  'use strict';

  const SIZE = 1024, MASK = SIZE - 1;
  const { grain, NONE, slide } = GT.paint;
  const { clamp, TAU } = GT.util;

  // Marks: one byte a pixel, kind << 5 | strength. The painters of the ground know what each kind looks like.
  const MARK = { scorch: 0, wet: 1, ink: 2, ash: 3, gouge: 4, lip: 5, slime: 6, salt: 7 };
  const STAY = 1.3; // seconds between one strength and the next, of which there are 31

  // Waves: a cell to every two pixels, each knowing its height now and a moment ago.
  const N = 512, WMASK = N - 1, PAD = 16;
  const layer = () => ({ cell: new Int16Array(N * N), lo: new Int32Array(N).fill(NONE), hi: new Int32Array(N).fill(-NONE) });

  class Traces {
    constructor() {
      this.marks = new Uint8Array(SIZE * SIZE);
      this.used = new Uint8Array(SIZE); // rows with any mark in them
      this.now = layer(); this.was = layer();
      this.row = new Int16Array(4096); this.above = new Int16Array(4096); this.still = new Int16Array(4096);
      this.x0 = this.y0 = 0; this.x1 = this.y1 = -1;
      this.next = 0; this.share = 0;
    }
    clear() {
      this.marks.fill(0); this.used.fill(0);
      for (const l of [this.now, this.was]) { l.cell.fill(0); l.lo.fill(NONE); l.hi.fill(-NONE); }
    }

    cover(ox, oy, W, H) {
      const x0 = (ox >> 1) - PAD, y0 = (oy >> 1) - PAD, x1 = Math.min(x0 + N - 2, ((ox + W) >> 1) + PAD), y1 = Math.min(y0 + N - 2, ((oy + H) >> 1) + PAD);
      if (x0 === this.x0 && y0 === this.y0 && x1 === this.x1 && y1 === this.y1) return;
      slide(this.now, 9, this, x0, y0, x1, y1);
      slide(this.was, 9, this, x0, y0, x1, y1);
      this.x0 = x0; this.y0 = y0; this.x1 = x1; this.y1 = y1;
    }

    // A few rows of marks fade each tick, so that the whole shore is gone over once in STAY seconds.
    // under(i): whether there is water over a spot of the map.
    step(under) {
      const { marks, used } = this;
      this.share += SIZE / (STAY * 60);
      for (; this.share >= 1; this.share--) {
        const y = this.next = (this.next + 389) & MASK; // scattered, so that no line is seen to sweep down
        if (!used[y]) continue;
        let any = 0;
        for (let i = y << 10, e = i + SIZE; i < e; i++) {
          const m = marks[i];
          if (!m) continue;
          const s = (m & 31) - (under(i) ? 9 : 1); // the sea makes short work of them
          marks[i] = s > 0 ? (m & 224) | s : 0;
          any |= marks[i];
        }
        used[y] = any ? 1 : 0;
      }
    }

    // ------------------------------------------------ marks, in world terms

    spot(x, y, kind, strength) {
      const i = ((y & MASK) << 10) | (x & MASK);
      if ((this.marks[i] & 31) > strength) return;
      this.marks[i] = (kind << 5) | strength;
      this.used[y & MASK] = 1;
    }
    // A stain with a ragged edge. strength runs from 1 to 31.
    stain(x, y, rx, ry, name, strength, ragged) {
      const kind = MARK[name], rough = ragged === undefined ? 0.7 : ragged;
      x = Math.round(x); y = Math.round(y);
      for (let j = -Math.ceil(ry); j <= ry; j++) for (let i = -Math.ceil(rx); i <= rx; i++) {
        const d = (i * i) / (rx * rx) + (j * j) / (ry * ry);
        if (d > 1) continue;
        const s = ((1 - d) * 1.5 - (grain[(((y + j) & 127) << 7) | ((x + i) & 127)] / 255) * rough) * strength;
        if (s >= 1) this.spot(x + i, y + j, kind, Math.min(31, s | 0));
      }
    }
    // A furrow, dark along its length with a lit lip below.
    gouge(xa, ya, xb, yb, w, strength) {
      const n = Math.max(1, Math.ceil(Math.max(Math.abs(xb - xa), Math.abs(yb - ya))));
      for (let k = 0; k <= n; k++) {
        const t = k / n, x = Math.round(xa + (xb - xa) * t), y = Math.round(ya + (yb - ya) * t), s = strength - ((grain[((y & 127) << 7) | (x & 127)] * 7) >> 8);
        if (s < 1) continue;
        for (let i = 0; i < w; i++) this.spot(x, y - i, MARK.gouge, s);
        this.spot(x, y + 1, MARK.lip, Math.max(1, s - 6));
      }
    }
    // Cracks running out from a blow.
    cracks(x, y, r, strength, seed) {
      const n = 6 + Math.round(r / 24), h = (i) => GT.util.hash(i, (seed * 997) | 0, 31);
      for (let i = 0; i < n; i++) {
        let a = (i / n) * TAU + h(i) * 0.7, px = x + Math.cos(a) * r * 0.1, py = y + Math.sin(a) * r * 0.08;
        const legs = 4, far = r * (0.6 + h(i + 40) * 0.5);
        for (let j = 0; j < legs; j++) {
          a += (h(i * 9 + j + 80) - 0.5) * 1.1;
          const qx = px + (Math.cos(a) * far) / legs, qy = py + (Math.sin(a) * far * 0.8) / legs;
          this.gouge(px, py, qx, qy, j < 2 && r > 40 ? 2 : 1, strength - j * 4);
          px = qx; py = qy;
        }
      }
    }
    // A footprint or a claw mark: a couple of pixels, no more.
    print(x, y, name, strength) { x = Math.round(x); y = Math.round(y); for (let i = 0; i < 3; i++) this.spot(x + i - 1, y, MARK[name], strength); }

    // ------------------------------------------------ waves

    // Pushes the water down over a patch r pixels wide; the ring that spreads from it does the rest.
    dip(x, y, r, push) {
      const { cell, lo, hi } = this.now, cx = x / 2, cy = y / 2, q = Math.max(0.8, r / 2);
      for (let j = Math.max(this.y0 + 1, Math.ceil(cy - q)), e = Math.min(this.y1 - 1, Math.floor(cy + q)); j <= e; j++) {
        const v = (j - cy) / q, half = q * Math.sqrt(Math.max(0, 1 - v * v)), a = Math.max(this.x0 + 1, Math.ceil(cx - half)), b = Math.min(this.x1 - 1, Math.floor(cx + half));
        if (a > b) continue;
        const s = j & WMASK;
        for (let i = a; i <= b; i++) { const u = (i - cx) / q, k = (s << 9) | (i & WMASK); cell[k] = clamp(cell[k] - push * (1 - (u * u + v * v) * 0.7), -900, 900); }
        if (a < lo[s]) lo[s] = a;
        if (b > hi[s]) hi[s] = b;
      }
    }

    flow() {
      const a = this.now, b = this.was, now = a.cell, was = b.cell, { x0, x1, y0, y1 } = this;
      for (let y = y0 + 1; y < y1; y++) {
        const r = y & WMASK, p = (y - 1) & WMASK, q = (y + 1) & WMASK;
        let l = Math.min(a.lo[p], a.lo[r], a.lo[q]) - 1, h = Math.max(a.hi[p], a.hi[r], a.hi[q]) + 1;
        if (b.lo[r] < l) l = b.lo[r];
        if (b.hi[r] > h) h = b.hi[r];
        if (l > h) continue;
        if (l <= x0) l = x0 + 1;
        if (h >= x1) h = x1 - 1;
        const row = r << 9, up = p << 9, down = q << 9;
        let na = NONE, nb = -NONE;
        for (let x = l; x <= h; x++) {
          const i = x & WMASK;
          let v = ((now[row | ((x - 1) & WMASK)] + now[row | ((x + 1) & WMASK)] + now[up | i] + now[down | i]) >> 1) - was[row | i];
          v -= v >> 4;
          if (v > -5 && v < 5) { was[row | i] = 0; continue; }
          was[row | i] = v;
          if (na === NONE) na = x;
          nb = x;
        }
        b.lo[r] = na; b.hi[r] = nb;
      }
      this.now = b; this.was = a;
    }

    // Heights along one row of the view, ready to be added to the glint of the water. The row before it stays good for one more call.
    across(wy, camX, W) {
      const { cell, lo, hi } = this.now, r = (wy >> 1) & WMASK, q = ((wy + 1) >> 1) & WMASK, row = this.above;
      this.above = this.row; this.row = row;
      const l = Math.min(lo[r], lo[q]), h = Math.max(hi[r], hi[q]);
      if (l > h) return this.still;
      const a = Math.max(0, l * 2 - 1 - camX), b = Math.min(W - 1, h * 2 + 1 - camX), p = r << 9, s = q << 9;
      row.fill(0, 0, W);
      for (let x = a; x <= b; x++) { const wx = camX + x, i = (wx >> 1) & WMASK, j = ((wx + 1) >> 1) & WMASK; row[x] = (cell[p | i] + cell[p | j] + cell[s | i] + cell[s | j]) >> 2; }
      return row;
    }
  }

  GT.Traces = Traces;
})(window.GT = window.GT || {});
