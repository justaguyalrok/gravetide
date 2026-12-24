// The Patience: a whale that has been dead for forty winters, with the ship that harpooned it still on its back.
//
//   sail     circles you, cutting a lead through the ice as she goes; only the wreck is in reach
//   dive     goes under, follows you, and comes up where you were standing
//   beached  lies there on the ice, open to attack, while the sea she brought up runs out in waves; snaps at whoever is in front of her
//   ram      takes a line on you and follows it to the end, and the worse her temper the sooner she turns for another
//   spout    ice falls out of the sky
//   song     rings of sound that break every dark plate they pass over; stand on pale ice
//   volley   the harpooners on her deck, one after another
//   crew     the rest of them, over the side
//
// And whatever she is about, somebody at her rail has a harpoon ready.
(function (GT) {
  'use strict';

  const { TAU, clamp, turn } = GT.util;
  const DECK = 46; // how far above the ice the harpooners stand
  const BREACH = 52; // how much room she needs to come up in
  const JAW = 42; // how far in front of the middle of her the hinge of it is
  const HOLE = 44; // and how much ice she takes with her
  const RAIL = [2.4, 1.7, 1.1]; // seconds from one harpoon at the rail to the next, in each of her tempers

  function enter(run, e, state) {
    e.state = state;
    e.t = 0;
    e.done = 0;
    run.emit('boss', e.x, e.y, state);
  }
  function sail(run, e) {
    enter(run, e, 'sail');
    e.rest = [1.5, 1.15, 0.8][e.phase] * run.rng.range(0.85, 1.2) * run.difficulty.rest;
  }

  function pickNext(run, e, d) {
    const p = e.phase, since = e.since || (e.since = {}), ready = (id, n) => (since[id] === undefined ? 9 : since[id]) >= n;
    const options = [
      { id: 'dive', weight: ready('dive', 2) ? 4 : 0.6 },
      { id: 'ram', weight: d > 190 ? 4 : 1.6 },
      { id: 'spout', weight: 2.4 },
      { id: 'song', weight: ready('song', 3) ? (p ? 3 : 1.6) : 0 },
      { id: 'volley', weight: 2.2 },
      { id: 'crew', weight: run.foes.length < 60 && ready('crew', 3) ? 1.8 : 0.2 },
    ].filter((o) => o.id !== e.last);
    const { id } = run.rng.weighted(options);
    for (const o of ['dive', 'song', 'crew']) since[o] = o === id ? 0 : (since[o] === undefined ? 9 : since[o]) + 1;
    e.last = id;
    return id;
  }

  // Ice from above, a moment after its shadow.
  function icicle(run, e, x, y, wait) {
    run.hostile.push({ kind: 'icicle', x, y, r: 12, wait, damage: 16, t: 0, up: false, look: run.rng(), by: e.def });
  }
  // One ring of her song.
  GT.sing = function (run, e, n) {
    run.hostile.push({ kind: 'song', x: e.x, y: e.y, r: 30, speed: 132, max: 430, t: 0, n, by: e.def });
    run.emit('song', e.x, e.y, n);
  };
  const steam = (e, a, v) => { GT.setVelocity(Math.cos(a) * v, Math.sin(a) * v); e.face = Math.cos(a) > 0 ? 1 : -1; };

  // Everything in her way goes; a wide berth when she is in a hurry.
  function cut(run, e, dt, r, stay) {
    if ((e.cut = (e.cut || 0) - dt) > 0) return;
    e.cut = 0.09;
    run.land.smash(e.x, e.y, r, stay);
  }

  GT.brains.patience = function (run, e, dt, dx, dy, d, v) {
    const k = run.keeper, { rng } = run;
    e.t += dt;
    if (e.phase === undefined) { e.phase = Math.min(2, run.round + run.difficulty.temper); e.rest = 2.8; e.state = 'sail'; e.t = 0; e.guard = 0.9; e.way = rng.pick([-1, 1]); e.heading = Math.atan2(dy, dx); }

    const share = e.hp / e.maxHp, want = share < 0.3 ? 2 : share < 0.65 ? 1 : 0;
    if (want > e.phase && (e.state === 'sail' || e.state === 'beached')) {
      e.phase = want;
      run.hostile.length = 0;
      enter(run, e, 'reel');
      run.emit('phase', e.x, e.y, want);
      return;
    }
    const p = e.phase, pace = [1, 1.14, 1.3][p];
    e.guard = e.state === 'beached' || e.state === 'reel' ? 1.3 : 0.9;
    e.r = e.state === 'beached' ? 40 : 30;

    switch (e.state) {
      case 'reel':
        if (e.t > 1.5) { if (e.up) enter(run, e, 'under'); else sail(run, e); }
        return;

      case 'sail': case 'spout': case 'song': case 'volley': case 'crew': {
        // Round and round, and never quite the same way
        const near = 92, out = clamp((d - near) / 70, -1, 1), side = (1 - Math.abs(out)) * e.way;
        const wx = (dx / d) * out - (dy / d) * side, wy = (dy / d) * out + (dx / d) * side;
        e.heading += clamp(turn(e.heading, Math.atan2(wy, wx)), -1.9 * dt, 1.9 * dt);
        steam(e, e.heading, v * pace * (d > 260 ? 2.4 : e.state === 'sail' ? 1 : 0.45));
        if (e.state !== 'volley') rail(run, e, dt, dx, dy);
        cut(run, e, dt, 11, 5.5);
        if (e.state === 'sail') { if (e.t > e.rest && d < 330) { if (rng.chance(0.4)) e.way = -e.way; enter(run, e, pickNext(run, e, d)); } }
        else act[e.state](run, e, p, dx, dy, d);
        return;
      }

      case 'dive': {
        if (e.t < 0.75) { steam(e, e.heading, v * 0.6); return; }
        if (!e.done) { e.done = 1; e.hidden = true; run.emit('dive', e.x, e.y); }
        if (e.done === 1) {
          // Follows under the ice, then stops: that is the moment to leave.
          const f = 1 - Math.exp(-4.2 * dt);
          if (e.t < 2.1) { e.x += dx * f; e.y += dy * f; } else if (!e.marked) { e.marked = true; run.hostile.push({ kind: 'mark', x: e.x, y: e.y, r: BREACH, cut: HOLE, wait: 0.78, damage: 0, t: 0, by: e.def }); run.emit('mark', e.x, e.y, e); }
          if (e.t > 2.88) {
            e.hidden = e.marked = false; e.up = true;
            e.face = dx > 0 ? 1 : -1;
            run.land.smash(e.x, e.y, HOLE, 9);
            enter(run, e, 'beached');
            e.bite = 0.9;
            e.waves = 0;
            run.emit('erupt', e.x, e.y);
            if (d < BREACH) run.wound(28, e.x, e.y, e.def);
            for (let i = 0, n = 8 + p * 3, a0 = rng.range(0, TAU); i < n; i++) { const a = a0 + (i / n) * TAU, r = rng.range(84, 170); icicle(run, e, e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 0.9, 0.7 + rng.range(0, 0.5)); }
          }
        }
        return;
      }

      case 'beached':
        rail(run, e, dt, dx, dy);
        if (e.waves < 3 + p && e.t > 0.15 + e.waves * 0.85) {
          const gap = (e.gap = e.waves++ ? e.gap + rng.range(0.6, 1.25) * rng.pick([-1, 1]) : rng.range(0, TAU));
          run.hostile.push({ kind: 'ring', look: 'sea', x: e.x, y: e.y, r: 40, speed: 118 + p * 8, max: 400, width: 8, damage: 16, gaps: [gap, gap + TAU / 3, gap + (TAU * 2) / 3], gapW: 0.44, hit: false, t: 0, by: e.def });
          run.emit('wave', e.x, e.y, e);
        }
        // Three snaps, each at where you are when she opens her mouth
        if (e.done < 3 + (p > 1 ? 1 : 0) && e.t > e.bite) {
          e.done++;
          e.bite = e.t + 1.05 - p * 0.12;
          e.face = dx > 0 ? 1 : -1;
          run.hostile.push({ kind: 'arc', x: e.x + e.face * JAW, y: e.y, a: Math.atan2(dy, dx - e.face * JAW), half: 0.62, r: 84, wait: 0.62, hand: 0, damage: 24, t: 0, by: e.def, from: e });
          run.emit('gape', e.x, e.y, e);
        }
        if (e.t > e.bite + 0.8) enter(run, e, 'under');
        return;

      case 'under': // slides back into the water
        if (e.t > 0.8) { e.up = false; e.heading = Math.atan2(dy, dx) + (Math.PI / 2) * e.way; sail(run, e); }
        return;

      case 'ram': {
        const wait = [0.95, 0.8, 0.75][e.runs || 0] - p * 0.04;
        if (!e.done) { e.done = 1; e.aim = Math.atan2(dy, dx); e.face = dx > 0 ? 1 : -1; e.far = Math.max(230, d + 130); run.hostile.push({ kind: 'lane', x: e.x, y: e.y, a: e.aim, len: e.far, r: 26, wait, t: 0, by: e.def }); run.emit('lane', e.x, e.y, e.aim); }
        if (e.t < wait) return;
        if (e.done === 1) { e.done = 2; run.emit('ram', e.x, e.y, e); }
        const s = 360 + p * 30;
        steam(e, e.aim, s);
        cut(run, e, dt, 24, 9);
        if (Math.hypot(dx, dy) < e.r + 10 && !(k.dash > 0)) run.wound(26, e.x, e.y, e.def);
        if ((e.t - wait) * s > e.far) {
          e.heading = e.aim;
          if ((e.runs = (e.runs || 0) + 1) <= p) enter(run, e, 'ram'); else { e.runs = 0; sail(run, e); }
        }
        return;
      }
    }
  };

  // One of the harpooners, at you or at where you are going.
  function rail(run, e, dt, dx, dy) {
    const { rng, keeper: k } = run;
    if ((e.ready = (e.ready === undefined ? 3 : e.ready) - dt) > 0) return;
    e.ready = RAIL[e.phase] * rng.range(0.8, 1.2) * run.difficulty.rest;
    aim(run, e, k.moving && rng.chance(0.5) ? Math.atan2(dy + 12 + k.dirY * 26, dx + k.dirX * 26) : Math.atan2(dy + 12, dx));
  }
  const aim = (run, e, a) => run.hostile.push({ kind: 'line', x: e.x, y: e.y - 12, a, len: 270, wait: 0.75, t: 0, by: e.def });

  // What she does without stopping for it.
  const act = {
    spout(run, e, p) {
      const { rng, keeper: k } = run, n = 16 + p * 6;
      if (!e.done && e.t > 0.45) { e.done = 1; run.emit('spout', e.x, e.y, e); }
      while (e.done && e.done <= n && e.t > 0.8 + e.done * 0.13) {
        // One in three where you are going, the rest wherever they fall
        const mine = e.done % 3 === 1, a = rng.range(0, TAU), r = rng.range(20, 130), lead = k.moving ? 60 : 0;
        icicle(run, e, k.x + (mine ? k.dirX * lead : Math.cos(a) * r), k.y + (mine ? k.dirY * lead : Math.sin(a) * r * 0.85), 0.85);
        e.done++;
      }
      if (e.t > 1.4 + n * 0.13) sail(run, e);
    },
    song(run, e, p) {
      const n = 2 + p;
      if (e.done < n && e.t > 0.7 + e.done * 1.15) GT.sing(run, e, e.done++);
      if (e.t > 0.7 + n * 1.15) sail(run, e);
    },
    volley(run, e, p, dx, dy) {
      const n = 7 + p * 2;
      if (e.t < 0.35) return;
      if (e.sweep === undefined) { e.sweep = run.rng.pick([-1, 1]); run.emit('aim', e.x, e.y - DECK, e); }
      while (e.done < n && e.t > 0.35 + e.done * 0.2) {
        aim(run, e, Math.atan2(dy + 12, dx) + (e.done / (n - 1) - 0.5) * (1.2 + p * 0.25) * e.sweep);
        e.done++;
      }
      if (e.t > 1.3 + n * 0.2) { e.sweep = undefined; sail(run, e); }
    },
    crew(run, e, p) {
      if (!e.done && e.t > 0.6) {
        e.done = 1;
        run.emit('crew', e.x, e.y, e);
        const n = 11 + p * 5;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU, r = 58 + (i & 1) * 20, f = run.spawn(i % 5 === 4 ? 'harpooner' : p > 0 && i % 5 === 2 ? 'haniver' : 'winterer', e.x + Math.cos(a) * r, e.y + Math.sin(a) * r * 0.85);
          if (f) f.rise = 0.9;
        }
      }
      if (e.t > 1.5) sail(run, e);
    },
  };

  Object.assign(GT.hostiles, {
    icicle(run, h) {
      if (!h.up && h.t >= h.wait) {
        h.up = true;
        run.emit('icicle', h.x, h.y);
        run.land.blow(h.x, h.y, 8, 120);
        if (Math.hypot(run.keeper.x - h.x, run.keeper.y - h.y) < h.r + 5) run.wound(h.damage, h.x, h.y, h.by);
      }
      return h.t > h.wait + 0.5;
    },
    song(run, h, dt) {
      const was = h.r;
      h.r += h.speed * dt;
      run.land.sung(h.x, h.y, was, h.r);
      return h.r > h.max;
    },
    // Somebody on the deck takes aim, and throws.
    line(run, h) {
      if (h.t < h.wait) return false;
      GT.spear(run, { x: h.x, y: h.y, def: h.by }, Math.cos(h.a), Math.sin(h.a), h.len);
      return true;
    },
    lane: (run, h) => h.t > h.wait,
  });
})(window.GT = window.GT || {});
