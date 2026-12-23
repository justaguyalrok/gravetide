// The maw's jaws. They come up around the rim of a whirlpool and meet over the middle of
// it in the same moment as the bite lands, hold, and go to pieces as ink.
(function (GT) {
  'use strict';

  const { G, wild } = GT, SP = GT.sprites;
  const SNAP = 0.2, HOLD = 0.2; // seconds until they meet; seconds shut
  const DARK = '#14060f', DEEP = '#3d1026', FLESH = '#7a2238', LIT = '#c4503f', WET = '#f9a784';
  const SIZES = [0, 2, 1, 2, 0, 1, 2, 1]; // big, small, middling...: no two mouths of the sea have even teeth
  const TALL = 15; // half the height of the shut mouth, between the gums

  const lip = (u) => 4 - 9 * u * u; // where the teeth meet, a little lower in the middle

  function jaw(ctx, x, y, r, open, grow, upper) {
    const n = Math.max(7, Math.round(r / 4.4)) | 1, way = upper ? -1 : 1, half = Math.round(r);
    const root = (u) => { const c = Math.sqrt(Math.max(0, 1 - u * u)); return lip(u) + way * (TALL * grow * c + open * r * 0.74 * c); };
    const teeth = () => {
      for (let i = 0; i < n; i++) {
        const u = ((i + (upper ? 0.5 : 1)) / n) * 2 - 1;
        if (Math.abs(u) > 0.95) continue;
        const size = Math.min(2, SIZES[(i * (upper ? 1 : 3) + (upper ? 0 : 2)) & 7] + (Math.abs(u) > 0.72 ? 1 : 0) + (grow < 0.6 ? 1 : 0));
        SP.draw(ctx, (upper ? 'fang.down' : 'fang.up') + size, 0, Math.round(x + u * r), Math.round(y + root(u) + way * 2));
      }
    };
    const gum = () => {
      for (let i = -half; i <= half; i++) {
        const u = i / r, c = Math.sqrt(Math.max(0, 1 - u * u)), thick = Math.round((3 + 8 * c) * grow), bump = Math.cos(u * n * Math.PI) > 0.2 ? 1 : 0;
        const edge = Math.round(y + root(u)) - way * bump, back = edge + way * thick, top = Math.min(edge, back), px = Math.round(x) + i;
        ctx.fillStyle = DARK; ctx.fillRect(px, top - 1, 1, thick + 3);
        ctx.fillStyle = FLESH; ctx.fillRect(px, top, 1, thick + 1);
        ctx.fillStyle = DEEP; const low = Math.ceil(thick * 0.45); ctx.fillRect(px, top + thick + 1 - low, 1, low);
        ctx.fillStyle = LIT; ctx.fillRect(px, top, 1, 1);
        if (((i + 400) % 9) < 3) { ctx.fillStyle = WET; ctx.fillRect(px, top + 1, 1, 1); }
      }
    };
    if (upper) { gum(); teeth(); } else { teeth(); gum(); }
  }

  GT.jaws = {
    SNAP,
    // Called every sixtieth of a second while a whirlpool of this kind has a little time left.
    rise(v, z) {
      if (z.life - z.t > SNAP || v.past.get(z)) return;
      const j = { x: z.x, y: z.y, r: z.r * 0.92, t: SNAP - (z.life - z.t), bit: false };
      v.past.set(z, j); v.jaws.push(j);
    },
    step(v, dt) {
      const list = v.jaws;
      for (let i = list.length - 1; i >= 0; i--) {
        const j = list[i];
        if ((j.t += dt) < SNAP + HOLD) continue;
        list.splice(i, 1);
        for (let k = 0; k < 26; k++) { const u = wild(0.95), c = Math.sqrt(1 - u * u), way = k & 1 ? 1 : -1, x = j.x + u * j.r, y = j.y + lip(u) + way * (TALL + 4) * c; v.fx.glow.disc(x, y, 4 + Math.random() * 5, 120, G.ink, 3 + Math.random() * 4, 1.4, 0.5); if (k % 3 === 0) v.fx.bit('ink', x, j.y + 14, j.y + 14 - y, wild(30), wild(14), 10 + Math.random() * 40, 0.7, { g: 170 }); }
      }
    },
    draw(v, ctx, ox, oy) {
      for (const j of v.jaws) {
        const k = Math.min(1, j.t / SNAP), after = j.t - SNAP, open = after < 0 ? 1 - k * k * k : 0.1 * Math.exp(-after * 26) * Math.abs(Math.cos(after * 40)), grow = Math.min(1, 0.3 + j.t / 0.07);
        const x = j.x - ox + (after > 0 && after < 0.12 ? ((after * 60) & 1 ? 1 : -1) : 0), y = j.y - oy;
        jaw(ctx, x, y, j.r, open, grow, true); jaw(ctx, x, y, j.r, open, grow, false);
      }
    },
  };

  GT.sights = Object.assign(GT.sights || {}, {
    maw(v, e) {
      const { fx } = v, { x, y, a: r } = e, wet = fx.wet(x, y);
      let j = v.jaws.find((q) => q.x === x && q.y === y);
      if (!j) v.jaws.push(j = { x, y, r: r * 0.92 });
      j.t = Math.max(SNAP, j.t || 0);
      fx.shake(0.45); fx.stop(0.04); fx.lamp(x, y, r * 2.6, 'rose', 1, 0.4);
      for (let i = 0; i < 9; i++) { const u = wild(0.9); fx.star(x + u * r, y + lip(u), 3, 9 + Math.random() * 9, G.coral, 0.1); }
      fx.front(x, y, r * 1.4, G.coral, 0.3, { w: 4, heat: 200, rough: 0.7, from: 0.5 });
      fx.front(x, y, r * 1.3, wet ? GT.Z.spray : GT.Z.dust, 0.44, { w: 7, heat: 170, haze: true });
      fx.burst('blood', x, y, 26, 210, { z: 8, g: 300 }); fx.burst('ink', x, y, 12, 130, { z: 6 });
      if (wet) fx.splash(x, y, 1.2, 150); else { fx.traces.stain(x, y, r, r * 0.76, 'ink', 28); fx.traces.cracks(x, y, r * 0.9, 20, Math.random()); }
    },
  });
})(window.GT = window.GT || {});
