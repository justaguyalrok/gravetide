// The Lamplighter: he used to come round at dusk and light them all. Now he comes round and puts them out.
//
//   walk      strides after you on his stilts. In lamplight he is slow and soft; in the dark very little hurts him
//   douse     goes to a lamp that is alight and hooks its flame down, and what gas is left goes up around it
//   sweep     the pole, across everything in front of him
//   stilts    one after the other, wherever you happen to be
//   mantles   lobs burning mantles, which go on burning where they fall
//   mains     the gas under the street: a line of it hisses, and then stands up in flame
//   star      the same, in a star with himself in the middle, which turns a little every time that it comes up
//   glare     opens his lantern: whatever it shines on burns, but its four bars cast shadows, and it turns
//   dusk      he draws in the dark: a ring of it closes on you, which cannot pass through lamplight
//   blackout  everything in sight goes out, himself included, and he lights up again above you
//   round     some of those who used to follow him along his round
//   reel      a temper lost, or a blaze between three lamps that caught him in the middle: he is open then
(function (GT) {
  'use strict';

  const { TAU, clamp, turn } = GT.util;
  const FOOT = 54; // how much room he takes when he comes down

  function enter(run, e, state) {
    e.state = state;
    e.t = 0;
    e.done = 0;
    run.emit('boss', e.x, e.y, state);
  }
  function walk(run, e) {
    enter(run, e, 'walk');
    e.rest = [1.1, 0.8, 0.5][e.phase] * run.rng.range(0.85, 1.2) * run.difficulty.rest;
  }

  function pickNext(run, e, d) {
    const p = e.phase, since = e.since || (e.since = {}), ready = (id, n) => (since[id] === undefined ? 9 : since[id]) >= n;
    const options = [
      { id: 'douse', weight: run.land.nearest && run.land.nearest(e.x, e.y, 230, true) >= 0 && ready('douse', 2) ? 4 : 0 },
      { id: 'sweep', weight: d < 125 ? 4 : 0.6 },
      { id: 'stilts', weight: d > 125 ? 3.4 : 2 },
      { id: 'mantles', weight: 2.2 },
      { id: 'mains', weight: 2.4 },
      { id: 'star', weight: d < 240 && ready('star', 2) ? 3.4 : 0 },
      { id: 'glare', weight: d < 260 ? 4.5 : 0 },
      { id: 'dusk', weight: ready('dusk', 2) ? 3 : 0 },
      { id: 'blackout', weight: p >= 1 && ready('blackout', 4) ? 4.5 : 0 },
      { id: 'round', weight: run.foes.length < 60 && ready('round', 3) ? 1.7 : 0.2 },
    ].filter((o) => o.id !== e.last);
    const { id } = run.rng.weighted(options);
    for (const o of ['douse', 'star', 'dusk', 'blackout', 'round']) since[o] = o === id ? 0 : (since[o] === undefined ? 9 : since[o]) + 1;
    e.last = id;
    return id;
  }

  // One of his stilts, at where she will be if she goes on as she does.
  function stilt(run, e, side) {
    const { keeper: k, rng } = run, lead = k.moving ? 34 : 0;
    run.hostile.push({ kind: 'stilt', x: k.x + k.dirX * lead + rng.range(-8, 8), y: k.y + k.dirY * lead + rng.range(-8, 8), r: 19, wait: 0.7, damage: 18, t: 0, side, by: e.def });
  }
  const near = (run, x, y, far) => (run.land.nearest ? run.land.nearest(x, y, far, true) : -1);

  GT.brains.lamplighter = function (run, e, dt, dx, dy, d, v) {
    const k = run.keeper, { rng, land } = run;
    e.t += dt;
    if (e.phase === undefined) { e.phase = Math.min(2, run.round + run.difficulty.temper); e.rest = 2.6; e.state = 'walk'; e.t = 0; e.guard = 1; e.dazed = 0; }
    if (e.dazed > 0) e.dazed -= dt;

    const share = e.hp / e.maxHp, want = share < 0.3 ? 2 : share < 0.65 ? 1 : 0;
    if (want > e.phase && e.state === 'walk') {
      e.phase = want;
      run.hostile.length = 0;
      enter(run, e, 'reel');
      e.rest = 1.4;
      run.emit('phase', e.x, e.y, want);
      return;
    }
    const p = e.phase, pace = [1, 1.18, 1.38][p] * (e.lit ? 0.7 : 1);
    e.guard = e.state === 'reel' ? 1.5 : e.lit ? 1.25 : 0.62;
    // Once he has lost his temper he hardly looks where he puts his feet any more
    if (p && !e.hidden && e.state !== 'reel' && e.state !== 'stilts' && (e.tread = (e.tread === undefined ? 1 : e.tread) - dt) <= 0) {
      e.tread = [0, 2.5, 1.7][p] * rng.range(0.85, 1.2);
      e.foot = -(e.foot || 1);
      stilt(run, e, e.foot);
    }
    const stride = (tx, ty, s) => { const far = Math.hypot(tx, ty) || 1; GT.setVelocity((tx / far) * s, (ty / far) * s); };

    switch (e.state) {
      case 'reel':
        if (e.t > e.rest) { walk(run, e); e.rest *= 0.5; }
        return;

      case 'walk':
        if (d > 40) stride(dx, dy, v * pace * (d > 250 ? 1.9 : 1));
        if (e.t > e.rest) enter(run, e, pickNext(run, e, d));
        return;

      case 'douse': {
        const S = GT.street;
        if (!e.done) { e.lamp = near(run, e.x, e.y, 260); if (e.lamp < 0) return walk(run, e); e.done = 1; }
        const lx = S.unwrap(S.x[e.lamp], e.x), ly = S.unwrap(S.y[e.lamp], e.y) + 12, far = Math.hypot(lx - e.x, ly - e.y);
        if (e.done === 1) {
          if (!(land.lit[e.lamp] > 0)) return walk(run, e); // somebody else has been here
          if (far > 26 && e.t < 3) return stride(lx - e.x, ly - e.y, v * pace * 2.6);
          e.done = 2; e.t = 0; e.face = lx > e.x ? 1 : -1;
          run.emit('hook', e.x, e.y, e);
        }
        if (e.done === 2 && e.t > 0.5) {
          e.done = 3;
          land.douse(e.lamp, 'hook');
          run.hostile.push({ kind: 'gas', x: lx, y: ly - 6, r: 50, wait: 0.85, damage: 18, t: 0, by: e.def });
          run.emit('gas', lx, ly - 6, e);
        }
        if (e.t > 1.1) walk(run, e);
        return;
      }

      case 'sweep': {
        const again = p > 0, x = e.x, y = e.y;
        if (e.t < 0.3) { e.aim = Math.atan2(dy, dx); e.face = dx > 0 ? 1 : -1; if (d > 60) stride(dx, dy, v * pace); }
        if (!e.done && e.t >= 0.3) { e.done = 1; e.hand = rng.pick([-1, 1]); run.hostile.push({ kind: 'arc', x, y, a: e.aim, half: 1.25, r: 122, wait: 0.72, hand: e.hand, damage: 22, t: 0, by: e.def, from: e }); run.emit('swing', x, y, e); }
        if (again && e.done === 1 && e.t > 1.12) { e.done = 2; e.hand = -e.hand; e.aim = Math.atan2(dy, dx); e.face = dx > 0 ? 1 : -1; run.hostile.push({ kind: 'arc', x, y, a: e.aim, half: 1.25, r: 122, wait: 0.62, hand: e.hand, damage: 22, t: 0, by: e.def, from: e }); run.emit('swing', x, y, e); }
        if (e.t > (again ? 2.1 : 1.4)) walk(run, e);
        return;
      }

      case 'stilts': {
        const n = 5 + p * 2;
        if (d > 60) stride(dx, dy, v * pace * 1.3);
        if (e.done < n && e.t > 0.4 + e.done * 0.36) {
          e.done++;
          stilt(run, e, e.done & 1 ? 1 : -1);
        }
        if (e.t > 0.4 + n * 0.36 + 0.7) walk(run, e);
        return;
      }

      case 'mantles': {
        const n = 8 + p * 3;
        if (e.t > 0.55 && e.done < n) {
          while (e.done < n) {
            const mine = e.done % 3 === 0, a = rng.range(0, TAU), r = rng.range(34, 150), lead = k.moving ? 50 : 0;
            run.hostile.push({ kind: 'mantle', x: k.x + (mine ? k.dirX * lead * (e.done / n) * 2 : Math.cos(a) * r), y: k.y + (mine ? k.dirY * lead * (e.done / n) * 2 : Math.sin(a) * r * 0.85), x0: e.x + e.face * 6, y0: e.y - 96, r: 19, wait: 0.85 + e.done * 0.1, damage: 14, t: 0, by: e.def, look: rng() });
            e.done++;
          }
          run.emit('mantles', e.x, e.y, e);
        }
        if (e.t > 1.3) walk(run, e);
        return;
      }

      case 'mains': {
        const n = 3 + p;
        if (!e.done && e.t > 0.45) {
          e.done = 1;
          const a0 = Math.atan2(dy, dx) + Math.PI / 2 + rng.range(-0.4, 0.4);
          for (let i = 0; i < n; i++) {
            const a = a0 + (i % 2 ? 1 : 0) * rng.range(0.9, 1.5), off = i ? (i & 1 ? 1 : -1) * rng.range(34, 96) : 0, len = 460, x = k.x - Math.sin(a) * off - Math.cos(a) * len / 2, y = k.y + Math.cos(a) * off - Math.sin(a) * len / 2;
            run.hostile.push({ kind: 'main', x, y, a, len, r: 8, wait: 1.05 + i * 0.3, burns: 0.8, damage: 16, t: 0, by: e.def });
          }
          run.emit('mains', e.x, e.y, e);
        }
        if (e.t > 1.5 + n * 0.24) walk(run, e);
        return;
      }

      case 'star': {
        const n = 3 + p, lines = 8;
        if (!e.done) { if (e.t < 0.5) return; e.aim = Math.atan2(dy, dx); e.hand = rng.pick([-1, 1]); run.emit('mains', e.x, e.y, e); }
        if (e.done < n && e.t > 0.5 + e.done * 0.78) {
          for (let i = 0; i < lines; i++) {
            const a = e.aim + ((i + e.done * 0.36 * e.hand) / lines) * TAU;
            run.hostile.push({ kind: 'main', x: e.x + Math.cos(a) * 26, y: e.y + Math.sin(a) * 26, a, len: 330, r: 8, wait: 0.95, burns: 0.42, damage: 16, t: 0, by: e.def });
          }
          e.done++;
        }
        if (e.t > 0.5 + n * 0.78 + 0.7) walk(run, e);
        return;
      }

      case 'glare': {
        const n = 5 + p, every = 0.7 - p * 0.05;
        if (!e.done) {
          if (e.t < 0.3) return;
          e.done = 1; e.bars = Math.atan2(dy, dx) + rng.range(-0.7, 0.7); e.hand = rng.pick([-1, 1]);
          run.emit('lantern', e.x, e.y, e);
        }
        if (e.done <= n && e.t > 1.05 + (e.done - 1) * every) {
          e.done++;
          run.hostile.push({ kind: 'ring', look: 'glare', x: e.x, y: e.y, r: 24, speed: 132 + p * 8, max: 400, width: 8, damage: 16, gaps: [0, 1, 2, 3].map((q) => e.bars + (q * TAU) / 4), gapW: 0.32, hit: false, t: 0, by: e.def });
          run.emit('glare', e.x, e.y, e);
          e.bars += e.hand * (0.54 + p * 0.05);
        }
        if (e.t > 1.05 + n * every + 0.5) walk(run, e);
        return;
      }

      case 'dusk': {
        const n = 1 + p;
        if (d > 70) stride(dx, dy, v * pace);
        if (e.done < n && e.t > 0.7 + e.done * 1.3) {
          e.done++;
          const a = rng.range(0, TAU);
          run.hostile.push({ kind: 'dusk', x: k.x, y: k.y, r: 262, speed: -76, width: 14, gaps: [a, a + rng.range(2.2, 4)], gapW: 0.36, damage: 18, t: 0, by: e.def });
          run.emit('dusk', k.x, k.y, e);
        }
        if (e.t > 0.7 + n * 1.3 + 0.9) walk(run, e);
        return;
      }

      case 'blackout': {
        if (!e.done && e.t > 0.8) {
          e.done = 1; e.hidden = true;
          if (land.douse) for (let i = 0; i < GT.street.LAMPS; i++) if (land.lit[i] > 0) land.douse(i, 'hook');
          run.emit('blackout', e.x, e.y, e);
        }
        if (e.done === 1) {
          const f = 1 - Math.exp(-4.4 * dt);
          if (e.t < 2.4) { e.x += dx * f; e.y += dy * f; }
          else if (!e.marked) { e.marked = true; run.hostile.push({ kind: 'mark', x: e.x, y: e.y, r: FOOT, wait: 0.78, damage: 0, t: 0, by: e.def }); run.emit('mark', e.x, e.y, e); }
          if (e.t > 3.18) {
            e.done = 2; e.hidden = e.marked = false; e.up = e.t;
            run.emit('erupt', e.x, e.y);
            if (d < FOOT) run.wound(24, e.x, e.y, e.def);
            const n = 7 + p * 2, a0 = rng.range(0, TAU);
            for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU, r = 92 + (i & 1) * 46; run.hostile.push({ kind: 'stilt', x: e.x + Math.cos(a) * r, y: e.y + Math.sin(a) * r * 0.88, r: 19, wait: 0.7 + (i & 1) * 0.3, damage: 18, t: 0, side: i & 1 ? 1 : -1, by: e.def }); }
          }
        }
        if (e.done === 2 && e.t > e.up + 1) walk(run, e);
        return;
      }

      case 'round':
        if (!e.done && e.t > 0.6) {
          e.done = 1;
          run.emit('round', e.x, e.y, e);
          const n = 10 + p * 4, way = dx > 0 ? -1 : 1;
          for (let i = 0; i < n; i++) { const f = run.spawn(p > 0 && i % 5 === 3 ? 'photographer' : 'stroller', e.x + way * (30 + (i >> 1) * 20), e.y + (i & 1 ? 15 : -9)); if (f) f.rise = 0.9; }
        }
        if (e.t > 1.4) walk(run, e);
        return;
    }
  };

  // The light has got at him from three sides.
  GT.dazzled = function (run, e) {
    if (e.dazed > 0 || e.hidden || e.phase === undefined || e.hp <= 0) return;
    e.dazed = 11;
    enter(run, e, 'reel');
    e.rest = 2.4;
    run.emit('dazzled', e.x, e.y, e);
  };

  Object.assign(GT.hostiles, {
    // One of his stilts, from above.
    stilt(run, h) {
      if (!h.up && h.t >= h.wait) {
        h.up = true;
        run.emit('stilt', h.x, h.y, h);
        if (Math.hypot(run.keeper.x - h.x, run.keeper.y - h.y) < h.r + 4) run.wound(h.damage, h.x, h.y, h.by);
      }
      return h.t > h.wait + 0.3;
    },
    // What was left in the lamp.
    gas(run, h) {
      if (h.t < h.wait) return false;
      run.emit('gasburst', h.x, h.y, h);
      if (Math.hypot(run.keeper.x - h.x, run.keeper.y - h.y) < h.r + 4) run.wound(h.damage, h.x, h.y, h.by);
      return true;
    },
    // Comes down burning, and goes on burning for a while.
    mantle(run, h) {
      if (h.t < h.wait) return false;
      run.emit('mantle', h.x, h.y, h);
      if (Math.hypot(run.keeper.x - h.x, run.keeper.y - h.y) < h.r + 4) run.wound(h.damage, h.x, h.y, h.by);
      run.hostile.push({ kind: 'oil', x: h.x, y: h.y, r: 17, life: 2.4, damage: 9, fire: 5 * run.worth * GT.night.toughness(run.hour) * 0.5, t: 0, by: h.by });
      return true;
    },
    // The dark, closing in. Where a lamp burns it does not come; and it is torn in places.
    dusk(run, h, dt) {
      const k = run.keeper, dx = k.x - h.x, dy = k.y - h.y, d = Math.hypot(dx, dy);
      h.r += h.speed * dt;
      if (!h.hit && Math.abs(d - h.r) < h.width / 2 + 4 && !(k.dash > 0) && !(run.land.lamp && run.land.lamp(k.x, k.y) >= 0)) {
        const a = Math.atan2(dy, dx);
        if (d < 8 || !h.gaps.some((g) => Math.abs(turn(a, g)) < h.gapW + 3 / d)) h.hit = run.wound(h.damage, k.x + (dx / (d || 1)) * 6, k.y + (dy / (d || 1)) * 6, h.by);
      }
      return h.r < 5;
    },
    // The gas under the street.
    main(run, h) {
      if (h.t < h.wait) return false;
      if (!h.up) { h.up = true; run.emit('main', h.x, h.y, h); }
      const k = run.keeper, c = Math.cos(h.a), s = Math.sin(h.a), rx = k.x - h.x, ry = k.y - h.y, along = rx * c + ry * s;
      if (along > -h.r && along < h.len + h.r && Math.abs(-rx * s + ry * c) < h.r + 4 && !(k.dash > 0)) run.wound(h.damage, h.x + c * clamp(along, 0, h.len), h.y + s * clamp(along, 0, h.len), h.by);
      return h.t > h.wait + h.burns;
    },
  });

  // Once he is out there is nobody left to put the lamps out.
  GT.lasts.lamps = (run, e) => { run.land.wake = { x: e.x, y: e.y, t: 0 }; };
})(window.GT = window.GT || {});
