// Old Belfry: a hermit crab that has been wearing the parish church since it went under.
//
//   walk    comes on
//   slam    raises a claw, brings it down, and stone teeth race out towards you
//   toll    three rings of sound, each with gaps; stand in a gap or flare through
//   call    the bell again, and the drowned get up around you
//   dive    sinks, follows you under the sand, and comes up where you were standing
//   vigil   shuts itself in; the church windows light, and their beams sweep the shore
(function (GT) {
  'use strict';

  const { TAU, turn } = GT.util;

  const BEAM = { length: 330, half: 7 };
  GT.BOSS_BEAM = BEAM;

  function enter(run, e, state) {
    e.state = state;
    e.t = 0;
    e.done = 0;
    run.emit('boss', e.x, e.y, state);
  }

  function pickNext(run, e, d) {
    const p = e.phase, options = [
      { id: 'slam', weight: d < 150 ? 4 : 1.2 },
      { id: 'toll', weight: 2.6 },
      { id: 'call', weight: run.foes.length < 60 ? 1.7 : 0.4 },
      { id: 'dive', weight: d > 190 ? 4 : 1.1 },
      { id: 'vigil', weight: p >= 1 && (e.sinceVigil || 0) > 3 ? 4.5 : 0 },
    ].filter((o) => o.id !== e.last);
    const id = run.rng.weighted(options).id;
    e.last = id;
    e.sinceVigil = id === 'vigil' ? 0 : (e.sinceVigil || 0) + 1;
    return id;
  }

  // Stone teeth in a line, each a moment after the last.
  function teeth(run, e, x, y, a, from, to, wait, damage) {
    let n = 0;
    for (let r = from; r <= to; r += 19) run.hostile.push({ kind: 'spike', x: x + Math.cos(a) * r, y: y + Math.sin(a) * r * 0.92, r: 10, wait: wait + n++ * 0.055, damage, t: 0, up: false, look: run.rng(), by: e.def });
  }

  GT.stepBoss = function (run, e, dt, dx, dy, d, v, toward) {
    const k = run.keeper, rng = run.rng;
    e.t += dt;
    if (e.phase === undefined) { e.phase = Math.min(2, run.round + run.difficulty.temper); e.rest = 2.6; e.state = 'walk'; e.t = 0; e.guard = 1; }

    // Wounds change its temper. When it has been brought down before, it comes back in the temper it left in.
    const share = e.hp / e.maxHp, want = share < 0.3 ? 2 : share < 0.65 ? 1 : 0;
    if (want > e.phase && e.state === 'walk') {
      e.phase = want;
      run.hostile.length = 0;
      enter(run, e, 'reel');
      run.emit('phase', e.x, e.y, want);
      return;
    }
    const p = e.phase, pace = [1, 1.2, 1.42][p];
    e.guard = e.state === 'vigil' ? 0.45 : 1;

    switch (e.state) {
      case 'reel':
        if (e.t > 1.3) { enter(run, e, 'walk'); e.rest = 0.5; }
        return;

      case 'walk':
        if (d > 34) toward(dx, dy, d, v * pace * (d > 260 ? 1.8 : 1));
        if (e.t > e.rest) enter(run, e, pickNext(run, e, d));
        return;

      case 'slam': {
        const up = 0.86 / (1 + p * 0.12);
        if (e.t < up * 0.75) { e.aim = Math.atan2(dy, dx); e.ax = dx; e.face = dx > 0 ? 1 : -1; }
        if (!e.done && e.t >= up) {
          e.done = 1;
          const cx = e.x + e.face * 54, cy = e.y + 6;
          run.emit('slam', cx, cy);
          if (Math.hypot(k.x - cx, (k.y - cy) * 1.2) < 40) run.wound(22, cx, cy, e.def);
          const a = Math.atan2(k.y - cy, k.x - cx), fan = p === 0 ? [-0.3, 0, 0.3] : p === 1 ? [-0.5, -0.25, 0, 0.25, 0.5] : [-0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75];
          for (const f of fan) teeth(run, e, cx, cy, a + f, 30, 250, 0.3, 14);
        }
        if (e.t > up + 0.62) {
          // Angry enough, it swings twice.
          if (p === 2 && !e.again && rng.chance(0.6)) { e.again = true; enter(run, e, 'slam'); } else rest(run, e);
        }
        return;
      }

      case 'toll': {
        const rings = 3 + (p > 0 ? 1 : 0) + (p > 1 ? 1 : 0), gap = p > 1 ? 0.62 : 0.74;
        if (e.done < rings && e.t > 0.55 + e.done * gap) {
          const a = e.done === 0 ? Math.atan2(dy, dx) + rng.range(-1.1, 1.1) : e.gap + rng.range(0.7, 1.5) * rng.pick([-1, 1]);
          e.gap = a;
          run.hostile.push({ kind: 'ring', x: e.x, y: e.y, r: 34, speed: 128 + p * 10, max: 400, width: 8, damage: 13, gaps: [a, a + Math.PI * 0.67, a + Math.PI * 1.33], gapW: 0.44, hit: false, t: 0, by: e.def });
          e.done++;
          run.emit('toll', e.x, e.y - 90);
        }
        if (e.t > 0.55 + rings * gap + 0.35) rest(run, e);
        return;
      }

      case 'call':
        if (!e.done && e.t > 0.6) {
          e.done = 1;
          run.emit('toll', e.x, e.y - 90);
          const n = 9 + p * 4, turned = rng.range(0, TAU);
          for (let i = 0; i < n; i++) {
            const a = turned + (i / n) * TAU, r = 96 + (i & 1) * 18, f = run.spawn(p > 0 && i % 4 === 0 ? 'eel' : 'drowned', k.x + Math.cos(a) * r, k.y + Math.sin(a) * r * 0.85);
            if (f) f.rise = 1;
          }
        }
        if (e.t > 1.5) rest(run, e);
        return;

      case 'dive': {
        if (e.t < 0.7) return;
        if (!e.hidden && e.done === 0) { e.hidden = true; e.done = 1; run.emit('dive', e.x, e.y); }
        // Follows under the sand, then stops: that is the moment to leave.
        if (e.done === 1) {
          const f = 1 - Math.exp(-4.5 * dt);
          if (e.t < 2) { e.x += dx * f; e.y += dy * f; }
          if (e.t > 2 && !e.marked) { e.marked = true; run.hostile.push({ kind: 'mark', x: e.x, y: e.y, r: 52, wait: 0.62, damage: 0, t: 0, by: e.def }); run.emit('mark', e.x, e.y); }
          if (e.t > 2.62) {
            e.done = 2; e.hidden = false; e.marked = false; e.up = e.t;
            run.emit('erupt', e.x, e.y);
            if (d < 54) run.wound(24, e.x, e.y, e.def);
            const n = 10 + p * 2, a0 = rng.range(0, TAU);
            for (let i = 0; i < n; i++) teeth(run, e, e.x, e.y, a0 + (i / n) * TAU, 58, 58 + 19 * (2 + p), 0.18, 14);
          }
        }
        if (e.done === 2 && e.t > e.up + 0.8) rest(run, e);
        return;
      }

      case 'vigil': {
        const warm = 1.1, end = 7.2;
        if (e.beams === undefined || e.t <= dt) { e.beams = p > 1 ? 4 : 3; e.beamA = Math.atan2(dy, dx) + 0.55; e.beamDir = rng.pick([-1, 1]); e.orb = 1.6; }
        if (e.t > warm && e.t < end) {
          e.beamA += e.beamDir * (0.42 + p * 0.09) * dt;
          const a = Math.atan2(dy, dx) , near = Math.asin(Math.min(1, (BEAM.half + 4) / Math.max(d, 1)));
          if (d < BEAM.length && d > 20) for (let i = 0; i < e.beams; i++) if (Math.abs(turn(a, e.beamA + (i * TAU) / e.beams)) < near && k.dash <= 0) { run.wound(14, e.x, e.y, e.def); break; }
          if ((e.orb -= dt) <= 0) {
            e.orb = 1.25 - p * 0.15;
            const n = 9 + p * 3, a0 = rng.range(0, TAU);
            for (let i = 0; i < n; i++) GT.hymn(run, e, a0 + (i / n) * TAU, 72, 10);
          }
        }
        if (e.t > end + 0.5) { e.beams = undefined; rest(run, e); }
        return;
      }
    }
  };

  function rest(run, e) {
    e.state = 'walk';
    e.t = 0;
    e.again = false;
    e.rest = [1.5, 1.15, 0.8][e.phase] * run.rng.range(0.85, 1.2) * run.difficulty.rest;
  }
})(window.GT = window.GT || {});
