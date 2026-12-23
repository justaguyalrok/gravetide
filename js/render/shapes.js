// Hard-edged shapes. The canvas's own arcs and lines are smoothed, which looks
// wrong at this size, so these are built from whole pixels.
// Every one of them uses whatever fillStyle is already set.
(function (GT) {
  'use strict';

  const R = Math.round;

  function disc(c, cx, cy, rx, ry) {
    cx = R(cx); cy = R(cy); ry = ry === undefined ? rx : ry;
    const h = Math.ceil(ry);
    for (let y = -h; y < h; y++) {
      const v = (y + 0.5) / ry, q = 1 - v * v;
      if (q <= 0) continue;
      const w = R(rx * Math.sqrt(q));
      if (w > 0) c.fillRect(cx - w, cy + y, w * 2, 1);
    }
  }

  function ring(c, cx, cy, rx, width, ry) {
    cx = R(cx); cy = R(cy); ry = ry === undefined ? rx : ry;
    const h = Math.ceil(ry), ix = rx - width, iy = ry - width * (ry / rx);
    for (let y = -h; y < h; y++) {
      const v = (y + 0.5) / ry, q = 1 - v * v;
      if (q <= 0) continue;
      const w = R(rx * Math.sqrt(q)), u = (y + 0.5) / iy, p = iy > 0 ? 1 - u * u : -1;
      if (p <= 0 || ix <= 0) { c.fillRect(cx - w, cy + y, w * 2, 1); continue; }
      const i = Math.min(w - 1, R(ix * Math.sqrt(p)));
      c.fillRect(cx - w, cy + y, w - i, 1);
      c.fillRect(cx + i, cy + y, w - i, 1);
    }
  }

  // Simple polygon given as [x0, y0, x1, y1, ...].
  const cuts = [];
  function poly(c, p, top, bottom) {
    let lo = Infinity, hi = -Infinity;
    for (let i = 1; i < p.length; i += 2) { if (p[i] < lo) lo = p[i]; if (p[i] > hi) hi = p[i]; }
    lo = Math.max(top === undefined ? -1e9 : top, Math.round(lo)); hi = Math.min(bottom === undefined ? 1e9 : bottom, Math.round(hi));
    for (let y = lo; y < hi; y++) {
      const m = y + 0.5;
      cuts.length = 0;
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
        const ya = p[i + 1], yb = p[j + 1];
        if (ya > m !== yb > m) cuts.push(p[i] + ((m - ya) / (yb - ya)) * (p[j] - p[i]));
      }
      if (cuts.length > 2) cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) {
        const a = R(Math.min(cuts[i], cuts[i + 1])), b = R(Math.max(cuts[i], cuts[i + 1]));
        if (b > a) c.fillRect(a, y, b - a, 1);
      }
    }
  }

  // A line of square dots, joined into runs where it can be.
  function line(c, x0, y0, x1, y1, w) {
    x0 = R(x0); y0 = R(y0); x1 = R(x1); y1 = R(y1); w = w || 1;
    const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0), o = (w - 1) >> 1;
    if (dx >= dy) {
      if (x1 < x0) { let t = x0; x0 = x1; x1 = t; t = y0; y0 = y1; y1 = t; }
      let from = x0, row = y0;
      for (let x = x0; x <= x1; x++) {
        const y = dx ? R(y0 + ((x - x0) / dx) * (y1 - y0)) : y0;
        if (y !== row) { c.fillRect(from - o, row - o, x - from + w - 1, w); from = x; row = y; }
      }
      c.fillRect(from - o, row - o, x1 - from + w, w);
    } else {
      if (y1 < y0) { let t = x0; x0 = x1; x1 = t; t = y0; y0 = y1; y1 = t; }
      let from = y0, col = x0;
      for (let y = y0; y <= y1; y++) {
        const x = R(x0 + ((y - y0) / dy) * (x1 - x0));
        if (x !== col) { c.fillRect(col - o, from - o, w, y - from + w - 1); from = y; col = x; }
      }
      c.fillRect(col - o, from - o, w, y1 - from + w);
    }
  }

  // Part of a circle, drawn as a chain of blocks; for rings with gaps in them.
  function arc(c, cx, cy, r, w, from, to, W, H) {
    const step = 2 / r, o = w >> 1;
    for (let a = from; a <= to; a += step) {
      const x = R(cx + Math.cos(a) * r) - o, y = R(cy + Math.sin(a) * r) - o;
      if (x > -w && y > -w && x < W && y < H) c.fillRect(x, y, w, w);
    }
  }

  // Wedge with a rounded end, as polygon points.
  function wedge(x, y, a, half, length, start) {
    const p = [], n = Math.max(4, Math.ceil(half * 9));
    const s = start || 0, w = 1.5;
    p.push(x + Math.cos(a) * s - Math.sin(a) * -w, y + Math.sin(a) * s + Math.cos(a) * -w);
    for (let i = 0; i <= n; i++) { const g = a - half + (i / n) * half * 2; p.push(x + Math.cos(g) * length, y + Math.sin(g) * length); }
    p.push(x + Math.cos(a) * s - Math.sin(a) * w, y + Math.sin(a) * s + Math.cos(a) * w);
    return p;
  }

  GT.shapes = { disc, ring, poly, line, arc, wedge };
})(window.GT = window.GT || {});
