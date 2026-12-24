// Spatial hash for "who is near this point". Rebuilt every step around the player.
(function (GT) {
  'use strict';

  const CELL = 32, COLS = 48, ROWS = 40;

  class Grid {
    constructor(max) {
      this.head = new Int32Array(COLS * ROWS).fill(-1); // nobody anywhere, until it is built
      this.next = new Int32Array(max);
      this.x0 = 0;
      this.y0 = 0;
      this.items = null;
      this.found = [];
    }
    build(items, cx, cy) {
      this.items = items;
      this.x0 = cx - (COLS * CELL) / 2;
      this.y0 = cy - (ROWS * CELL) / 2;
      this.head.fill(-1);
      for (let i = 0; i < items.length; i++) {
        const c = this.cell(items[i].x, items[i].y);
        this.next[i] = this.head[c];
        this.head[c] = i;
      }
    }
    // Anything beyond the edge lands in the border cells, so nothing is ever lost.
    cell(x, y) {
      let c = ((x - this.x0) / CELL) | 0, r = ((y - this.y0) / CELL) | 0;
      c = c < 0 ? 0 : c >= COLS ? COLS - 1 : c;
      r = r < 0 ? 0 : r >= ROWS ? ROWS - 1 : r;
      return r * COLS + c;
    }
    // Everything whose body touches the circle. The returned array is reused by the next call.
    near(x, y, radius) {
      const out = this.found;
      out.length = 0;
      const reach = radius + 44; // widest body in the game
      const c0 = Math.max(0, ((x - reach - this.x0) / CELL) | 0), c1 = Math.min(COLS - 1, ((x + reach - this.x0) / CELL) | 0);
      const r0 = Math.max(0, ((y - reach - this.y0) / CELL) | 0), r1 = Math.min(ROWS - 1, ((y + reach - this.y0) / CELL) | 0);
      for (let r = r0; r <= r1; r++) {
        for (let c = c0; c <= c1; c++) {
          for (let i = this.head[r * COLS + c]; i >= 0; i = this.next[i]) {
            const e = this.items[i];
            if (e.hp <= 0 || e.hidden) continue;
            const dx = e.x - x, dy = e.y - y, d = radius + e.r;
            if (dx * dx + dy * dy <= d * d) out.push(e);
          }
        }
      }
      return out;
    }
    // Bodies overlapping one another shuffle apart. Only looks at the home cell and three neighbours,
    // so each pair is seen about once.
    separate(strength) {
      const { items, head, next } = this;
      for (let i = 0; i < items.length; i++) {
        const a = items[i];
        if (a.ghost) continue;
        const c = this.cell(a.x, a.y);
        let budget = 10;
        for (let k = 0; k < 4 && budget > 0; k++) {
          const cell = c + (k === 0 ? 0 : k === 1 ? 1 : k === 2 ? COLS : COLS + 1);
          if (cell >= head.length) continue;
          for (let j = k === 0 ? next[i] : head[cell]; j >= 0 && budget > 0; j = next[j]) {
            const b = items[j];
            if (b.ghost) continue;
            const dx = b.x - a.x, dy = b.y - a.y, min = (a.r + b.r) * 0.92;
            const d2 = dx * dx + dy * dy;
            if (d2 >= min * min) continue;
            budget--;
            const d = Math.sqrt(d2) || 0.01, push = ((min - d) / d) * strength;
            const share = b.mass / (a.mass + b.mass);
            a.x -= dx * push * share; a.y -= dy * push * share;
            b.x += dx * push * (1 - share); b.y += dy * push * (1 - share);
          }
        }
      }
    }
  }

  GT.Grid = Grid;
})(window.GT = window.GT || {});
