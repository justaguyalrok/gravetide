// The player's character: walking, the flare, and taking what comes.
(function (GT) {
  'use strict';

  const SPEED = 84;
  const COLD = 0.8; // how much of that is left to her when she is chilled
  const FLARE = { cooldown: 4.6, time: 0.17, speed: 430, radius: 50, damage: 16 };

  GT.makeKeeper = (x, y) => ({
    x, y, px: x, py: y, face: 1, moving: false, dirX: 1, dirY: 0, anim: 0, r: 7,
    maxHp: 100, hp: 100, safe: 0, flash: 0, dash: 0, flareT: 0, regen: 0, cold: 0, dunk: 0,
  });
  GT.flareCooldown = (run) => FLARE.cooldown / run.mods.flare;

  GT.stepKeeper = function (run, dt, input) {
    const k = run.keeper, m = run.mods;
    k.px = k.x; k.py = k.y;
    k.safe = Math.max(0, k.safe - dt);
    k.flash = Math.max(0, k.flash - dt);
    k.flareT = Math.max(0, k.flareT - dt);
    k.cold = Math.max(0, k.cold - dt);

    let mx = input.x || 0, my = input.y || 0;
    const len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    k.moving = len > 0.08;
    if (k.dunk > 0) { run.land.haul(k, dt); return; }
    if (k.moving) {
      k.dirX = mx / (Math.min(1, len) || 1); k.dirY = my / (Math.min(1, len) || 1);
      if (Math.abs(mx) > 0.1) k.face = mx > 0 ? 1 : -1;
    }

    // The flare: a step of light. It shoves and dazzles whatever is close and carries you through the gap.
    if (input.flare && k.flareT <= 0) {
      k.flareT = GT.flareCooldown(run);
      k.dash = FLARE.time;
      k.safe = Math.max(k.safe, FLARE.time + 0.16);
      const radius = FLARE.radius * m.area * (0.8 + m.flare * 0.2);
      run.emit('flarestep', k.x, k.y, radius);
      run.blast(k.x, k.y, radius, FLARE.damage * m.flare * (1 + run.time / 240) * run.worth, null, 230, (e) => { e.stun = Math.max(e.stun, e.def.elite || e.def.boss ? 0.12 : 0.6); });
    }
    if (k.dash > 0) {
      const t = Math.min(dt, k.dash);
      k.dash -= dt;
      k.x += k.dirX * FLARE.speed * t;
      k.y += k.dirY * FLARE.speed * t;
    } else if (k.moving) {
      const v = SPEED * m.move * (k.cold > 0 ? COLD : 1) * dt;
      k.x += mx * v;
      k.y += my * v;
      // Keep both axes on the same sub-pixel when moving diagonally, or the view shivers.
      if (Math.abs(Math.abs(mx) - Math.abs(my)) < 0.01) {
        const fx = k.x - Math.round(k.x);
        k.y = Math.round(k.y) + (mx * my > 0 ? fx : -fx);
      }
    }
    k.anim += dt * (k.moving ? m.move : 1);

    if (m.vigour > 0) {
      k.regen += dt * m.vigour * 0.25;
      if (k.regen >= 1) { k.regen -= 1; run.mend(1, true); }
    }
  };
})(window.GT = window.GT || {});
