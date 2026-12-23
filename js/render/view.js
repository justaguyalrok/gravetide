// Draws a run. Reads the simulation, never changes it.
//
// In order: the ground with its shadows and reflections; what lies on it; bodies,
// back to front; smoke, rain and mist; the dark, with every light let into it; and
// then whatever shines by itself.
(function (GT) {
  'use strict';

  const { TAU, clamp, lerp, smooth, hash } = GT.util;
  const { G, blows, arms, belfry } = GT;
  const S = GT.shapes, SP = GT.sprites;

  // The colour of the night, hour by hour. What the lamps do not reach is multiplied by this.
  const SKY = [
    [0, [156, 160, 184]], [90, [138, 151, 179]], [240, [120, 136, 168]], [420, [108, 125, 161]], [560, [102, 115, 157]], [605, [122, 107, 148]], [2400, [122, 107, 148]],
  ];
  function skyAt(t) {
    for (let i = 1; i < SKY.length; i++) if (t < SKY[i][0]) { const a = SKY[i - 1], b = SKY[i], k = (t - a[0]) / (b[0] - a[0]); return a[1].map((v, j) => lerp(v, b[1][j], k)); }
    return SKY[SKY.length - 1][1].slice();
  }
  // In the later rounds of an endless night it takes the colour of whoever leads the tide.
  const LED = { drowned: [100, 118, 152], skitter: [132, 118, 134], eel: [94, 122, 150], brute: [112, 108, 150], chorister: [122, 126, 160], jelly: [96, 130, 148] };
  const BELL = SKY[SKY.length - 1][1], MORNING = [255, 236, 212];
  // A little bell, in rows of [x, y, width], for pointing at Old Belfry.
  const BELL_MARK = [
    ['#d8a53c', [[0, -6, 1], [-1, -5, 3], [-2, -4, 5], [-3, -3, 7], [-3, -2, 7], [-3, -1, 7], [-3, 0, 7], [-4, 1, 9], [-5, 2, 11], [-1, 4, 3]]],
    ['#8a5a24', [[2, -3, 2], [2, -2, 2], [2, -1, 2], [2, 0, 2], [3, 1, 2], [-5, 3, 11]]],
    ['#ffe58a', [[-1, -4, 1], [-2, -3, 1], [-2, -2, 1], [-2, -1, 1], [-2, 0, 1], [-3, 1, 1]]],
  ];

  // ------------------------------------------------------------- scenery

  // What stands in a given patch of the shore, decided by the lie of the land and nothing else.
  const CELL_W = 58, CELL_H = 44;
  function scenery(cx, cy, out) {
    const r = hash(cx, cy, 77);
    if (r > 0.5) return false;
    const x = Math.floor((cx + 0.15 + hash(cx, cy, 78) * 0.7) * CELL_W), y = Math.floor((cy + 0.15 + hash(cx, cy, 79) * 0.7) * CELL_H);
    const T = GT.terrain, h = T.height[((y & T.MASK) << 10) | (x & T.MASK)], q = hash(cx, cy, 80), v = hash(cx, cy, 81);
    let name;
    if (h > GT.ground.TURF + 5) {
      if (r > 0.4) return false;
      name = q < 0.6 ? `prop.grave${(v * 4) | 0}` : q < 0.72 ? 'prop.fence' : q < 0.82 ? 'prop.candles' : q < 0.88 ? 'prop.angel' : q < 0.94 ? 'prop.post' : 'prop.rock0';
    } else if (h > 118) {
      if (r > 0.3) return false;
      name = q < 0.34 ? `litter${(v * 6) | 0}` : q < 0.6 ? `prop.rock${(v * 3) | 0}` : q < 0.72 ? `prop.kelp${(v * 2) | 0}` : q < 0.8 ? 'prop.post' : q < 0.85 ? 'prop.pew' : q < 0.9 ? 'prop.candles' : q < 0.95 ? `prop.grave${(v * 4) | 0}` : q < 0.975 ? 'prop.boat' : 'prop.anchor';
    } else {
      if (r > 0.27) return false;
      name = q < 0.3 ? `litter${(v * 6) | 0}` : q < 0.62 ? `prop.kelp${(v * 2) | 0}` : q < 0.76 ? `prop.rock${(v * 3) | 0}` : q < 0.86 ? `prop.rib${(v * 2) | 0}` : q < 0.92 ? 'prop.post' : q < 0.96 ? 'prop.boat' : 'prop.anchor';
    }
    out.name = name; out.x = x; out.y = y; out.flip = v > 0.5; out.seed = v;
    return true;
  }
  const FLAT = /^(litter|prop\.kelp)/;

  // ------------------------------------------------------------- the view

  const CORAL = GT.paint.pack('#e8705c'), CORAL_LIT = GT.paint.pack('#ffb09a');
  const LAMP = [GT.paint.pack('#ffe58a'), GT.paint.pack('#b8842f')], CANDLE = [GT.paint.pack('#f7b45c'), GT.paint.pack('#9a5a2a')], PANE = [GT.paint.pack('#e6a934'), GT.paint.pack('#7a4a24')];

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
      this.prop = {};
      this.numbers = true;
      this.shaking = true;
      this.run = null;
      this.reset();
    }
    reset() {
      this.fx.clear(); this.remains.clear(); this.weather.clear();
      this.past = new WeakMap(); // where things were when they last left a trail
      this.cam = null;
      this.ox = this.oy = 0;
      this.clock = 0; this.ticks = 0; this.due = 0;
      this.sting = this.glint = this.trail = this.gloom = this.soaked = 0;
      this.jaws.length = this.chains.length = this.spouts.length = this.ghosts.length = this.cuts.length = 0;
      this.met = new WeakSet(); // which of the great have been seen
      this.breath = null;
      this.fallen = null; this.lastBoss = null;
      this.level = 0;
      this.sky = skyAt(0); this.morning = 0;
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
      this.dread = GT.vignette(W, H, [18, 8, 36], 0.3);
    }
    near(x, y, pad) { return x > this.ox - pad && y > this.oy - pad && x < this.ox + this.stage.W + pad && y < this.oy + this.stage.H + pad; }

    // Every event the rules send out is looked up in GT.sights, which blows.js, arms.js, moments.js and belfry.js fill between them.
    hear(run) {
      this.run = run;
      this.level = this.fx.level = run.tide.level;
      this.crowded = run.foes.length > 110;
      for (const e of run.events) if (GT.sights[e.type]) GT.sights[e.type](this, e);
    }

    // Moves everything that is only for show. Things hang still for the length of a heavy blow.
    step(dt, run) {
      this.run = run;
      if (run.boss) this.lastBoss = run.boss;
      this.clock += dt;
      this.level = this.fx.level = run.tide.level;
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
      if (this.fallen) {
        const f = this.fallen;
        f.t += dt;
        if (f.t > belfry.FALL && !f.gone) { f.gone = true; belfry.burst(this, f); }
        if (f.t > belfry.SETTLED) this.fallen = null;
      }
      this.due = Math.min(4, this.due + dt * 60);
      const n = Math.floor(this.due);
      if (!n) return;
      this.due -= n;
      this.ticks += n;
      this.fx.tick(n);
      this.weather.tick(this);
      blows.tick(this, run, n); arms.tick(this, run); GT.moments.tick(this, run); GT.crew.tick(this, run); belfry.tick(this, run);
      for (const h of run.hostile) if (h.kind === 'hymn' && this.near(h.x, h.y, 10)) { const up = aloft(h); this.fx.glow.stroke(h.px, h.py - up, h.x, h.y - up, 2, 2.4, 70, 104, G.coral); }
      if ((run.state === 'dawn' || this.morning > 0.1) && this.ticks % 2 === 0) this.fx.bit('spark', this.ox + Math.random() * this.stage.W, this.oy + Math.random() * this.stage.H, 0, 6, 0, 16, 2.4, { g: -4, drag: 0, glow: true });
    }

    // The colour of the sky, and how much of the morning has come. In an endless night it only seems to come.
    hour(dt, run) {
      if (!run.round) this.sky = skyAt(run.time);
      else { const to = LED[run.lead] || BELL, f = 1 - Math.exp(-dt * 0.4); this.sky = this.sky.map((v, i) => v + (to[i] - v) * f); }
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
      const { ctx, W, H } = this.stage, k = run.keeper, { fx, lights: L, floor: F, weather, haze, rays, glow, sea } = this, time = this.clock;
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
      const level = run.tide.level, hx = Math.round(kx) - ox, hy = Math.round(ky) - oy, over = run.state === 'dying' || run.state === 'dead';
      const { morning } = this;
      let sky = this.sky.map((v, i) => lerp(v, MORNING[i], morning)), lamp = 1;
      if (over) { lamp = 1 - smooth((run.outro || 0) / 1.7); sky = sky.map((v) => v * (0.3 + 0.7 * lamp)); }
      const flick = ((time * 11) | 0) % 4, reach = clamp(Math.min(W, H * 1.5) * 0.36, 130, 190) * lamp;
      const q = { ox, oy, kx, ky, hx, hy, alpha, W, H, time };

      // ------------------------------------------------ who and what is in sight
      this.used = 0; this.flat.length = 0;
      const p = this.prop;
      for (let cy = Math.floor((oy - 8) / CELL_H) - 1, y1 = Math.floor((oy + H + 60) / CELL_H); cy <= y1; cy++) {
        for (let cx = Math.floor((ox - 40) / CELL_W), x1 = Math.floor((ox + W + 40) / CELL_W); cx <= x1; cx++) {
          if (!scenery(cx, cy, p)) continue;
          const depth = GT.terrain.depth(p.x, p.y, level), sink = depth > 0 ? Math.round(1 + depth * 46) : 0;
          if (FLAT.test(p.name)) { if (depth < 0.02) this.flat.push(p.name, p.x - ox, p.y - oy, p.flip); continue; }
          const o = this.item('prop', p.y, p.name, sink, p.flip);
          o.x = p.x; o.d = p.name === 'prop.candles' ? time * 7 + p.seed * 9 : 0; o.seed = p.seed;
        }
      }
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
        if (!seen(ax, ay, d.boss ? 210 : 60)) continue;
        const depth = d.floats ? 0 : GT.terrain.depth(ax | 0, ay | 0, level);
        e.sx = Math.round(ax - ox); e.sy = Math.round(ay - oy);
        if (e.flash > 0.05 && !d.boss) { e.sx += Math.round((e.hitX || 0) * 2); e.sy += Math.round(e.hitY || 0); }
        e.sink = depth > 0 ? Math.min(d.r > 12 ? 9 : 7, 1 + Math.floor(depth * 40)) : 0;
        if (e.rise > 0 && !d.boss) { const s = SP.get(d.id === 'drowned' ? 'drowned0' : d.sprite || 'creel'); if (s) e.sink = Math.max(e.sink, Math.floor(smooth(e.rise / 0.45) * s.ay)); }
        this.item(d.boss ? 'boss' : 'foe', ay, e);
      }
      const kd = GT.terrain.depth(kx | 0, ky | 0, level), ksink = over ? Math.floor(smooth((run.outro - 0.5) / 1.6) * 38) : kd > 0 ? Math.min(6, 1 + Math.floor(kd * 34)) : 0;
      const hero = this.item('keeper', ky, k);
      hero.x = hx; hero.d = hy; hero.b = ksink;
      for (const h of run.hostile) if (h.kind === 'spike' && h.up) { const o = this.item('spike', h.y, h); o.x = Math.round(h.x - ox); o.d = Math.round(h.y - oy); }
      for (const s of run.shots) if (s.kind === 'ship' && !(s.delay > 0)) { at(s); const o = this.item('ship', ay + 6, s); o.x = Math.round(ax - ox); o.d = Math.round(ay - oy); }
      if (this.fallen) { const o = this.item('fallen', this.fallen.y, this.fallen); o.x = Math.round(this.fallen.x - ox); o.d = Math.round(this.fallen.y - oy); }
      const list = this.items, n = this.used;
      for (let i = n; i < list.length; i++) list[i].y = Infinity;
      list.sort(byY);

      // ------------------------------------------------ the ground
      haze.begin(); rays.begin(); glow.begin(); sea.begin();
      GT.ground.paint(this.pixels, W, H, ox, oy, level, time, fx.traces, weather.gleam, sea, fx.thrift > 0);
      F.begin(this.pixels, ox, oy, level, time);
      this.shadows(run, q, reach, morning);
      if (lamp > 0.2) F.reflect(hx + k.face * 8, hy + 3, 7, 62, LAMP[0], LAMP[1]);
      for (let i = 0; i < n; i++) {
        const o = list[i];
        if (o.kind === 'prop' && o.a === 'prop.candles' && o.b < 14) F.reflect(o.x - ox, o.y - oy + 1, 6, 30, CANDLE[0], CANDLE[1]);
        else if (o.kind === 'boss' && o.a.state !== 'dive') { const s = o.a.face < 0 ? 1 : -1; for (const u of [-14, 0, 13]) F.reflect(o.a.sx + s * 6 + u, o.a.sy + 8, 5, 70, PANE[0], PANE[1]); }
      }
      arms.floor(this, run, q);
      for (const h of run.hostile) if (h.kind === 'mark') F.menace(h.x - ox, h.y - oy, h.r, clamp(h.t / h.wait, 0, 1));
      if (run.boss && run.boss.state === 'dive' && run.boss.done === 1) F.mound(run.boss.x - ox, run.boss.y - oy, 46, 21, 11);
      for (const g of run.drops) if (g.sx !== undefined && g.kind !== 'glass') F.foot(g.sx, g.sy + 6, 12);
      for (let i = 0; i < n; i++) {
        const o = list[i], e = o.a;
        if (o.kind === 'foe' || o.kind === 'boss' && e.state !== 'dive') { const wet = e.sink > 0 && !(e.rise > 0); F.foot(e.sx, e.sy + (wet ? 1 : 0), e.def.shadow, wet, time * 5 + e.id); }
      }
      F.foot(hx, hy + (ksink ? 1 : 0), 18, ksink > 0, time * 5);
      ctx.putImageData(this.image, 0, 0);

      // ------------------------------------------------ the lights
      L.begin(W, H, weather.sky(sky, fx.bright));
      weather.moonlight(L.g, W, H, ox, oy);
      sea.lay(L.g, 'lighter'); L.g.globalCompositeOperation = 'lighter';
      if (lamp > 0) { const r = reach + (flick === 1 ? 4 : flick === 3 ? -3 : 0); L.add(hx + k.face * 8, hy - 18, r, 'lamp', 0.95); L.add(hx + k.face * 8, hy - 20, 56 * lamp, 'white', 0.35); }
      arms.light(this, L, run, q); GT.crew.light(this, L, run, q);
      for (let i = 0; i < n; i++) { const o = list[i]; if (o.kind === 'prop' && o.a === 'prop.candles' && o.b < 8) L.add(o.x - ox, o.y - 12 - oy, 52 + (((time * 9 + o.seed * 7) | 0) % 3) * 3, 'candle', 0.75); }
      for (const g of run.drops) if (g.kind !== 'glass' && g.sx !== undefined) L.add(g.sx, g.sy - 4, 54, g.kind === 'pearl' ? 'pearl' : g.kind === 'flare' ? 'fire' : 'lamp', 0.8);
      for (let i = 0, m = Math.min(24 >> fx.thrift, this.lit.length); i < m; i++) { const e = this.lit[i]; L.small(e.x - ox, e.y - 10 - oy, 34, 'fire', 0.5); }
      for (const h of run.hostile) if (h.kind === 'hymn') L.add(h.x - ox, h.y - aloft(h) - oy, 26, 'rose', 0.5); else if (h.kind === 'mark') L.add(h.x - ox, h.y - oy, h.r * 1.7, 'rose', 0.4 + 0.6 * clamp(h.t / h.wait, 0, 1));
      if (run.boss && !run.boss.hidden) { L.add(run.boss.x - ox, run.boss.y - oy - 90, 170, 'lamp', run.boss.state === 'vigil' ? 0.9 : 0.5); belfry.beamLight(L, run.boss, ox, oy); }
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
      if (run.boss) belfry.beams(glow, rays, run.boss, ox, oy, time);
      haze.lay(ctx);
      weather.mistOver(ctx, W, H, ox, oy);
      L.lay(ctx);
      if (morning > 0) this.daybreak(ctx, W, H, morning, time);
      rays.lay(ctx, 'lighter');
      weather.halo(ctx, hx + k.face * 8, hy - 20, lamp);

      // ------------------------------------------------ what shines by itself
      for (const g of run.drops) if (g.kind === 'glass' && g.sx !== undefined) SP.glow(ctx, 'glass' + g.tier, turnOf(g), g.sx, g.sy);
      for (let i = 0; i < n; i++) this.shine(ctx, list[i], time);
      for (const g of this.ghosts) { ctx.globalAlpha = g.bright * (1 - g.t / 0.26); const x = Math.round(g.x - ox), y = Math.round(g.y - oy); if (g.first) SP.tint(ctx, g.t < 0.07 ? g.first : g.then, g.name, g.frame, x, y, g.flip); else SP.draw(ctx, g.name, g.frame, x, y, g.flip); }
      ctx.globalAlpha = 1;
      this.warnings(glow, run, ox, oy, time);
      arms.water(this, glow, run, q);
      fx.paintBits(glow, ox, oy, true);
      glow.lay(ctx);
      arms.bright(this, ctx, run, q); GT.crew.bright(this, ctx, run, q);
      this.hostile(ctx, run, ox, oy, time);
      if (fx.white > 0.02) { // overexposed, so that what is black stays black
        const g = Math.round(Math.min(0.9, fx.white) * 255);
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
        else if (o.kind === 'prop') { const s = SP.get(a); if (o.b >= s.ay) continue; x = o.x - ox; y = o.y - oy - 1; half = Math.min(11, s.w * 0.24); tall = s.ay - o.b; wet = o.b > 0; }
        else if (o.kind === 'boss') { if (a.state === 'dive') continue; x = a.sx; y = a.sy - 4; half = 46; tall = 120; wet = a.sink > 0; }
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
    // it brightens each colour in proportion, warm ones most, then leans in from the corner.
    daybreak(ctx, W, H, k, time) {
      const level = (r, g, b) => `rgb(${Math.round(r * k)},${Math.round(g * k)},${Math.round(b * k)})`;
      ctx.globalCompositeOperation = 'color-dodge';
      ctx.fillStyle = level(150, 122, 92);
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < 6; i++) {
        const x = W * (0.42 + i * 0.17) + Math.sin(time * 0.17 + i * 2.1) * 9, w = 16 + ((i * 37) % 30), lean = H * 0.62;
        ctx.fillStyle = level(46 - i * 3, 32 - i * 2, 14);
        S.poly(ctx, [x, 0, x + w, 0, x + w * 1.7 - lean, H, x - w * 0.5 - lean, H], 0, H);
      }
      ctx.fillStyle = level(26, 14, 10);
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'source-over';
    }

    // Where something is about to happen, always in coral, and always over the dark.
    warnings(sheet, run, ox, oy, time) {
      const { W, H, pixels } = sheet, dot = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) sheet.dot(x + i, y + j, c); };
      for (const e of run.foes) {
        if (e.state !== 'coil' || e.hp <= 0 || e.stun > 0 || e.dx === undefined && e.sx === undefined) continue;
        const x = Math.round(e.x - ox), y = Math.round(e.y - oy);
        if (e.def.brain === 'stomp') {
          const k = clamp(e.t / 0.95, 0, 1);
          for (let i = 0; i < 44; i++) { const a = (i / 44) * TAU + time * 0.5; dot(Math.round(x + Math.cos(a) * 112), Math.round(y + Math.sin(a) * 112), 3, 2, i / 44 < k ? CORAL_LIT : CORAL); }
        } else {
          const len = e.def.elite ? 170 : 120, slide = (time * 60) % 9;
          for (let r = 18 + slide; r < len; r += 9) { const px = Math.round(x + e.ax * r), py = Math.round(y + e.ay * r); dot(px - 1, py - 1, 3, 2, CORAL); dot(px, py, 1, 1, CORAL_LIT); }
        }
      }
      for (const h of run.hostile) {
        const x = Math.round(h.x - ox), y = Math.round(h.y - oy);
        if (h.kind === 'mark') { // the edge of it; what is inside is painted on the ground
          const n = Math.round(h.r * 1.5), spin = Math.floor(time * 9);
          for (let i = 0; i < n * 2; i++) if (((i + spin) & 7) < 5) { const a = (i / n) * Math.PI; dot(Math.round(x + Math.cos(a) * h.r), Math.round(y + Math.sin(a) * h.r * 0.86), 2, 2, CORAL_LIT); }
        } else if (h.kind === 'spike' && !h.up && h.t > h.wait - 0.42) {
          const k = clamp((h.t - h.wait + 0.42) / 0.42, 0, 1);
          for (let j = -3; j <= 3; j++) { const half = Math.round(8 * k * Math.sqrt(Math.max(0, 1 - (j * j) / 12))); for (let i = -half; i <= half; i++) if (Math.abs(i) === half || ((i + j) & 1) === 0) sheet.dot(x + i, y + j, k > 0.7 ? CORAL_LIT : CORAL); }
        }
      }
    }

    // One body, in painter's order.
    body(ctx, o, time) {
      const a = o.a;
      switch (o.kind) {
        case 'prop': {
          const s = SP.get(a);
          if (o.b < s.ay) SP.draw(ctx, a, o.d, o.x - this.ox, o.y - this.oy, o.c, o.b);
          return;
        }
        case 'find': SP.draw(ctx, a.kind, a.age * 8, o.x, o.d); return;
        case 'foe': {
          const p = blows.look(a), d = a.def, flip = a.face < 0;
          let x = a.sx, y = a.sy;
          if (d.floats) y -= d.floats + Math.round(Math.sin(a.anim * 4.2 + a.wander) * 2);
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
          SP.draw(ctx, pose[0], pose[1], o.x, o.d, a.face < 0, o.b);
          ctx.globalAlpha = 1;
          return;
        }
        case 'boss': belfry.draw(ctx, a, time, false); return;
        case 'fallen': belfry.drawFallen(ctx, a, o.x, o.d, time, false); return;
        case 'spike': SP.draw(ctx, 'spike', Math.min(6, ((a.t - a.wait) / 0.5) * 7), o.x, o.d); return;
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
        case 'prop': if (a === 'prop.candles' && o.b < 14) SP.glow(ctx, a, o.d, o.x - this.ox, o.y - this.oy, o.c, o.b); return;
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
        case 'boss': belfry.draw(ctx, a, time, true); return;
        case 'fallen': belfry.drawFallen(ctx, a, o.x, o.d, time, true);
      }
    }

    // Things sent at the keeper. Always drawn last, so that they are never lost in the glare.
    hostile(ctx, run, ox, oy, time) {
      const { threat } = this;
      let walls = false;
      for (const h of run.hostile) {
        if (h.kind !== 'ring') continue;
        if (!walls) { walls = true; threat.begin(); }
        if (h.gaps) GT.walls.sound(threat, h.x, h.y, h.r, h.gaps, h.gapW, h.r > h.max * 0.86, GT.walls.TAIL, time, ox, oy);
        else GT.walls.quake(threat, h.x, h.y, h.r, h.r / h.max, (x, y) => this.fx.wet(x, y), time, ox, oy);
      }
      if (walls) threat.lay(ctx);
      for (const h of run.hostile) if (h.kind === 'hymn') SP.draw(ctx, 'shot.hymn', h.t * 11, Math.round(h.x - ox), Math.round(h.y - oy - aloft(h)));
    }

    // Points the way to pearls and to Old Belfry when they are out of sight.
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
      const b = run.boss;
      // The belfry stands a long way above its own feet.
      if (b && !b.hidden && b.hp > 0) mark(b.x, clamp(oy + cy, b.y - 120, b.y), (x, y) => {
        for (const [colour, spans] of BELL_MARK) { ctx.fillStyle = colour; for (const [bx, by, w] of spans) ctx.fillRect(x + bx, y + by, w, 1); }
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
  // A note leaves the singer's mouth and has come down to the keeper's height a moment later.
  const aloft = (h) => 8 + Math.max(0, h.by.eyes * 0.9 - 8) * Math.pow(Math.max(0, 1 - h.t / 0.32), 2);
  const stance = (k, time) => (k.dash > 0 ? ['hero.dash', 0] : k.moving ? ['hero.run', k.anim * 13] : ['hero.idle', time * 5]);
  const turnOf = (g) => { const f = g.age * 7 + g.t * 6; return f % 9 < 6 ? f : 0; }; // a shard glints, then lies still for a moment
  const byY = (a, b) => a.y - b.y;

  GT.View = View;
  GT.skyAt = skyAt;
})(window.GT = window.GT || {});
