// How the dead of the Unlit Mile move and attack. Those who only walk do it as the parish's do (foes.js);
// these have ways of their own.
(function (GT) {
  'use strict';

  const { TAU, clamp, turn } = GT.util;
  const { brains, head, hover, become } = GT;
  const none = () => -1;

  // The lamps of the street, if this is one: the nearest that burns within `far` of somebody, and where it stands from there.
  function flame(run, e, far) {
    const { land } = run, i = (land.nearest || none).call(land, e.x, e.y, far, true);
    if (i < 0) return null;
    const S = GT.street;
    return { i, dx: S.unwrap(S.x[i], e.x) - e.x, dy: S.unwrap(S.y[i], e.y) + 6 - e.y };
  }

  // Off the ground and on to a place: (x, y) is where, `dur` how long it takes, `high` how high it goes in the middle.
  function leap(e, x, y, dur, high) { e.from = { x: e.x, y: e.y }; e.to = { x, y }; e.dur = dur; e.top = high; e.ax = x > e.x ? 1 : -1; }
  // Where it has got to. True when it is down again.
  function flying(e, dt) {
    const k = Math.min(1, e.t / e.dur), x = e.from.x + (e.to.x - e.from.x) * k, y = e.from.y + (e.to.y - e.from.y) * k;
    e.high = Math.sin(k * Math.PI) * e.top;
    GT.setVelocity((x - e.x) / dt, (y - e.y) / dt);
    if (k < 1) return false;
    e.high = 0;
    return true;
  }

  Object.assign(brains, {
    // The moth: short crooked bursts, like anything small, but towards a light if there is one. It drinks what it finds there.
    flit(run, e, dt, dx, dy, d, v) {
      const { rng, land } = run;
      if ((e.t -= dt) <= 0) {
        e.t = rng.range(0.28, 0.7);
        const f = flame(run, e, 210), near = f && Math.hypot(f.dx, f.dy);
        e.lamp = near !== null && near < 26 ? f.i : -1;
        const a = f ? Math.atan2(f.dy, f.dx) + rng.range(-1.3, 1.3) * (near < 26 ? 1.6 : 0.6) : Math.atan2(dy, dx) + rng.range(-0.8, 0.8) * clamp(d / 110, 0.25, 1);
        e.ax = Math.cos(a); e.ay = Math.sin(a);
      }
      if (e.lamp >= 0) land.sip(e.lamp, dt * 0.2);
      GT.setVelocity(e.ax * v * 1.1, e.ay * v * 1.1);
    },

    // The photographer: plants the tripod, asks you to hold still, and lets off the powder. It blinds the dead as well, and will light a lamp.
    pose(run, e, dt, dx, dy, d, v) {
      e.t += dt;
      if (e.state === 'cast') {
        const h = e.plate;
        if (e.t < 0.35) { e.ax = dx / d; e.ay = dy / d; h.a = Math.atan2(dy, dx); }
        if (e.t > SNAP + 0.35) become(e, 'move', run.rng.range(-0.8, 0.4));
        return;
      }
      hover(e, dx, dy, d, v, e.def.range);
      if (e.t > 3.4 && d < e.def.range * 1.15) {
        become(e, 'cast');
        run.hostile.push((e.plate = { kind: 'snap', x: e.x, y: e.y, a: Math.atan2(dy, dx), half: 0.34, r: 190, wait: SNAP, damage: e.def.shot, t: 0, by: e.def, from: e }));
        run.emit('pose', e.x, e.y, e);
      }
    },

    // The rider: goes round you at a distance, rings, and comes straight through.
    ride(run, e, dt, dx, dy, d, v) {
      e.t += dt;
      if (e.state === 'coil') {
        if (e.t < 0.45) { e.ax = dx / d; e.ay = dy / d; }
        if (e.t > 0.9) { become(e, 'lunge'); run.emit('ride', e.x, e.y, e); }
        return;
      }
      if (e.state === 'lunge') {
        const s = 292 * (1 - 0.6 * clamp((e.t - 0.95) / 0.3, 0, 1));
        GT.setVelocity(e.ax * s, e.ay * s);
        if (e.t > 1.25) become(e, 'move', run.rng.range(-1, 0.2));
        return;
      }
      const way = e.id & 1 ? 1 : -1, out = clamp((d - 165) / 60, -1, 1), side = (1 - Math.abs(out)) * way;
      GT.setVelocity(((dx / d) * out - (dy / d) * side) * v * 1.25, ((dy / d) * out + (dx / d) * side) * v * 1.25);
      if (e.t > 2.7 && d < 225 && d > 60) { become(e, 'coil'); e.ax = dx / d; e.ay = dy / d; run.emit('trill', e.x, e.y, e); }
    },

    // The lost balloon: drifts.
    drift(run, e, dt, dx, dy, d, v) {
      const p = Math.max(0, Math.sin(e.anim * 2.4 + e.wander)), a = Math.atan2(dy, dx) + Math.sin(e.anim * 1.1 + e.wander * 3) * 0.5;
      GT.setVelocity(Math.cos(a) * v * (0.5 + p), Math.sin(a) * v * (0.5 + p));
    },

    // The apprentice: runs from lamp to lamp putting them out, and vaults at you on his pole in between.
    vault(run, e, dt, dx, dy, d, v) {
      const { land, keeper: k } = run;
      e.t += dt;
      if (e.state === 'coil') {
        if (e.t > 0.5) { become(e, 'lunge'); leap(e, e.mark.x, e.mark.y, 0.46, 58); run.emit('vault', e.x, e.y, e); }
        return;
      }
      if (e.state === 'lunge') {
        if (!flying(e, dt)) return;
        e.vaults = (e.vaults || 0) + 1;
        run.emit('land', e.x, e.y, e);
        if (Math.hypot(k.x - e.x, k.y - e.y) < 34) run.wound(18, e.x, e.y, e.def);
        if (e.hp < e.maxHp * 0.55 && e.vaults % 2) plant(run, e, 0.66); else become(e, 'rest');
        return;
      }
      if (e.state === 'cast') { // up goes the hook
        if (e.t > 0.5 && e.lamp >= 0) { if (land.lit[e.lamp] > 0) land.douse(e.lamp, 'hook'); e.lamp = -1; }
        if (e.t > 0.85) become(e, 'move', e.held || 0);
        return;
      }
      if (e.state === 'rest') { if (e.t > 0.9) become(e, 'move'); return; }
      if (e.t > 2.1 && d > 46 && d < 215) { plant(run, e, 0.96); return; }
      const f = flame(run, e, 260);
      if (!f) { head(dx, dy, d, v * (d > 170 ? 1.8 : 1)); return; }
      const far = Math.hypot(f.dx, f.dy) || 1;
      if (far < 22) { e.held = e.t; become(e, 'cast'); e.lamp = f.i; e.ax = f.dx > 0 ? 1 : -1; run.emit('hook', e.x, e.y, e); }
      else head(f.dx, f.dy, far, v * 1.9);
    },

    // The last omnibus: out of the dark, straight through, and into it again. Every third time it stops for you, with the doors open.
    omnibus(run, e, dt, dx, dy, d) {
      const { keeper: k, rng, view } = run;
      e.t += dt;
      if (e.state === 'move') { // somewhere out of sight, turning round
        e.hidden = true;
        const angry = e.hp < e.maxHp * 0.5;
        if (e.t < (e.trips ? (angry ? 0.7 : 1.2) : 0.1)) return;
        const lead = k.moving ? 46 : 0, far = Math.hypot(view.w, view.h) / 2 + 70, a = (rng.chance(0.5) ? 0 : Math.PI) + rng.range(-0.42, 0.42);
        const mx = k.x + k.dirX * lead, my = k.y + k.dirY * lead;
        e.trips = (e.trips || 0) + 1;
        e.ax = Math.cos(a); e.ay = Math.sin(a); e.far = far; e.along = 0; e.halt = e.trips % 3 === 0;
        e.x = e.px = mx - e.ax * far; e.y = e.py = my - e.ay * far;
        become(e, 'coil');
        run.hostile.push({ kind: 'route', x: e.x, y: e.y, a, len: far * 2, r: 25, wait: ROUTE, t: 0, by: e.def });
        run.emit('route', e.x, e.y, e);
        return;
      }
      if (e.state === 'coil') { if (e.t > ROUTE) { e.hidden = false; become(e, 'lunge'); run.emit('omnibus', e.x, e.y, e); } return; }
      if (e.state === 'lunge') {
        const left = e.far - e.along, s = e.halt && left < 120 ? Math.max(26, 430 * Math.sqrt(Math.max(0, left) / 120)) : 430;
        GT.setVelocity(e.ax * s, e.ay * s);
        e.along += s * dt;
        if ((e.crush = (e.crush || 0) - dt) <= 0) { e.crush = 0.06; crush(run, e, s); }
        if (e.halt && left < 3) { become(e, 'rest'); e.halt = false; run.emit('halt', e.x, e.y, e); }
        else if (e.along > e.far * 2) { e.hidden = true; become(e, 'move'); }
        return;
      }
      // Standing, with everybody getting out
      e.guard = 1.35;
      const out = (e.outs || 0), side = [-1, 1][out & 1];
      if (e.t > 0.5 + (out % 8) * 0.22 && e.t < 2.4 && out < 8 * (e.trips / 3)) { e.outs = out + 1; const f = run.spawn('stroller', e.x - Math.sign(e.ax) * 34 + side * 5, e.y + 9 + side * 4); if (f) f.rise = 0.35; }
      if (e.t > 3.3) { e.guard = 1; e.outs = 0; become(e, 'lunge'); run.emit('omnibus', e.x, e.y, e); }
    },

    // The clairvoyant: every card she deals comes back.
    deal(run, e, dt, dx, dy, d, v) {
      const { rng } = run;
      e.t += dt;
      e.cool = (e.cool === undefined ? 7 : e.cool) - dt;
      if (e.state === 'cast') {
        if (!e.dealt && e.t > 0.6) {
          const a = Math.atan2(dy, dx), low = e.hp < e.maxHp * 0.5;
          e.dealt = 1; e.verse = ((e.verse === undefined ? -1 : e.verse) + 1) % 3;
          if (e.verse === 0) { const n = low ? 9 : 7; for (let i = 0; i < n; i++) card(run, e, a + (i - (n - 1) / 2) * 0.2, 'back', 0); }
          else if (e.verse === 1) { const n = low ? 22 : 16, w = rng.pick([-1, 1]); for (let i = 0; i < n; i++) card(run, e, a + 0.5 + w * (i / n) * TAU, 'back', i * 0.075); }
          else { const n = low ? 12 : 9; for (let i = 0; i < n; i++) card(run, e, a + ((i + 0.5) / n) * TAU, 'turn', i * 0.05); }
          run.emit('deal', e.x, e.y, e);
        }
        if (e.t > 1.5) become(e, 'move', e.verse === 1 ? -0.9 : 0);
        return;
      }
      hover(e, dx, dy, d, v, e.def.range);
      if (e.t > 1.9 && d < e.def.range * 1.6) { become(e, 'cast'); e.dealt = 0; run.emit('sing', e.x, e.y, e); }
      if (e.cool <= 0) { e.cool = 11; for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.8; run.spawn('balloon', e.x + Math.cos(a) * 34, e.y + Math.sin(a) * 24); } }
    },

    // The galloper: three bounds, one after another, each to where you were when it made up its mind. Every other time it goes once
    // round you first, as it always has, and wherever it has set its hoofs there is fire.
    gallop(run, e, dt, dx, dy, d, v) {
      const { keeper: k } = run, angry = e.hp < e.maxHp * 0.5;
      e.t += dt;
      if (e.state === 'coil') {
        if (e.t <= 0.6) return;
        if (e.plan === 'round') { become(e, 'lunge'); run.emit('canter', e.x, e.y, e); } else bound(run, e);
        return;
      }
      if (e.state === 'lunge') {
        if (e.plan === 'round') { if (canter(run, e, dt)) aim(run, e, angry ? 3 : 1); return; }
        if (!e.mark && e.left > 1 && e.t > 0.02) e.mark = spot(run, e, 0.78, 30, 104, e.to);
        if (!flying(e, dt)) return;
        e.left--;
        run.emit('land', e.x, e.y, e);
        if (Math.hypot(k.x - e.x, k.y - e.y) < 34) run.wound(e.def.damage, e.x, e.y, e.def);
        if (e.left > 0 && e.mark) bound(run, e); else { e.mark = null; become(e, 'rest'); }
        return;
      }
      if (e.state === 'rest') { if (e.t > 1.1) become(e, 'move'); return; }
      const way = e.id & 1 ? 1 : -1, out = clamp((d - 130) / 60, -1, 1), side = (1 - Math.abs(out)) * way, bob = 0.7 + 0.5 * Math.sin(e.anim * 6);
      GT.setVelocity(((dx / d) * out - (dy / d) * side) * v * bob * 1.4, ((dy / d) * out + (dx / d) * side) * v * bob * 1.4);
      if (e.t <= 1.7 || d > 220) return;
      e.turns = (e.turns || 0) + 1;
      if (e.turns % 2) { aim(run, e, angry ? 5 : 3); return; }
      become(e, 'coil');
      e.plan = 'round'; e.mid = { x: k.x, y: k.y }; e.way = run.rng.pick([-1, 1]); e.a0 = Math.atan2(-dy / FLAT, -dx); e.prints = 0;
      run.emit('rear', e.x, e.y, e);
    },
  });

  const SNAP = 1.2; // from the tripod to the flash
  const ROUTE = 1.3; // from its lamps to the omnibus
  const ROUND = 92, FLAT = 0.84, ONCE = 2; // how far off the galloper goes round, how much less that is up and down, and how long it takes
  const PRINT = 0.2; // from one hoof-print to the next, in radians

  // Marks where something is about to come down: towards the keeper from `at`, but no further than `most`.
  function spot(run, e, wait, r, most, at) {
    const k = run.keeper, dx = k.x - at.x, dy = k.y - at.y, d = Math.hypot(dx, dy) || 1, s = Math.min(1, most / d), h = { kind: 'mark', x: at.x + dx * s, y: at.y + dy * s, r, wait, damage: 0, t: 0, by: e.def };
    run.hostile.push(h);
    run.emit('mark', h.x, h.y, e);
    return h;
  }
  function plant(run, e, wait) {
    e.mark = spot(run, e, wait, 30, 190, e);
    become(e, 'coil', 0.96 - wait);
    e.ax = e.mark.x > e.x ? 1 : -1;
    run.emit('coil', e.x, e.y, e);
  }

  // The galloper makes up its mind to bound, `n` times.
  function aim(run, e, n) {
    become(e, 'coil');
    e.plan = 'bounds'; e.left = n;
    e.mark = spot(run, e, 0.98, 30, 118, e);
    e.ax = e.mark.x > e.x ? 1 : -1;
    run.emit('coil', e.x, e.y, e);
  }
  function bound(run, e) {
    become(e, 'lunge');
    leap(e, e.mark.x, e.mark.y, 0.4, 34);
    e.mark = null;
    run.emit('bound', e.x, e.y, e);
  }
  // Once round. True when it is where it started.
  function canter(run, e, dt) {
    const k = Math.min(1, e.t / ONCE), at = (a) => ({ x: e.mid.x + Math.cos(a) * ROUND, y: e.mid.y + Math.sin(a) * ROUND * FLAT });
    const to = at(e.a0 + e.way * k * TAU), dx = to.x - e.x, dy = to.y - e.y, d = Math.hypot(dx, dy) || 1, s = Math.min(d / dt, 460);
    e.ax = dx / d; e.ay = dy / d;
    GT.setVelocity(e.ax * s, e.ay * s);
    for (; e.prints * PRINT < k * TAU; e.prints++) {
      const a = e.a0 + e.way * e.prints * PRINT, p = at(a);
      run.hostile.push({ kind: 'hoof', x: p.x, y: p.y, a: a + (e.way * Math.PI) / 2, r: 9, wait: 0.3, life: 3.4, damage: 12, fire: 3 * GT.night.toughness(run.hour), t: 0, by: e.def });
    }
    return k >= 1;
  }

  // Whoever stands in front of a horse-bus, dead or not.
  function crush(run, e, speed) {
    if (speed < 90) return;
    for (const f of run.grid.near(e.x, e.y, 40).slice()) {
      if (f === e || f.def.prop || f.def.boss || f.hp <= 0) continue;
      const dx = f.x - e.x, dy = f.y - e.y, off = -dx * e.ay + dy * e.ax;
      if (Math.abs(off) > 27) continue;
      const s = off >= 0 ? 1 : -1;
      run.hurt(f, 7 * GT.night.toughness(run.hour), null, -e.ay * s, e.ax * s, 190);
    }
  }

  // A card. It goes `back` where it came from, or stops, thinks about it, and takes a `turn` at you.
  function card(run, e, a, way, wait) {
    run.hostile.push({ kind: 'card', x: e.x, y: e.y, px: e.x, py: e.y, x0: e.x, y0: e.y, a, way, wait, far: way === 'back' ? 205 : 74, r: 6, damage: e.def.shot, t: 0, suit: run.rng.int(0, 3), by: e.def });
  }
  const BACK = 2.7, OUT = 0.6, HANG = 1.15, AFTER = 4.2; // how long it takes to come back; to go out; until it has made up its mind; and until it is spent

  // Where a card is, t seconds after it was dealt; nowhere, before that.
  function cardAt(h, t) {
    if (t < 0) return null;
    const flown = h.way === 'turn' && t >= HANG, a = flown ? h.aim : h.a;
    const r = flown ? (t - HANG) * 168 : 6 + h.far * (h.way === 'turn' ? GT.util.outCubic(Math.min(1, t / OUT)) : Math.sin((t / BACK) * Math.PI));
    return { x: (flown ? h.x1 : h.x0) + Math.cos(a) * r, y: (flown ? h.y1 : h.y0) + Math.sin(a) * r };
  }

  Object.assign(GT.hostiles, {
    // Everything in front of the lens. It blinds whoever is dead, and lights whatever will burn.
    snap(run, h) {
      const { from: e, by } = h, { land } = run;
      if (!h.up && (e.hp <= 0 || e.state !== 'cast' || e.plate !== h)) return true; // somebody saw to him first
      if (!h.up && h.t >= h.wait) {
        h.up = true;
        run.emit('snap', h.x, h.y, h);
        const sees = (x, y, r) => { const dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy); return d < h.r + r && (d < 9 || Math.abs(turn(Math.atan2(dy, dx), h.a)) < h.half + r / d); };
        if (sees(run.keeper.x, run.keeper.y, 5)) run.wound(h.damage, h.x, h.y, by);
        for (const f of run.foes) if (f !== e && !f.def.prop && !f.def.elite && !f.def.boss && sees(f.x, f.y, f.r)) f.stun = Math.max(f.stun, 1.1);
        if (land.light) for (let i = 0; i < GT.street.LAMPS; i++) if (!(land.lit[i] > 0) && !(land.hot[i] > 0) && sees(GT.street.unwrap(GT.street.x[i], h.x), GT.street.unwrap(GT.street.y[i], h.y), 8)) land.light(i);
      }
      return h.t > h.wait + 0.25;
    },
    route: (run, h) => h.t > h.wait + 0.1,
    // Where the galloper has set a hoof.
    hoof(run, h, dt) {
      const k = run.keeper;
      if (h.t < h.wait) return false;
      if (Math.hypot(h.x - k.x, h.y - k.y) < h.r + 4 && !(k.dash > 0)) run.wound(h.damage, h.x, h.y, h.by);
      if ((h.beat = (h.beat || 0) - dt) <= 0) { h.beat = 0.3; for (const f of run.grid.near(h.x, h.y, h.r)) if (!f.def.elite && !f.def.boss) run.ignite(f, h.fire, 2, null); }
      return h.t > h.life;
    },
    card(run, h) {
      const k = run.keeper, t = h.t - h.wait, at = cardAt(h, t);
      h.px = h.x; h.py = h.y;
      if (!at) return false;
      h.x = at.x; h.y = at.y;
      if (h.way === 'turn' && t < HANG - 0.25) { h.aim = Math.atan2(k.y - h.y, k.x - h.x); h.x1 = h.x; h.y1 = h.y; } // and then it has made up its mind
      if (Math.hypot(h.x - k.x, h.y - k.y + 4) < h.r + 5 && run.wound(h.damage, h.x, h.y, h.by)) { run.emit('cardhit', h.x, h.y, h.a); return true; }
      return t > (h.way === 'back' ? BACK : AFTER);
    },
  });
  GT.card = { BACK, OUT, HANG, AFTER, at: cardAt };

  // A balloon goes, and takes those beside it along.
  GT.lasts.pop = function (run, e) {
    run.emit('pop', e.x, e.y, e);
    const harm = 5 * GT.night.toughness(run.hour), k = run.keeper;
    for (const f of run.grid.near(e.x, e.y, 34).slice()) {
      if (f === e || f.hp <= 0 || f.def.prop) continue;
      if (f.def.last === 'pop') { if (!(f.fuse > 0)) f.fuse = 0.1 + run.rng.range(0, 0.07); continue; }
      const dx = f.x - e.x, dy = f.y - e.y, d = Math.hypot(dx, dy) || 1;
      run.hurt(f, harm, null, dx / d, dy / d, 110);
    }
    if (Math.hypot(k.x - e.x, k.y - e.y) < 20) run.wound(e.def.damage, e.x, e.y, e.def);
  };
})(window.GT = window.GT || {});
