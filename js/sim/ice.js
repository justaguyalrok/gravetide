// The frozen sea of the Winter Hulks: some fourteen hundred plates of ice, and what they will bear.
//
// Every plate has a thickness, spread as evenly as the heights of the parish are, so that a swell of 0.4
// makes thin, dark ice of exactly 40% of them wherever you stand. Thin ice bears a brisk step. It gives way
// under whoever lingers, under a crowd, and under heavy blows; then there is black water for a while, and
// in the end it freezes over again.
//
// Like the parish, the ice covers 1024 by 1024 pixels of the world and then repeats.
(function (GT) {
  'use strict';

  const SIZE = 1024, MASK = SIZE - 1, COLS = 36, ROWS = 40, PLATES = COLS * ROWS;
  const { hash, clamp, smooth, TAU } = GT.util;

  const ice = {
    PLATES,
    FINE: 8, // edge distances are kept in eighths of a pixel
    plate: null, // which plate each pixel belongs to
    edge: null, // how far that pixel is from the rim of it
    thick: null, // of each plate, from 0 to 1
    x: null, y: null, // the spot in each that is furthest from its rim, and
    span: null, // how far that is
    around: null, // the neighbours of each
    of: null,
    at: (x, y) => ice.plate[((Math.floor(y) & MASK) << 10) | (Math.floor(x) & MASK)],

    init(seed) {
      const cw = SIZE / COLS, ch = SIZE / ROWS, n = SIZE * SIZE, { layer } = GT.terrain;
      const sx = new Float32Array(PLATES), sy = new Float32Array(PLATES), big = new Float32Array(PLATES);
      for (let r = 0, i = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++, i++) {
        sx[i] = (c + 0.5 + (r & 1 ? 0.25 : -0.25) + (hash(c, r, seed + 40) - 0.5) * 0.74) * cw;
        sy[i] = (r + 0.5 + (hash(c, r, seed + 41) - 0.5) * 0.8) * ch;
        big[i] = hash(c, r, seed + 42) * 150; // some of them crowd out the rest
      }
      // Bend the straight edges that such plates would have
      const bx = new Float32Array(n), by = new Float32Array(n);
      layer(bx, 32, seed + 43, 9, 1); layer(bx, 8, seed + 44, 2.6, 1);
      layer(by, 32, seed + 45, 9, 1); layer(by, 8, seed + 46, 2.6, 1);

      // The nine that any spot may belong to, for every square of the lattice and one beyond it all round
      const wide = COLS + 4, near = new Float64Array(wide * (ROWS + 4) * 27), who = new Uint16Array(wide * (ROWS + 4) * 9);
      for (let r0 = -2, i = 0; r0 < ROWS + 2; r0++) for (let c0 = -2; c0 < COLS + 2; c0++) for (let r = r0 - 1; r <= r0 + 1; r++) for (let c = c0 - 1; c <= c0 + 1; c++, i++) {
        const cc = (c + COLS) % COLS, rr = (r + ROWS) % ROWS, p = who[i] = rr * COLS + cc;
        near[i * 3] = sx[p] + (c - cc) * cw; near[i * 3 + 1] = sy[p] + (r - rr) * ch; near[i * 3 + 2] = big[p];
      }

      const plate = new Uint16Array(n), edge = new Uint8Array(n), area = new Uint32Array(PLATES);
      const x = new Float32Array(PLATES), y = new Float32Array(PLATES), span = new Float32Array(PLATES), best = new Int32Array(PLATES).fill(-1);
      for (let j = 0, i = 0; j < SIZE; j++) for (let k = 0; k < SIZE; k++, i++) {
        const px = k + bx[i] - 5.8, py = j + by[i] - 5.8, from = ((Math.floor(py / ch) + 2) * wide + Math.floor(px / cw) + 2) * 9;
        let d1 = Infinity, d2 = Infinity, q1 = 0, q2 = 0;
        for (let q = from; q < from + 9; q++) {
          const u = near[q * 3] - px, v = near[q * 3 + 1] - py, d = u * u + v * v * 1.25 - near[q * 3 + 2];
          if (d < d1) { d2 = d1; q2 = q1; d1 = d; q1 = q; } else if (d < d2) { d2 = d; q2 = q; }
        }
        const p1 = who[q1], u = near[q2 * 3] - near[q1 * 3], v = near[q2 * 3 + 1] - near[q1 * 3 + 1];
        const e = Math.min(255, ((d2 - d1) / (2 * (Math.sqrt(u * u + v * v) || 1))) * ice.FINE) | 0;
        plate[i] = p1; edge[i] = e; area[p1]++;
        if (e > best[p1]) { best[p1] = e; x[p1] = k + 0.5; y[p1] = j + 0.5; span[p1] = e / ice.FINE; }
      }

      const around = Array.from({ length: PLATES }, () => new Set());
      for (let j = 0, i = 0; j < SIZE; j++) for (let k = 0; k < SIZE; k++, i++) {
        const p = plate[i];
        const right = plate[(j << 10) | ((k + 1) & MASK)], below = plate[(((j + 1) & MASK) << 10) | k];
        if (right !== p) { around[p].add(right); around[right].add(p); }
        if (below !== p) { around[p].add(below); around[below].add(p); }
      }

      // The thinnest lie together, as the shallows of the parish do, with a stray here and there.
      const height = GT.terrain.height, rough = new Float32Array(PLATES), order = Array.from({ length: PLATES }, (_, p) => p);
      for (let p = 0; p < PLATES; p++) rough[p] = height[((y[p] | 0) << 10) | (x[p] | 0)] + (hash(p, 7, seed + 47) - 0.5) * 46;
      order.sort((p, q) => rough[p] - rough[q]);
      const thick = new Float32Array(PLATES);
      let sum = 0;
      for (const p of order) { thick[p] = (sum + area[p] / 2) / n; sum += area[p]; }

      Object.assign(ice, { plate, edge, thick, x, y, span, around: around.map((s) => [...s]), of: GT.terrain.height });
    },
  };
  GT.ice = ice;

  // ------------------------------------------------------------- the rule

  const OPEN = 7.5; // seconds a hole stays, of which it takes the last
  const FREEZE = 3.2; // ...to close from its rim inwards
  const KEEPER = 0.92; // what the keeper weighs: a thin plate bears her for a second and a bit
  const EASE = 0.15; // strain that goes out of an empty plate each second
  const DUNK = 0.55; // how long it takes to get out of the water
  const FALL = 11; // what the fall costs her
  GT.harms = { ice: { id: 'ice', name: 'The ice' } };

  const weigh = (d) => (d.swims || d.floats || d.prop || d.boss ? 0 : 0.3 * Math.pow(d.mass, 0.6));
  // The copy of a point of the ice that is closest to `to`
  const unwrap = (v, to) => to + ((((v - to + SIZE / 2) % SIZE) + SIZE) % SIZE) - SIZE / 2;

  class Ice {
    constructor(run) {
      if (ice.of !== GT.terrain.height) ice.init(11);
      this.run = run;
      this.strain = new Float32Array(PLATES); // it goes at 1
      this.open = new Float32Array(PLATES); // seconds until it has frozen over; zero while it holds
      this.long = new Float32Array(PLATES).fill(OPEN); // and how many there were to begin with
      this.warm = new Float32Array(PLATES); // how much thinner fire has made it
      this.load = new Float32Array(PLATES);
      this.faults = []; // cracks on their way across the view
      this.next = 0;
      this.rng = GT.util.makeRng(run.uid * 7919 + Math.floor(run.keeper.x * 64)); // its own, so that nothing else hangs on it
    }

    // How much too thin a plate is for the swell; it takes no harm below zero.
    slack(p) { return this.run.tide.level + this.warm[p] - ice.thick[p]; }
    thin(x, y) { return this.slack(ice.at(x, y)); }
    peril() { const p = this.under; return p === undefined || this.open[p] > 0 || this.slack(p) <= 0 ? 0 : Math.min(1, this.strain[p]); }
    lesson() { return this.peril() > 0.3 ? 'ice' : null; }
    // Whether there is water, and not ice.
    depth(x, y) {
      const i = ((Math.floor(y) & MASK) << 10) | (Math.floor(x) & MASK), p = ice.plate[i], t = this.open[p];
      if (!(t > 0)) return 0;
      return t < FREEZE && ice.edge[i] < (1 - t / FREEZE) * ice.span[p] * ice.FINE ? 0 : 1;
    }

    step(dt) {
      const { run, strain, open, warm, load } = this, k = run.keeper;
      load.fill(0);
      for (let i = 0; i < run.foes.length; i++) {
        const e = run.foes[i], d = e.def;
        if (e.hp <= 0 || e.hidden || e.dunk > 0 || e.rise > 0 || d.swims || d.floats || d.boss) continue;
        if (e.state === 'lunge' && d.brain === 'charge') continue; // going too fast to fall in
        if (this.depth(e.x, e.y) > 0) { this.sink(e); continue; }
        if (d.prop) continue;
        const p = ice.at(e.x, e.y);
        if (d.heat) warm[p] = Math.min(0.6, warm[p] + d.heat * dt);
        if (e.wary > 0) { e.wary -= dt; continue; } // minds its feet for a while, having been in once
        load[p] += weigh(d);
      }
      this.under = ice.at(k.x, k.y);
      if (!(k.dunk > 0) && !(k.dash > 0)) {
        if (this.depth(k.x, k.y) > 0) this.plunge(k); else load[this.under] += KEEPER;
      }

      for (let p = 0; p < PLATES; p++) {
        if (open[p] > 0) { open[p] = Math.max(0, open[p] - dt); continue; }
        if (warm[p] > 0) warm[p] = Math.max(0, warm[p] - dt * 0.012);
        if (load[p] > 0) {
          const t = this.slack(p);
          if (t <= 0) continue;
          strain[p] += load[p] * (0.55 + 1.5 * Math.min(t, 0.3)) * dt;
        } else if (strain[p] > 0 && strain[p] < 1) strain[p] = Math.max(0, strain[p] - EASE * dt);
        if (strain[p] >= 1) this.break(p);
      }

      const { swell } = run.tide;
      if (swell > 0.8 && (this.next -= dt) <= 0) { this.next = this.rng.range(11, 16); this.fault(); }
      for (let i = this.faults.length - 1; i >= 0; i--) {
        const f = this.faults[i];
        f.t += dt;
        while (f.done < f.plates.length && f.t > f.wait + f.done * 0.022) this.break(f.plates[f.done++], f.stay);
        if (f.t > f.wait + 3) this.faults.splice(i, 1);
      }
    }

    // ------------------------------------------------ giving way

    break(p, stay) {
      const { run, strain, open } = this, k = run.keeper;
      strain[p] = this.warm[p] = 0;
      if (open[p] > 0) { this.long[p] = open[p] = Math.max(open[p], stay || OPEN); return; }
      this.long[p] = open[p] = stay || OPEN;
      // It takes the strength out of whatever thin ice is next to it, but not so much that it goes by itself.
      for (const q of ice.around[p]) if (!(open[q] > 0) && this.slack(q) > 0 && strain[q] < 0.7) strain[q] = Math.min(0.7, strain[q] + 0.26);
      run.emit('broke', unwrap(ice.x[p], k.x), unwrap(ice.y[p], k.y), p);
    }
    // Breaks whatever ice there is in a circle, thick or thin: the plate in the middle, and all that have theirs within reach.
    smash(x, y, r, stay) { for (const p of this.within(x, y, r)) this.break(p, stay); }
    within(x, y, r) {
      const hit = [ice.at(x, y)];
      if (r < 16) for (let i = 0; i < 8; i++) { const p = ice.at(x + Math.cos((i / 8) * TAU) * r, y + Math.sin((i / 8) * TAU) * r); if (!hit.includes(p)) hit.push(p); }
      else for (let p = 0; p < PLATES; p++) if (p !== hit[0] && Math.hypot(unwrap(ice.x[p], x) - x, unwrap(ice.y[p], y) - y) < r) hit.push(p);
      return hit;
    }
    // What a heavy blow does to thin ice. It spares the plate the keeper is standing on, unless she is on her way.
    blow(x, y, r, knock) {
      const force = (knock - 50) / 180, { strain, open } = this, k = this.run.keeper;
      if (!(force > 0)) return;
      const hit = new Map([[ice.at(x, y), 1]]);
      for (let q = 10; q <= r; q += 10) for (let i = 0, n = 8 + ((q / 4) | 0); i < n; i++) {
        const p = ice.at(x + Math.cos((i / n) * TAU) * q, y + Math.sin((i / n) * TAU) * q);
        if (!hit.has(p)) hit.set(p, 1 - 0.6 * (q / r));
      }
      const spared = k.dash > 0 ? -1 : ice.at(k.x, k.y);
      for (const [p, part] of hit) if (p !== spared && !(open[p] > 0) && this.slack(p) > 0) strain[p] += force * part;
    }
    trample(x, y) { const p = ice.at(x, y); if (!(this.open[p] > 0) && this.slack(p) > 0) this.strain[p] = Math.max(1, this.strain[p]); }
    heat(x, y, r, by) {
      const hit = new Set([ice.at(x, y)]);
      for (let i = 0; i < 8; i++) hit.add(ice.at(x + Math.cos((i / 8) * TAU) * r * 0.7, y + Math.sin((i / 8) * TAU) * r * 0.55));
      for (const p of hit) if (!(this.open[p] > 0)) this.warm[p] = Math.min(0.6, this.warm[p] + by);
    }
    sung(x, y, r, s) {
      for (let p = 0; p < PLATES; p++) {
        if (this.open[p] > 0 || this.slack(p) <= 0) continue;
        const d = Math.hypot(unwrap(ice.x[p], x) - x, unwrap(ice.y[p], y) - y);
        if (d >= r && d < s) this.break(p);
      }
    }
    // A long crack runs from one side of the view to the other, past the keeper. A moment later it opens.
    fault() {
      const { run, rng } = this, k = run.keeper, a = rng.range(0, TAU), side = rng.range(46, 120) * (rng.chance(0.5) ? 1 : -1);
      const far = Math.hypot(run.view.w, run.view.h) / 2 + 50, path = [], plates = [];
      let turned = a, x = k.x - Math.cos(a) * far - Math.sin(a) * side, y = k.y - Math.sin(a) * far + Math.cos(a) * side;
      for (let gone = 0; gone < far * 2; gone += 9) {
        path.push(x, y);
        const p = ice.at(x, y);
        if (plates[plates.length - 1] !== p && !plates.includes(p)) plates.push(p);
        turned += rng.range(-0.34, 0.34) + (a - turned) * 0.16;
        x += Math.cos(turned) * 9; y += Math.sin(turned) * 9;
      }
      this.faults.push({ path, plates, t: 0, wait: 1.5, stay: 10, done: 0 });
      run.emit('fault', k.x - Math.sin(a) * side, k.y + Math.cos(a) * side, path);
    }

    // ------------------------------------------------ falling in

    // Whoever has a name only gets wet. The rest go down for good, and leave their glass floating.
    sink(e) {
      const { run } = this, d = e.def;
      if (d.prop) { run.hurt(e, 1); return; }
      if (!d.elite && !d.rare) { run.stats.sunk = (run.stats.sunk || 0) + 1; run.slay(e, null, 'sunk'); return; }
      run.emit('plunge', e.x, e.y, e);
      e.hp = Math.max(1, e.hp - e.maxHp * 0.06);
      e.state = 'move'; e.t = 0; e.kx = e.ky = 0;
      e.wary = 4;
      const dx = run.keeper.x - e.x, dy = run.keeper.y - e.y, d1 = Math.hypot(dx, dy) || 1;
      this.lift(e, DUNK, dx / d1, dy / d1);
      e.stun = Math.max(e.stun, DUNK + (d.mass > 30 ? 1.7 : 0.8));
    }
    plunge(k) {
      const { run } = this;
      run.emit('plunge', k.x, k.y);
      run.wound(FALL, k.x, k.y, GT.harms.ice);
      if (run.state !== 'play') return;
      this.lift(k, DUNK, k.moving ? k.dirX : 0, k.moving ? k.dirY : 0);
      k.safe = Math.max(k.safe, DUNK + 0.7);
      k.cold = 1.6;
    }
    lift(o, time, hx, hy) {
      let to = this.footing(o.x, o.y, hx, hy);
      if (!to) { const p = ice.at(o.x, o.y); this.open[p] = this.strain[p] = 0; to = { x: o.x, y: o.y }; } // nothing left anywhere near, so there is a floe
      this.strain[ice.at(to.x, to.y)] = 0;
      o.dunk = o.dunkFor = time;
      o.fromX = o.x; o.fromY = o.y; o.toX = to.x; o.toY = to.y;
    }
    // Moves whoever is in the water towards the ice.
    haul(o, dt) {
      o.dunk -= dt;
      const f = smooth(1 - Math.max(0, o.dunk) / o.dunkFor);
      o.x = o.fromX + (o.toX - o.fromX) * f;
      o.y = o.fromY + (o.toY - o.fromY) * f;
      if (o.dunk <= 0) this.run.emit('climb', o.x, o.y, o);
    }

    // The nearest spot that bears; which way somebody is heading counts for something too.
    footing(x, y, hx, hy) {
      let best = null, least = Infinity;
      for (let r = 0; r <= 170 && r < least; r += 6) for (let i = 0; i < 20; i++) {
        const c = Math.cos((i / 20) * TAU), s = Math.sin((i / 20) * TAU), px = x + c * r, py = y + s * r;
        const j = ((Math.floor(py) & MASK) << 10) | (Math.floor(px) & MASK), p = ice.plate[j];
        if (this.open[p] > 0 || ice.edge[j] < 3 * ice.FINE) continue;
        const cost = r * (1.6 - 0.6 * (c * (hx || 0) + s * (hy || 0))) + (this.slack(p) > 0 ? 9 : 0);
        if (cost < least) { least = cost; best = { x: px, y: py }; }
      }
      return best;
    }
    // Where to put somebody who would otherwise arrive in the water.
    firm(def, x, y) { return def.swims || def.floats || def.boss || !(this.depth(x, y) > 0) ? null : this.footing(x, y); }

    // The dead walk round open water, and those who are heavy round dark ice as well, if there is a way.
    steer(e, vx, vy, dt) {
      const d = e.def;
      if (d.swims || d.floats || d.boss || e.state === 'lunge') return;
      const v = Math.hypot(vx, vy), heavy = d.mass > 5, far = e.r + 12;
      if (v < 1) return;
      const c = vx / v, s = vy / v;
      const bad = (cx, cy) => {
        for (let q = 0.7; q < far; q = q * 1.35 + 0.8) if (this.depth(e.x + cx * q, e.y + cy * q) > 0) return 2; // closest where it matters most
        return heavy && this.thin(e.x + cx * far, e.y + cy * far) > 0 ? 1 : 0;
      };
      const ahead = bad(c, s);
      if (e.turning > 0) e.turning -= dt; else e.side = 0;
      if (!ahead) return;
      if (ahead === 1 && this.thin(e.x, e.y) > 0) return; // on dark ice already, so there is nothing for it but to go on
      const first = e.side || (e.id & 1 ? 1 : -1);
      let second = null;
      for (const side of [first, -first]) for (let i = 1; i <= (side === e.side ? 7 : 5); i++) {
        const a = side * i * 0.42, cx = c * Math.cos(a) - s * Math.sin(a), cy = s * Math.cos(a) + c * Math.sin(a), b = bad(cx, cy);
        if (b === 0 || (b === 1 && ahead === 2 && !second && i < 4)) {
          if (b) { second = [cx, cy, side]; continue; }
          e.side = side; e.turning = 0.9;
          GT.setVelocity(cx * v, cy * v);
          return;
        }
      }
      if (second) { e.side = second[2]; e.turning = 0.9; GT.setVelocity(second[0] * v, second[1] * v); } else if (ahead === 2) GT.setVelocity(0, 0);
    }
  }

  GT.lands.ice = (run) => new Ice(run);
  Object.assign(ice, { OPEN, FREEZE, unwrap });
})(window.GT = window.GT || {});
