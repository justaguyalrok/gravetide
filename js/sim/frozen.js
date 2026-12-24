// How the dead of the Winter Hulks move and attack. Those who only walk, scuttle or drift do it as the
// parish's do (foes.js); these have ways of their own.
(function (GT) {
  'use strict';

  const { TAU, clamp, turn } = GT.util;
  const { brains, head, hover, become } = GT;

  // A harpoon on its way. It flies `far`, and sticks in the ice.
  GT.spear = function (run, e, cx, cy, far) {
    const v = 310;
    run.hostile.push({ kind: 'spear', x: e.x + cx * 12, y: e.y + cy * 9, px: e.x, py: e.y, vx: cx * v, vy: cy * v, a: Math.atan2(cy, cx), r: 4, damage: e.def.shot, life: far / v, t: 0, by: e.def });
    run.emit('spear', e.x, e.y, e);
  };
  const shard = (run, e, x, y, a, v) => run.hostile.push({ kind: 'shard', x, y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, a, r: 5, damage: e.def.shot, life: 4.4, t: 0, by: e.def });

  Object.assign(brains, {
    // The harpooner: takes aim along a line you can see, holds it, and throws.
    aim(run, e, dt, dx, dy, d, v) {
      e.t += dt;
      if (e.state === 'cast') {
        if (e.t < 0.5) { e.ax = dx / d; e.ay = dy / d; }
        if (e.t > 1.05) { become(e, 'move', run.rng.range(-0.6, 0.5)); GT.spear(run, e, e.ax, e.ay, e.def.range + 60); }
        return;
      }
      hover(e, dx, dy, d, v, e.def.range);
      if (e.t > 3.1 && d < e.def.range * 1.2) { become(e, 'cast'); e.ax = dx / d; e.ay = dy / d; run.emit('aim', e.x, e.y, e); }
    },

    // The narwhal: swims under the ice, stops beneath you, and comes up. The old one does it three times over.
    lurk(run, e, dt, dx, dy, d, v) {
      const k = run.keeper, big = e.def.elite, r = big ? 27 : 17, wide = big ? 12 : 1; // how much of it hurts, and how much ice it takes
      e.t += dt;
      if (e.state === 'coil') {
        if (e.t < (big ? 0.74 : 0.82)) return;
        e.hidden = false;
        become(e, 'rest');
        e.leaps = (e.leaps || 0) + 1;
        run.land.smash(e.x, e.y, wide);
        run.emit('breach', e.x, e.y, e);
        if (d < r + 5) run.wound(e.def.damage, e.x, e.y, e.def);
        return;
      }
      if (e.state === 'rest') {
        const again = big && e.leaps % 3;
        if (e.t < (again ? 0.42 : big ? 2.6 : 1.7)) return;
        become(e, 'move', again ? 9 : run.rng.range(0, 0.8)); // straight on to the next, or away for a while
        run.emit('under', e.x, e.y, e);
      }
      e.hidden = true;
      const lead = big ? 0.5 : 0.25, tx = dx + (k.moving ? k.dirX * 84 * lead : 0), ty = dy + (k.moving ? k.dirY * 84 * lead : 0), far = Math.hypot(tx, ty) || 0.01;
      const s = Math.min(v * (e.t > 8 ? 3.4 : 1.35), far / dt), sway = e.t > 8 ? 0 : Math.sin(e.anim * 3 + e.wander) * 0.5, a = Math.atan2(ty, tx) + sway;
      GT.setVelocity(Math.cos(a) * s, Math.sin(a) * s);
      if (far < (big ? 9 : 7) && e.t > 1.2) {
        become(e, 'coil');
        GT.setVelocity(0, 0);
        run.hostile.push({ kind: 'mark', x: e.x, y: e.y, r: r + 2, cut: wide, wait: big ? 0.74 : 0.82, damage: 0, t: 0, by: e.def });
        run.emit('mark', e.x, e.y, e);
      }
    },

    // The flenser: walks up, plants his feet, and sweeps the long knife across everything in front of him.
    sweep(run, e, dt, dx, dy, d, v) {
      e.t += dt;
      if (e.state === 'coil') {
        if (e.t < 0.34) { e.aim = Math.atan2(dy, dx); e.ax = dx / d; e.ay = dy / d; }
        else if (!e.cuts) { e.cuts = 1; e.hand = 1; cut(run, e, e.aim, 0.62); }
        if (e.t > 0.96 && e.cuts === 1) { // and back again, once he has been hurt
          e.cuts = 2;
          if (e.hp < e.maxHp * 0.5) { e.aim = Math.atan2(dy, dx); e.hand = -1; e.ax = Math.cos(e.aim); e.ay = Math.sin(e.aim); cut(run, e, e.aim, 0.5); e.t = 0.46; }
        }
        if (e.t > 1.3) become(e, 'move');
        return;
      }
      if (d > 42) head(dx, dy, d, v * (d > 170 ? 1.7 : 1)); // near enough for a knife that long
      if (e.t > 1.9 && d < 82) { become(e, 'coil'); e.cuts = 0; run.emit('coil', e.x, e.y, e); }
    },

    // The white bear: straight at you, and it cannot turn. What it runs over cracks behind it; what it stops on had better hold.
    charge(run, e, dt, dx, dy, d, v) {
      e.t += dt;
      if (e.state === 'coil') {
        if (e.t < 0.55) { e.ax = dx / d; e.ay = dy / d; }
        if (e.t > 0.98) { become(e, 'lunge'); run.emit('charge', e.x, e.y, e); }
        return;
      }
      if (e.state === 'lunge') {
        const s = 345 * (1 - clamp((e.t - 0.62) / 0.75, 0, 1));
        GT.setVelocity(e.ax * s, e.ay * s);
        run.land.trample(e.x, e.y);
        if (s < 12) become(e, 'rest');
        return;
      }
      if (e.state === 'rest') { if (e.t > 1.1) become(e, 'move'); return; }
      head(dx, dy, d, v);
      if (e.t > 2.1 && d < 240) { become(e, 'coil'); run.emit('coil', e.x, e.y, e); }
    },

    // The figurehead: fires a ship's broadside of ice, all abreast, with one port that stayed shut. Where there are several they fire
    // in turn, whoever has waited longest first: with a second row across the first there would be no way through.
    broadside(run, e, dt, dx, dy, d, v) {
      const { rng } = run;
      e.t += dt;
      e.cool = (e.cool === undefined ? 6 : e.cool) - dt;
      if (e.state === 'cast') {
        if (e.t < 0.55) e.aim = Math.atan2(dy, dx);
        if (e.t > 0.85 && !e.fired) {
          e.fired = 1;
          e.verse = ((e.verse === undefined ? -1 : e.verse) + 1) % 3;
          if (e.verse === 2) { const n = 16, a0 = rng.range(0, TAU); for (let i = 0; i < n; i++) shard(run, e, e.x, e.y, a0 + (i / n) * TAU, 86); }
          else row(run, e, e.aim, 0);
          run.emit('broadside', e.x, e.y, e);
        }
        if (e.t > 1.4) { if (e.fired === 1 && e.verse === 1) { e.fired = 2; row(run, e, Math.atan2(dy, dx), 1); run.emit('broadside', e.x, e.y, e); } become(e, 'move'); }
        return;
      }
      hover(e, dx, dy, d, v, e.def.range);
      if (inReach(e, d) && run.time >= (run.guns || 0)) {
        const all = run.foes.filter((o) => o.def === e.def), { keeper: k } = run;
        if (!all.some((o) => o.t > e.t && o.state === 'move' && inReach(o, Math.hypot(k.x - o.x, k.y - o.y)))) {
          run.guns = run.time + clamp(6 / all.length, 1.6, 3); // which is never any longer than one alone takes to load
          become(e, 'cast'); e.fired = 0; run.emit('sing', e.x, e.y, e);
        }
      }
      if (e.cool <= 0) { e.cool = 11; for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.8; run.spawn('breath', e.x + Math.cos(a) * 30, e.y + Math.sin(a) * 22); } }
    },
  });

  const inReach = (e, d) => e.t > 1.8 && d < e.def.range * 1.6; // a figurehead, loaded and near enough

  const REACH = 80, HALF = 1.15; // of the flenser's knife
  function cut(run, e, a, wait) {
    run.hostile.push({ kind: 'arc', x: e.x, y: e.y, a, half: HALF, r: REACH, wait, hand: e.hand, damage: 18, t: 0, by: e.def, from: e });
  }

  // Eleven guns, less the one or two that make a gap to stand in.
  function row(run, e, a, second) {
    const n = 11, shut = run.rng.int(2, n - 3), c = Math.cos(a), s = Math.sin(a), gap = 24;
    for (let i = 0; i < n; i++) {
      if (i === shut || i === shut + (second ? -1 : 1)) continue;
      const off = (i - (n - 1) / 2) * gap;
      shard(run, e, e.x - s * off + c * 6, e.y + c * off + s * 6, a, 128);
    }
  }

  // ------------------------------------------------------------- what they leave in the air and on the ice

  Object.assign(GT.hostiles, {
    // Flies, and sticks.
    spear(run, h, dt) {
      const k = run.keeper;
      h.px = h.x; h.py = h.y;
      h.x += h.vx * dt; h.y += h.vy * dt;
      if (Math.abs(h.x - k.x) < 9 && Math.abs(h.y - k.y + 4) < 11 && run.wound(h.damage, h.x, h.y, h.by)) { run.emit('shardhit', h.x, h.y, h.a); return true; }
      if ((h.life -= dt) > 0) return false;
      run.land.blow(h.x, h.y, 6, 180);
      run.emit('stick', h.x, h.y, h.a);
      return true;
    },
    shard(run, h, dt) {
      const k = run.keeper;
      h.px = h.x; h.py = h.y;
      h.x += h.vx * dt; h.y += h.vy * dt;
      if (Math.hypot(h.x - k.x, h.y - k.y + 4) < h.r + 5 && run.wound(h.damage, h.x, h.y, h.by)) { run.emit('shardhit', h.x, h.y, h.a); return true; }
      return (h.life -= dt) <= 0;
    },
    // Burning oil: no friend of the living, the dead, or the ice.
    oil(run, h, dt) {
      const k = run.keeper;
      if (Math.hypot(h.x - k.x, (h.y - k.y) * 1.25) < h.r + 3 && !(k.dash > 0)) run.wound(h.damage, h.x, h.y, h.by);
      if ((h.beat = (h.beat || 0) - dt) <= 0) {
        h.beat = 0.3;
        for (const e of run.grid.near(h.x, h.y, h.r)) run.ignite(e, h.fire, 2, null);
        run.land.heat(h.x, h.y, h.r, 0.04);
      }
      return h.t > h.life;
    },
    // The sweep of a long knife. It lands once, across the whole of it.
    arc(run, h) {
      if (!h.up && h.t >= h.wait) {
        const k = run.keeper, dx = k.x - h.x, dy = k.y - h.y, d = Math.hypot(dx, dy);
        h.up = true;
        run.emit('sweep', h.x, h.y, h);
        if (d < h.r + 5 && (d < 9 || Math.abs(turn(Math.atan2(dy, dx), h.a)) < h.half + 5 / d)) run.wound(h.damage, h.x, h.y, h.by);
        for (const o of [-0.6, 0, 0.6]) run.land.blow(h.x + Math.cos(h.a + o) * h.r * 0.65, h.y + Math.sin(h.a + o) * h.r * 0.65, 14, 150);
      }
      return h.t > h.wait + 0.3;
    },
  });

  // The pot tips over.
  GT.lasts.spill = function (run, e) {
    run.hostile.push({ kind: 'oil', x: e.x, y: e.y, r: 24, life: 3.6, damage: 9, fire: 9 * run.worth * GT.night.toughness(run.hour) * 0.5, t: 0, by: e.def });
    run.emit('spill', e.x, e.y, e);
  };
})(window.GT = window.GT || {});
