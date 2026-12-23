// Water thrown up by something going off beneath it: fingers that climb, hang, come
// apart into drops and fall back.
(function (GT) {
  'use strict';

  const { G, Z, wild } = GT, { TAU } = GT.util, { pack } = GT.paint;
  const PULL = 820, BEADS = 16, LIFE = 1.15;
  const RIM = pack('#23153f'), SHADE = pack('#54398c'), BODY = pack('#8a6bc6'), LIT = pack('#c9b2f4'), FOAM = pack('#fdf6ff');
  const spots = Array.from({ length: BEADS + 1 }, () => ({ x: 0, y: 0, s: 0 }));

  function ball(sheet, cx, cy, r, colour) {
    if (r < 0.4) return;
    const { W, H, pixels } = sheet, x = Math.round(cx), y = Math.round(cy), n = Math.ceil(r), q = (r + 0.3) * (r + 0.3);
    for (let j = Math.max(-n, -y); j <= n && y + j < H; j++) {
      if (q < j * j) continue;
      const half = Math.floor(Math.sqrt(q - j * j)), a = Math.max(0, x - half), b = Math.min(W - 1, x + half);
      if (a > b) continue;
      const row = (y + j) * W;
      pixels.fill(colour, row + a, row + b + 1);
      sheet.touch(a, y + j, b, y + j);
    }
  }

  // Where every bead of a finger is, `t` after it left the water. Returns how many are still up.
  function lay(p, f, t) {
    const thin = 1 - Math.min(0.6, t * 0.92), apart = Math.max(0, t - 0.22);
    let up = 0;
    for (let j = 1; j <= BEADS; j++) {
      const q = j / BEADS, z = f.vz * q * t - (PULL * t * t) / 2, b = spots[j], loose = f.odd[j];
      if (z <= 0) { b.s = 0; continue; }
      up++;
      b.x = p.x + f.x + f.vx * q * t + loose * apart * 26;
      b.y = p.y + f.y + f.vy * q * t - z + f.odd[BEADS - j] * apart * 16;
      b.s = f.s * (1.08 - 0.66 * q + (j === BEADS ? 0.2 : 0)) * thin * (0.86 + loose * 0.24) * (j % 3 !== 1 ? Math.max(0, 1 - apart * 4.2) : 1);
    }
    return up;
  }

  GT.spout = {
    rise(v, x, y, r) {
      const { fx } = v, big = Math.sqrt(r / 52), turned = Math.random() * TAU, fingers = [];
      for (let i = 0; i < 15; i++) {
        const inner = i < 5, a = turned + (inner ? i / 5 : (i - 5 + wild(0.3)) / 10) * TAU, out = (inner ? 14 + Math.random() * 16 : 58 + Math.random() * 58) * big, c = Math.cos(a), s = Math.sin(a);
        fingers.push({ x: c * r * (inner ? 0.12 : 0.27), y: s * r * (inner ? 0.08 : 0.2), vx: c * out, vy: s * out * 0.8, vz: (inner ? 320 + Math.random() * 110 : 180 + Math.random() * 110) * big, s: (inner ? 6.8 : 4.8) * big, late: Math.random() * 0.05, odd: Array.from({ length: BEADS + 1 }, () => wild(1)) });
      }
      fingers.sort((p, q) => p.y - q.y);
      const p = { x, y, t: 0, fingers };
      v.spouts.push(p);
      fx.act(LIFE, () => {
        if (p.t < 0.24) for (let i = 0; i < 5; i++) fx.glow.disc(x + wild(r * 0.4), y + wild(r * 0.2) - 2, (5 + Math.random() * 5) * big, 200 - p.t * 500, G.cold, (4 + Math.random() * 4) * big, 1.5, 0.4);
        // Drops coming down
        for (const f of fingers) for (let j = 4; j <= BEADS; j += 3) {
          const land = (2 * f.vz * (j / BEADS)) / PULL, t = p.t - f.late;
          if (t < land || t - land > 1 / 60 || t < 0.3) continue;
          const px = x + f.x + f.vx * (j / BEADS) * land, py = y + f.y + f.vy * (j / BEADS) * land;
          if (fx.wet(px, py)) fx.traces.dip(px, py, 2, 150);
          fx.haze.disc(px, py, 3.6, 170, Z.spray, 1.8, 1.3, 0.4);
        }
      });
    },
    step(v, dt) { const l = v.spouts; for (let i = l.length - 1; i >= 0; i--) if ((l[i].t += dt) >= LIFE) l.splice(i, 1); },
    draw(v, sheet, ox, oy) {
      for (const p of v.spouts) for (const f of p.fingers) {
        const t = p.t - f.late;
        if (t < 0 || !lay(p, f, t)) continue;
        const young = t < 0.07, old = t > 0.62;
        for (let j = 1; j <= BEADS; j++) { const b = spots[j]; if (b.s > 0.7) ball(sheet, b.x - ox, b.y - oy, b.s + 1, RIM); }
        for (let j = 1; j <= BEADS; j++) { const b = spots[j]; if (b.s > 0.7) ball(sheet, b.x - ox, b.y - oy, b.s, young ? LIT : SHADE); }
        for (let j = 1; j <= BEADS; j++) { const b = spots[j]; if (b.s > 1) ball(sheet, b.x - ox - b.s * 0.22, b.y - oy - b.s * 0.24, b.s * 0.76, young ? FOAM : BODY); }
        for (let j = 1; j <= BEADS; j++) { const b = spots[j], tip = j > BEADS - 3; if (b.s > 1) ball(sheet, b.x - ox - b.s * 0.34, b.y - oy - b.s * 0.38, b.s * (tip ? 0.6 : 0.36), young || (tip && !old) ? FOAM : LIT); }
      }
    },
  };
})(window.GT = window.GT || {});
