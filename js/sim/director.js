// Decides who comes ashore, when, and from where.
(function (GT) {
  'use strict';

  const { lerp, clamp, TAU } = GT.util;

  // The basket is scenery with a use: break it open for supplies.
  GT.foes.creel = { id: 'creel', name: 'Creel', hp: 1, speed: 0, damage: 0, r: 9, mass: 1000, xp: 0, swim: 1, brain: 'still', sprite: 'creel', shadow: 18, fps: 1, prop: true, eyes: 8 };

  class Director {
    constructor(run) {
      this.run = run;
      this.timers = GT.night.arrivals.map((a) => a.from + (a.pack ? 2 : 0.4));
      this.next = 0;
      this.creel = 9;
    }

    // A point just out of sight. With `side` set, along that side only; more often than not, somewhere ahead.
    edge(side, pad) {
      const { run } = this, { rng, keeper: k, view } = run;
      const hw = view.w / 2 + (pad || 26), hh = view.h / 2 + (pad || 26) + 8;
      if (side === undefined) {
        if (k.moving && rng.chance(0.35)) side = Math.abs(k.dirX) * hh > Math.abs(k.dirY) * hw ? (k.dirX > 0 ? 1 : 3) : k.dirY > 0 ? 2 : 0;
        else { const p = rng() * (hw + hh); side = p < hw ? (rng.chance(0.5) ? 0 : 2) : rng.chance(0.5) ? 1 : 3; }
      }
      const t = rng.range(-1, 1);
      if (side === 0) return { x: k.x + t * hw, y: k.y - hh, side };
      if (side === 2) return { x: k.x + t * hw, y: k.y + hh + 14, side };
      return { x: k.x + (side === 1 ? hw : -hw), y: k.y + t * hh, side };
    }

    step(dt) {
      const { run } = this, { time, rng, tide } = run, night = GT.night;
      const room = () => night.crowd(time) - run.foes.length;

      night.arrivals.forEach((a, i) => {
        if (time < this.timers[i] || time > a.to) return;
        const p = Math.pow(clamp((time - a.from) / (a.to - a.from), 0, 1), 0.62); // most of the thickening comes early
        this.timers[i] = time + (lerp(a.every[0], a.every[1], p) / (0.62 + tide.swell * 0.8)) * rng.range(0.85, 1.15);
        const n = Math.round(lerp(a.size[0], a.size[1], p) + rng.range(-0.3, 0.3));
        if (room() <= 0) return;
        if (a.pack) {
          const c = this.edge(undefined, 44);
          const spread = 14 + n * 2.6;
          for (let j = 0; j < n; j++) run.spawn(a.foe, c.x + rng.range(-spread, spread), c.y + rng.range(-spread, spread) * 0.8);
        } else for (let j = 0; j < n; j++) { const c = this.edge(); run.spawn(a.foe, c.x, c.y); }
      });

      while (this.next < night.moments.length && time >= night.moments[this.next].at) this.moment(night.moments[this.next++]);

      // Every tide survived leaves baskets on the sand as it goes out: something to breathe for.
      if (tide.index !== this.tide) {
        if (this.tide !== undefined && tide.index <= 5) {
          run.emit('ebb', run.keeper.x, run.keeper.y, tide.index);
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * TAU + rng.range(-0.4, 0.4), r = rng.range(90, 150), e = run.spawn('creel', run.keeper.x + Math.cos(a) * r, run.keeper.y + Math.sin(a) * r * 0.75);
            if (e && i < 2) e.holds = 'broth';
          }
        }
        this.tide = tide.index;
      }
      if ((this.creel -= dt) <= 0) {
        this.creel = rng.range(11, 17) * (tide.swell > 0.6 ? 1.7 : 1);
        let n = 0;
        for (const e of run.foes) if (e.def.prop) n++;
        if (n < 8) { const c = this.edge(undefined, 18); run.spawn('creel', c.x, c.y); }
      }
    }

    moment(m) {
      const { run } = this, k = run.keeper, def = GT.foes[m.foe];
      if (m.ring) {
        const r = clamp(Math.min(run.view.w, run.view.h * 1.5) * 0.4, 130, 215);
        for (let i = 0; i < m.ring; i++) { const a = (i / m.ring) * TAU; const e = run.spawn(m.foe, k.x + Math.cos(a) * r, k.y + Math.sin(a) * r * 0.82); if (e) e.rise = 0.9; }
        run.emit('ring', k.x, k.y);
        return;
      }
      for (let i = 0; i < (m.count || 1); i++) {
        const c = def.boss ? { x: k.x, y: k.y - run.view.h / 2 - 70 } : this.edge(m.count ? 1 + i * 2 : undefined, 34);
        const e = run.spawn(m.foe, c.x, c.y);
        if (def.boss) run.boss = e;
        if (i === 0) run.emit('arrive', c.x, c.y, def, m.count || 1);
      }
    }
  }

  GT.Director = Director;
})(window.GT = window.GT || {});
