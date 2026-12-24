// What is about to happen to the keeper, and what is already on its way.
//
//   omens     by the way somebody goes about things (its brain): what shows while they wind up
//   threats   by the kind of thing it is. Each of them may have any of these:
//
//     before(v, run, h)             the ground is about to be painted
//     floor(v, F, h, x, y, time)    on the ground, under everybody's feet
//     light(L, h, x, y)             what it gives off
//     stands(h), body(ctx, h, x, y, time)   whether it stands among the bodies just now, and how
//     warn(dot, h, x, y, time)      over the dark, where nobody can miss it
//     wall(sheet, v, h, time)       a whole wall of something, over everything else
//     draw(ctx, h, x, y, time)      and itself, last of all
//     tick(v, h)                    sixty times a second
//
// Whatever can still be stepped out of is marked in coral, and nothing else ever is.
(function (GT) {
  'use strict';

  const { TAU, clamp } = GT.util;
  const { G } = GT;
  const SP = GT.sprites;
  const CORAL = GT.paint.pack('#e8705c'), CORAL_LIT = GT.paint.pack('#ffb09a');
  const { round, cos, sin, min, max } = Math;

  // ------------------------------------------------------------- winding up

  // A dotted line along the way it means to go.
  function along(dot, e, x, y, time) {
    if (e.state !== 'coil') return;
    const len = e.def.elite ? 170 : 120, slide = (time * 60) % 9;
    for (let r = 18 + slide; r < len; r += 9) { const px = round(x + e.ax * r), py = round(y + e.ay * r); dot(px - 1, py - 1, 3, 2, CORAL); dot(px, py, 1, 1, CORAL_LIT); }
  }
  const omens = {
    lunge: along, duel: along,
    stomp(dot, e, x, y, time) {
      if (e.state !== 'coil') return;
      const k = clamp(e.t / 0.95, 0, 1);
      for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU + time * 0.5; dot(round(x + cos(a) * 112), round(y + sin(a) * 112), 3, 2, i / 44 < k ? CORAL_LIT : CORAL); }
    },
  };

  // ------------------------------------------------------------- on its way

  const ripe = (h) => clamp(h.t / h.wait, 0, 1);
  // A note leaves the singer's mouth and has come down to the keeper's height a moment later.
  const aloft = (h) => 8 + max(0, h.by.eyes * 0.9 - 8) * Math.pow(max(0, 1 - h.t / 0.32), 2);

  const TONES = { sea: GT.walls.SEA, glare: GT.walls.GLARE }; // whatever does not sound like a bell
  const threats = {
    hymn: {
      tick(v, h) { if (v.near(h.x, h.y, 10)) { const up = aloft(h); v.fx.glow.stroke(h.px, h.py - up, h.x, h.y - up, 2, 2.4, 70, 104, G.coral); } },
      light: (L, h, x, y) => L.add(x, y - aloft(h), 26, 'rose', 0.5),
      draw: (ctx, h, x, y) => SP.draw(ctx, 'shot.hymn', h.t * 11, round(x), round(y - aloft(h))),
    },

    // The sound of a bell, a wave, or the earth thrown up by a great foot
    ring: {
      wall(sheet, v, h, time) {
        if (h.gaps) GT.walls.sound(sheet, h.x, h.y, h.r, h.gaps, h.gapW, h.r > h.max * 0.86, GT.walls.TAIL, time, v.ox, v.oy, 1, TONES[h.look]);
        else GT.walls.quake(sheet, h.x, h.y, h.r, h.r / h.max, (x, y) => v.fx.wet(x, y), time, v.ox, v.oy);
      },
    },

    // Where something means to come up. The inside of it is painted on the ground, and the edge laid over the dark.
    mark: {
      before(v, run, h) { if (v.ground.warn) v.ground.warn(run.land.within(h.x, h.y, h.cut || h.r), ripe(h)); },
      floor(v, F, h, x, y) { if (!v.ground.warn) F.menace(x, y, h.r, ripe(h)); },
      light: (L, h, x, y) => L.add(x, y, h.r * 1.7, 'rose', 0.4 + 0.6 * ripe(h)),
      warn(dot, h, x, y, time) {
        const n = round(h.r * 1.5), spin = Math.floor(time * 9);
        for (let i = 0; i < n * 2; i++) if (((i + spin) & 7) < 5) { const a = (i / n) * Math.PI; dot(round(x + cos(a) * h.r), round(y + sin(a) * h.r * 0.86), 2, 2, CORAL_LIT); }
      },
    },

    // The ground answers a claw.
    spike: {
      stands: (h) => h.up,
      body: (ctx, h, x, y) => SP.draw(ctx, 'spike', min(6, ((h.t - h.wait) / 0.5) * 7), x, y),
      warn(dot, h, x, y) {
        if (h.up || h.t <= h.wait - 0.42) return;
        const k = clamp((h.t - h.wait + 0.42) / 0.42, 0, 1);
        for (let j = -3; j <= 3; j++) { const half = round(8 * k * Math.sqrt(max(0, 1 - (j * j) / 12))); for (let i = -half; i <= half; i++) if (Math.abs(i) === half || ((i + j) & 1) === 0) dot(x + i, y + j, 1, 1, k > 0.7 ? CORAL_LIT : CORAL); }
      },
    },
  };

  GT.omens = omens;
  GT.threats = threats;
  GT.danger = { CORAL, CORAL_LIT, ripe };
})(window.GT = window.GT || {});
