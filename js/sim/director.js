// Decides who comes ashore, when, and from where.
(function (GT) {
  'use strict';

  const { lerp, clamp, TAU } = GT.util;

  class Director {
    constructor(run) {
      this.run = run;
      this.creel = 9;
      this.turns = []; // who has yet to lead a tide
      this.begin();
    }

    // Lays out the timetable of a round.
    begin() {
      const { run } = this;
      this.round = run.round;
      Object.assign(this, GT.night.plan(run.round, run.rng, run.place)); // arrivals and moments
      this.timers = this.arrivals.map((a) => run.began + a.from + (a.pack ? 2 : 0.4));
      this.next = 0;
    }

    // Who leads the next tide. Everyone has a turn before anyone has a second.
    leader() {
      const { rng, place } = this.run, { turns } = this;
      if (!turns.length) turns.push(...place.kinds);
      let i = rng.int(0, turns.length - 1);
      if (turns[i] === this.led) i = (i + 1) % turns.length;
      return (this.led = turns.splice(i, 1)[0]);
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
      const { run } = this, { time, rng, tide } = run, { prop } = run.place, { often, crowd } = run.difficulty, night = GT.night;
      if (run.round !== this.round) this.begin();
      const since = time - run.began, room = () => Math.round(night.crowd(time) * crowd) - run.foes.length;

      if (!run.calm) this.arrivals.forEach((a, i) => {
        if (time < this.timers[i] || since > a.to) return;
        const p = Math.pow(clamp((since - a.from) / (a.to - a.from), 0, 1), 0.62); // most of the thickening comes early
        const eager = !run.lead ? 1 : a.foe === run.lead ? night.LEAD : 0.85;
        this.timers[i] = time + (lerp(a.every[0], a.every[1], p) / ((0.62 + tide.swell * 0.8) * eager * often)) * rng.range(0.85, 1.15);
        const n = Math.round(lerp(a.size[0], a.size[1], p) + rng.range(-0.3, 0.3));
        if (room() <= 0 || (a.most && this.abroad(a.foe) >= a.most)) return;
        if (a.pack) {
          const c = this.edge(undefined, 44);
          const spread = 14 + n * 2.6;
          for (let j = 0; j < n; j++) run.spawn(a.foe, c.x + rng.range(-spread, spread), c.y + rng.range(-spread, spread) * 0.8);
        } else for (let j = 0; j < n; j++) { const c = this.edge(); run.spawn(a.foe, c.x, c.y); }
      });

      while (this.next < this.moments.length && since >= this.moments[this.next].at) this.moment(this.moments[this.next++]);

      // Every tide survived leaves baskets on the sand as it goes out: something to breathe for.
      if (tide.index !== this.tide) {
        if (this.tide !== undefined) {
          run.lead = run.round && tide.index !== night.BELL ? this.leader() : null;
          run.emit('ebb', run.keeper.x, run.keeper.y, tide.index, run.tides, run.lead);
          for (let i = 0; i < 5; i++) {
            const a = (i / 5) * TAU + rng.range(-0.4, 0.4), r = rng.range(90, 150), e = run.spawn(prop, run.keeper.x + Math.cos(a) * r, run.keeper.y + Math.sin(a) * r * 0.75);
            if (e && i < 2) e.holds = 'broth';
          }
        }
        this.tide = tide.index;
      }
      if ((this.creel -= dt) <= 0) {
        this.creel = rng.range(11, 17) * (tide.swell > 0.6 ? 1.7 : 1);
        let n = 0;
        for (const e of run.foes) if (e.def.prop) n++;
        if (n < 8) { const c = this.edge(undefined, 18); run.spawn(prop, c.x, c.y); }
      }
    }

    abroad(id) { let n = 0; for (const e of this.run.foes) if (e.def.id === id) n++; return n; }

    moment(m) {
      const { run } = this, { company, crowd } = run.difficulty, k = run.keeper, def = GT.foes[m.foe], count = (m.count || 1) * (def.elite ? company : 1);
      if (def.boss && run.boss) return; // it never left
      if (m.ring) {
        const n = Math.round(m.ring * crowd), r = clamp(Math.min(run.view.w, run.view.h * 1.5) * 0.4, 130, 215);
        for (let i = 0; i < n; i++) { const a = (i / n) * TAU; const e = run.spawn(m.foe, k.x + Math.cos(a) * r, k.y + Math.sin(a) * r * 0.82); if (e) e.rise = 0.9; }
        run.emit('ring', k.x, k.y);
        return;
      }
      for (let i = 0; i < count; i++) {
        const c = def.boss ? { x: k.x, y: k.y - run.view.h / 2 - 70 } : this.edge(count > 1 ? [1, 3, 0, 2][i & 3] : undefined, 34);
        const e = run.spawn(m.foe, c.x, c.y);
        if (def.boss) run.boss = e;
        if (i === 0) run.emit('arrive', c.x, c.y, def, count);
      }
    }
  }

  GT.Director = Director;
})(window.GT = window.GT || {});
