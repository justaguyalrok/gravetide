// How each kind of enemy moves and attacks.
(function (GT) {
  'use strict';

  const { TAU, clamp } = GT.util;

  // Steering result for the enemy being stepped.
  let vx = 0, vy = 0;

  const toward = (dx, dy, d, v) => { vx = (dx / d) * v; vy = (dy / d) * v; };

  const brains = {
    walk(run, e, dt, dx, dy, d, v) { toward(dx, dy, d, v); },

    // Runs in short crooked bursts.
    scuttle(run, e, dt, dx, dy, d, v) {
      e.t -= dt;
      if (e.t <= 0) {
        e.state = e.state === 'move' ? 'wait' : 'move';
        e.t = e.state === 'move' ? run.rng.range(0.45, 1) : run.rng.range(0.06, 0.2);
        const a = Math.atan2(dy, dx) + run.rng.range(-0.7, 0.7) * clamp(d / 120, 0.2, 1);
        e.ax = Math.cos(a); e.ay = Math.sin(a);
      }
      if (e.state === 'move') { vx = e.ax * v * 1.15; vy = e.ay * v * 1.15; }
    },

    // Keeps its distance and sings.
    sing(run, e, dt, dx, dy, d, v) {
      e.t += dt;
      if (e.state === 'cast') {
        if (e.t > 0.75) { e.state = 'move'; e.t = run.rng.range(-0.4, 0.3); hymn(run, e, Math.atan2(dy, dx), 84, e.def.shot); }
        return;
      }
      const range = e.def.range;
      if (d > range) toward(dx, dy, d, v);
      else if (d < range * 0.6) toward(-dx, -dy, d, v * 0.8);
      else { vx = (-dy / d) * v * 0.45 * (e.id & 1 ? 1 : -1); vy = (dx / d) * v * 0.45 * (e.id & 1 ? 1 : -1); }
      if (e.t > 3.3 && d < range * 1.25) { e.state = 'cast'; e.t = 0; run.emit('sing', e.x, e.y, e); }
    },

    // Slithers in, rears up, and crosses the sand in one go.
    lunge(run, e, dt, dx, dy, d, v) {
      e.t += dt;
      const big = e.def.elite;
      if (e.state === 'coil') {
        if (e.t < (big ? 0.5 : 0.46)) { e.ax = dx / d; e.ay = dy / d; }
        if (e.t > (big ? 0.72 : 0.68)) { e.state = 'lunge'; e.t = 0; run.emit('lunge', e.x, e.y, e); }
        return;
      }
      if (e.state === 'lunge') {
        const s = big ? 410 : 330;
        vx = e.ax * s; vy = e.ay * s;
        if (e.t > (big ? 0.46 : 0.4)) { e.state = 'rest'; e.t = 0; }
        return;
      }
      if (e.state === 'rest') {
        toward(dx, dy, d, v * 0.3);
        if (e.t > (big ? 0.5 : 0.9)) { e.state = 'move'; e.t = run.rng.range(0, 0.8); }
        return;
      }
      const w = Math.sin(e.anim * 5 + e.wander) * 0.6;
      const a = Math.atan2(dy, dx) + w;
      vx = Math.cos(a) * v; vy = Math.sin(a) * v;
      if (e.t > (big ? 1.1 : 1.5) && d < (big ? 170 : 125)) { e.state = 'coil'; e.t = 0; run.emit('coil', e.x, e.y, e); }
    },

    // Drifts in pulses.
    pulse(run, e, dt, dx, dy, d, v) {
      const p = Math.max(0, Math.sin(e.anim * 4.2 + e.wander));
      toward(dx, dy, d, v * (0.25 + p * p * 1.7));
    },

    // Wants no trouble. Leaves with the goods if you dawdle.
    flee(run, e, dt, dx, dy, d, v) {
      e.t += dt;
      if (e.t > 19) { e.gone = true; run.emit('escaped', e.x, e.y); return; }
      if (d < 200) {
        const a = Math.atan2(-dy, -dx) + Math.sin(e.anim * 2.2 + e.wander) * 0.8;
        const s = v * (d < 90 ? 1 : 0.62);
        vx = Math.cos(a) * s; vy = Math.sin(a) * s;
      } else if (d > 250) toward(dx, dy, d, v * 0.5);
    },

    // The bosun: closes in, winds up, cuts. Whistles for the crew.
    duel(run, e, dt, dx, dy, d, v) {
      e.t += dt;
      e.cool = (e.cool === undefined ? 5 : e.cool) - dt;
      if (e.state === 'coil') {
        if (e.t < 0.42) { e.ax = dx / d; e.ay = dy / d; }
        if (e.t > 0.74) { e.state = 'lunge'; e.t = 0; run.emit('lunge', e.x, e.y, e); }
        return;
      }
      if (e.state === 'lunge') {
        vx = e.ax * 330; vy = e.ay * 330;
        if (e.t > 0.3) { e.state = 'move'; e.t = 0; }
        return;
      }
      toward(dx, dy, d, v);
      if (e.t > 2.4 && d < 110) { e.state = 'coil'; e.t = 0; run.emit('coil', e.x, e.y, e); }
      else if (e.cool <= 0) { e.cool = 9; run.emit('whistle', e.x, e.y, e); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; run.spawn('drowned', e.x + Math.cos(a) * 34, e.y + Math.sin(a) * 24); } }
    },

    // Old barnacle: walks up and stamps. Back away while its foot is up and the ring dies at your toes.
    stomp(run, e, dt, dx, dy, d, v) {
      e.t += dt;
      if (e.state === 'coil') {
        if (e.t > 0.95) {
          e.state = 'rest'; e.t = 0;
          run.hostile.push({ kind: 'ring', x: e.x, y: e.y, r: 14, speed: 118, max: 112, width: 9, damage: 18, gaps: null, hit: false, by: e.def });
          run.emit('stomp', e.x, e.y, e);
          if (d < 46) run.wound(e.def.damage, e.x, e.y, e.def);
        }
        return;
      }
      if (e.state === 'rest') { if (e.t > 0.6) { e.state = 'move'; e.t = 0; } return; }
      toward(dx, dy, d, v);
      if (e.t > 2.6 && d < 100) { e.state = 'coil'; e.t = 0; run.emit('coil', e.x, e.y, e); }
    },

    // The choirmaster: volleys in the round, then an encore.
    conduct(run, e, dt, dx, dy, d, v) {
      e.t += dt;
      e.cool = (e.cool === undefined ? 6 : e.cool) - dt;
      if (e.state === 'cast') {
        if (e.t > 0.7) {
          e.state = 'move'; e.t = 0;
          e.verse = ((e.verse || 0) + 1) % 3;
          const a = Math.atan2(dy, dx);
          if (e.verse === 0) for (let i = -2; i <= 2; i++) hymn(run, e, a + i * 0.2, 108, e.def.shot);
          else for (let i = 0; i < 12; i++) hymn(run, e, a + (i + (e.verse === 1 ? 0.5 : 0)) * (TAU / 12), 78, e.def.shot);
        }
        return;
      }
      const range = e.def.range;
      if (d > range) toward(dx, dy, d, v);
      else if (d < range * 0.6) toward(-dx, -dy, d, v * 0.9);
      else { vx = (-dy / d) * v * 0.7; vy = (dx / d) * v * 0.7; }
      if (e.t > 1.7 && d < range * 1.7) { e.state = 'cast'; e.t = 0; run.emit('sing', e.x, e.y, e); }
      if (e.cool <= 0) { e.cool = 11; for (const s of [-1, 1]) run.spawn('chorister', e.x + s * 40, e.y + 6); }
    },

    boss(run, e, dt, dx, dy, d, v) { GT.stepBoss(run, e, dt, dx, dy, d, v, toward); },

    still() {},
  };

  function hymn(run, e, a, speed, damage) {
    run.hostile.push({ kind: 'hymn', x: e.x + Math.cos(a) * 8, y: e.y + Math.sin(a) * 6, px: e.x, py: e.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: 5, damage, life: 5, t: 0, by: e.def });
    run.emit('hymn', e.x, e.y, e);
  }
  GT.hymn = hymn;

  GT.brains = brains;
  GT.setVelocity = (x, y) => { vx = x; vy = y; };

  // For the brains that only one place knows:
  GT.head = toward;
  GT.become = (e, state, t) => { e.state = state; e.t = t || 0; };
  // stays about as far off as it can reach, and circles.
  GT.hover = function (e, dx, dy, d, v, range) {
    const way = e.id & 1 ? 1 : -1;
    if (d > range) toward(dx, dy, d, v);
    else if (d < range * 0.6) toward(-dx, -dy, d, v * 0.8);
    else { vx = (-dy / d) * v * 0.45 * way; vy = (dx / d) * v * 0.45 * way; }
  };
  // And what some of them do as the last thing of all, by the name that GT.foes gives it.
  GT.lasts = {};

  GT.stepFoes = function (run, dt) {
    const k = run.keeper, { foes, land } = run;
    const hw = run.view.w / 2 + 150, hh = run.view.h / 2 + 150;
    const fade = Math.exp(-9 * dt), pace = GT.night.pace(run.hour) * run.difficulty.pace;
    for (let i = 0; i < foes.length; i++) {
      const e = foes[i], def = e.def;
      e.px = e.x; e.py = e.y;
      if (def.prop) { if (Math.abs(e.x - k.x) > hw * 1.6 || Math.abs(e.y - k.y) > hh * 1.6) e.gone = true; continue; }
      e.anim += dt * (e.stun > 0 ? 0.2 : e.slowT > 0 ? 1 - e.slow : 1);
      e.flash = Math.max(0, e.flash - dt);
      if (e.rise > 0) e.rise -= dt;
      if (e.frail > 0) e.frail -= dt;

      if (e.burnT > 0) {
        e.burnT -= dt;
        e.burnA += dt;
        if (e.burnA >= 0.5) { e.burnA -= 0.5; run.hurt(e, e.burn * 0.5, e.burnBy, 0, 0, 0); if (e.hp <= 0) continue; }
      }
      if (e.fuse > 0 && (e.fuse -= dt) <= 0) { run.slay(e, null); continue; }
      if (((e.id + ((run.time * 6) | 0)) & 3) === 0) e.wet = land.depth(e.x, e.y) > 0;

      if (e.dunk > 0) { land.haul(e, dt); e.stun -= dt; continue; }

      const dx = k.x - e.x, dy = k.y - e.y, d = Math.hypot(dx, dy) || 0.01;
      vx = vy = 0;
      if (e.stun > 0) { e.stun -= dt; if (e.state === 'coil' && !def.boss) { e.state = 'move'; e.t = 0; } }
      else {
        let v = def.speed * e.pace * pace * (e.wet ? def.swim : 1);
        if (e.slowT > 0) { e.slowT -= dt; v *= 1 - e.slow; }
        brains[def.brain](run, e, dt, dx, dy, d, v);
        land.steer(e, vx, vy, dt);
        if (Math.abs(vx) > 3 && e.state !== 'coil') e.face = vx > 0 ? 1 : -1;
        else if (e.state === 'cast' || e.state === 'coil') e.face = dx > 0 ? 1 : -1;
      }
      e.x += (vx + e.kx) * dt;
      e.y += (vy + e.ky) * dt;
      e.kx *= fade; e.ky *= fade;

      // Left behind: come round from the far side instead of trailing off for ever.
      if (!def.boss && !def.rare && !def.route) {
        if (e.x < k.x - hw) { e.x = e.px = k.x + hw - 30; } else if (e.x > k.x + hw) { e.x = e.px = k.x - hw + 30; }
        if (e.y < k.y - hh) { e.y = e.py = k.y + hh - 30; } else if (e.y > k.y + hh) { e.y = e.py = k.y - hh + 30; }
      }
      if (def.damage && d < e.r + k.r && e.rise <= 0 && !e.hidden && !(e.high > 0) && e.stun <= 0 && run.wound(def.damage * (e.state === 'lunge' ? 1.4 : 1), e.x, e.y, def) && def.chills) k.cold = Math.max(k.cold, def.chills);
    }
  };

  // Things thrown at the keeper. Kinds that only one place knows are added to GT.hostiles, each a function that
  // moves its own and says when it is over.
  GT.hostiles = {};
  GT.stepHostile = function (run, dt) {
    const k = run.keeper, list = run.hostile;
    for (let i = list.length - 1; i >= 0; i--) {
      const h = list[i];
      let done = false;
      h.t = (h.t || 0) + dt;
      if (h.kind === 'hymn') {
        h.px = h.x; h.py = h.y;
        h.x += h.vx * dt; h.y += h.vy * dt;
        h.life -= dt;
        const dx = h.x - k.x, dy = h.y - k.y + 4, r = h.r + 5;
        if (dx * dx + dy * dy < r * r && run.wound(h.damage, h.x, h.y, h.by)) { done = true; run.emit('hymnhit', h.x, h.y); }
        if (h.life <= 0) done = true;
      } else if (h.kind === 'ring') {
        h.r += h.speed * dt;
        const dx = k.x - h.x, dy = k.y - h.y, d = Math.hypot(dx, dy);
        if (!h.hit && Math.abs(d - h.r) < h.width * 0.5 + 4) {
          let safe = false;
          if (h.gaps) { const a = Math.atan2(dy, dx); for (const g of h.gaps) if (Math.abs(GT.util.turn(a, g)) < h.gapW) safe = true; }
          if (!safe && k.dash <= 0 && run.wound(h.damage, h.x, h.y, h.by)) h.hit = true;
        }
        if (h.r > h.max) done = true;
      } else if (h.kind === 'spike') {
        // Waits, warns, rises
        if (!h.up && h.t >= h.wait) { h.up = true; run.emit('spike', h.x, h.y); if (Math.hypot(k.x - h.x, k.y - h.y) < h.r + 5) run.wound(h.damage, h.x, h.y, h.by); }
        if (h.t > h.wait + 0.5) done = true;
      } else if (h.kind === 'mark') {
        if (h.t >= h.wait) { done = true; if (h.damage && Math.hypot(k.x - h.x, k.y - h.y) < h.r + 4) run.wound(h.damage, h.x, h.y, h.by); }
      } else if (GT.hostiles[h.kind]) done = GT.hostiles[h.kind](run, h, dt);
      if (done && h.kind !== 'gone') { list[i] = list[list.length - 1]; list.pop(); }
    }
  };
})(window.GT = window.GT || {});
