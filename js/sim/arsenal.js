// How every weapon behaves, in its plain form and in both evolutions.
//
//   w.form   0 plain, 1 given to the Light, 2 given to the Deep
//   w.s      its current numbers (base plus upgrades)
//   w.t      seconds until it next acts
//
// Weapons act through three lists on the run: shots (things that travel),
// zones (patches of ground) and, for blows that land at once, run.hurt/run.blast.
(function (GT) {
  'use strict';

  const { TAU, clamp, lerp, turn } = GT.util;
  const LIGHT = 1, DEEP = 2;

  // ------------------------------------------------------------- finding something to hit

  const EMPTY = new Set();
  function nearest(run, x, y, radius, skip) {
    let best = null, bd = Infinity;
    skip = skip || EMPTY;
    for (const e of run.grid.near(x, y, radius)) {
      if (e.def.prop || e.rise > 0.2 || skip.has(e)) continue;
      const d = (e.x - x) * (e.x - x) + (e.y - y) * (e.y - y);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  const inSight = (run, e, pad) => Math.abs(e.x - run.keeper.x) < run.view.w / 2 + (pad || 0) && Math.abs(e.y - run.keeper.y) < run.view.h / 2 + (pad || 0);

  function anyone(run, pad) {
    const f = run.foes;
    for (let i = 0; i < 14 && f.length; i++) {
      const e = f[Math.floor(run.rng() * f.length)];
      if (e.hp > 0 && !e.def.prop && !e.hidden && inSight(run, e, pad || -8)) return e;
    }
    return null;
  }
  // The most crowded of a handful of random bodies within reach.
  function thickest(run, reach, radius) {
    const near = run.grid.near(run.keeper.x, run.keeper.y, reach).filter((e) => !e.def.prop);
    let best = null, score = -1;
    for (let i = 0; i < 9 && near.length; i++) {
      const e = near[Math.floor(run.rng() * near.length)];
      let n = run.rng() * 0.5;
      for (const o of run.grid.near(e.x, e.y, radius)) n += o.def.elite || o.def.boss ? 6 : 1;
      if (n > score) { score = n; best = e; }
    }
    return best;
  }

  // True, at most once per `gap` seconds, for this weapon against this enemy.
  function due(run, w, e, gap) {
    if (run.time < e.tick[w.slot]) return false;
    e.tick[w.slot] = run.time + gap;
    return true;
  }
  const reach = (run, w) => w.s.area * run.mods.area;
  const ready = (run, w, dt) => {
    w.t -= dt * run.mods.haste;
    if (w.t > 0) return false;
    w.t += w.s.cooldown;
    if (w.t < 0) w.t = 0;
    return true;
  };

  const shoot = (run, w, kind, x, y, vx, vy, more) => {
    const s = Object.assign({ w, kind, x, y, px: x, py: y, vx, vy, r: 6, t: 0, life: 4, hits: new Set() }, more);
    run.shots.push(s);
    return s;
  };
  const lay = (run, w, kind, x, y, r, life, more) => {
    const z = Object.assign({ w, kind, x, y, r, t: 0, life, a: run.rng() * 0.25 }, more);
    run.zones.push(z);
    return z;
  };

  // ------------------------------------------------------------- the weapons themselves

  const act = {
    lamp(run, w, dt) {
      const k = run.keeper, s = w.s, len = reach(run, w);
      w.angle = (w.angle + s.speed * (0.7 + 0.3 * run.mods.haste) * dt) % TAU;
      w.reach = len;
      for (const e of run.grid.near(k.x, k.y - 4, len)) {
        if (run.time < e.tick[w.slot]) continue;
        const dx = e.x - k.x, dy = e.y - k.y + 4, d = Math.hypot(dx, dy) || 1;
        const a = Math.atan2(dy, dx), slack = s.arc / 2 + (d < e.r ? 3 : Math.asin(Math.min(1, e.r / d)));
        for (let i = 0; i < s.count; i++) {
          if (Math.abs(turn(a, w.angle + (i * TAU) / s.count)) > slack) continue;
          due(run, w, e, s.tick);
          if (w.form === LIGHT) run.ignite(e, s.damage * 0.5, 2.5, w);
          if (w.form === DEEP) { run.chill(e, 0.45, 1.6); e.frail = 2; }
          run.hurt(e, s.damage, w, dx / d, dy / d, s.knock);
          break;
        }
      }
    },

    harpoon(run, w, dt) {
      if (!ready(run, w, dt)) return;
      const k = run.keeper, s = w.s, n = Math.round(s.count), range = w.form === LIGHT ? 260 : reach(run, w) + 20;
      const aimed = new Set();
      let last = null;
      for (let i = 0; i < n; i++) {
        const e = nearest(run, k.x, k.y, range, aimed);
        let a;
        if (e) { aimed.add(e); a = Math.atan2(e.y - k.y, e.x - k.x); if (last !== null && Math.abs(turn(last, a)) < 0.14) a = last + (i & 1 ? 0.2 : -0.24) * Math.ceil(i / 2); }
        else if (last !== null) a = last + (i & 1 ? 0.24 : -0.24) * Math.ceil(i / 2);
        else { w.t = 0.1; return; }
        if (last === null) last = a;
        const v = s.speed * (w.form === LIGHT ? 1.45 : 1);
        shoot(run, w, w.form === LIGHT ? 'lance' : 'harpoon', k.x + Math.cos(a) * 10, k.y - 9 + Math.sin(a) * 10, Math.cos(a) * v, Math.sin(a) * v, { r: w.form ? 9 : 7, a, gone: 0, far: reach(run, w), back: false, caught: [], life: 6, trail: 0 });
      }
      run.emit('throw', k.x, k.y, w.form);
    },

    anchor(run, w, dt) {
      const k = run.keeper, s = w.s, rad = reach(run, w), size = s.size * (0.6 + 0.4 * run.mods.area) + (w.form ? 4 : 0);
      w.reach = rad; w.size = size;
      if (w.form === LIGHT) {
        w.swing = 1;
        w.arms = s.count;
        const step = s.speed * (0.75 + 0.25 * run.mods.haste) * dt;
        w.angle = (w.angle + step) % TAU;
        w.beat = (w.beat || 0) + step;
        if (w.beat > TAU / s.count) { w.beat -= TAU / s.count; run.emit('swing', k.x, k.y, 1); }
        for (const e of run.grid.near(k.x, k.y, rad + size)) {
          if (run.time < e.tick[w.slot]) continue;
          const dx = e.x - k.x, dy = e.y - k.y, d = Math.hypot(dx, dy) || 1, a = Math.atan2(dy, dx);
          const slack = 0.16 + Math.asin(Math.min(1, (e.r + size * 0.6) / Math.max(d, 1)));
          for (let i = 0; i < s.count; i++) if (Math.abs(turn(a, w.angle + (i * TAU) / s.count)) < slack) {
            due(run, w, e, 0.42);
            run.ignite(e, s.damage * 0.3, 2, w);
            run.hurt(e, s.damage, w, dx / d, dy / d, s.knock * 0.8);
            break;
          }
        }
        return;
      }
      if (w.swing > 0) {
        const step = Math.min(w.swing, s.speed * dt);
        w.swing -= step;
        w.angle += step * w.dir;
        for (const e of run.grid.near(k.x, k.y, rad + size)) {
          const dx = e.x - k.x, dy = e.y - k.y, d = Math.hypot(dx, dy) || 1, a = Math.atan2(dy, dx);
          const slack = step * 0.6 + Math.asin(Math.min(1, (e.r + size * 0.6) / Math.max(d, 1)));
          for (let i = 0; i < w.arms; i++) if (!w.struck[i].has(e) && Math.abs(turn(a, w.angle + (i * TAU) / w.arms)) < slack) {
            w.struck[i].add(e);
            run.hurt(e, s.damage, w, dx / d, dy / d, s.knock);
          }
        }
        if (w.swing <= 0 && w.form === DEEP) {
          for (let i = 0; i < w.arms; i++) {
            const a = w.angle + (i * TAU) / w.arms, x = k.x + Math.cos(a) * rad, y = k.y + Math.sin(a) * rad, r = 46 * run.mods.area;
            run.blast(x, y, r, s.damage * 1.3, w, 120, (e) => { e.stun = Math.max(e.stun, e.def.boss ? 0 : e.def.elite ? 0.3 : 1.1); });
            run.emit('mooring', x, y, r);
          }
        }
        return;
      }
      if (!ready(run, w, dt)) return;
      const e = nearest(run, k.x, k.y, rad + 60);
      if (!e) { w.t = 0.12; return; }
      w.dir = run.rng.chance(0.5) ? 1 : -1;
      w.angle = Math.atan2(e.y - k.y, e.x - k.x) - w.dir * 0.7;
      w.swing = TAU + 0.35;
      w.arms = s.count; // fixed for this swing, even if a level brings the twin halfway round
      w.struck = Array.from({ length: w.arms }, () => new Set());
      run.emit('swing', k.x, k.y, w.form);
    },

    storm(run, w, dt) {
      const s = w.s;
      if (w.form === DEEP) {
        // The cloud drifts to where the crowd is thickest and rains on it.
        const c = w.cloud || (w.cloud = { x: run.keeper.x, y: run.keeper.y - 30, px: 0, py: 0, tx: run.keeper.x, ty: run.keeper.y, look: 0 });
        c.px = c.x; c.py = c.y;
        if ((c.look -= dt) <= 0) { c.look = 0.8; const e = thickest(run, 220, 46); if (e) { c.tx = e.x; c.ty = e.y; } else { c.tx = run.keeper.x; c.ty = run.keeper.y - 20; } }
        const dx = c.tx - c.x, dy = c.ty - c.y, d = Math.hypot(dx, dy) || 1, v = Math.min(120, d * 3) * dt;
        c.x += (dx / d) * v; c.y += (dy / d) * v;
        c.r = 52 * run.mods.area;
        if (!ready(run, w, dt)) return;
        const under = run.grid.near(c.x, c.y, c.r).filter((e) => !e.def.prop);
        if (under.length) strike(run, w, run.rng.pick(under), c);
        return;
      }
      if (!ready(run, w, dt)) return;
      let any = false;
      for (let i = 0; i < Math.round(s.count); i++) {
        const e = anyone(run);
        if (e) { any = true; strike(run, w, e, null); }
      }
      if (!any) w.t = 0.15;
    },

    keg(run, w, dt) {
      if (!ready(run, w, dt)) return;
      const k = run.keeper, s = w.s, n = Math.round(s.count);
      if (w.form === LIGHT) {
        for (let i = 0; i < n; i++) {
          const e = thickest(run, 240, 60);
          if (!e) { w.t = 0.4; return; }
          // Come in from the side nearest the crowd and go straight through it.
          const a = Math.atan2(e.y - k.y, e.x - k.x) + Math.PI + run.rng.range(-0.5, 0.5) + (i * TAU) / n;
          const c = Math.cos(a), q = Math.sin(a), far = Math.min((run.view.w / 2 + 60) / Math.max(0.01, Math.abs(c)), (run.view.h / 2 + 60) / Math.max(0.01, Math.abs(q)));
          const tx = lerp(k.x, e.x, 0.8), ty = lerp(k.y, e.y, 0.8);
          shoot(run, w, 'ship', tx - c * far, ty - q * far, c * 175, q * 175, { r: 26 * run.mods.area, life: (far * 2) / 175, trail: 0, delay: i * 0.7 });
        }
        run.emit('ship', k.x, k.y);
        return;
      }
      let any = false;
      for (let i = 0; i < n; i++) {
        const e = thickest(run, 165, reach(run, w));
        if (!e) break;
        any = true;
        const tx = e.x + run.rng.range(-8, 8) + (i ? run.rng.range(-26, 26) : 0), ty = e.y + run.rng.range(-6, 6) + (i ? run.rng.range(-20, 20) : 0);
        const f = s.flight + i * 0.12;
        shoot(run, w, 'keg', k.x, k.y - 10, (tx - k.x) / f, (ty - k.y + 10) / f, { fuse: f, flight: f, z: 0, life: 9 });
      }
      if (any) run.emit('lob', k.x, k.y); else w.t = 0.15;
    },

    jelly(run, w, dt) {
      const k = run.keeper, s = w.s, n = Math.round(s.count), rad = s.radius * run.mods.area;
      w.angle = (w.angle + s.speed * (0.7 + 0.3 * run.mods.haste) * dt) % TAU;
      w.reach = rad;
      const size = s.size * (0.6 + 0.4 * run.mods.area) + (w.form === LIGHT ? 3 : 0);
      w.pos = w.pos || [];
      w.pos.length = n;
      for (let i = 0; i < n; i++) {
        const a = w.angle + (i * TAU) / n, r = rad + Math.sin(run.time * 2.6 + i * 1.9) * 5;
        const x = k.x + Math.cos(a) * r, y = k.y - 6 + Math.sin(a) * r * 0.86;
        const p = w.pos[i] || (w.pos[i] = { x, y, px: x, py: y });
        p.px = p.x; p.py = p.y; p.x = x; p.y = y;
        for (const e of run.grid.near(x, y + 4, size)) {
          if (!due(run, w, e, s.tick)) continue;
          const dx = e.x - k.x, dy = e.y - k.y, d = Math.hypot(dx, dy) || 1;
          run.chill(e, 0.35, 1.2);
          run.hurt(e, s.damage, w, dx / d, dy / d, s.knock);
          run.emit('sting', x, y, w.form);
        }
      }
      if (w.form === LIGHT && (w.t -= dt * run.mods.haste) <= 0) {
        w.t = 1.5 / n;
        w.turnOf = ((w.turnOf || 0) + 1) % n;
        const p = w.pos[w.turnOf], e = nearest(run, p.x, p.y, 170);
        if (e) {
          const a = Math.atan2(e.y - 6 - p.y, e.x - p.x);
          shoot(run, w, 'dart', p.x, p.y, Math.cos(a) * 340, Math.sin(a) * 340, { a, r: 5, life: 0.8, pierce: 2 });
          run.emit('dart', p.x, p.y);
        }
      }
    },

    undertow(run, w, dt) {
      const k = run.keeper, s = w.s;
      if (w.form === LIGHT) {
        const z = w.pool || (w.pool = lay(run, w, 'pool', k.x, k.y, 10, Infinity, { follow: true }));
        z.r = reach(run, w);
        return;
      }
      if (!ready(run, w, dt)) return;
      let any = false;
      for (let i = 0; i < Math.round(s.count); i++) {
        const e = thickest(run, 150, reach(run, w));
        if (!e) break;
        any = true;
        lay(run, w, 'pool', e.x + (i ? run.rng.range(-40, 40) : 0), e.y + (i ? run.rng.range(-30, 30) : 0), reach(run, w), s.duration, {});
      }
      if (any) run.emit('undertow', k.x, k.y); else w.t = 0.2;
    },

    gull(run, w, dt) {
      const k = run.keeper, s = w.s;
      w.birds = w.birds || [];
      if (w.form === LIGHT) {
        // One bird on a great figure of eight about the keeper.
        const b = w.birds[0] || (w.birds[0] = { x: k.x, y: k.y - 40, px: k.x, py: k.y, vx: 1, vy: 0, phase: 0 });
        w.birds.length = 1;
        b.phase += (s.speed / 175) * (0.7 + 0.3 * run.mods.haste) * dt;
        const A = Math.min(run.view.w * 0.42, 230), B = Math.min(run.view.h * 0.36, 125);
        const x = k.x + Math.sin(b.phase) * A, y = k.y + Math.sin(b.phase * 2 + 0.4) * B;
        b.px = b.x; b.py = b.y; b.vx = (x - b.x) / dt; b.vy = (y - b.y) / dt; b.x = x; b.y = y;
        const v = Math.hypot(b.vx, b.vy) || 1;
        for (const e of run.grid.near(x, y, 27 * run.mods.area)) if (due(run, w, e, 0.35)) {
          const side = (e.x - x) * -b.vy + (e.y - y) * b.vx > 0 ? 1 : -1;
          run.hurt(e, s.damage, w, (-b.vy / v) * side, (b.vx / v) * side, 170);
        }
        return;
      }
      const base = Math.round(s.count);
      while (w.birds.length < base) w.birds.push(newBird(run, k.x, k.y - 30, Infinity));
      for (let i = w.birds.length - 1; i >= 0; i--) {
        const b = w.birds[i];
        b.px = b.x; b.py = b.y;
        if ((b.life -= dt) <= 0) { w.birds.splice(i, 1); continue; }
        fly(run, w, b, dt);
      }
    },
  };

  function strike(run, w, first, cloud) {
    const s = w.s, path = cloud ? [{ x: cloud.x, y: cloud.y - 62 }] : [{ x: first.x + run.rng.range(-18, 18), y: first.y - 190 }];
    const done = new Set();
    let e = first, dmg = s.damage;
    for (let i = 0; i <= Math.round(s.chains) && e; i++) {
      done.add(e);
      const x = e.x, y = e.y - e.def.eyes * 0.5;
      path.push({ x, y });
      const p = path[path.length - 2], dx = x - p.x, dy = y - p.y, d = Math.hypot(dx, dy) || 1;
      run.hurt(e, dmg, w, dx / d, dy / d, s.knock);
      if (w.form === LIGHT) { run.blast(x, e.y, 26 * run.mods.area, s.damage * 0.55, w, 60); run.emit('saint', x, e.y, 26); }
      dmg *= 0.9;
      e = nearest(run, x, e.y, s.area * run.mods.area, done);
    }
    run.emit('bolt', first.x, first.y, path, w.form);
  }

  const newBird = (run, x, y, life) => ({ x, y, px: x, py: y, vx: run.rng.range(-60, 60), vy: -60, mark: null, coast: run.rng.range(0, 0.3), life, side: run.rng.chance(0.5) ? 1 : -1, wander: run.rng.range(0, TAU), clipped: new Set() });

  function fly(run, w, b, dt) {
    const k = run.keeper, s = w.s, top = s.speed * (0.8 + 0.2 * run.mods.haste);
    b.coast -= dt;
    if (b.mark && (b.mark.hp <= 0 || b.mark.hidden || b.mark.gone || Math.hypot(b.mark.x - k.x, b.mark.y - k.y) > s.area * 1.5)) b.mark = null;
    if (!b.mark && b.coast <= 0) {
      const near = run.grid.near(k.x, k.y, s.area * run.mods.area);
      for (let i = 0; i < 5 && near.length; i++) { const e = near[Math.floor(run.rng() * near.length)]; if (!e.def.prop && e.rise <= 0) { b.mark = e; b.clipped.clear(); break; } }
      if (!b.mark) b.coast = 0.15;
    }
    let tx, ty, turnRate;
    if (b.mark) { tx = b.mark.x; ty = b.mark.y - b.mark.def.eyes * 0.4; turnRate = 9; }
    else { b.wander += dt * 1.6 * b.side; tx = k.x + Math.cos(b.wander) * 56; ty = k.y - 26 + Math.sin(b.wander) * 34; turnRate = b.coast > 0 ? 2.2 : 5; }
    const dx = tx - b.x, dy = ty - b.y, d = Math.hypot(dx, dy) || 1;
    const want = b.mark ? top : clamp(d * 3, 60, top * 0.75), f = 1 - Math.exp(-turnRate * dt);
    b.vx += ((dx / d) * want - b.vx) * f;
    b.vy += ((dy / d) * want - b.vy) * f;
    b.x += b.vx * dt; b.y += b.vy * dt;
    // Whatever the dive passes through is clipped by a wing.
    if (b.mark) for (const e of run.grid.near(b.x, b.y + 8, 5)) {
      if (e === b.mark || b.clipped.has(e)) continue;
      b.clipped.add(e);
      const v = Math.hypot(b.vx, b.vy) || 1;
      run.hurt(e, s.damage * 0.7, w, b.vx / v, b.vy / v, s.knock * 0.5);
    }
    if (b.mark && d < b.mark.r + 7) {
      const v = Math.hypot(b.vx, b.vy) || 1, e = b.mark;
      run.hurt(e, s.damage, w, b.vx / v, b.vy / v, s.knock);
      run.emit('peck', e.x, e.y - 10, w.form);
      b.mark = null;
      b.coast = w.form === DEEP ? 0.5 : 0.62;
      const a = Math.atan2(b.vy, b.vx) + b.side * 0.5;
      b.vx = Math.cos(a) * top; b.vy = Math.sin(a) * top;
    }
  }

  GT.stepWeapons = function (run, dt) {
    for (const w of run.weapons) { w.pa = w.angle; act[w.id](run, w, dt); }
  };

  // What a kill sets off.
  GT.onSlain = function (run, e, w) {
    if (w.form !== DEEP) return;
    if (w.id === 'lamp' && run.shots.length < 70) shoot(run, w, 'wisp', e.x, e.y - 12, run.rng.range(-70, 70), run.rng.range(-110, -40), { r: 5, life: 3.2, damage: w.s.damage * 1.1 });
    else if (w.id === 'jelly') { let n = 0; for (const s of run.shots) if (s.kind === 'hatchling') n++; if (n < 14) shoot(run, w, 'hatchling', e.x, e.y - 8, 0, -30, { r: 9, life: 4.6 }); }
    else if (w.id === 'gull' && w.birds.length < Math.round(w.s.count) + 14) w.birds.push(newBird(run, e.x, e.y - 14, 11));
  };

  // Clears whatever a weapon had in play, before it changes form.
  GT.stowWeapon = function (run, w) {
    run.shots = run.shots.filter((s) => s.w !== w);
    run.zones = run.zones.filter((z) => z.w !== w);
    w.birds = w.pos = w.pool = w.cloud = null;
    w.swing = 0;
    w.t = 0.2;
  };

  // ------------------------------------------------------------- things in flight

  const move = {
    harpoon(run, s, dt) {
      const w = s.w, k = run.keeper, deep = w.form === DEEP;
      if (!s.back) {
        s.gone += Math.hypot(s.vx, s.vy) * dt;
        if (s.gone >= s.far) { s.back = true; s.hits.clear(); }
      } else {
        const dx = k.x - s.x, dy = k.y - 9 - s.y, d = Math.hypot(dx, dy) || 1, v = w.s.speed * (deep ? 0.95 : 1.15);
        s.vx = (dx / d) * v; s.vy = (dy / d) * v;
        s.a = Math.atan2(-dy, -dx);
        if (d < 14) {
          if (deep && s.caught.length) { run.blast(k.x, k.y, 58 * run.mods.area, w.s.damage * 1.5, w, 190); run.emit('hookburst', k.x, k.y, 58 * run.mods.area); }
          return false;
        }
        if (deep) for (const c of s.caught) if (c.e.hp > 0) { c.e.x = s.x + c.ox; c.e.y = s.y + c.oy; c.e.stun = Math.max(c.e.stun, 0.12); }
      }
      const v = Math.hypot(s.vx, s.vy) || 1, dmg = w.s.damage * (s.back ? w.s.recall : 1);
      for (const e of run.grid.near(s.x, s.y + 6, s.r)) {
        if (s.hits.has(e)) continue;
        s.hits.add(e);
        run.hurt(e, dmg, w, s.vx / v, s.vy / v, s.back ? 20 : w.s.knock);
        run.emit('pierce', s.x, s.y, w.form);
        if (deep && s.back && e.hp > 0 && !e.def.boss && !e.def.elite && !e.def.prop && s.caught.length < 16) s.caught.push({ e, ox: clamp(e.x - s.x, -12, 12), oy: clamp(e.y - s.y, -8, 8) });
      }
      return true;
    },

    lance(run, s, dt) {
      const w = s.w, v = Math.hypot(s.vx, s.vy);
      s.gone += v * dt;
      for (const e of run.grid.near(s.x, s.y + 6, s.r + 3)) {
        if (s.hits.has(e)) continue;
        s.hits.add(e);
        run.ignite(e, w.s.damage * 0.25, 2, w);
        run.hurt(e, w.s.damage, w, s.vx / v, s.vy / v, 40);
      }
      s.trail += v * dt;
      if (s.trail > 26) { s.trail -= 26; if (s.gone > 40 && run.zones.length < 150) lay(run, w, 'fire', s.x, s.y + 7, 14, 1.4, { dps: w.s.damage * 0.45 }); }
      return s.gone < s.far;
    },

    keg(run, s, dt) {
      const w = s.w, r = reach(run, w);
      s.fuse -= dt;
      s.z = Math.sin(clamp(1 - s.fuse / s.flight, 0, 1) * Math.PI) * 46;
      if (s.fuse > 0) return true;
      if (w.form === DEEP) { lay(run, w, 'sink', s.x, s.y, r, 0.85, {}); run.emit('splash', s.x, s.y); return false; }
      run.blast(s.x, s.y, r, w.s.damage, w, w.s.knock);
      run.emit('blast', s.x, s.y, r, 0);
      return false;
    },

    ship(run, s, dt) {
      if (s.delay > 0) { s.delay -= dt; s.x = s.px; s.y = s.py; return true; }
      const w = s.w, v = Math.hypot(s.vx, s.vy);
      for (const e of run.grid.near(s.x, s.y, s.r)) {
        if (!due(run, w, e, 0.3)) continue;
        const side = (e.x - s.x) * -s.vy + (e.y - s.y) * s.vx > 0 ? 1 : -1;
        run.ignite(e, w.s.damage * 0.45, 3, w);
        run.hurt(e, w.s.damage, w, (-s.vy / v) * side, (s.vx / v) * side, 160);
      }
      s.trail += v * dt;
      if (s.trail > 20) { s.trail -= 20; if (run.zones.length < 150) lay(run, w, 'fire', s.x + run.rng.range(-9, 9), s.y + run.rng.range(-6, 6), 13, 2.6, { dps: w.s.damage * 0.35 }); }
      return true;
    },

    dart(run, s) {
      const v = Math.hypot(s.vx, s.vy);
      for (const e of run.grid.near(s.x, s.y + 5, s.r)) {
        if (s.hits.has(e)) continue;
        s.hits.add(e);
        run.hurt(e, s.w.s.damage * 1.1, s.w, s.vx / v, s.vy / v, 25);
        run.emit('sting', s.x, s.y, 1);
        if (--s.pierce <= 0) return false;
      }
      return true;
    },

    wisp(run, s, dt) {
      if (s.t < 0.25) { s.vy += 60 * dt; return true; }
      if (!s.mark || s.mark.hp <= 0 || s.mark.gone) s.mark = nearest(run, s.x, s.y, 150);
      if (s.mark) {
        const dx = s.mark.x - s.x, dy = s.mark.y - 8 - s.y, d = Math.hypot(dx, dy) || 1, f = 1 - Math.exp(-7 * dt);
        s.vx += ((dx / d) * 230 - s.vx) * f; s.vy += ((dy / d) * 230 - s.vy) * f;
        if (d < s.mark.r + 6) { run.chill(s.mark, 0.3, 1); run.hurt(s.mark, s.damage, s.w, dx / d, dy / d, 20); run.emit('wisp', s.x, s.y); return false; }
      } else { s.vx *= 0.97; s.vy *= 0.97; }
      return true;
    },

    hatchling(run, s, dt) {
      if (!s.mark || s.mark.hp <= 0 || s.mark.gone) s.mark = nearest(run, s.x, s.y, 140);
      const m = s.mark, f = 1 - Math.exp(-4 * dt);
      const tx = m ? m.x : run.keeper.x, ty = m ? m.y - 6 : run.keeper.y - 20;
      const dx = tx - s.x, dy = ty - s.y, d = Math.hypot(dx, dy) || 1, p = 0.5 + Math.max(0, Math.sin(s.t * 7)) * 1.1;
      s.vx += ((dx / d) * 95 * p - s.vx) * f; s.vy += ((dy / d) * 95 * p - s.vy) * f;
      for (const e of run.grid.near(s.x, s.y + 4, s.r)) if (due(run, s.w, e, s.w.s.tick)) {
        run.chill(e, 0.35, 1.2);
        run.hurt(e, s.w.s.damage * 0.8, s.w, dx / d, dy / d, 14);
        run.emit('sting', s.x, s.y, 2);
      }
      return true;
    },
  };

  GT.stepShots = function (run, dt) {
    const list = run.shots;
    for (let i = list.length - 1; i >= 0; i--) {
      const s = list[i];
      s.px = s.x; s.py = s.y;
      s.x += s.vx * dt; s.y += s.vy * dt;
      s.t += dt; s.life -= dt;
      if (!move[s.kind](run, s, dt) || s.life <= 0) { list[i] = list[list.length - 1]; list.pop(); }
    }
  };

  // ------------------------------------------------------------- patches of ground

  const work = {
    // Burning ground
    fire(run, z, dt) {
      if ((z.a -= dt) > 0) return;
      z.a = 0.3;
      for (const e of run.grid.near(z.x, z.y, z.r)) run.ignite(e, z.dps, 0.9, z.w);
    },

    pool(run, z, dt) {
      const w = z.w, s = w.s, k = run.keeper;
      if (z.follow) { z.x = k.x; z.y = k.y; }
      const pull = s.pull * (z.follow ? 0 : 1);
      z.a -= dt;
      const bite = z.a <= 0;
      if (bite) z.a = s.tick / (0.6 + 0.4 * run.mods.haste);
      let fed = 0;
      for (const e of run.grid.near(z.x, z.y, z.r)) {
        const dx = z.x - e.x, dy = z.y - e.y, d = Math.hypot(dx, dy) || 1;
        if (pull && !e.def.prop && d > 5) { const f = (pull / Math.max(1, e.mass * 0.7)) * dt * (e.def.boss ? 0 : 1); e.x += (dx / d) * f - (dy / d) * f * 0.7; e.y += (dy / d) * f + (dx / d) * f * 0.7; }
        if (!bite) continue;
        fed++;
        if (z.follow) run.ignite(e, s.damage * 0.8, 1.2, w);
        run.hurt(e, s.damage, w, 0, 0, 0);
      }
      if (z.follow && fed) run.mend(Math.min(0.5, fed * 0.05), true);
      if (w.form === DEEP && z.last) {
        for (const e of run.grid.near(z.x, z.y, z.r).slice()) {
          const weak = !e.def.elite && !e.def.boss && !e.def.prop && e.hp < e.maxHp * 0.5;
          run.hurt(e, weak ? 99999 : s.damage * 9, w, 0, -1, 0);
        }
        run.emit('maw', z.x, z.y, z.r);
      }
    },

    // A sunk charge: drags the crowd in, then goes off.
    sink(run, z, dt) {
      const w = z.w;
      for (const e of run.grid.near(z.x, z.y, z.r * 1.35)) {
        if (e.def.prop || e.def.boss) continue;
        const dx = z.x - e.x, dy = z.y - e.y, d = Math.hypot(dx, dy) || 1;
        if (d > 6) { const f = Math.min(d, (170 / Math.max(1, e.mass * 0.6)) * dt); e.x += (dx / d) * f; e.y += (dy / d) * f; }
      }
      if (z.last) {
        run.blast(z.x, z.y, z.r, w.s.damage, w, 210);
        run.emit('blast', z.x, z.y, z.r, 1);
      }
    },
  };

  GT.stepZones = function (run, dt) {
    const list = run.zones;
    for (let i = list.length - 1; i >= 0; i--) {
      const z = list[i];
      z.t += dt;
      z.last = z.t >= z.life;
      work[z.kind](run, z, dt);
      if (z.last) { list[i] = list[list.length - 1]; list.pop(); }
    }
  };
})(window.GT = window.GT || {});
