// Draws a run. Reads the simulation, never changes it.
//
// In order: the ground with its shadows and reflections; what lies on it; bodies,
// back to front; smoke, rain and mist; the dark, with every light let into it; and
// then whatever shines by itself.
(function (GT) {
  'use strict';

  const { clamp, lerp, smooth } = GT.util;
  const { blows, arms, omens, threats } = GT;
  const S = GT.shapes, SP = GT.sprites;

  // The colour of the night at a given second: see scenes.js.
  function skyAt(hours, t) {
    for (let i = 1; i < hours.length; i++) if (t < hours[i][0]) { const a = hours[i - 1], b = hours[i], k = (t - a[0]) / (b[0] - a[0]); return a[1].map((v, j) => lerp(v, b[1][j], k)); }
    return hours[hours.length - 1][1].slice();
  }

  // ------------------------------------------------------------- the view

  const LAMP = [GT.paint.pack('#ffe58a'), GT.paint.pack('#b8842f')], CANDLE = [GT.paint.pack('#f7b45c'), GT.paint.pack('#9a5a2a')];

  class View {
    constructor(stage) {
      this.stage = stage;
      this.fx = new GT.Effects();
      this.remains = new GT.Remains();
      this.weather = new GT.Weather();
      this.floor = new GT.Floor();
      this.lights = new GT.Lights();
      this.haze = new GT.Sheet(); // what catches the light: smoke, dust, rain, the falling
      this.rays = new GT.Sheet(); // beams, which only add light to what is there
      this.sea = new GT.Sheet(); // the light of the water itself, in the last of the night
      this.glow = new GT.Sheet(); // what gives light and has a shape: fire, bolts, sparks
      this.threat = new GT.Sheet(); // walls of sound and earth, on their way to the keeper
      this.items = [];
      this.used = 0;
      this.flat = [];
      this.lit = []; // the burning, a few of whom light the ground about them
      this.jaws = []; this.chains = []; this.spouts = []; this.ghosts = []; this.cuts = [];
      this.guests = []; // whatever stands among the bodies for a moment, only to be seen: { x, y, t, life, draw(ctx, x, y, g, time) }
      this.lost = new Set(); // plates of ice that have gone under tonight, with whatever stood on them
      this.put = (name, x, y, flip, seed, sunk, flat) => {
        if (flat) { this.flat.push(name, x - this.ox, y - this.oy, flip); return; }
        const o = this.item('prop', y, name, sunk, flip), g = GT.glims[name] || null;
        o.x = x; o.seed = seed; o.glim = g; o.d = g ? this.clock * 7 + seed * 9 : 0;
      };
      this.numbers = true;
      this.shaking = true;
      this.run = null;
      this.scene = GT.scenes.parish; this.ground = GT.grounds.shore; this.master = GT.masters.belfry;
      this.reset();
    }
    // Begins afresh, wherever the next run takes place.
    reset(run) {
      if (run) {
        this.scene = GT.scenes[run.place.id]; this.ground = GT.grounds[run.place.land]; this.master = GT.masters[run.place.master];
        this.fx.stand(run.land, this.scene.grit);
      }
      this.fx.clear(); this.remains.clear(); this.weather.clear(this.scene);
      this.lost.clear();
      this.past = new WeakMap(); // where things were when they last left a trail
      this.cam = null;
      this.ox = this.oy = 0;
      this.clock = 0; this.ticks = 0; this.due = 0;
      this.sting = this.glint = this.trail = this.gloom = this.soaked = this.frost = 0;
      this.jaws.length = this.chains.length = this.spouts.length = this.ghosts.length = this.cuts.length = this.guests.length = 0;
      this.met = new WeakSet(); // which of the great have been seen
      this.breath = null;
      this.brokeAt = -9; // when the ice last gave way
      this.fallen = null; this.lastBoss = null;
      this.level = 0;
      this.sky = skyAt(this.scene.hours, 0); this.morning = 0;
      this.sparks = 30;
      this.crowded = false; this.alight = 0;
    }
    // Whether the whole picture, or a body in it, may flash.
    flashing(on) { this.fx.bright = on; this.remains.steady = !on; }
    resize() {
      const { W, H, ctx } = this.stage;
      this.image = ctx.createImageData(W, H);
      this.pixels = new Uint32Array(this.image.data.buffer);
      this.haze.fit(W, H); this.rays.fit(W, H); this.glow.fit(W, H); this.sea.fit(W, H); this.threat.fit(W, H); this.floor.fit(W, H);
      this.corners = GT.vignette(W, H, [4, 9, 14], 0.17);
      this.hurt = GT.vignette(W, H, [176, 44, 44], 0.13);
      this.rime = null; // frost about the edges, made when it is first wanted
      this.dread = GT.vignette(W, H, [18, 8, 36], 0.3);
    }
    near(x, y, pad) { return x > this.ox - pad && y > this.oy - pad && x < this.ox + this.stage.W + pad && y < this.oy + this.stage.H + pad; }

    // Every event the rules send out is looked up among the sights of the master of the place, and then in GT.sights,
    // which blows.js, arms.js, moments.js, crew.js and frozen.js fill between them. How anything sent at the keeper looks is in threats.js.
    hear(run) {
      this.attend(run);
      this.crowded = run.foes.length > 110;
      const { sights } = this.master;
      for (const e of run.events) { const from = sights[e.type] ? sights : GT.sights; if (from[e.type]) from[e.type](this, e); }
    }
    attend(run) {
      this.run = run;
      this.level = run.tide.level;
      this.fx.under = this.ground.under(run);
    }

    // Moves everything that is only for show. Things hang still for the length of a heavy blow.
    step(dt, run) {
      const { master } = this;
      this.attend(run);
      if (run.boss) this.lastBoss = run.boss;
      this.clock += dt;
      this.sparks = 26;
      this.sting = Math.max(0, this.sting - dt);
      this.glint = Math.max(0, this.glint - dt);
      this.gloom = Math.max(0, this.gloom - dt * 0.8);
      this.weather.step(dt, run, this);
      this.hour(dt, run);
      if (this.fx.hold > 0) { this.fx.settle(dt); return; }
      this.trail = Math.max(0, this.trail - dt);
      this.fx.step(dt); this.remains.step(dt);
      GT.jaws.step(this, dt); GT.spout.step(this, dt);
      for (const [list, life] of [[this.chains, arms.CHAINED], [this.ghosts, 0.26], [this.cuts, GT.crew.CUT]]) for (let i = list.length - 1; i >= 0; i--) if ((list[i].t += dt) >= life) list.splice(i, 1);
      for (let i = this.guests.length - 1; i >= 0; i--) if ((this.guests[i].t += dt) >= this.guests[i].life) this.guests.splice(i, 1);
      if (this.fallen) {
        const f = this.fallen;
        f.t += dt;
        if (f.t > master.FALL && !f.gone) { f.gone = true; master.burst(this, f); }
        if (f.t > master.SETTLED) this.fallen = null;
      }
      this.due = Math.min(4, this.due + dt * 60);
      const n = Math.floor(this.due);
      if (!n) return;
      this.due -= n;
      this.ticks += n;
      this.fx.tick(n);
      this.weather.tick(this);
      blows.tick(this, run, n); arms.tick(this, run); GT.moments.tick(this, run); GT.crew.tick(this, run); master.tick(this, run);
      if (this.scene.tick) this.scene.tick(this, run, n);
      for (const h of run.hostile) { const { tick } = threats[h.kind]; if (tick) tick(this, h); }
      if ((run.state === 'dawn' || this.morning > 0.1) && this.ticks % 2 === 0) this.fx.bit('spark', this.ox + Math.random() * this.stage.W, this.oy + Math.random() * this.stage.H, 0, 6, 0, 16, 2.4, { g: -4, drag: 0, glow: true });
    }

    // The colour of the sky, and how much of the morning has come. In an endless night it only seems to come.
    hour(dt, run) {
      const { hours, led, bell } = this.scene;
      if (!run.round) this.sky = skyAt(hours, run.time);
      else { const to = led[run.lead] || bell, f = 1 - Math.exp(-dt * 0.4); this.sky = this.sky.map((v, i) => v + (to[i] - v) * f); }
      if (run.state === 'dawn' || run.state === 'won') this.morning = smooth(((run.outro || 0) - 0.8) / 2.6);
      else { const t = run.calm ? GT.night.CALM - (run.calm - run.time) : 0; this.morning = 0.78 * smooth((t - 1.5) / 1.7) * (1 - smooth((t - 3.8) / 3)); }
    }

    item(kind, y, a, b, c) {
      const o = this.items[this.used] || (this.items[this.used] = {});
      this.used++;
      o.kind = kind; o.y = y; o.a = a; o.b = b; o.c = c; o.d = 0;
      return o;
    }

    draw(run, alpha, dt) {
      const { ctx, W, H } = this.stage, k = run.keeper, { fx, lights: L, floor: F, weather, haze, rays, glow, sea, master, ground } = this, { land } = run, time = this.clock;
      let ax = 0, ay = 0;
      const at = (o) => { ax = o.px + (o.x - o.px) * alpha; ay = o.py + (o.y - o.py) * alpha; };
      this.run = run;

      // The camera trails a little behind. It is rounded relative to the keeper, so she never shivers against the ground.
      at(k);
      const kx = ax, ky = ay;
      if (!this.cam) this.cam = { x: kx, y: ky };
      const f = 1 - Math.exp(-7.5 * Math.min(dt, 0.05));
      this.cam.x += (kx - this.cam.x) * f; this.cam.y += (ky - this.cam.y) * f;
      let ox = Math.round(kx) - Math.round(kx - this.cam.x) - (W >> 1), oy = Math.round(ky) - Math.round(ky - this.cam.y) - (H >> 1) - 10;
      if (this.shaking && fx.trauma > 0) { const m = fx.trauma * fx.trauma * 9; ox += Math.round(Math.sin(time * 71) * m); oy += Math.round(Math.sin(time * 83 + 2) * m); }
      this.ox = ox; this.oy = oy;
      fx.cover(ox, oy, W, H);
      const seen = (x, y, pad) => x > ox - pad && x < ox + W + pad && y > oy - 8 && y < oy + H + pad * 1.4;

      // The colour of the hour, and of the end of it
      const hx = Math.round(kx) - ox, hy = Math.round(ky) - oy, over = run.state === 'dying' || run.state === 'dead';
      const { morning } = this;
      let sky = this.sky.map((v, i) => lerp(v, this.scene.morning.sky[i], morning)), lamp = 1;
      if (over) { lamp = 1 - smooth((run.outro || 0) / 1.7); sky = sky.map((v) => v * (0.3 + 0.7 * lamp)); }
      const flick = ((time * 11) | 0) % 4, reach = clamp(Math.min(W, H * 1.5) * 0.36, 130, 190) * lamp;
      const q = { ox, oy, kx, ky, hx, hy, alpha, W, H, time };

      // ------------------------------------------------ who and what is in sight
      this.used = 0; this.flat.length = 0;
      this.scene.stand(this, run, this.put);
      for (const g of run.drops) {
        at(g);
        g.sx = undefined;
        if (!seen(ax, ay, 16)) continue;
        g.sx = Math.round(ax - ox); g.sy = Math.round(ay - oy);
        if (g.kind === 'glass') { g.sy -= 3; continue; }
        const o = this.item('find', ay, g);
        o.x = g.sx; o.d = g.sy - 5 + Math.round(Math.sin(g.age * 4) * 2);
      }
      for (const e of run.foes) {
        e.dx = undefined;
        if (e.hidden) continue;
        at(e);
        const d = e.def;
        if (!seen(ax, ay, d.boss ? 210 : d.route ? 130 : 60)) continue;
        const depth = d.floats ? 0 : land.depth(ax | 0, ay | 0);
        e.sx = Math.round(ax - ox); e.sy = Math.round(ay - oy);
        if (e.flash > 0.05 && !d.boss) { e.sx += Math.round((e.hitX || 0) * 2); e.sy += Math.round(e.hitY || 0); }
        e.sink = depth > 0 ? Math.min(d.r > 12 ? 9 : 7, 1 + Math.floor(depth * 40)) : 0;
        if (e.dunk > 0) e.sink = Math.round(dunked(e) * Math.min(26, d.eyes + 4));
        if (e.rise > 0 && !d.boss) { const s = SP.get(blows.look(e).name); if (s) e.sink = Math.max(e.sink, Math.floor(smooth(e.rise / 0.45) * s.ay)); }
        this.item(d.boss ? 'boss' : 'foe', ay, e);
      }
      const kd = land.depth(kx | 0, ky | 0), ksink = over ? Math.floor(smooth((run.outro - 0.5) / 1.6) * 38) : k.dunk > 0 ? Math.round(dunked(k) * 19) : kd > 0 ? Math.min(6, 1 + Math.floor(kd * 34)) : 0;
      const hero = this.item('keeper', ky, k);
      hero.x = hx; hero.d = hy; hero.b = ksink;
      for (const h of run.hostile) { const { stands } = threats[h.kind]; if (stands && stands(h)) { const o = this.item('threat', h.y, h); o.x = Math.round(h.x - ox); o.d = Math.round(h.y - oy); } }
      for (const g of this.guests) if (seen(g.x, g.y, 60)) { const o = this.item('guest', g.y, g); o.x = Math.round(g.x - ox); o.d = Math.round(g.y - oy); }
      for (const s of run.shots) if (s.kind === 'ship' && !(s.delay > 0)) { at(s); const o = this.item('ship', ay + 6, s); o.x = Math.round(ax - ox); o.d = Math.round(ay - oy); }
      if (this.fallen) { const o = this.item('fallen', this.fallen.y, this.fallen); o.x = Math.round(this.fallen.x - ox); o.d = Math.round(this.fallen.y - oy); }
      const list = this.items, n = this.used;
      for (let i = n; i < list.length; i++) list[i].y = Infinity;
      list.sort(byY);

      // ------------------------------------------------ the ground
      haze.begin(); rays.begin(); glow.begin(); sea.begin();
      for (const h of run.hostile) { const { before } = threats[h.kind]; if (before) before(this, run, h); }
      if (this.scene.before) this.scene.before(this, run);
      ground.paint(this.pixels, W, H, ox, oy, run, time, fx.traces, weather.gleam, sea, fx.thrift > 0);
      F.begin(this.pixels, ox, oy, ground.mirror(run), ground.ripple, time);
      this.shadows(run, q, reach, morning);
      if (lamp > 0.2) F.reflect(hx + k.face * 8, hy + 3, 7, 62, LAMP[0], LAMP[1]);
      for (let i = 0; i < n; i++) {
        const o = list[i];
        if (o.kind === 'prop' && o.glim && o.b < 14) F.reflect(o.x - ox, o.y - oy + 1, o.glim.half, 30, CANDLE[0], CANDLE[1]);
        else if (o.kind === 'boss') master.mirrored(F, o.a);
      }
      arms.floor(this, run, q);
      if (this.scene.floor) this.scene.floor(this, F, run, time);
      for (const h of run.hostile) { const { floor } = threats[h.kind]; if (floor) floor(this, F, h, h.x - ox, h.y - oy, time); }
      if (run.boss) master.under(F, run.boss, ox, oy, time);
      for (const g of run.drops) if (g.sx !== undefined && g.kind !== 'glass') F.foot(g.sx, g.sy + 6, 12);
      for (let i = 0; i < n; i++) {
        const o = list[i], e = o.a;
        if (o.kind === 'foe' || o.kind === 'boss' && master.stands(e) && !master.tiptoe) { const wet = e.sink > 0 && !(e.rise > 0); F.foot(e.sx, e.sy + (wet ? 1 : 0), e.def.shadow, wet, time * 5 + e.id); }
      }
      F.foot(hx, hy + (ksink ? 1 : 0), 18, ksink > 0, time * 5);
      ctx.putImageData(this.image, 0, 0);

      // ------------------------------------------------ the lights
      L.begin(W, H, weather.sky(sky, fx.bright));
      weather.moonlight(L.g, W, H, ox, oy);
      sea.lay(L.g, 'lighter'); L.g.globalCompositeOperation = 'lighter';
      if (lamp > 0) { const r = reach + (flick === 1 ? 4 : flick === 3 ? -3 : 0); L.add(hx + k.face * 8, hy - 18, r, this.scene.lamp, 0.95); L.add(hx + k.face * 8, hy - 20, 56 * lamp, 'white', 0.35); }
      if (this.scene.light) this.scene.light(this, L, run, time);
      arms.light(this, L, run, q); GT.crew.light(this, L, run, q);
      for (let i = 0; i < n; i++) { const o = list[i]; if (o.kind === 'prop' && o.glim && o.b < 8) L.add(o.x - ox, o.y - o.glim.up - oy, o.glim.r + (((time * 9 + o.seed * 7) | 0) % 3) * 3, o.glim.colour, 0.75); }
      for (const g of run.drops) if (g.kind !== 'glass' && g.sx !== undefined) L.add(g.sx, g.sy - 4, 54, g.kind === 'pearl' ? 'pearl' : g.kind === 'flare' ? 'fire' : 'lamp', 0.8);
      for (let i = 0, m = Math.min(24 >> fx.thrift, this.lit.length); i < m; i++) { const e = this.lit[i]; L.small(e.x - ox, e.y - 10 - oy, 34, 'fire', 0.5); }
      for (const h of run.hostile) { const { light } = threats[h.kind]; if (light) light(L, h, h.x - ox, h.y - oy, time); }
      if (run.boss && !run.boss.hidden) master.light(L, run.boss, ox, oy, time);
      fx.light(L, ox, oy);

      // ------------------------------------------------ whatever lies on the ground
      const flat = this.flat;
      for (let i = 0; i < flat.length; i += 4) SP.draw(ctx, flat[i], 0, flat[i + 1], flat[i + 2], flat[i + 3]);
      fx.drawPieces(ctx, ox, oy, true);
      for (const g of run.drops) if (g.kind === 'glass' && g.sx !== undefined) SP.draw(ctx, 'glass' + g.tier, turnOf(g), g.sx, g.sy);

      // ------------------------------------------------ bodies, and the air they stand in
      for (let i = 0; i < n; i++) this.body(ctx, list[i], time);
      arms.solid(this, ctx, run, q);
      fx.drawPieces(ctx, ox, oy, false);
      if (fx.thrift < 2) fx.haze.paint(haze, ox, oy);
      fx.glow.paint(glow, ox, oy, rays);
      fx.paintWaves(glow, rays, ox, oy);
      this.remains.paint(haze, glow, ox, oy);
      fx.paintBits(haze, ox, oy, false);
      weather.fall(rays, ox, oy, hx, hy - 10, lamp);
      if (run.boss) master.beams(glow, rays, run.boss, ox, oy, time);
      haze.lay(ctx);
      weather.mistOver(ctx, W, H, ox, oy);
      L.lay(ctx);
      if (morning > 0) this.daybreak(ctx, W, H, morning, time);
      rays.lay(ctx, 'lighter');
      weather.halo(ctx, hx + k.face * 8, hy - 20, lamp);
      if (this.scene.halo) this.scene.halo(this, ctx, run, time);

      // ------------------------------------------------ what shines by itself
      for (const g of run.drops) if (g.kind === 'glass' && g.sx !== undefined) SP.glow(ctx, 'glass' + g.tier, turnOf(g), g.sx, g.sy);
      for (let i = 0; i < n; i++) this.shine(ctx, list[i], time);
      for (const g of this.ghosts) { ctx.globalAlpha = g.bright * (1 - g.t / 0.26); const x = Math.round(g.x - ox), y = Math.round(g.y - oy); if (g.first) SP.tint(ctx, g.t < 0.07 ? g.first : g.then, g.name, g.frame, x, y, g.flip); else SP.draw(ctx, g.name, g.frame, x, y, g.flip); }
      ctx.globalAlpha = 1;
      if (this.scene.shine) this.scene.shine(this, glow, run, time);
      this.warnings(glow, run, ox, oy, time);
      arms.water(this, glow, run, q);
      fx.paintBits(glow, ox, oy, true);
      glow.lay(ctx);
      arms.bright(this, ctx, run, q); GT.crew.bright(this, ctx, run, q);
      this.hostile(ctx, run, ox, oy, time);
      if (fx.white > 0.02) { // overexposed, so that what is black stays black
        const g = Math.round(Math.min(0.9, fx.white * this.scene.glare) * 255);
        ctx.globalCompositeOperation = 'color-dodge';
        ctx.fillStyle = `rgb(${g},${Math.round(g * 0.96)},${Math.round(g * 0.86)})`;
        ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'source-over';
      }
      this.barsFor(ctx, run, hx, hy);
      fx.drawNumbers(ctx, ox, oy);

      // ------------------------------------------------ the edges of the picture
      if (morning < 1) { ctx.globalAlpha = 0.6 * (1 - morning); ctx.drawImage(this.corners, 0, 0); ctx.globalAlpha = 1; }
      if (this.gloom > 0) { ctx.globalAlpha = Math.min(0.9, this.gloom); ctx.drawImage(this.dread, 0, 0); ctx.globalAlpha = 1; }
      const low = run.state === 'play' && k.hp < k.maxHp * 0.3 ? 0.22 + Math.sin(time * 6) * 0.09 : 0, red = Math.max(low, this.sting * 0.8);
      if (red > 0) { ctx.globalAlpha = Math.min(0.36, red); ctx.drawImage(this.hurt, 0, 0); ctx.globalAlpha = 1; }
      if (this.scene.edge) this.scene.edge(this, ctx, run);
      this.beyond(ctx, run, ox, oy, time);
    }

    // Everything that stands throws a shadow away from the keeper's lamp, or from lightning, or from the sun.
    shadows(run, q, reach, morning) {
      const F = this.floor, { weather: w, items: list } = this, { ox, oy } = q, k = run.keeper, lx = q.hx + k.face * 8, ly = q.hy, storm = w.flash > 0.24 && this.fx.bright;
      reach *= clamp(1.15 - run.foes.length / 600, 0.62, 1); // in a crowd only those near the lamp are worth it
      for (let i = 0; i < this.used; i++) {
        const o = list[i], a = o.a;
        let x, y, half, tall, wet;
        if (o.kind === 'foe') { if (a.rise > 0.2 || this.fx.thrift > 1) continue; x = a.sx; y = a.sy; half = a.def.r * 0.8; tall = a.def.eyes * 1.1; wet = a.sink > 0; }
        else if (o.kind === 'prop') { const s = SP.get(a); if (o.b >= s.ay) continue; x = o.x - ox; y = o.y - oy - 1; half = GT.girth[a] || Math.min(11, s.w * 0.24); tall = s.ay - o.b; wet = o.b > 0; }
        else if (o.kind === 'boss') { if (!this.master.stands(a)) continue; x = a.sx; y = a.sy - 4; half = this.master.half; tall = this.master.tall; wet = a.sink > 0; }
        else if (o.kind === 'ship') { x = o.x; y = o.d; half = 22; tall = 20; wet = false; }
        else if (o.kind === 'keeper' && (storm || morning > 0)) { x = o.x; y = o.d; half = 6; tall = 30; wet = o.b > 0; }
        else continue;
        const thin = wet ? 0.4 : 1;
        if (morning > 0) { F.cast(x, y, half, -0.86, 0.5, tall * 1.7, morning * 0.9 * thin); continue; }
        if (storm) { const dx = x + ox - w.from[0], dy = y + oy - w.from[1], d = Math.hypot(dx, dy) || 1; F.cast(x, y, half, dx / d, dy / d, tall * 1.5, 0.95 * thin); continue; }
        if (o.kind === 'ship') continue;
        const dx = x - lx, dy = y - ly, d = Math.hypot(dx, dy);
        if (d < 9 || d > reach) continue;
        F.cast(x, y, half, dx / d, dy / d, Math.min(o.kind === 'boss' ? 110 : 64, tall * (0.34 + d / 74)), (1.05 - d / reach) * thin);
      }
    }

    // Everything was painted for the night, so the sun has to do more than lift the dark:
    // it brightens each colour in proportion, warm ones most, then leans in from the corner. How much, depends on the place.
    daybreak(ctx, W, H, k, time) {
      const { lift, shafts, wash } = this.scene.morning, level = ([r, g, b]) => `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`;
      ctx.globalCompositeOperation = 'color-dodge';
      ctx.fillStyle = level(lift);
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 6; i++) {
        const x = W * (0.42 + i * 0.17) + Math.sin(time * 0.17 + i * 2.1) * 9, w = 16 + ((i * 37) % 30), lean = H * 0.62;
        ctx.fillStyle = level([shafts[0] - i * 3, shafts[1] - i * 2, shafts[2]]);
        S.poly(ctx, [x, 0, x + w, 0, x + w * 1.7 - lean, H, x - w * 0.5 - lean, H], 0, H);
      }
      ctx.fillStyle = level(wash);
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
    }

    // Where something is about to happen, always in coral, and always over the dark.
    warnings(sheet, run, ox, oy, time) {
      const dot = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) sheet.dot(x + i, y + j, c); };
      for (const e of run.foes) {
        const omen = omens[e.def.brain];
        if (omen && e.hp > 0 && !(e.stun > 0) && !e.hidden && (e.dx !== undefined || e.sx !== undefined)) omen(dot, e, Math.round(e.x - ox), Math.round(e.y - oy), time);
      }
      for (const h of run.hostile) { const { warn } = threats[h.kind]; if (warn) warn(dot, h, Math.round(h.x - ox), Math.round(h.y - oy), time); }
    }

    // How much is left to be seen of something tall while the keeper k is behind it.
    veil(name, x, y, k) {
      const [half, high] = GT.hides[name], inside = Math.min(half + 8 - Math.abs(k.x - x), y - k.y, k.y - y + high + 10);
      return 1 - 0.62 * clamp(inside / 12, 0, 1);
    }

    // One body, in painter's order.
    body(ctx, o, time) {
      const a = o.a;
      switch (o.kind) {
        case 'prop': {
          const s = SP.get(a);
          if (o.b >= s.ay) return;
          if (GT.hides[a]) ctx.globalAlpha = this.veil(a, o.x, o.y, this.run.keeper);
          SP.draw(ctx, a, o.d, o.x - this.ox, o.y - this.oy, o.c, o.b);
          ctx.globalAlpha = 1;
          return;
        }
        case 'find': SP.draw(ctx, a.kind, a.age * 8, o.x, o.d); return;
        case 'foe': {
          const p = blows.look(a), d = a.def, flip = a.face < 0;
          let x = a.sx, y = a.sy;
          if (d.floats) y -= d.floats + Math.round(Math.sin(a.anim * 4.2 + a.wander) * 2);
          if (a.high > 0) y -= Math.round(a.high);
          if (d.brain === 'stomp' && a.state === 'coil') y -= Math.round(Math.sin(clamp(a.t / 0.95, 0, 1) * Math.PI) * 9);
          if (a.state === 'coil') x += ((time * 30) | 0) & 1;
          a.dx = x; a.dy = y;
          SP.draw(ctx, p.name, p.frame, x, y, flip, a.sink, blows.coat(a));
          blows.ail(ctx, a, p.name, p.frame, x, y, flip, time);
          return;
        }
        case 'keeper': {
          const pose = stance(a, time);
          // Untouchable for a moment: she flickers, but never quite vanishes.
          if (a.safe > 0 && a.dash <= 0 && a.flash <= 0 && ((time * 20) | 0) & 1 && a.hp > 0) ctx.globalAlpha = 0.5;
          SP.draw(ctx, pose[0], pose[1], o.x, o.d, a.face < 0, o.b, a.cold > 0 ? 'chilled' : null);
          ctx.globalAlpha = 1;
          return;
        }
        case 'boss': this.master.draw(ctx, a, time, false); return;
        case 'fallen': this.master.drawFallen(ctx, a, o.x, o.d, time, false); return;
        case 'threat': threats[a.kind].body(ctx, a, o.x, o.d, time); return;
        case 'guest': a.draw(ctx, o.x, o.d, a, time); return;
        case 'ship': {
          SP.draw(ctx, 'shadow60', 0, o.x, o.d + 4);
          SP.draw(ctx, 'prop.boat', 0, o.x, o.d + 4 + Math.round(Math.sin(a.t * 9) * 1.5), a.vx < 0);
        }
      }
    }

    // The same bodies again, but only what gives off light, and the moment of a blow.
    shine(ctx, o, time) {
      const a = o.a;
      switch (o.kind) {
        case 'prop': if (o.glim && o.b < 14) SP.glow(ctx, a, o.d, o.x - this.ox, o.y - this.oy, o.c, o.b); return;
        case 'find': SP.glow(ctx, a.kind, a.age * 8, o.x, o.d); return;
        case 'foe': {
          const p = blows.look(a);
          SP.glow(ctx, p.name, p.frame, a.dx, a.dy, a.face < 0, a.sink);
          blows.flash(ctx, a, p.name, p.frame, a.dx, a.dy, a.face < 0);
          return;
        }
        case 'keeper': {
          const pose = stance(a, time), over = this.run.state === 'dying' || this.run.state === 'dead';
          if (a.hp > 0) SP.glow(ctx, pose[0], pose[1], o.x, o.d, a.face < 0, o.b);
          if (over ? (this.run.outro || 0) < 0.12 : a.flash > 0.03) { // struck
            const first = over || a.flash > 0.17;
            SP.draw(ctx, pose[0], pose[1], o.x, o.d, a.face < 0, o.b);
            ctx.globalCompositeOperation = 'lighter';
            if (first) { SP.draw(ctx, pose[0], pose[1], o.x, o.d, a.face < 0, o.b); ctx.globalAlpha = 0.34; SP.tint(ctx, 'white', pose[0], pose[1], o.x, o.d, a.face < 0, o.b); }
            ctx.globalAlpha = 0.32; SP.tint(ctx, 'blood', pose[0], pose[1], o.x, o.d, a.face < 0, o.b);
            ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
          }
          return;
        }
        case 'boss': this.master.draw(ctx, a, time, true); return;
        case 'fallen': this.master.drawFallen(ctx, a, o.x, o.d, time, true);
      }
    }

    // Things sent at the keeper. Always drawn last, so that they are never lost in the glare.
    hostile(ctx, run, ox, oy, time) {
      const { threat } = this;
      let walls = false;
      for (const h of run.hostile) {
        const { wall } = threats[h.kind];
        if (!wall) continue;
        if (!walls) { walls = true; threat.begin(); }
        wall(threat, this, h, time);
      }
      if (walls) threat.lay(ctx);
      for (const h of run.hostile) { const { draw } = threats[h.kind]; if (draw) draw(ctx, h, h.x - ox, h.y - oy, time); }
    }

    // Points the way to pearls and to the master of the place when they are out of sight.
    beyond(ctx, run, ox, oy, time) {
      const { W, H } = this.stage, cx = W / 2, cy = H / 2;
      const mark = (x, y, what) => {
        const dx = x - ox - cx, dy = y - oy - cy;
        if (Math.abs(dx) < cx - 6 && Math.abs(dy) < cy - 6) return;
        // Slide it to the edge, clear of the clock above and the bars below.
        const k = Math.min((cx - 20) / Math.abs(dx || 1), (dy < 0 ? cy - 48 : cy - (run.boss ? 52 : 24)) / Math.abs(dy || 1));
        const px = Math.round(cx + dx * k), py = Math.round(cy + dy * k), a = Math.atan2(dy, dx), c = Math.cos(a), s = Math.sin(a), out = 13 + (((time * 3) | 0) & 1);
        ctx.fillStyle = '#081118';
        S.disc(ctx, px, py, 11, 11);
        what(px, py);
        ctx.fillStyle = '#ece3cc';
        S.poly(ctx, [px + c * (out + 9), py + s * (out + 9), px + c * out - s * 4, py + s * out + c * 4, px + c * (out + 2), py + s * (out + 2), px + c * out + s * 4, py + s * out - c * 4], 0, H);
      };
      for (const g of run.drops) if (g.kind === 'pearl') mark(g.x, g.y, (x, y) => SP.draw(ctx, 'pearl', time * 8, x, y));
      const b = run.boss, { sign, high } = this.master;
      // It may stand a long way above its own feet.
      if (b && !b.hidden && b.hp > 0) mark(b.x, clamp(oy + cy, b.y - high, b.y), (x, y) => {
        for (const [colour, spans] of sign) { ctx.fillStyle = colour; for (const [bx, by, w] of spans) ctx.fillRect(x + bx, y + by, w, 1); }
      });
    }

    // Health and flare for the keeper; health for anything with a name.
    barsFor(ctx, run, hx, hy) {
      const k = run.keeper, bar = (x, y, w, v, colour) => { ctx.fillStyle = '#070d13'; ctx.fillRect(x - 1, y - 1, w + 2, 5); ctx.fillStyle = '#26323a'; ctx.fillRect(x, y, w, 3); ctx.fillStyle = colour; ctx.fillRect(x, y, Math.max(v > 0 ? 1 : 0, Math.round(w * v)), 3); };
      for (const e of run.foes) if ((e.def.elite || e.def.rare) && e.hp < e.maxHp && e.dx !== undefined) bar(e.dx - 17, e.dy - e.def.eyes - 22, 34, e.hp / e.maxHp, '#a585e0');
      if (run.state !== 'play' && run.state !== 'level' && run.state !== 'evolve') return;
      const v = k.hp / k.maxHp, x = hx - 13, y = hy + 6;
      bar(x, y, 26, v, v < 0.3 ? '#e8604f' : v < 0.6 ? '#f0a63c' : '#83cfa0');
      const c = 1 - k.flareT / GT.flareCooldown(run);
      ctx.fillStyle = '#070d13'; ctx.fillRect(x - 1, y + 4, 28, 3);
      ctx.fillStyle = c >= 1 ? '#fff4bf' : '#a5641f'; ctx.fillRect(x, y + 4, Math.round(26 * clamp(c, 0, 1)), 2);
    }
  }
  // How far under whoever has gone through the ice is, from 0 to 1: in at once, and out again with some trouble.
  const dunked = (o) => { const u = 1 - o.dunk / o.dunkFor; return u < 0.2 ? 0.5 + u * 2.5 : 1 - smooth((u - 0.5) / 0.5); };
  const stance = (k, time) => (k.dunk > 0 ? ['hero.run', time * 17] : k.dash > 0 ? ['hero.dash', 0] : k.moving ? ['hero.run', k.anim * 13] : ['hero.idle', time * 5]);
  const turnOf = (g) => { const f = g.age * 7 + g.t * 6; return f % 9 < 6 ? f : 0; }; // a shard glints, then lies still for a moment
  const byY = (a, b) => a.y - b.y;

  GT.View = View;
})(window.GT = window.GT || {});
