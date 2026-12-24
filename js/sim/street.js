// The promenade of the Unlit Mile: three dozen gas lamps, all of them out, and what they are good for.
//
// Whoever comes close to a dead lamp lights it, and that startles the dead around it. In its light they are
// slow and soft; anywhere else they are the quicker the deeper the dark is. A lamp burns for a while, for
// less long in a deep dark, and then has to cool. And three that stand together join up when all of them
// are alight: whatever is between them burns.
//
// Like the parish, the street covers 1024 by 1024 pixels of the world and then repeats. The lamps stand in
// rows, each row half a step along from the one before, so that every lamp has six neighbours.
(function (GT) {
  'use strict';

  const SIZE = 1024, MASK = SIZE - 1, SIDE = 6, LAMPS = SIDE * SIDE, STEP = SIZE / SIDE;
  const { hash, clamp, smooth, TAU } = GT.util;

  const REACH = 92; // how far the light of a lamp goes, and
  const SQUASH = 0.84; // how much less far that is up and down the street
  const NEAR = 30; // how close to a lamp one has to come to light it, and
  const SLOWLY = 0.35; // for how many seconds: no longer than it takes to walk by
  const BURNS = 27; // seconds that a lamp would burn if it never grew dark, on Medium
  const COOLS = 6; // and how long it is too hot to be lit again
  const SLOW = 0.5, SOFT = 1.4; // what the light does to the dead: their pace, and how much harder blows land on them
  const QUICK = 0.82; // and how much quicker the very deepest dark would make them
  const RESTS = 2.3; // how long the Mile stays dark once the Lamplighter is out
  const RIBBON = 24; // how far the fire between three lamps reaches beyond the lines from one to the next

  // The copy of a point of the street that is closest to `to`
  const unwrap = (v, to) => to + ((((v - to + SIZE / 2) % SIZE) + SIZE) % SIZE) - SIZE / 2;

  const x = new Float32Array(LAMPS), y = new Float32Array(LAMPS), look = new Uint8Array(LAMPS), threes = [];
  for (let r = 0, i = 0; r < SIDE; r++) for (let c = 0; c < SIDE; c++, i++) {
    x[i] = Math.round((c + (r & 1 ? 0.75 : 0.25)) * STEP + (hash(c, r, 91) - 0.5) * 22);
    y[i] = Math.round((r + 0.04) * STEP);
    look[i] = hash(c, r, 92) * 3;
    const right = r * SIDE + ((c + 1) % SIDE), below = ((r + 1) % SIDE) * SIDE, left = r & 1 ? c : c - 1; // the two below it are to the left and right of it
    const down = [below + ((left + SIDE) % SIDE), below + ((left + 1 + SIDE) % SIDE)];
    threes.push([i, down[0], down[1]], [i, right, down[1]]);
  }

  // Which lamps could light each square of the street, 32 pixels to a side
  const CELL = 32, WIDE = SIZE / CELL, about = [];
  for (let r = 0; r < WIDE; r++) for (let c = 0; c < WIDE; c++) {
    const cx = (c + 0.5) * CELL, cy = (r + 0.5) * CELL, list = [];
    for (let i = 0; i < LAMPS; i++) if (Math.abs(unwrap(x[i], cx) - cx) < REACH + 34 && Math.abs(unwrap(y[i], cy) - cy) < REACH + 34) list.push(i);
    about.push(list);
  }

  // How high the street stands, from 0 to 255: the road below the kerb, the pavement above it, and all of it
  // sunk in places. Made from the heights of the parish, and as evenly spread.
  let height = null, of = null;
  const ROAD = [22, 150]; // from kerb to kerb, in every half of the map
  function sink() {
    const from = (of = GT.terrain.height), raw = new Int16Array(SIZE * SIZE), bins = new Uint32Array(1024);
    for (let j = 0, i = 0; j < SIZE; j++) {
      const v = j & 511, road = v >= ROAD[0] && v < ROAD[1], mid = (ROAD[0] + ROAD[1]) / 2, gutter = road ? Math.abs(v - mid) / (mid - ROAD[0]) : 0;
      for (let k = 0; k < SIZE; k++, i++) { raw[i] = from[i] + (road ? 60 - gutter * gutter * 34 : 260); bins[raw[i]]++; }
    }
    const rank = new Uint8Array(1024);
    for (let i = 0, sum = 0; i < 1024; i++) { sum += bins[i]; rank[i] = Math.min(255, (sum / raw.length) * 256); }
    height = Uint8Array.from(raw, (v) => rank[v]);
  }

  // ------------------------------------------------------------- the rule

  class Street {
    constructor(run) {
      if (of !== GT.terrain.height) sink();
      this.run = run;
      this.lit = new Float32Array(LAMPS); // how much longer each of them burns; zero while it is out
      this.age = new Float32Array(LAMPS); // for how long it has been alight, or out
      this.warm = new Float32Array(LAMPS); // how near a dead one is to catching
      this.hot = new Float32Array(LAMPS); // how much longer it has to cool
      this.gusts = []; // on their way down the street
      this.wake = null; // where the Lamplighter went out, and how long ago: from there the whole Mile is lit again
      this.next = 0;
      this.tally = 0; // how many have been lit tonight
      this.rng = GT.util.makeRng(run.uid * 6113 + Math.floor(run.keeper.x * 64)); // its own, so that nothing else hangs on it
    }

    // How far the light of a lamp reaches just now: it takes a moment to grow, and draws in towards the end.
    reach(i) { return this.lit[i] > 0 ? REACH * Math.min(1, 0.3 + this.age[i] * 2.4) * (0.66 + 0.34 * smooth(this.lit[i] / 3)) : 0; }
    // The lamp that somebody at a point stands in the light of, or nothing.
    lamp(px, py) {
      for (const i of about[((Math.floor(py) & MASK) >> 5) * WIDE + ((Math.floor(px) & MASK) >> 5)]) {
        if (!(this.lit[i] > 0)) continue;
        const dx = unwrap(x[i], px) - px, dy = (unwrap(y[i], py) - py) / SQUASH, r = this.reach(i);
        if (dx * dx + dy * dy < r * r) return i;
      }
      return -1;
    }
    alight() { let n = 0; for (let i = 0; i < LAMPS; i++) if (this.lit[i] > 0) n++; return n; }
    // The nearest lamp that is alight, or that could be lit, no further away than `far`.
    nearest(px, py, far, alight) {
      let best = -1, least = far * far;
      for (let i = 0; i < LAMPS; i++) {
        if (alight ? !(this.lit[i] > 0) : this.lit[i] > 0 || this.hot[i] > 0) continue;
        const dx = unwrap(x[i], px) - px, dy = unwrap(y[i], py) - py, d = dx * dx + dy * dy;
        if (d < least) { least = d; best = i; }
      }
      return best;
    }

    step(dt) {
      const { run, lit, age, warm, hot } = this, k = run.keeper, { level, swell } = run.tide, drain = dt * (1 + level * 0.9), here = k.hp > 0 && run.state === 'play';
      for (let i = 0; i < LAMPS; i++) {
        age[i] += dt;
        if (lit[i] > 0) { if ((lit[i] -= drain) <= 0) this.douse(i); continue; }
        if (hot[i] > 0) { hot[i] = Math.max(0, hot[i] - dt); continue; }
        if (here && Math.hypot(unwrap(x[i], k.x) - k.x, unwrap(y[i], k.y) - k.y) < NEAR) { if ((warm[i] += dt / SLOWLY) >= 1) this.light(i); }
        else if (warm[i] > 0) warm[i] = Math.max(0, warm[i] - dt * 0.9);
      }
      for (const e of run.foes) if (((e.id + ((run.time * 12) | 0)) & 1) === 0 && !e.def.prop) {
        e.lit = !e.hidden && this.lamp(e.x, e.y) >= 0;
        e.soft = e.lit && !e.def.boss ? SOFT : 1; // the Lamplighter sees to that himself
      }

      if (swell > 0.8 && (this.next -= dt) <= 0) { this.next = this.rng.range(11, 16); this.gust(); }
      for (let g = this.gusts.length - 1; g >= 0; g--) if (this.drive(this.gusts[g], dt)) this.gusts.splice(g, 1);
      if (this.wake) this.spread(dt);
    }
    // The last moments of a night that has been won. Nothing burns down any more.
    morning(dt) {
      for (let i = 0; i < LAMPS; i++) this.age[i] += dt;
      if (this.wake) this.spread(dt);
    }
    // One lamp after another comes on of its own accord, the nearest to where he went out first.
    spread(dt) {
      const { wake, lit } = this, t = (wake.t += dt) - RESTS, r = t < 0 ? 0 : t * (120 + t * 210); // at a stroll to begin with
      for (let i = 0; i < LAMPS; i++) if (!(lit[i] > 0) && Math.hypot(unwrap(x[i], wake.x) - wake.x, unwrap(y[i], wake.y) - wake.y) < r) this.light(i, true);
      if (r > SIZE * 0.71) this.wake = null; // no lamp is further away than that
    }

    // quiet: it comes on by itself, and nothing else comes of it
    light(i, quiet) {
      const { run, lit } = this, k = run.keeper, px = unwrap(x[i], k.x), py = unwrap(y[i], k.y);
      if (lit[i] > 0) return;
      lit[i] = BURNS * run.difficulty.mend; this.age[i] = this.warm[i] = this.hot[i] = 0;
      run.emit('lamplit', px, py, i, quiet);
      if (quiet) return;
      this.tally++;
      for (const e of run.foes) {
        if (e.def.prop || e.def.boss || e.hidden || e.hp <= 0) continue;
        const dx = e.x - px, dy = e.y - py, d = Math.hypot(dx, dy) || 1;
        if (d > REACH) continue;
        const force = (190 * (1.25 - d / REACH)) / e.def.mass;
        e.kx += (dx / d) * force; e.ky += (dy / d) * force;
        e.stun = Math.max(e.stun, e.def.elite ? 0.12 : 0.65);
      }
      let n = 0;
      for (const t of threes) if (t.includes(i) && t.every((j) => lit[j] > 0)) this.join(t, i, n++);
    }
    // Puts one out; how: whoever did it, if it has not just burnt down.
    douse(i, how) {
      const { run } = this, k = run.keeper;
      this.lit[i] = this.age[i] = this.warm[i] = 0;
      this.hot[i] = COOLS;
      run.emit('lampout', unwrap(x[i], k.x), unwrap(y[i], k.y), i, how);
    }
    // Takes some of the life out of it.
    sip(i, amount) { if (this.lit[i] > 0 && (this.lit[i] -= amount) <= 0) this.douse(i, 'moth'); }

    // The light runs from each of the three to the others, and whatever is between them burns. n: how many times it has done so at this one stroke.
    join(three, from, n) {
      const { run } = this, k = run.keeper, cx = unwrap(x[from], k.x), cy = unwrap(y[from], k.y), p = [];
      for (const i of three) p.push(unwrap(x[i], cx), unwrap(y[i], cy));
      const mx = (p[0] + p[2] + p[4]) / 3, my = (p[1] + p[3] + p[5]) / 3, harm = (90 + run.time * 0.55) * run.worth;
      run.stats.blazes = (run.stats.blazes || 0) + 1;
      run.emit('blaze', mx, my, p, n);
      for (const e of run.foes.slice()) {
        if (e.hp <= 0 || e.hidden || !within(p, e.x, e.y, RIBBON + e.r / 2)) continue;
        const dx = e.x - mx, dy = e.y - my, d = Math.hypot(dx, dy) || 1;
        run.hurt(e, harm, null, dx / d, dy / d, 60);
        if (e.hp > 0) run.ignite(e, harm * 0.1, 2, null);
        if (e.def.boss) GT.dazzled(run, e);
      }
    }

    // Wind: it can be heard, and the flames lean over, before it comes. Then it goes down the street from one side of the view to the other.
    gust() {
      const { run, rng } = this, k = run.keeper, far = Math.hypot(run.view.w, run.view.h) / 2 + 60, a = rng.chance(0.5) ? rng.range(-0.35, 0.35) : Math.PI + rng.range(-0.35, 0.35);
      const g = { x: k.x - Math.cos(a) * far, y: k.y + rng.range(-50, 50) - Math.sin(a) * far, a, t: 0, wait: 1.7, speed: 330, wide: 105, far: far * 2, at: 0 };
      this.gusts.push(g);
      run.emit('gust', g.x, g.y, g);
    }
    drive(g, dt) {
      const { run, lit } = this, k = run.keeper, c = Math.cos(g.a), s = Math.sin(g.a);
      g.t += dt;
      if (g.t < g.wait) return false;
      const was = g.at;
      g.at += g.speed * dt;
      for (let i = 0; i < LAMPS; i++) {
        if (!(lit[i] > 0)) continue;
        const px = unwrap(x[i], k.x), py = unwrap(y[i], k.y), dx = px - g.x, dy = py - g.y, along = dx * c + dy * s;
        if (along < was || along >= g.at || Math.abs(-dx * s + dy * c) > g.wide || Math.hypot(px - k.x, py - k.y) < NEAR * 1.6) continue; // she shields it with her coat
        this.douse(i, 'wind');
      }
      return g.at > g.far;
    }

    // ------------------------------------------------ what a run asks of it (see terrain.js)

    depth(px, py) { return this.run.tide.level * 0.74 - height[((Math.floor(py) & MASK) << 10) | (Math.floor(px) & MASK)] / 255; }
    blow(px, py, r, knock) { // her flare does it at a stroke, and so does any other
      const k = this.run.keeper;
      if (!(k.dash > 0) || Math.hypot(px - k.x, py - k.y) > 1) return;
      for (let i = 0; i < LAMPS; i++) if (!(this.lit[i] > 0) && !(this.hot[i] > 0) && Math.hypot(unwrap(x[i], px) - px, unwrap(y[i], py) - py) < r + 8) this.light(i);
    }
    steer(e, vx, vy) {
      if (e.state === 'lunge' || e.def.boss) return;
      const f = e.lit ? SLOW : 1 + this.run.tide.level * QUICK;
      GT.setVelocity(vx * f, vy * f);
    }
    lesson() {
      const { run, lit, hot } = this, k = run.keeper;
      if (!this.tally) return run.time > 8 && this.nearest(k.x, k.y, 190, false) >= 0 ? 'lamp' : null;
      // Two of three are alight, and she is close to the last of them
      return threes.some((t) => {
        const dead = t.filter((i) => !(lit[i] > 0)), [i] = dead;
        return dead.length === 1 && !(hot[i] > 0) && Math.hypot(unwrap(x[i], k.x) - k.x, unwrap(y[i], k.y) - k.y) < 190;
      }) ? 'blaze' : null;
    }
    smash() {} trample() {} heat() {} sung() {}
    peril() { return 0; }
    firm() { return null; }
  }

  // Whether a point is between three corners, or no more than `more` outside.
  function within(p, px, py, more) {
    const turned = (p[2] - p[0]) * (p[5] - p[1]) - (p[3] - p[1]) * (p[4] - p[0]) > 0 ? 1 : -1;
    for (let i = 0; i < 6; i += 2) {
      const ax = p[i], ay = p[i + 1], bx = p[(i + 2) % 6], by = p[(i + 3) % 6], long = Math.hypot(bx - ax, by - ay);
      if ((((bx - ax) * (py - ay) - (by - ay) * (px - ax)) / long) * turned < -more) return false;
    }
    return true;
  }

  GT.street = { LAMPS, REACH, SQUASH, NEAR, SOFT, RIBBON, BURNS, COOLS, ROAD, STEP, x, y, look, threes, unwrap, within, get height() { if (of !== GT.terrain.height) sink(); return height; } };
  GT.lands.street = (run) => new Street(run);
})(window.GT = window.GT || {});
