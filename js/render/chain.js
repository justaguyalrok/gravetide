// Chain, link by link. Every link is made once for each way it can lie, flat and on its
// edge, and these are then laid along whatever line is asked for.
(function (GT) {
  'use strict';

  const TURNS = 16, CELL = 11, MID = CELL >> 1;
  const METALS = { // outline, shade, metal, gleam
    iron: ['#10161c', '#4c6068', '#8fa5a9', '#dce8df'],
    hot: ['#2a1218', '#a8391f', '#ef7f2e', '#ffe58a'],
    drowned: ['#0c0818', '#4a3079', '#8f70c8', '#dcc8ff'],
  };
  const made = {};

  function forge(metal, heavy) {
    const sheet = document.createElement('canvas'), g = sheet.getContext('2d'), [rim, shade, body, gleam] = METALS[metal];
    const long = heavy ? 3.7 : 2.7, wide = heavy ? 2.4 : 1.7, bore = heavy ? 1.3 : 1.1;
    sheet.width = TURNS * CELL; sheet.height = CELL * 2;
    for (let edge = 0; edge < 2; edge++) for (let i = 0; i < TURNS; i++) {
      const a = (i / TURNS) * Math.PI, c = Math.cos(a), s = Math.sin(a);
      const metalAt = (x, y) => {
        const u = Math.abs(x * c + y * s), v = Math.abs(y * c - x * s);
        if (edge) return u <= long - 0.9 && v <= (heavy ? 0.9 : 0.6);
        return Math.hypot(u / long, v / wide) <= 1 && Math.hypot(u / (long - bore), v / (wide - bore)) > 1;
      };
      for (let y = -MID; y <= MID; y++) for (let x = -MID; x <= MID; x++) {
        if (metalAt(x, y)) g.fillStyle = !metalAt(x, y - 1) ? gleam : !metalAt(x, y + 1) ? shade : body;
        else if (metalAt(x - 1, y) || metalAt(x + 1, y) || metalAt(x, y - 1) || metalAt(x, y + 1)) g.fillStyle = rim;
        else continue;
        g.fillRect(i * CELL + MID + x, edge * CELL + MID + y, 1, 1);
      }
    }
    return sheet;
  }

  // points: [x0, y0, x1, y1, ...]
  GT.chain = function (ctx, metal, points, heavy) {
    const key = metal + (heavy ? '+' : ''), sheet = made[key] || (made[key] = forge(metal, heavy)), gap = heavy ? 4.8 : 3.6;
    for (let edge = 0; edge < 2; edge++) { // the ones on edge run through the flat ones, so they go on top
      let along = 0, n = 0;
      for (let i = 2; i < points.length; i += 2) {
        const x = points[i - 2], y = points[i - 1], dx = points[i] - x, dy = points[i + 1] - y, l = Math.hypot(dx, dy);
        if (!l) continue;
        const turn = ((Math.round((Math.atan2(dy, dx) / Math.PI) * TURNS) % TURNS) + TURNS) % TURNS;
        for (; along <= l; along += gap) if ((n++ & 1) === edge) ctx.drawImage(sheet, turn * CELL, edge * CELL, CELL, CELL, Math.round(x + (dx * along) / l) - MID, Math.round(y + (dy * along) / l) - MID, CELL, CELL);
        along -= l;
      }
    }
  };
})(window.GT = window.GT || {});
