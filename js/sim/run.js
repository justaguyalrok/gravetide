// One night on the shore. Holds all the state of a run and advances it.
//
// Nothing in js/sim touches the page, the canvas or the speakers. Whatever the
// outside world might want to show or play is pushed onto run.events, and the
// renderer and the mixer read it from there. That also lets tests play whole
// nights without a browser.
(function (GT) {
  'use strict';

  const { clamp, makeRng } = GT.util;
  const MAX_FOES = 420, MAX_DROPS = 420;
  const PRACTICE = 0.15; // what each lesson with a finished weapon adds to its blows
  const NAMED = 5200; // health that anyone with a name has at the least, once they start coming back

  const BASE = { might: 1, haste: 1, area: 1, move: 1, pickup: 1, armour: 0, vigour: 0, crit: 0.05, wisdom: 1, flare: 1 };
  const HEALTH = 100;

  // Shards needed to pass a level.
  const need = (level) => Math.floor(5 + (level - 1) * 5 + Math.pow(level - 1, 1.95) * 0.68);

  class Run {
    constructor(options) {
      const o = options || {};
      this.rng = makeRng(o.seed === undefined ? (Math.random() * 4294967296) >>> 0 : o.seed);
      this.view = { w: o.w || 640, h: o.h || 360 };
      this.time = 0;
      this.state = 'play'; // play, level, evolve, dying, dead, dawn, won
      this.endless = !!o.endless; // no morning comes, only more tides
      this.place = GT.placeOf(o.place); // where the lamp is kept tonight, and
      this.difficulty = GT.difficultyOf(o.difficulty); // how hard that is
      this.round = 0; // of tides, from one bell to the next
      this.began = 0; // when that started, and
      this.stood = 0; // how high the sea was then
      this.tide = GT.night.tideAt(0, 0, 0, this.place.sea);
      this.tides = 1; // counted from the start of the night
      this.lead = null; // the kind that leads this one, in the later rounds
      this.bells = 0; // how often Old Belfry has been brought down
      this.calm = 0; // until when nobody comes ashore after that
      this.events = [];
      this.level = 1;
      this.xp = 0;
      this.need = need(1);
      this.owed = 0; // level-ups waiting to be chosen
      this.pearls = 0;
      this.rerolls = this.difficulty.redraws;
      this.offers = null;
      this.stats = { kills: 0, elites: 0, evolutions: 0, taken: 0, healed: 0, thieves: 0, from: {} };
      this.foes = [];
      this.shots = [];
      this.zones = [];
      this.hostile = [];
      this.drops = [];
      this.grid = new GT.Grid(MAX_FOES + 8);
      this.weapons = [];
      this.charms = [];
      this.resolve = 0; // taken when there is nothing else left to choose
      this.pots = 0;
      this.uid = 1;
      this.boss = null;
      this.keeper = GT.makeKeeper(this.rng.range(0, 4096), this.rng.range(0, 4096));
      this.land = GT.lands[this.place.land](this); // and what the ground does there
      this.refresh();
      this.keeper.hp = this.keeper.maxHp;
      this.director = new GT.Director(this);
      this.addWeapon(o.weapon || 'lamp');
      // A few are already about, so the first minute does not begin with a wait.
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * 6.283 + this.rng.range(-0.3, 0.3), r = 120 + (i % 3) * 26;
        this.spawn(this.place.first, this.keeper.x + Math.cos(a) * r, this.keeper.y + Math.sin(a) * r * 0.8).rise = 0.5 + i * 0.16;
      }
    }

    // How far into the night it is, for everything that grows worse with it. It stands still while the bell rings.
    get hour() { return GT.night.hourAt(this.round, this.time - this.began); }

    // What a shard is worth. The harder the dead are to put down, the more they leave behind.
    get worth() { return Math.sqrt(GT.night.late(this.hour)) * this.difficulty.worth; }

    emit(type, x, y, a, b, c) {
      this.events.push({ type, x, y, a, b, c });
    }

    // Folds charms into the keeper's numbers.
    refresh() {
      const m = Object.assign({}, BASE);
      for (const c of this.charms) m[GT.charms[c.id].stat] += GT.charms[c.id].per * c.level;
      m.might += this.resolve * 0.04;
      this.mods = m;
      const k = this.keeper, before = k.maxHp || HEALTH;
      k.maxHp = HEALTH + m.vigour * 12 + (this.pots || 0) * 8;
      if (k.hp !== undefined) k.hp = Math.min(k.maxHp, k.hp + Math.max(0, k.maxHp - before));
    }

    addWeapon(id) {
      const w = { id, def: GT.weapons[id], level: 1, form: 0, taken: {}, s: Object.assign({}, GT.weapons[id].base), slot: this.weapons.length, practice: 0, dealt: 0, since: this.time, t: 0.35, angle: this.rng.range(0, 6.28), reach: 0 };
      this.weapons.push(w);
      return w;
    }

    step(dt, input) {
      if (this.state !== 'play' && this.state !== 'dying' && this.state !== 'dawn') return;
      this.time += dt;
      this.flow();
      if (this.state === 'dying' || this.state === 'dawn') return this.linger(dt);

      this.land.step(dt);
      GT.stepKeeper(this, dt, input);
      this.director.step(dt);
      GT.stepFoes(this, dt);
      this.grid.build(this.foes, this.keeper.x, this.keeper.y);
      this.grid.separate(0.5);
      GT.stepWeapons(this, dt);
      GT.stepShots(this, dt);
      GT.stepZones(this, dt);
      GT.stepHostile(this, dt);
      if (this.calm) for (const e of this.foes) if (e.hp > 0 && !e.def.prop && !e.def.elite && this.rng.chance(dt * 3)) this.slay(e, null);
      this.stepDrops(dt);
      this.sweep();
      this.settle();
    }

    // Moves the sea. In an endless night the tides begin again a little while after the bell has fallen,
    // or without waiting for that if it has rung for too long.
    flow() {
      const night = GT.night, rested = this.calm && this.time > this.calm;
      if (this.endless && this.state === 'play' && this.tide.index === night.BELL
        && (this.calm ? rested : this.time - this.began > night.bellAt(this.round) + night.PATIENCE)) {
        this.round++;
        this.began = this.time;
        this.stood = this.tide.level;
      }
      if (rested) this.calm = 0;
      this.tide = night.tideAt(this.time - this.began, this.round, this.stood, this.place.sea);
      this.tides = night.count(this.round, this.tide.index);
    }

    // The last moments, after the choice has been made for you.
    linger(dt) {
      this.outro = (this.outro || 0) + dt;
      if (this.state === 'dawn') {
        if (this.land.morning) this.land.morning(dt);
        for (const e of this.foes) { e.px = e.x; e.py = e.y; if (e.hp > 0 && this.rng.chance(dt * 3)) this.slay(e, null); }
        this.stepDrops(dt);
        this.sweep();
        if (this.outro > 4.2) this.state = 'won';
      } else {
        for (const e of this.foes) { e.px = e.x; e.py = e.y; e.anim += dt; }
        if (this.outro > 2.4) this.state = 'dead';
      }
      this.keeper.px = this.keeper.x;
      this.keeper.py = this.keeper.y;
    }

    // Opens a choice when one is due. Evolutions come first: they are rarer.
    settle() {
      if (this.state !== 'play' || this.time < this.calm - GT.night.CALM + GT.night.HUSH) return;
      if (GT.pearlOpens(this)) {
        this.state = 'evolve';
        this.offers = GT.evolutionOffers(this);
        this.emit('evolving', this.keeper.x, this.keeper.y);
      } else if (this.owed > 0) {
        this.state = 'level';
        this.offers = GT.levelOffers(this);
        this.emit('levelup', this.keeper.x, this.keeper.y, this.level - this.owed + 1);
      }
    }

    choose(i) {
      const offer = this.offers && this.offers[i];
      if (!offer) return false;
      if (this.state === 'evolve') this.pearls--; else { this.owed--; this.mend(5 * this.difficulty.mend); } // every level puts a little life back
      GT.takeOffer(this, offer);
      this.offers = null;
      this.state = 'play';
      this.keeper.safe = Math.max(this.keeper.safe, 0.7);
      this.shove(this.keeper.x, this.keeper.y, 74, 150);
      this.settle();
      return true;
    }

    reroll() {
      if (this.state !== 'level' || this.rerolls <= 0) return false;
      this.rerolls--;
      this.offers = GT.levelOffers(this, this.offers);
      return true;
    }

    // ------------------------------------------------------------- blows

    hurt(e, amount, w, dx, dy, knock) {
      if (e.hp <= 0) return;
      if (e.def.prop) { e.hp = 0; this.breakOpen(e); return; }
      const crit = this.rng() < this.mods.crit;
      let dmg = amount * this.mods.might * (crit ? 2 : 1) * (e.frail > 0 ? 1.35 : 1) * e.guard * e.soft;
      dmg *= 0.92 + this.rng() * 0.16;
      if (w) { dmg *= 1 + w.practice * PRACTICE; w.dealt += Math.min(dmg, e.hp); }
      e.hp -= dmg;
      e.hitBy = w; e.hitX = dx; e.hitY = dy; // for show: what struck it last, and from where
      if (this.time > e.flashNext) { e.flash = 0.09; e.flashNext = this.time + 0.24; } // steady harm pulses instead of staying white
      if (knock) {
        const k = knock / e.def.mass;
        e.kx += dx * k;
        e.ky += dy * k;
      }
      this.emit('hit', e.x, e.y - e.def.eyes * 0.6 - (e.def.floats || 0) - (e.def.boss ? 70 : 0), dmg, crit, e);
      if (e.def.brain === 'flee' && this.rng.chance(0.3)) this.dropGlass(e.x, e.y, 3);
      if (e.hp <= 0) this.slay(e, w);
    }

    ignite(e, dps, seconds, w) {
      if (e.def.prop) return;
      if (dps >= e.burn || e.burnT <= 0) { e.burn = dps; e.burnBy = w; }
      e.burnT = Math.max(e.burnT, seconds);
    }
    chill(e, slow, seconds) {
      e.slow = e.slowT > 0 ? Math.max(e.slow, slow) : slow;
      e.slowT = Math.max(e.slowT, seconds);
    }

    // how: the event that tells of it, if it was not simply struck down.
    slay(e, w, how) {
      e.hp = 0;
      const d = e.def;
      if (d.prop) return;
      this.stats.kills++;
      this.emit(how || 'slain', e.x, e.y, e);
      if (d.xp) this.dropGlass(e.x, e.y, d.xp * this.worth);
      if (d.hoard) for (let i = 0; i < d.hoard; i++) this.dropGlass(e.x + this.rng.range(-22, 22), e.y + this.rng.range(-16, 16), (this.time < 200 ? 3 : 5) * this.worth);
      if (d.last && !how) GT.lasts[d.last](this, e);
      if (d.brood) for (let i = 0; i < d.brood; i++) this.spawn(this.place.brood, e.x + this.rng.range(-16, 16), e.y + this.rng.range(-10, 10));
      if (d.elite) { this.stats.elites++; this.drop('pearl', e.x, e.y); }
      if (d.rare) { this.stats.thieves++; this.drop('pearl', e.x, e.y); }
      if (!d.elite && !d.boss && this.rng.chance(0.004)) this.drop('broth', e.x, e.y);
      if (w) GT.onSlain(this, e, w);
      if (d.boss) {
        this.boss = null;
        this.bells++;
        this.hostile.length = 0;
        if (this.endless) this.silence(e);
        else {
          this.state = 'dawn';
          this.outro = 0;
          this.emit('dawn', e.x, e.y);
        }
        for (const g of this.drops) g.pulled = true;
      }
    }

    // The bell has fallen, and no morning comes of it: a few seconds of peace, and something to show for it.
    silence(e) {
      this.calm = this.time + GT.night.CALM;
      this.rerolls += 2;
      for (let i = 0; i < 2; i++) this.drop('pearl', e.x, e.y);
      this.keeper.safe = Math.max(this.keeper.safe, 1.5);
      this.emit('silence', e.x, e.y, this.bells);
    }

    // Damage to the keeper from an enemy (`by` is its entry in GT.foes). Returns true if it landed.
    wound(amount, x, y, by) {
      const k = this.keeper;
      if (k.safe > 0 || this.state !== 'play') return false;
      const dmg = Math.min(k.hp, Math.max(1, amount * GT.night.menace(this.hour) * this.difficulty.harm - this.mods.armour));
      k.hp -= dmg;
      k.safe = 0.6;
      k.flash = 0.22;
      this.stats.taken += dmg;
      this.stats.from[by.id] = (this.stats.from[by.id] || 0) + dmg;
      this.emit('wound', k.x, k.y - 22, dmg);
      if (k.hp <= 0) {
        k.hp = 0;
        this.fell = by.id;
        this.state = 'dying';
        this.outro = 0;
        this.emit('death', k.x, k.y);
      } else this.shove(k.x, k.y, 30, 110);
      return true;
    }
    mend(amount, quiet) {
      const k = this.keeper, got = Math.min(amount, k.maxHp - k.hp);
      if (got <= 0) return;
      k.hp += got;
      this.stats.healed += got;
      if (!quiet) this.emit('mend', k.x, k.y - 26, got);
    }

    shove(x, y, radius, force) {
      for (const e of this.grid.near(x, y, radius)) {
        if (e.def.prop) continue;
        const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy) || 1;
        e.kx += (dx / d) * force / e.def.mass;
        e.ky += (dy / d) * force / e.def.mass;
      }
    }

    // Damages everything in a circle, falling off a little towards the rim.
    blast(x, y, radius, damage, w, knock, each) {
      this.land.blow(x, y, radius, knock);
      for (const e of this.grid.near(x, y, radius).slice()) {
        const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy) || 1;
        this.hurt(e, damage * (1 - 0.3 * clamp(d / radius, 0, 1)), w, dx / d, dy / d, knock);
        if (each && e.hp > 0) each(e);
      }
    }

    // ------------------------------------------------------------- arrivals and finds

    // Whoever has a name keeps the health they were given for as long as an ordinary night lasts.
    // When an endless one brings them back, each is a match for the hour.
    healthOf(def) {
      const { hour } = this, late = GT.night.late(hour), { health, named } = this.difficulty;
      if (def.prop) return def.hp;
      if (def.boss) return (this.round ? def.hp * Math.pow(late, 0.65) : def.hp) * named;
      if (def.elite) return (late > 1 ? Math.max(def.hp, NAMED) * Math.pow(late, 0.8) : def.hp) * named;
      return def.rare ? (def.hp * GT.night.toughness(hour)) / Math.sqrt(late) : def.hp * GT.night.toughness(hour) * health;
    }

    spawn(id, x, y) {
      if (this.foes.length >= MAX_FOES && !GT.foes[id].elite && !GT.foes[id].boss) return null;
      const def = GT.foes[id], hp = this.healthOf(def), at = this.land.firm(def, x, y);
      if (at) { x = at.x; y = at.y; }
      const e = {
        id: this.uid++, def, x, y, px: x, py: y, kx: 0, ky: 0, r: def.r, mass: def.mass, hp, maxHp: hp,
        face: x > this.keeper.x ? -1 : 1, anim: this.rng.range(0, 2), t: this.rng.range(0, 1), state: 'move', wet: false,
        flash: 0, flashNext: 0, slow: 0, slowT: 0, stun: 0, burn: 0, burnT: 0, burnA: 0, burnBy: null, frail: 0, guard: 1, soft: 1, lit: false, fuse: 0,
        tick: [0, 0, 0, 0], ghost: def.ghost || def.prop || def.boss, hidden: false, rise: 0.35,
        variant: def.variants ? this.rng.int(0, def.variants - 1) : 0, wander: this.rng.range(0, 6.28), ax: 0, ay: 0, pace: this.rng.range(0.9, 1.12),
      };
      this.foes.push(e);
      return e;
    }

    drop(kind, x, y, xp) {
      const a = this.rng.range(0, 6.28), v = this.rng.range(20, 70);
      this.drops.push({ kind, x, y, px: x, py: y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7, xp: xp || 0, tier: xp ? (xp >= 25 ? 3 : xp >= 10 ? 2 : xp >= 4 ? 1 : 0) : 0, t: this.rng.range(0, 1), age: 0, pulled: false, speed: 0 });
    }
    dropGlass(x, y, xp) {
      if (this.drops.length < MAX_DROPS) return this.drop('glass', x, y, xp);
      // The shore is littered already, so an older shard grows instead.
      for (let i = 0; i < 12; i++) {
        const g = this.drops[Math.floor(this.rng() * this.drops.length)];
        if (g.kind === 'glass' && !g.pulled) { g.xp += xp; g.tier = g.xp >= 25 ? 3 : g.xp >= 10 ? 2 : g.xp >= 4 ? 1 : 0; return; }
      }
    }
    breakOpen(e) {
      this.emit('break', e.x, e.y);
      const r = this.rng();
      if (e.holds) this.drop(e.holds, e.x, e.y);
      else if (r < 0.3) this.drop('broth', e.x, e.y);
      else if (r < 0.4) this.drop('magnet', e.x, e.y);
      else if (r < 0.49) this.drop('flare', e.x, e.y);
      else for (let i = 0; i < 4; i++) this.dropGlass(e.x, e.y, 1 + Math.floor(this.time / 70));
    }

    stepDrops(dt) {
      const k = this.keeper, reach = 34 * this.mods.pickup, list = this.drops;
      for (let i = list.length - 1; i >= 0; i--) {
        const g = list[i];
        g.px = g.x; g.py = g.y;
        g.age += dt;
        const dx = k.x - g.x, dy = k.y - 6 - g.y, d2 = dx * dx + dy * dy;
        if (!g.pulled) {
          if (g.vx || g.vy) {
            g.x += g.vx * dt; g.y += g.vy * dt;
            const f = Math.exp(-6 * dt);
            g.vx *= f; g.vy *= f;
            if (Math.abs(g.vx) + Math.abs(g.vy) < 2) g.vx = g.vy = 0;
          }
          if (d2 < reach * reach && g.age > 0.22) { g.pulled = true; g.speed = -70; }
          continue;
        }
        g.speed = Math.min(620, g.speed + 1100 * dt);
        const d = Math.sqrt(d2) || 1;
        if (d < 9 || d < g.speed * dt) {
          list[i] = list[list.length - 1];
          list.pop();
          this.collect(g);
        } else {
          g.x += (dx / d) * g.speed * dt;
          g.y += (dy / d) * g.speed * dt;
        }
      }
    }

    collect(g) {
      const k = this.keeper;
      if (g.kind === 'glass') {
        this.xp += g.xp * this.mods.wisdom;
        this.emit('glass', k.x, k.y, g.tier);
        while (this.xp >= this.need) {
          this.xp -= this.need;
          this.level++;
          this.owed++;
          this.need = need(this.level);
        }
      } else if (g.kind === 'broth') this.mend(30 * this.difficulty.mend);
      else if (g.kind === 'magnet') { for (const o of this.drops) if (o.kind === 'glass') { o.pulled = true; o.speed = -60; } this.emit('magnet', k.x, k.y); }
      else if (g.kind === 'pearl') { this.pearls++; this.emit('pearl', k.x, k.y); }
      else if (g.kind === 'flare') {
        this.emit('flare', k.x, k.y);
        const hw = this.view.w / 2 + 20, hh = this.view.h / 2 + 20;
        for (const e of this.foes.slice()) if (e.hp > 0 && !e.def.prop && Math.abs(e.x - k.x) < hw && Math.abs(e.y - k.y) < hh) {
          const d = Math.hypot(e.x - k.x, e.y - k.y) || 1;
          this.hurt(e, (60 + this.time * 0.35) * this.worth, null, (e.x - k.x) / d, (e.y - k.y) / d, 120);
        }
      }
      if (g.kind !== 'glass') this.emit('find', k.x, k.y - 20, g.kind);
    }

    // Clears away the dead, and leaves the grid ready for whatever asks next.
    sweep() {
      const f = this.foes;
      for (let i = f.length - 1; i >= 0; i--) if (f[i].hp <= 0 || f[i].gone) { f[i] = f[f.length - 1]; f.pop(); }
      this.grid.build(f, this.keeper.x, this.keeper.y);
    }
  }

  Run.need = need;
  GT.Run = Run;
})(window.GT = window.GT || {});
