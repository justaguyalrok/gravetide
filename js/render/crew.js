// What the drowned do that is worth seeing: how the great ones arrive, what goes
// about with them, and every wind-up, lunge, stamp and song.
(function (GT) {
  'use strict';

  const { TAU, clamp, lerp, outCubic } = GT.util;
  const { G, Z, wild } = GT;
  const S = GT.shapes;
  const cos = Math.cos, sin = Math.sin;

  // Those with a name. eyes, mouth: where they are when it faces right. light: what it gives off, how far and how strong.
  const GREAT = {
    bosun: { eyes: [10, -33], light: ['brine', 66, 0.34], dark: G.fathom, near: G.brine, specks: 'brine' },
    oldbrute: { eyes: [19, -30], light: ['storm', 78, 0.26], dark: G.sky, near: G.storm, specks: 'oldbrute' },
    choirmaster: { eyes: [2, -52], light: ['candle', 84, 0.5], dark: G.dusk, near: G.gold, specks: 'choirmaster' },
    matriarch: { eyes: [18, -25], light: ['rose', 74, 0.36], dark: G.blush, near: G.coral, specks: 'matriarch' },
    thief: { eyes: [0, -16], light: ['lamp', 50, 0.5], dark: G.ray, near: G.gold, specks: 'thief' },
  };
  const MOUTH = { chorister: [3, -31], choirmaster: [3, -45], belfry: [-24, -58] };
  const mouthOf = (e) => { const m = MOUTH[e.def.id] || [0, -20]; return [e.x + m[0] * (e.face < 0 ? -1 : 1), e.y + m[1]]; };

  // Sand or spray, whichever it is standing on.
  function puff(fx, x, y, r, heat) { fx.haze.disc(x, y - 1, r, heat, fx.wet(x, y) ? Z.spray : Z.dust, r * 0.55, 1.3, 0.5); }

  const see = {
    // Still out of sight, but the dark leans in from wherever it is.
    arrive(v, ev) {
      const { fx } = v, d = ev.a, { W, H } = v.stage, x = clamp(ev.x, v.ox - 8, v.ox + W + 8), y = clamp(ev.y, v.oy - 8, v.oy + H + 8), g = GREAT[d.id];
      if (d.boss) {
        v.gloom = 1; fx.shake(0.55); fx.flash(0.16);
        fx.sun(x, y, 17, Math.max(W, H) * 0.62, G.ray, 2.4, { heat: 190, spin: 0.05 });
        fx.lamp(x, y + 30, 330, 'lamp', 0.9, 2.4);
        fx.front(x, y, 330, G.dusk, 1.5, { w: 30, heat: 176, rough: 0.8 });
        for (let i = 0; i < 4; i++) fx.after(i * 0.34, () => { fx.traces.dip(x + wild(60), y + 60 + wild(20), 26, 620); fx.shake(0.3); });
        return;
      }
      if (!g) return;
      fx.sun(x, y, d.rare ? 9 : 13, d.rare ? 130 : 230, g.dark, d.rare ? 0.9 : 1.6, { heat: d.rare ? 170 : 215, spin: 0.04 });
      fx.lamp(x, y, d.rare ? 90 : 190, g.light[0], 0.85, d.rare ? 0.8 : 1.5);
      if (d.rare) return;
      v.gloom = Math.max(v.gloom, 0.9); fx.shake(0.24);
      fx.front(x, y, 170, Z.murk, 1.3, { haze: true, w: 13, heat: 165 });
    },

    // A whole ring of them comes up at once.
    ring(v, ev) {
      const { fx } = v;
      v.gloom = Math.max(v.gloom, 0.85); fx.shake(0.2);
      fx.front(ev.x, ev.y, 270, G.dusk, 1, { inward: true, w: 22, heat: 170, squash: 0.82 });
      for (const e of v.run.foes) {
        if (e.rise < 0.8 || e.def.prop) continue;
        const wait = Math.random() * 0.3;
        fx.front(e.x, e.y, 13, G.deep, 0.5, { w: 2.4, heat: 190, squash: 0.5, wait });
        fx.after(wait, () => { if (fx.wet(e.x, e.y)) fx.splash(e.x, e.y, 0.3); else fx.traces.stain(e.x, e.y, 9, 5, 'wet', 18); fx.burst('violet', e.x, e.y, 4, 40, { glow: true, z: 2, g: 90 }); });
      }
    },

    // The tide goes out: a last wave of light over everything, and salt left behind on the sand.
    ebb(v, ev) {
      if (ev.a > 4) return;
      const { fx } = v, { x, y } = ev, { W, H } = v.stage;
      fx.front(x, y, W * 0.62, G.fathom, 1.5, { w: 30, heat: 168, rough: 0.8 });
      fx.front(x, y, W * 0.5, G.pale, 1.4, { w: 9, heat: 120, rough: 0.7, wait: 0.16 });
      fx.lamp(x, y - 8, 250, 'brine', 0.55, 1.8);
      for (let i = 0; i < 9; i++) { const px = x + wild(W * 0.45), py = y + wild(H * 0.45); if (!fx.wet(px, py)) fx.traces.stain(px, py, 14 + Math.random() * 12, 5 + Math.random() * 4, 'salt', 15); }
      for (let i = 0; i < 46; i++) fx.bit('brine', x + wild(W * 0.5), y + wild(H * 0.5), 0, 0, 0, 12 + Math.random() * 22, 1.2 + Math.random() * 1.4, { g: -4, drag: 0, glow: true, home: 0.1 + Math.random() * 6 });
    },

    // About to go. There is always something to see before there is something to feel.
    coil(v, ev) {
      const e = ev.a, d = e.def, { fx } = v, side = e.face < 0 ? -1 : 1;
      if (d.brain === 'stomp') {
        fx.front(e.x, e.y, 58, G.coral, 0.84, { inward: true, w: 4, heat: 150, squash: 0.6 });
        return;
      }
      if (d.brain === 'duel') { // the light runs up the blade
        fx.act(0.2, (k, f) => f.glow.stroke(e.x + side * lerp(20, 23, k), e.y + lerp(-20, -36, k), e.x + side * lerp(20, 20, k), e.y + lerp(-24, -42, k), 1.2, 1.6, 190, 235, G.bone));
        fx.after(0.2, () => { fx.star(e.x + side * 19, e.y - 42, 4, 17, G.coral, 0.3, 0, { w: 1.7 }); fx.lamp(e.x + side * 19, e.y - 42, 54, 'rose', 0.9, 0.35); });
        return;
      }
      const big = d.elite, x = e.x + side * (big ? 18 : 12), y = e.y - (big ? 25 : 18);
      fx.star(x, y, 4, big ? 17 : 8, G.coral, big ? 0.3 : 0.2, 0, { w: big ? 1.8 : 1.1 });
      if (big || !v.crowded) fx.lamp(x, y, big ? 64 : 28, 'rose', 0.8, 0.32);
      for (let i = 0; i < (big ? 4 : 2); i++) puff(fx, e.x - side * (d.r * 0.6 + i * 7), e.y + wild(3), (big ? 8 : 5) - i, 170);
      if (big) { fx.front(e.x, e.y, 58, G.coral, 0.6, { inward: true, w: 4, heat: 160, squash: 0.5 }); fx.shake(0.12); }
    },

    lunge(v, ev) {
      const e = ev.a, d = e.def, { fx } = v, big = d.elite, a = Math.atan2(e.ay, e.ax);
      for (let i = 0; i < (big ? 5 : 2); i++) puff(fx, e.x - e.ax * i * 6 + wild(4), e.y + wild(3), big ? 9 : 6, 185);
      fx.burst(fx.wet(e.x, e.y) ? 'sea' : 'sand', e.x, e.y, big ? 16 : 5, big ? 150 : 100, { z: 2 }, a + Math.PI, 0.7);
      if (fx.wet(e.x, e.y)) fx.splash(e.x, e.y, big ? 1.1 : 0.4);
      if (d.brain === 'duel') { v.cuts.push({ e, a, t: 0, x: e.x, y: e.y }); fx.shake(0.16); }
      else if (big) { fx.shake(0.28); fx.front(e.x, e.y, 40, Z.dust, 0.5, { haze: true, w: 8, heat: 170, squash: 0.5 }); }
    },

    // Two notes on the bosun's pipe, and the crew gets up.
    whistle(v, ev) {
      const e = ev.a, { fx } = v, x = e.x + (e.face < 0 ? -9 : 9), y = e.y - 28;
      for (const [r, wait] of [[44, 0], [58, 0.1], [40, 0.2], [74, 0.3]]) fx.front(x, y, r, G.pale, 0.42, { w: 2.2, heat: 190, squash: 1, rough: 0.3, wait });
      fx.lamp(x, y, 90, 'brine', 0.7, 0.6);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * TAU, px = e.x + cos(a) * 34, py = e.y + sin(a) * 24;
        fx.after(0.04 + i * 0.03, () => {
          if (fx.wet(px, py)) fx.splash(px, py, 0.6); else { fx.traces.cracks(px, py, 15, 20, Math.random()); fx.burst('sand', px, py, 6, 80, { z: 2 }); }
          fx.front(px, py, 15, G.brine, 0.34, { w: 2.4, heat: 200, squash: 0.5 });
        });
      }
    },

    // The foot comes down. The wall it throws up is drawn by walls.js, for as long as it can hurt.
    stomp(v, ev) {
      const { fx } = v, { x, y } = ev, wet = fx.wet(x, y);
      fx.shake(0.66); fx.stop(0.07);
      fx.lamp(x, y - 4, 150, 'rose', 0.9, 0.4);
      if (wet) fx.splash(x, y, 2.4, 210);
      else { fx.traces.cracks(x, y, 66, 29, Math.random()); fx.traces.stain(x, y, 24, 12, 'gouge', 27); fx.front(x, y, 60, Z.dust, 0.7, { haze: true, w: 10, heat: 190 }); }
      fx.burst(wet ? 'sea' : 'sand', x, y, 30, 200, { z: 3 });
      fx.scatter(['barnacles', 'barnacles', 'slate'], x, y, 20, 110);
      for (let i = 0; i < 16; i++) { const a = Math.random() * TAU, r = 20 + Math.random() * 50; fx.bit(wet ? 'sea' : 'sand', x + cos(a) * r, y + sin(a) * r, 1, 0, 0, 90 + Math.random() * 90, 0.6, { size: 2, g: 420 }); }
    },

    sing(v, ev) {
      const e = ev.a, { fx } = v, [x, y] = mouthOf(e);
      if (e.def.elite) { fx.front(x, y, 62, G.gold, 0.66, { inward: true, w: 4, heat: 190, squash: 1 }); fx.lamp(x, y, 110, 'candle', 0.7, 0.8); }
      else if (!v.crowded) fx.front(x, y, 20, G.coral, 0.6, { inward: true, w: 1.8, heat: 150, squash: 1 });
    },

    // Every note of a volley is an event of its own, all in the one moment: one breath will do for them.
    hymn(v, ev) {
      const e = ev.a, { fx } = v, d = e.def, [x, y] = mouthOf(e);
      if (v.breath === e && v.breathAt === v.clock) return;
      v.breath = e; v.breathAt = v.clock;
      if (d.id === 'chorister') { fx.front(x, y, 12, G.bone, 0.2, { w: 1.6, heat: 150, squash: 1 }); fx.burst('fire', x, e.y, 3, 50, { glow: true, z: -MOUTH.chorister[1], g: 60 }); return; }
      fx.front(x, y, d.boss ? 70 : 46, G.gold, 0.34, { w: 4, heat: 190, squash: 1 });
      fx.star(x, y, 12, d.boss ? 40 : 30, G.coral, 0.2, undefined, { w: 1.6 });
      fx.lamp(x, y, 120, 'rose', 0.9, 0.35); fx.shake(0.1);
    },

    hymnhit(v, ev) {
      const { fx } = v, { x, y } = ev;
      fx.star(x, y - 8, 7, 20, G.coral, 0.17); fx.lamp(x, y - 8, 50, 'rose', 0.8, 0.2);
      fx.burst('fire', x, y, 9, 110, { glow: true, z: 8, g: 160 });
    },

    // Old Belfry has chosen where to come up. The sand knows it first.
    mark(v, ev) {
      const { fx } = v, { x, y } = ev, wet = fx.wet(x, y);
      if (!wet) fx.traces.cracks(x, y, 50, 24, Math.random());
      fx.act(0.62, (k, f) => {
        const a = Math.random() * TAU, r = 48 * Math.sqrt(Math.random()), px = x + cos(a) * r, py = y + sin(a) * r * 0.8;
        f.bit(wet ? 'sea' : 'sand', px, py, 1, 0, 0, 60 + 130 * k, 0.4, { size: 2, g: 420 });
        if (Math.random() < 0.3 + k * 0.5) f.glow.stroke(px, py, px + wild(2), py - 6 - 22 * k * Math.random(), 1.6, 0.6, 130 + 70 * k, 40, G.coral);
        if (wet) f.traces.dip(px, py, 6, 200);
        f.shake(0.1 + 0.2 * k);
      });
    },

    // What it is about to do can be read off the tower before the claws move.
    boss(v, ev) {
      const e = v.run.boss, { fx } = v;
      if (!e) return;
      const side = e.face < 0 ? -1 : 1, { x, y } = ev;
      if (ev.a === 'slam') { fx.star(x + side * 66, y - 62, 4, 26, G.coral, 0.34, 0, { w: 2.2 }); fx.lamp(x + side * 66, y - 62, 80, 'rose', 0.9, 0.4); }
      else if (ev.a === 'toll' || ev.a === 'call') { fx.star(x - side * 24, y - 92, 6, 24, ev.a === 'toll' ? G.gold : G.deep, 0.4, 0, { w: 2 }); fx.lamp(x - side * 24, y - 92, 110, ev.a === 'toll' ? 'lamp' : 'violet', 0.9, 0.5); }
      else if (ev.a === 'vigil') { fx.sun(x - side * 22, y - 56, 15, 120, G.ray, 1.2, { heat: 190, spin: 0.06 }); fx.front(x, y, 70, fx.wet(x, y) ? Z.spray : Z.dust, 0.7, { haze: true, w: 9, heat: 180 }); fx.shake(0.3); }
    },
  };

  // The first good look she gets at one of the great: two lights come on in the dark.
  function meet(v, e, g) {
    const { fx } = v, side = e.face < 0 ? -1 : 1, x = e.x + g.eyes[0] * side, y = e.y + g.eyes[1];
    fx.star(x, y, 4, e.def.rare ? 13 : 24, e.def.rare ? G.gold : G.coral, 0.42, 0, { w: 2 });
    fx.lamp(x, y, 90, e.def.rare ? 'lamp' : 'rose', 0.9, 0.6);
    fx.front(e.x, e.y, 46, g.near, 0.5, { w: 3, heat: 190, squash: 0.5 });
  }

  // What goes about with each of them.
  const about = {
    bosun(v, e, now) { // he has never quite drained
      const { fx } = v, side = e.face < 0 ? -1 : 1;
      if (now % 3 === 0) fx.haze.disc(e.x + wild(13), e.y + wild(3), 4 + Math.random() * 4, 96, Z.murk, 2.4, 1.3, 0.5);
      if (now % 9 === 0) fx.bit('sea', e.x + wild(9), e.y, 14 + Math.random() * 14, 0, 0, 0, 0.5, { g: 200 });
      if (e.state === 'move' && now % 13 === 0) { v.heel = !v.heel; fx.traces.print(e.x + (v.heel ? 4 : -4), e.y + 1, 'wet', 24); }
      if (now % 46 === 0) fx.star(e.x + side * 19, e.y - 42, 4, 6, G.bone, 0.16, 0, { w: 1 });
    },
    oldbrute(v, e, now) { // whatever he treads on stays trodden on
      const { fx } = v, step = Math.floor(e.anim * e.def.fps / 3);
      if (e.state === 'move' && step !== e.trod) {
        e.trod = step;
        const x = e.x + (step & 1 ? 11 : -11), y = e.y;
        if (fx.wet(x, y)) { fx.traces.dip(x, y, 11, 460); fx.haze.disc(x, y, 9, 180, Z.spray, 4, 1.3, 0.5); } else { fx.traces.stain(x, y, 9, 4, 'gouge', 24); fx.haze.disc(x, y, 11, 165, Z.dust, 5, 1.3, 0.5); fx.burst('sand', x, y, 4, 60, { z: 2 }); }
        fx.shake(0.12);
      }
      if (e.state === 'coil') { // the pebbles know what is coming
        const k = clamp(e.t / 0.95, 0, 1), a = Math.random() * TAU, r = 14 + Math.random() * 74;
        fx.bit(fx.wet(e.x, e.y) ? 'sea' : 'sand', e.x + cos(a) * r, e.y + sin(a) * r, 0, 0, 0, 40 + 80 * k, 0.4, { g: 420, size: k > 0.5 ? 2 : 1 });
        if (now % 4 === 0) fx.bit('sand', e.x + wild(16), e.y, 8 + Math.random() * 8, 0, 0, 0, 0.4, { g: 300 });
        fx.shake(0.05 + 0.14 * k);
      }
    },
    choirmaster(v, e, now) { // candles, and a hem dipped in something that is not water
      const { fx } = v, side = e.face < 0 ? -1 : 1;
      if (now % 3 === 0) fx.glow.disc(e.x + wild(9), e.y - 8 + wild(2), 2.5 + Math.random() * 2, 110, G.ink, 2, 1.4, 0.4);
      if (now % 7 === 0) fx.bit('spark', e.x + (Math.random() < 0.5 ? -11 : 10) * side, e.y, 70, wild(5), 0, 16, 1.1, { glow: true, g: -10, drag: 0, home: 0.1 + Math.random() * 6 });
      if (now % 5 === 0) fx.haze.disc(e.x + wild(9), e.y - 66, 3, 84, Z.smoke, 3, 1.3, 0.4);
    },
    matriarch(v, e) { // she draws a line under wherever she has been
      const { fx } = v, p = v.past.get(e), quick = e.state === 'lunge';
      if (p && Math.hypot(p.x - e.x, p.y - e.y) < 40) {
        if (fx.wet(e.x, e.y)) { fx.traces.dip(e.x, e.y, 9, quick ? 420 : 150); if (quick) fx.haze.disc(e.x, e.y, 9, 200, Z.spray, 4, 1.3, 0.5); }
        else fx.traces.gouge(p.x, p.y + 1, e.x, e.y + 1, quick ? 4 : 2, quick ? 28 : 20);
      }
      v.past.set(e, { x: e.x, y: e.y });
      if (Math.random() < 0.2) fx.bit('fire', e.x + wild(26), e.y, 14 + Math.random() * 12, 0, 0, 14, 0.8, { glow: true, g: -8, drag: 0, home: 0.1 + Math.random() * 6 });
    },
    thief(v, e, now) { // and all of it glitters
      const { fx } = v;
      if (now % 11 === 0) fx.star(e.x + wild(9), e.y - 8 - Math.random() * 14, 4, 6, G.gold, 0.16, 0, { w: 1 });
      if (now % 5 === 0) fx.bit('thief', e.x + wild(5), e.y, 12, wild(20), wild(14), 40, 0.6, { glow: true });
      if (now % 4 === 0) puff(fx, e.x - e.face * 6, e.y, 4, 120);
    },
  };

  // Sixty times a second
  function tick(v, run) {
    const { fx } = v, now = v.ticks;
    for (const e of run.foes) {
      const d = e.def;
      if (d.prop || d.boss || !v.near(e.x, e.y, 30)) continue;
      const g = GREAT[d.id];
      if (g && e.rise <= 0) {
        if (!v.met.has(e) && v.near(e.x, e.y, -12)) { v.met.add(e); meet(v, e, g); }
        about[d.id](v, e, now);
      }
      if (e.stun > 0) continue;
      if (e.state === 'lunge') { // too quick to follow: only the line of it is left
        const big = d.elite, duel = d.brain === 'duel', h = duel ? 20 : big ? 13 : 8, back = duel ? 6 : big ? 30 : 16, kind = duel ? G.fathom : G.blush, wide = duel ? 13 : big ? 8 : 4;
        for (let i = big ? -2 : -1; i <= (big ? 2 : 1); i++) {
          const o = (i * wide) / (big ? 2 : 1), ox = -e.ay * o - e.ax * back, oy = e.ax * o - e.ay * back - h;
          fx.glow.stroke(e.px + ox, e.py + oy, e.x + ox, e.y + oy, 0.7, 0.9, 110, i & 1 ? 120 : 168, kind);
        }
        if (now % 2 === 0) puff(fx, e.x - e.ax * back, e.y, big ? 8 : 5, 170);
        if (big) {
          const wet = fx.wet(e.x, e.y);
          for (const s of [-1, 1]) fx.bit(wet ? 'sea' : 'sand', e.x + e.ax * 20, e.y + e.ay * 20, 3, -e.ay * s * 110 + wild(30), e.ax * s * 80 + wild(20), 70 + Math.random() * 60, 0.45, { size: 2 });
          fx.shake(0.12);
        }
        if (duel && now % 5 === 0) { const p = GT.blows.look(e); v.ghosts.push({ name: p.name, frame: p.frame, x: e.x, y: e.y, flip: e.face < 0, t: 0, first: null, then: null, bright: 0.42 }); }
      } else if (e.state === 'cast') { // drawing breath
        const big = d.elite, k = clamp(e.t / 0.7, 0, 1), [x, y] = mouthOf(e);
        fx.glow.disc(x, y, 1 + k * (big ? 5 : 2.6), 90 + 120 * k, G.coral, undefined, 1.8);
        if (now % (big ? 1 : 3) === 0) { const a = Math.random() * TAU, r = (big ? 34 : 15) * (1.1 - k * 0.5); fx.glow.stroke(x + cos(a) * r, y + sin(a) * r, x + cos(a) * r * 0.6, y + sin(a) * r * 0.6, 0.6, 1.2, 70, 170, big && now & 1 ? G.gold : G.coral); }
      }
    }
    // Clods and spray off the wall of a stamp, and shivers in the water where the bell's rings pass over it
    for (const h of run.hostile) {
      if (h.kind !== 'ring') continue;
      const quake = !h.gaps;
      for (let i = 0; i < (quake ? 5 : 4); i++) {
        const a = Math.random() * TAU, x = h.x + cos(a) * h.r, y = h.y + sin(a) * h.r;
        if (!v.near(x, y, 0) || h.gaps && h.gaps.some((q) => Math.abs(GT.util.turn(a, q)) < h.gapW)) continue;
        const wet = fx.wet(x, y);
        if (wet) fx.traces.dip(x, y, quake ? 6 : 4, quake ? 330 : 190);
        if (quake) { puff(fx, x, y, 7, 150); fx.bit(wet ? 'sea' : 'sand', x, y, 5, cos(a) * 50, sin(a) * 36, 90 + Math.random() * 70, 0.5, { size: 2, g: 340 }); if (!wet && i < 2) fx.traces.spot(x | 0, y | 0, 4, 20); }
        else if (!wet && i === 0) puff(fx, x, y, 4, 96);
      }
    }
  }

  // The glimmer they carry, so that they can be told from the crowd
  function light(v, L, run, q) {
    for (const e of run.foes) {
      const g = GREAT[e.def.id];
      if (!g && e.state !== 'cast' || e.sx === undefined || !v.near(e.x, e.y, 60)) continue;
      if (g) L.add(e.x - q.ox, e.y - q.oy + g.eyes[1] * 0.6, g.light[1], g.light[0], g.light[2]);
      if (e.state === 'cast' && (g || !v.crowded)) { const [x, y] = mouthOf(e); L.add(x - q.ox, y - q.oy, (g ? 80 : 36) * clamp(e.t / 0.6, 0.2, 1), 'rose', 0.7); }
    }
  }

  // ------------------------------------------------------------- drawn after the dark

  const DRAWN = 0.1, CUT = DRAWN + 0.36; // seconds before the blade moves, and until the last of it has gone
  // A crescent from angle a to angle b, thickest a little behind its leading end.
  function crescent(ctx, x, y, r, a, b, thick, squash, H) {
    const n = 14, out = [], inn = [];
    for (let i = 0; i <= n; i++) {
      const u = i / n, g = a + (b - a) * u, w = thick * Math.pow(sin(Math.PI * Math.pow(u, 1.5)), 0.8), c = cos(g), s = sin(g) * squash;
      out.push(x + c * r, y + s * r); inn.push(y + s * (r - w), x + c * (r - w));
    }
    S.poly(ctx, out.concat(inn.reverse()), 0, H);
  }
  const STEEL = [['#1c5a62', 12], ['#5fb8a6', 9], ['#c8f5dc', 6], ['#ffffff', 3]];

  function bright(v, ctx, run, q) {
    // The bosun's cutlass, once across
    for (const c of v.cuts) {
      const t = c.t - DRAWN;
      if (c.e.state === 'lunge' && c.e.hp > 0) { c.x = c.e.x; c.y = c.e.y; }
      const turned = c.e.face < 0 ? -1 : 1, head = c.a + turned * lerp(-2.3, 1.3, outCubic(clamp(t / 0.2, 0, 1))), tail = c.a + turned * lerp(-2.3, 1.2, outCubic(clamp((t - 0.07) / 0.27, 0, 1))), x = c.x - q.ox + cos(c.a) * 7, y = c.y - q.oy - 19 + sin(c.a) * 5;
      if (t <= 0 || Math.abs(head - tail) < 0.05) continue;
      const thin = 1 - clamp((t - 0.16) / 0.2, 0, 1) * 0.7;
      for (const [colour, w] of STEEL) { ctx.fillStyle = colour; crescent(ctx, x, y, 35 - (12 - w) * 0.35, tail, head, w * thin, 0.86, q.H); }
    }
    // The choirmaster's halo: twelve strokes of gold, which turn faster and redden as he fills his lungs
    for (const e of run.foes) {
      if (e.def.id !== 'choirmaster' || e.dx === undefined || e.hp <= 0) continue;
      const cast = e.state === 'cast' ? clamp(e.t / 0.7, 0, 1) : 0, x = e.dx - (e.face < 0 ? -1 : 1), y = e.dy - 58, r = 21 - cast * 4, a0 = q.time * 0.7 + cast * cast * 5;
      for (let i = 0; i < 12; i++) {
        const a = a0 + (i / 12) * TAU, long = i % 3 === 0 ? 5 : 2 + cast * 2;
        ctx.fillStyle = cast > 0.5 ? (i % 3 ? '#e8705c' : '#ffe0c4') : i % 3 ? '#c27f25' : '#ffe58a';
        S.line(ctx, x + cos(a) * r, y + sin(a) * r, x + cos(a) * (r + long), y + sin(a) * (r + long), 1);
      }
    }
  }

  GT.sights = Object.assign(GT.sights || {}, see);
  GT.crew = { tick, light, bright, mouthOf, CUT };
})(window.GT = window.GT || {});
