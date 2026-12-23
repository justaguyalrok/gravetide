// Draws a run. Reads the simulation, never changes it.
(function (GT) {
  'use strict';

  const { TAU, clamp, lerp, smooth, hash, outCubic, turn } = GT.util;
  const S = GT.shapes, SP = GT.sprites;
  const mod = (v, n) => ((v % n) + n) % n;

  // The colour of the night, hour by hour. What the lamps do not reach is multiplied by this.
  const SKY = [
    [0, [156, 160, 184]], [90, [138, 151, 179]], [240, [120, 136, 168]], [420, [108, 125, 161]], [560, [102, 115, 157]], [605, [122, 107, 148]], [2400, [122, 107, 148]],
  ];
  function skyAt(t) {
    for (let i = 1; i < SKY.length; i++) if (t < SKY[i][0]) { const a = SKY[i - 1], b = SKY[i], k = (t - a[0]) / (b[0] - a[0]); return a[1].map((v, j) => lerp(v, b[1][j], k)); }
    return SKY[SKY.length - 1][1].slice();
  }
  const MORNING = [255, 236, 212];
  const FORM = ['#f7da7e', '#fff4bf', '#a585e0'];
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

  // ------------------------------------------------------------- which picture of an enemy to show

  let pic = '', frame = 0;
  function look(e) {
    const d = e.def, s = d.sprite;
    pic = d.id === 'drowned' ? 'drowned' + e.variant : s;
    frame = e.anim * d.fps;
    if (d.brain === 'lunge') {
      if (e.state === 'coil') { pic = s + '.coil'; frame = Math.min(3, e.t * 6); } else if (e.state === 'lunge') { pic = s + '.lunge'; frame = e.t * 14; }
    } else if ((d.brain === 'sing' || d.brain === 'conduct') && e.state === 'cast') { pic = s + '.sing'; frame = Math.min(4, e.t * 6.5); }
    else if (d.brain === 'scuttle' && e.state === 'wait') frame = 0;
  }

  // ------------------------------------------------------------- whirlpools

  const swirls = new Map();
  const SWIRL = {
    0: ['#0a0813', '#160f2a', '#2b1c4c', '#4a3079', '#7350b0', '#a585e0'],
    1: ['#7a431a', '#7a431a', '#a5641f', '#a5641f', '#bd7f25', '#e6a934'],
    2: ['#05050c', '#0e0a1c', '#1c1236', '#3a1d5e', '#6a3fa0', '#dcc8ff'],
  };
  function swirl(r, form) {
    r = Math.round(r / 3) * 3;
    const key = r * 4 + form;
    let set = swirls.get(key);
    if (set) return set;
    const ry = Math.round(r * 0.84), ramp = SWIRL[form].map((h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
    set = Array.from({ length: 8 }, (_, f) => {
      const c = document.createElement('canvas');
      c.width = r * 2; c.height = ry * 2;
      const g = c.getContext('2d'), im = g.createImageData(r * 2, ry * 2), d = im.data;
      for (let y = 0, o = 0; y < ry * 2; y++) for (let x = 0; x < r * 2; x++, o += 4) {
        const u = (x + 0.5 - r) / r, v = (y + 0.5 - ry) / ry, q = Math.hypot(u, v);
        if (q > 1) continue;
        const a = Math.atan2(v, u), arm = Math.sin(a * 3 + q * 8.5 - (f / 8) * TAU + 0.3 * Math.sin(a * 5));
        let k = arm > 0.72 ? 5 : arm > 0.4 ? 4 : arm > 0 ? 3 : arm > -0.5 ? 2 : 1;
        k = Math.max(0, k - (q < 0.22 ? 3 : q < 0.42 ? 1 : 0) - (q > 0.88 ? 1 : 0));
        if (form === 1) { if (k < 4 || q > 0.97) continue; } else if (q > 0.93 && arm < 0.2) continue;
        d[o] = ramp[k][0]; d[o + 1] = ramp[k][1]; d[o + 2] = ramp[k][2]; d[o + 3] = 255;
      }
      g.putImageData(im, 0, 0);
      return c;
    });
    if (swirls.size > 24) swirls.clear();
    swirls.set(key, set);
    return set;
  }

  // ------------------------------------------------------------- what each event looks like

  const hear = {
    hit(v, e) {
      if (v.numbers) v.fx.number(e.x, e.y, e.a, e.b ? 'crit' : 'plain', e.c);
      if (e.b) v.fx.burst('spark', e.x, e.y + 8, 3, 90, { glow: true, z: 8, g: 60 });
    },
    slain(v, e) {
      const f = e.a, d = f.def, fx = v.fx, ramp = d.id;
      if (d.boss) return;
      look(f);
      fx.add('husk', e.x, e.y, d.elite ? 0.7 : 0.34, { sprite: pic, frame: Math.floor(frame), flip: f.face < 0 });
      const wet = GT.terrain.depth(e.x | 0, e.y | 0, v.level) > 0.02;
      fx.burst(ramp, e.x, e.y, d.elite ? 46 : d.mass > 5 ? 18 : 7, d.elite ? 170 : 85, { z: d.eyes * 0.5 });
      if (wet) fx.add('splash', e.x, e.y, 0.36);
      // Something lets go of it.
      if (v.busy < 90 || Math.random() < 0.5) fx.bit('soul', e.x, e.y, d.eyes * 0.7, 0, 0, 34, 0.8 + Math.random() * 0.4, { g: -14, drag: 0, size: 2, glow: true, home: Math.random() * 6 });
      if (d.elite || d.rare) {
        fx.ring(e.x, e.y - 8, 74, d.rare ? '#ffe58a' : '#dcc8ff', 0.5);
        fx.add('pillar', e.x, e.y, 0.6, { w: 12, colour: d.rare ? '#ffe58a' : '#a585e0', light: { r: 150, c: d.rare ? 'lamp' : 'violet', s: 1 } });
        fx.shake(0.55); fx.stop(d.elite ? 0.09 : 0.04);
      }
    },
    wound(v, e) {
      v.fx.number(e.x, e.y - 14, e.a, 'hurt');
      v.fx.burst('blood', e.x, e.y + 20, 9, 110, { z: 16 });
      v.fx.shake(0.4); v.sting = 0.5;
    },
    mend(v, e) { v.fx.number(e.x, e.y - 8, e.a, 'mend'); for (let i = 0; i < 10; i++) v.fx.bit('brine', e.x + (Math.random() - 0.5) * 20, e.y + 26, Math.random() * 14, 0, 0, 30 + Math.random() * 30, 0.7, { g: -10, glow: true }); },
    glass(v, e) { v.glint = 0.12; if (Math.random() < 0.5) v.fx.bit('glass' + e.a, e.x + (Math.random() - 0.5) * 12, e.y, 12 + Math.random() * 14, 0, 0, 40, 0.32, { g: 0, glow: true }); },
    flarestep(v, e) {
      v.fx.ring(e.x, e.y - 6, e.a, '#fff4bf', 0.3, { w: 5, light: { r: 170, c: 'white', s: 0.9 } });
      v.fx.ring(e.x, e.y - 6, e.a * 0.7, '#f0a63c', 0.36, { w: 3 });
      v.fx.burst('spark', e.x, e.y, 16, 190, { glow: true, z: 8, g: 120 });
      v.trail = 0.18; v.fx.shake(0.16);
    },
    levelup(v, e) {
      v.fx.ring(e.x, e.y - 6, 92, '#83e6b8', 0.6, { light: { r: 190, c: 'brine', s: 0.8 } });
      v.fx.add('pillar', e.x, e.y, 0.7, { w: 14, colour: '#83e6b8' });
    },
    evolving(v, e) { v.fx.ring(e.x, e.y - 6, 120, '#dcc8ff', 0.8, { inward: true, light: { r: 200, c: 'violet', s: 0.8 } }); },
    evolved(v, e) {
      const c = e.a === 1 ? '#ffe58a' : '#a585e0';
      v.fx.add('pillar', e.x, e.y, 1, { w: 26, colour: c, light: { r: 260, c: e.a === 1 ? 'white' : 'violet', s: 1 } });
      v.fx.ring(e.x, e.y - 6, 190, c, 0.8, { w: 6 }); v.fx.ring(e.x, e.y - 6, 120, '#ffffff', 0.6);
      v.fx.burst(e.a === 1 ? 'spark' : 'violet', e.x, e.y, 60, 240, { glow: true, z: 10, g: 80 });
      v.fx.shake(0.6);
    },
    bolt(v, e) {
      const c = [['#5fb7e6', '#ffffff'], ['#eebb45', '#fffbd9'], ['#7350b0', '#f4ecff']][e.b], path = e.a;
      v.fx.add('bolt', e.x, e.y, 0.2, { jag: GT.jagged(path, 11), jag2: GT.jagged(path, 14), outer: c[0], inner: c[1], light: { r: e.b === 2 ? 70 : 100, c: e.b === 1 ? 'lamp' : e.b === 2 ? 'violet' : 'storm', s: 0.9 } });
      for (let i = 1; i < path.length; i++) if (e.b !== 2 || Math.random() < 0.4) v.fx.burst(e.b === 1 ? 'spark' : e.b === 2 ? 'violet' : 'storm', path[i].x, path[i].y + 8, 3, 90, { glow: true, z: 8, g: 200 });
      if (e.b !== 2) v.fx.shake(0.14);
    },
    saint(v, e) { v.fx.add('blast', e.x, e.y - 4, 0.3, { small: true, r: e.a, light: { r: 60, c: 'fire', s: 0.7 } }); },
    blast(v, e) {
      v.fx.add('blast', e.x, e.y, 0.46, { r: e.a, cold: e.b === 1, seed: Math.random() * 6, light: { r: e.a * 2.6, c: e.b ? 'violet' : 'fire', s: 1 } });
      v.fx.ring(e.x, e.y - 2, e.a, e.b ? '#dcc8ff' : '#fbdb74', 0.3, { w: 4 });
      v.fx.burst(e.b ? 'violet' : 'fire', e.x, e.y, 14, 170, { glow: true, z: 6 });
      v.fx.burst('sand', e.x, e.y, 8, 130, { z: 4 });
      v.fx.shake(e.b ? 0.4 : 0.26);
    },
    splash(v, e) { v.fx.add('splash', e.x, e.y, 0.36); v.fx.burst('sea', e.x, e.y, 8, 90, { z: 4 }); },
    mooring(v, e) { v.fx.ring(e.x, e.y, e.a, '#a585e0', 0.34, { w: 5, light: { r: 90, c: 'violet', s: 0.7 } }); v.fx.add('crack', e.x, e.y, 0.9, { r: e.a * 0.8, seed: Math.random() * 6 }); v.fx.burst('sand', e.x, e.y, 16, 150, { z: 3 }); v.fx.shake(0.36); },
    hookburst(v, e) { v.fx.ring(e.x, e.y - 4, e.a, '#a585e0', 0.32, { w: 5, light: { r: 120, c: 'violet', s: 0.8 } }); v.fx.burst('violet', e.x, e.y, 14, 170, { glow: true }); v.fx.shake(0.28); },
    pierce(v, e) { v.fx.burst('spark', e.x, e.y + 6, 2, 80, { glow: true, z: 6 }); },
    peck(v, e) { v.fx.burst(e.a === 2 ? 'violet' : 'storm', e.x, e.y + 8, 3, 80, { glow: true, z: 8 }); },
    sting(v, e) { v.fx.burst(e.a === 1 ? 'spark' : e.a === 2 ? 'violet' : 'brine', e.x, e.y + 4, 3, 70, { glow: true, z: 4 }); },
    wisp(v, e) { v.fx.burst('brine', e.x, e.y + 6, 5, 80, { glow: true, z: 6 }); },
    maw(v, e) { v.fx.add('maw', e.x, e.y, 0.5, { r: e.a, light: { r: e.a * 2, c: 'violet', s: 0.7 } }); v.fx.shake(0.3); },
    break(v, e) { v.fx.burst('wood', e.x, e.y, 14, 110, { z: 8 }); },
    find(v, e) { v.fx.ring(e.x, e.y + 14, 30, e.a === 'pearl' ? '#dcc8ff' : '#fff4bf', 0.3, { w: 2 }); },
    pearl(v, e) { v.fx.ring(e.x, e.y - 6, 110, '#a585e0', 0.7, { w: 4, light: { r: 180, c: 'violet', s: 0.9 } }); v.fx.burst('violet', e.x, e.y, 26, 150, { glow: true }); v.fx.stop(0.05); },
    magnet(v, e) { v.fx.ring(e.x, e.y - 6, 220, '#8fd0f0', 0.6, { inward: true }); },
    flare(v, e) { v.fx.white = 0.85; v.fx.ring(e.x, e.y - 6, 300, '#fff4bf', 0.5, { w: 8, light: { r: 330, c: 'white', s: 1 } }); v.fx.shake(0.5); },
    stomp(v, e) { v.fx.add('crack', e.x, e.y, 1, { r: 60, seed: Math.random() * 6 }); v.fx.burst('sand', e.x, e.y, 26, 180, { z: 3 }); v.fx.shake(0.5); },
    escaped(v, e) { v.fx.burst('thief', e.x, e.y, 10, 90, { glow: true }); },
    hymnhit(v, e) { v.fx.burst('fire', e.x, e.y, 6, 90, { glow: true }); },
    spike(v, e) { v.fx.burst('sand', e.x, e.y, 4, 90, { z: 3 }); v.fx.shake(0.16); },
    slam(v, e) { v.fx.add('crack', e.x, e.y, 1.2, { r: 74, seed: Math.random() * 6 }); v.fx.ring(e.x, e.y, 70, '#d6d3b4', 0.4, { w: 5 }); v.fx.burst('sand', e.x, e.y, 34, 230, { z: 3 }); v.fx.shake(0.85); v.fx.stop(0.06); },
    toll(v, e) { v.fx.ring(e.x, e.y, 60, '#ffe58a', 0.4, { w: 3, squash: 1, light: { r: 190, c: 'lamp', s: 0.7 } }); v.fx.shake(0.3); },
    dive(v, e) { v.fx.burst('sand', e.x, e.y, 40, 170, { z: 4 }); v.fx.shake(0.45); },
    erupt(v, e) { v.fx.add('crack', e.x, e.y, 1.4, { r: 96, seed: Math.random() * 6 }); v.fx.ring(e.x, e.y, 92, '#e8705c', 0.4, { w: 6 }); v.fx.burst('sand', e.x, e.y, 60, 270, { z: 4 }); v.fx.shake(1); v.fx.stop(0.08); },
    phase(v, e) { v.fx.ring(e.x, e.y - 60, 240, '#fff4bf', 0.8, { w: 7, squash: 1, light: { r: 300, c: 'lamp', s: 1 } }); v.fx.burst('belfry', e.x, e.y, 50, 230, { z: 90 }); v.fx.shake(0.9); v.fx.stop(0.12); v.fx.white = 0.4; },
    arrive(v, e) { v.fx.shake(e.a.boss ? 0.8 : 0.3); },
    dawn(v, e) {
      v.fx.white = 1; v.fx.shake(1); v.fx.stop(0.25);
      v.fx.burst('belfry', e.x, e.y, 90, 280, { z: 70 }); v.fx.burst('spark', e.x, e.y, 70, 300, { z: 80, glow: true });
      v.fx.ring(e.x, e.y - 50, 420, '#fff4bf', 1.4, { w: 9, squash: 1, light: { r: 400, c: 'white', s: 1 } });
      const b = v.lastBoss; if (b) v.fallen = { x: b.x, y: b.y, flip: b.face < 0, t: 0, tones: GT.terrain.depth(b.x | 0, b.y | 0, v.level) > 0 ? ['#2f7076', '#8fd8cc', '#f2fffa'] : ['#22261f', '#3c4030', '#6b6a48'] };
    },
    death(v, e) { v.fx.burst('spark', e.x, e.y, 30, 130, { z: 20, glow: true }); v.fx.shake(0.7); v.fx.stop(0.18); },
  };

  // ------------------------------------------------------------- the view

  class View {
    constructor(stage) {
      this.stage = stage;
      this.fx = new GT.Effects();
      this.lights = new GT.Lights();
      this.items = [];
      this.used = 0;
      this.prop = {};
      this.numbers = true;
      this.shaking = true;
      this.reset();
    }
    reset() {
      this.fx.clear();
      this.cam = null;
      this.clock = 0;
      this.sting = 0; this.glint = 0; this.trail = 0; this.step1 = 0;
      this.fallen = null; this.lastBoss = null;
      this.level = 0;
      this.busy = 0;
    }
    resize() {
      const { W, H, ctx } = this.stage;
      this.image = ctx.createImageData(W, H);
      this.pixels = new Uint32Array(this.image.data.buffer);
      this.corners = GT.vignette(W, H, [4, 9, 14], 0.17);
      this.hurt = GT.vignette(W, H, [176, 44, 44], 0.13);
    }

    hear(run) {
      this.level = run.tide.level;
      this.busy = run.foes.length;
      if (run.boss) this.lastBoss = run.boss;
      for (const e of run.events) if (hear[e.type]) hear[e.type](this, e, run);
    }

    // Moves everything that is only for show.
    step(dt, run) {
      this.clock += dt;
      this.fx.step(dt);
      this.sting = Math.max(0, this.sting - dt);
      this.glint = Math.max(0, this.glint - dt);
      if (this.fallen) {
        const f = this.fallen;
        f.t += dt;
        if (f.t > 0.4 && f.t < 3.2 && (f.spill = (f.spill || 0) - dt) <= 0) { f.spill = 0.07; this.fx.burst('sand', f.x + (f.flip ? 19 : -19) + (Math.random() - 0.5) * 104, f.y + 8, 4, 90, { z: 5 }); }
      }
      const k = run.keeper;
      if (this.trail > 0) { this.trail -= dt; if ((this.step1 -= dt) <= 0) { this.step1 = 0.035; this.fx.add('ghost', k.x, k.y, 0.24, { flip: k.face < 0 }); } }
      else if (k.moving && run.state === 'play' && (this.step1 -= dt) <= 0) {
        this.step1 = 0.2;
        const wet = GT.terrain.depth(k.x | 0, k.y | 0, run.tide.level) > 0;
        this.fx.burst(wet ? 'sea' : 'sand', k.x - k.dirX * 5, k.y, wet ? 4 : 2, wet ? 46 : 24, { z: 1 });
      }
      for (const w of run.weapons) {
        if (w.id === 'storm' && w.cloud && Math.random() < dt * 40) this.fx.bit('storm', w.cloud.x + (Math.random() - 0.5) * w.cloud.r * 1.6, w.cloud.y + (Math.random() - 0.5) * w.cloud.r * 0.9, 50, 0, 0, -160, 0.3, { g: 0, drag: 0 });
        if (w.id === 'anchor' && w.form === 1 && Math.random() < dt * 40) { const a = w.angle; this.fx.bit('fire', k.x + Math.cos(a) * w.reach, k.y + Math.sin(a) * w.reach, 6, 0, 0, 30, 0.5, { glow: true, g: -20 }); }
      }
      if (run.state === 'dawn' && Math.random() < dt * 30) this.fx.bit('spark', k.x + (Math.random() - 0.5) * this.stage.W, k.y + (Math.random() - 0.5) * this.stage.H, 0, 6, 0, 16, 2.4, { g: -4, drag: 0, glow: true });
    }

    item(kind, y, a, b, c) {
      const o = this.items[this.used] || (this.items[this.used] = {});
      this.used++;
      o.kind = kind; o.y = y; o.a = a; o.b = b; o.c = c;
      return o;
    }

    draw(run, alpha, dt) {
      const { ctx, W, H } = this.stage, k = run.keeper, fx = this.fx, L = this.lights, time = this.clock;
      const at = (o) => { ax = o.px + (o.x - o.px) * alpha; ay = o.py + (o.y - o.py) * alpha; };
      let ax = 0, ay = 0;

      // The camera trails a little behind. It is rounded relative to the keeper, so she never shivers against the ground.
      at(k);
      const kx = ax, ky = ay;
      if (!this.cam) this.cam = { x: kx, y: ky };
      const f = 1 - Math.exp(-7.5 * Math.min(dt, 0.05));
      this.cam.x += (kx - this.cam.x) * f; this.cam.y += (ky - this.cam.y) * f;
      let ox = Math.round(kx) - Math.round(kx - this.cam.x) - (W >> 1), oy = Math.round(ky) - Math.round(ky - this.cam.y) - (H >> 1) - 10;
      if (this.shaking && fx.trauma > 0) { const m = fx.trauma * fx.trauma * 9; ox += Math.round(Math.sin(time * 71) * m); oy += Math.round(Math.sin(time * 83 + 2) * m); }
      this.ox = ox; this.oy = oy;
      const seen = (x, y, pad) => x > ox - pad && x < ox + W + pad && y > oy - 8 && y < oy + H + pad * 1.4;

      const level = run.tide.level;
      GT.ground.paint(this.pixels, W, H, ox, oy, level, time);
      ctx.putImageData(this.image, 0, 0);

      // Darkness for this frame
      let sky = skyAt(run.time), lamp = 1, morning = 0;
      if (run.state === 'dawn' || run.state === 'won') { morning = smooth((run.outro || 0) / 3); sky = sky.map((v, i) => lerp(v, MORNING[i], morning)); }
      if (run.state === 'dying' || run.state === 'dead') { lamp = 1 - smooth((run.outro || 0) / 1.7); sky = sky.map((v) => v * (0.3 + 0.7 * lamp)); }
      L.begin(W, H, sky);

      // ------------------------------------------------ on the ground
      this.used = 0;
      const p = this.prop;
      for (let cy = Math.floor((oy - 8) / CELL_H) - 1, y1 = Math.floor((oy + H + 60) / CELL_H); cy <= y1; cy++) {
        for (let cx = Math.floor((ox - 40) / CELL_W), x1 = Math.floor((ox + W + 40) / CELL_W); cx <= x1; cx++) {
          if (!scenery(cx, cy, p)) continue;
          const depth = GT.terrain.depth(p.x, p.y, level), sink = depth > 0 ? Math.round(1 + depth * 46) : 0;
          if (FLAT.test(p.name)) { if (depth < 0.02) SP.draw(ctx, p.name, 0, p.x - ox, p.y - oy, p.flip); continue; }
          const o = this.item('prop', p.y, p.name, sink, p.flip);
          o.x = p.x;
          if (p.name === 'prop.candles') { o.d = time * 7 + p.seed * 9; if (sink < 8) L.add(p.x - ox, p.y - 12 - oy, 52 + (((time * 9 + p.seed * 7) | 0) % 3) * 3, 'candle', 0.75); }
        }
      }

      for (const z of run.zones) if (z.kind === 'pool' || z.kind === 'sink') {
        const x = z.follow ? kx : z.x, y = z.follow ? ky : z.y, grow = z.follow ? 1 : Math.min(1, z.t * 5, z.kind === 'sink' ? 1 : (z.life - z.t) * 6), form = z.kind === 'sink' ? 0 : z.w.form;
        const r = Math.max(6, z.r * (z.kind === 'sink' ? 1.2 * (1 - z.t / z.life * 0.55) : 1) * grow), set = swirl(r, form), c = set[mod(Math.floor(time * (z.kind === 'sink' ? 26 : 13)), 8)];
        if (form === 1) continue; // drawn with the lights
        ctx.globalAlpha = 0.86;
        ctx.drawImage(c, Math.round(x - ox) - (c.width >> 1), Math.round(y - oy) - (c.height >> 1));
        ctx.globalAlpha = 1;
        L.add(x - ox, y - oy, r * 1.5, 'violet', 0.42);
      }
      for (const h of run.hostile) if (h.kind === 'mark') {
        const q = clamp(h.t / h.wait, 0, 1), x = h.x - ox, y = h.y - oy;
        ctx.fillStyle = '#e8705c';
        ctx.globalAlpha = 0.22; S.disc(ctx, x, y, h.r * q, h.r * q * 0.86);
        ctx.globalAlpha = 0.9; S.ring(ctx, x, y, h.r, 2, h.r * 0.86);
        ctx.globalAlpha = 1;
      } else if (h.kind === 'spike' && !h.up && h.t > h.wait - 0.42) {
        const q = clamp((h.t - h.wait + 0.42) / 0.42, 0, 1), x = Math.round(h.x - ox), y = Math.round(h.y - oy);
        ctx.fillStyle = '#0b1116'; S.disc(ctx, x, y, 9 * q, 5 * q);
        ctx.fillStyle = '#e8705c'; S.disc(ctx, x, y, 5 * q, 2.6 * q);
      }
      this.warnings(ctx, run, ox, oy, time);
      fx.drawLow(ctx, ox, oy);

      // ------------------------------------------------ glass and finds
      for (const g of run.drops) {
        at(g);
        if (!seen(ax, ay, 16)) continue;
        const x = Math.round(ax - ox), y = Math.round(ay - oy);
        if (g.kind === 'glass') { SP.draw(ctx, 'glass' + g.tier, (g.age * 7 + g.t * 6) % 9 < 6 ? g.age * 7 + g.t * 6 : 0, x, y - 3); g.sx = x; g.sy = y - 3; continue; }
        SP.draw(ctx, 'shadow12', 0, x, y + 6);
        const o = this.item('find', ay, g);
        o.x = x; o.d = y - 5 + Math.round(Math.sin(g.age * 4) * 2);
        L.add(x, y - 4, 54, g.kind === 'pearl' ? 'pearl' : g.kind === 'flare' ? 'fire' : 'lamp', 0.8);
      }

      // ------------------------------------------------ bodies: shadows first, then back to front
      for (const e of run.foes) {
        if (e.hidden) continue;
        at(e);
        const pad = e.def.boss ? 210 : 60;
        if (!seen(ax, ay, pad)) continue;
        const x = Math.round(ax - ox), y = Math.round(ay - oy), d = e.def;
        e.sx = x; e.sy = y;
        const depth = d.floats ? 0 : GT.terrain.depth(ax | 0, ay | 0, level);
        e.sink = depth > 0 ? Math.min(d.r > 12 ? 9 : 7, 1 + Math.floor(depth * 40)) : 0;
        if (e.rise > 0) { const s = d.boss ? 0 : SP.get(d.id === 'drowned' ? 'drowned0' : d.sprite); if (s) e.sink = Math.max(e.sink, Math.floor(smooth(e.rise / 0.45) * s.ay)); }
        if (!(e.def.boss && e.state === 'dive')) {
          const name = e.sink > 0 && !(e.rise > 0) ? 'ripple' : 'shadow';
          SP.draw(ctx, name + d.shadow, name === 'ripple' ? time * 5 + e.id : 0, x + (name === 'ripple' ? 0 : 0), y + (name === 'ripple' ? 1 : 0));
        }
        this.item(d.boss ? 'boss' : 'foe', ay, e);
      }
      const kd = GT.terrain.depth(kx | 0, ky | 0, level), ksink = run.state === 'dying' || run.state === 'dead' ? Math.floor(smooth((run.outro - 0.5) / 1.6) * 38) : kd > 0 ? Math.min(6, 1 + Math.floor(kd * 34)) : 0;
      const hx = Math.round(kx) - ox, hy = Math.round(ky) - oy;
      SP.draw(ctx, ksink ? 'ripple18' : 'shadow18', time * 5, hx, hy + (ksink ? 1 : 0));
      const hero = this.item('keeper', ky, k);
      hero.x = hx; hero.d = hy; hero.b = ksink;
      for (const h of run.hostile) if (h.kind === 'spike' && h.up) { const o = this.item('spike', h.y, h); o.x = Math.round(h.x - ox); o.d = Math.round(h.y - oy); }
      for (const s of run.shots) if (s.kind === 'ship' && !(s.delay > 0)) { at(s); const o = this.item('ship', ay + 6, s); o.x = Math.round(ax - ox); o.d = Math.round(ay - oy); }
      if (this.fallen) { const o = this.item('fallen', this.fallen.y, this.fallen); o.x = Math.round(this.fallen.x - ox); o.d = Math.round(this.fallen.y - oy); }

      const list = this.items, n = this.used;
      for (let i = n; i < list.length; i++) list[i].y = Infinity;
      list.sort(byY);
      this.weaponsLow(ctx, run, alpha, hx, hy, ox, oy, time, L);
      for (let i = 0; i < n; i++) this.body(ctx, list[i], time);
      fx.drawBits(ctx, ox, oy, W, H, false);
      this.weaponsMid(ctx, run, alpha, hx, hy, ox, oy, time, L);

      // ------------------------------------------------ light
      const flick = ((time * 11) | 0) % 4, reach = clamp(Math.min(W, H * 1.5) * 0.36, 130, 190);
      if (lamp > 0) { L.add(hx + k.face * 8, hy - 18, (reach + (flick === 1 ? 4 : flick === 3 ? -3 : 0)) * lamp, 'lamp', 0.95); L.add(hx + k.face * 8, hy - 20, 56 * lamp, 'white', 0.35); }
      fx.light(L, ox, oy);
      for (const h of run.hostile) if (h.kind === 'hymn') L.add(h.x - ox, h.y - 8 - oy, 26, 'rose', 0.5);
      if (run.boss && !run.boss.hidden) L.add(run.boss.sx, run.boss.sy - 90, 170, 'lamp', run.boss.state === 'vigil' ? 0.9 : 0.5);
      L.lay(ctx);

      if (morning > 0) this.daybreak(ctx, W, H, morning, time);

      // ------------------------------------------------ what shines by itself
      for (const g of run.drops) if (g.kind === 'glass' && g.sx !== undefined && seen(g.x, g.y, 16)) SP.glow(ctx, 'glass' + g.tier, (g.age * 7 + g.t * 6) % 9 < 6 ? g.age * 7 + g.t * 6 : 0, g.sx, g.sy);
      for (let i = 0; i < n; i++) this.shine(ctx, list[i], time);
      this.weaponsHigh(ctx, run, alpha, hx, hy, ox, oy, time);
      this.hostile(ctx, run, ox, oy, W, H, time);
      fx.drawBits(ctx, ox, oy, W, H, true);
      fx.drawHigh(ctx, ox, oy);
      this.barsFor(ctx, run, hx, hy);
      fx.drawNumbers(ctx, ox, oy);

      if (morning < 1) { ctx.globalAlpha = 0.6 * (1 - morning); ctx.drawImage(this.corners, 0, 0); ctx.globalAlpha = 1; }
      const low = run.state === 'play' && k.hp < k.maxHp * 0.3 ? 0.22 + Math.sin(time * 6) * 0.09 : 0, red = Math.max(low, this.sting * 0.8);
      if (red > 0) { ctx.globalAlpha = Math.min(0.36, red); ctx.drawImage(this.hurt, 0, 0); ctx.globalAlpha = 1; }
      this.beyond(ctx, run, ox, oy, time);
      if (fx.white > 0) { ctx.globalAlpha = Math.min(1, fx.white); ctx.fillStyle = '#fff8e2'; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = 1; }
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

    // Where something is about to happen, always in coral.
    warnings(ctx, run, ox, oy, time) {
      ctx.fillStyle = '#e8705c';
      for (const e of run.foes) {
        if (e.state !== 'coil' || e.hp <= 0 || e.stun > 0) continue;
        const x = Math.round(e.x - ox), y = Math.round(e.y - oy);
        if (e.def.brain === 'stomp') {
          ctx.globalAlpha = 0.35 + 0.3 * clamp(e.t, 0, 1);
          for (let i = 0; i < 40; i++) { const a = (i / 40) * TAU + time * 0.4; ctx.fillRect(Math.round(x + Math.cos(a) * 112), Math.round(y + Math.sin(a) * 112), 3, 2); }
        } else {
          ctx.globalAlpha = 0.75;
          const len = e.def.elite ? 170 : 120, slide = (time * 60) % 9;
          for (let r = 18 + slide; r < len; r += 9) ctx.fillRect(Math.round(x + e.ax * r) - 1, Math.round(y + e.ay * r) - 1, 3, 2);
        }
      }
      ctx.globalAlpha = 1;
    }

    // One body, in painter's order.
    body(ctx, o, time) {
      const a = o.a;
      switch (o.kind) {
        case 'prop': {
          const s = SP.get(o.a), x = o.x - this.ox, y = o.y - this.oy;
          if (o.b >= s.ay) return;
          SP.draw(ctx, o.a, o.d || 0, x, y, o.c, o.b);
          return;
        }
        case 'find': SP.draw(ctx, a.kind, a.age * 8, o.x, o.d); return;
        case 'foe': {
          look(a);
          let x = a.sx, y = a.sy;
          if (a.def.floats) y -= a.def.floats + Math.round(Math.sin(a.anim * 4.2 + a.wander) * 2);
          if (a.def.brain === 'stomp' && a.state === 'coil') y -= Math.round(Math.sin(clamp(a.t / 0.95, 0, 1) * Math.PI) * 9);
          if (a.state === 'coil' && !a.def.boss) x += ((time * 30) | 0) & 1;
          const flip = a.face < 0;
          a.dx = x; a.dy = y;
          SP.draw(ctx, pic, frame, x, y, flip, a.sink);
          if (a.burnT > 0) SP.draw(ctx, 'flame', time * 12 + a.id, x + ((a.id % 7) - 3), y - Math.round(a.def.eyes * 0.35));
          if (a.stun > 0 && !a.def.boss) { ctx.fillStyle = '#ffe58a'; for (let i = 0; i < 3; i++) { const g = time * 6 + i * 2.1; ctx.fillRect(Math.round(x + Math.cos(g) * 8), Math.round(y - a.def.eyes - 9 + Math.sin(g) * 3), 2, 1); } }
          return;
        }
        case 'keeper': {
          const sink = o.b, run = a.moving && a.dash <= 0;
          const name = a.dash > 0 ? 'hero.dash' : run ? 'hero.run' : 'hero.idle', f = run ? a.anim * 13 : time * 5;
          if (a.flash > 0.12) { SP.flash(ctx, name, f, o.x, o.d, a.face < 0, sink); return; }
          // Untouchable for a moment: she flickers, but never quite vanishes.
          if (a.safe > 0 && a.dash <= 0 && ((time * 20) | 0) & 1 && a.hp > 0) ctx.globalAlpha = 0.5;
          SP.draw(ctx, name, f, o.x, o.d, a.face < 0, sink);
          ctx.globalAlpha = 1;
          return;
        }
        case 'boss': this.belfry(ctx, a, time, 0); return;
        case 'fallen': {
          // It goes down through a pit of its own, and the shore closes over it.
          const sink = Math.floor(smooth((a.t - 0.5) / 3) * 190), open = smooth(a.t / 0.6) * (1 - smooth((a.t - 2.7) / 1.1)), low = Math.min(12, sink), mid = o.x + (a.flip ? 19 : -19);
          if (open > 0.05) { ctx.fillStyle = '#060c12'; S.disc(ctx, mid, o.d - 2, 58 * open, 19 * open); }
          if (sink < 190) SP.boss(ctx, 'hurt.tuck', Math.min(2, a.t * 3), o.x + (a.t < 3 ? ((time * 34) | 0) & 1 : 0), o.d + low, a.flip, '', sink - low);
          if (open > 0.05) for (let i = 0; i <= 26; i++) {
            const q = (i / 26) * Math.PI, r = hash(i, 5, 9), w = 6 + ((r * 5) | 0), up = Math.round((5 + r * 6) * open + (((time * 14 + i * 5) | 0) % 3 ? 0 : 1)), x = Math.round(mid + Math.cos(q) * 56 * open) - (w >> 1), y = Math.round(o.d - 1 + Math.sin(q) * 18 * open);
            ctx.fillStyle = a.tones[0]; ctx.fillRect(x - 1, y - up + 2, w + 2, up);
            ctx.fillStyle = a.tones[1]; ctx.fillRect(x, y - up, w, up - 1);
            ctx.fillStyle = a.tones[2]; ctx.fillRect(x + 1, y - up, w - 3, 1);
          }
          return;
        }
        case 'spike': SP.draw(ctx, 'spike', Math.min(6, ((a.t - a.wait) / 0.5) * 7), o.x, o.d); return;
        case 'ship': {
          const bob = Math.round(Math.sin(a.t * 9) * 1.5);
          SP.draw(ctx, 'shadow60', 0, o.x, o.d + 4);
          SP.draw(ctx, 'prop.boat', 0, o.x, o.d + 4 + bob, a.vx < 0);
          for (let i = 0; i < 5; i++) SP.draw(ctx, 'flame', time * 12 + i * 3, o.x - 20 + i * 10, o.d - 8 + bob + (i & 1) * 3);
        }
      }
    }

    // The same bodies again, but only what gives off light.
    shine(ctx, o, time) {
      const a = o.a;
      switch (o.kind) {
        case 'prop': if (o.a === 'prop.candles' && o.b < 14) SP.glow(ctx, o.a, o.d, o.x - this.ox, o.y - this.oy, o.c, o.b); return;
        case 'find': SP.glow(ctx, a.kind, a.age * 8, o.x, o.d); return;
        case 'foe':
          look(a);
          SP.glow(ctx, pic, frame, a.dx, a.dy, a.face < 0, a.sink);
          if (a.flash > 0.03) { ctx.globalAlpha = a.def.r > 12 ? 0.42 : 0.8; SP.flash(ctx, pic, frame, a.dx, a.dy, a.face < 0, a.sink); ctx.globalAlpha = 1; }
          if (a.burnT > 0) SP.glow(ctx, 'flame', time * 12 + a.id, a.dx + ((a.id % 7) - 3), a.dy - Math.round(a.def.eyes * 0.35));
          return;
        case 'keeper': {
          const run = a.moving && a.dash <= 0;
          if (a.hp > 0) SP.glow(ctx, a.dash > 0 ? 'hero.dash' : run ? 'hero.run' : 'hero.idle', run ? a.anim * 13 : time * 5, o.x, o.d, a.face < 0, o.b);
          return;
        }
        case 'boss': this.belfry(ctx, a, time, 1); return;
        case 'ship': for (let i = 0; i < 5; i++) SP.glow(ctx, 'flame', time * 12 + i * 3, o.x - 20 + i * 10, o.d - 8 + Math.round(Math.sin(a.t * 9) * 1.5) + (i & 1) * 3);
      }
    }

    belfry(ctx, e, time, layer) {
      const p = e.phase || 0, up = 0.86 / (1 + p * 0.12);
      let name = 'walk', f = e.anim * 8 * (1 + p * 0.2), sink = 0, x = e.sx, y = e.sy;
      if (e.state === 'slam') { name = 'slam'; const q = e.t - up; f = q < 0 ? Math.min(2, (e.t / up) * 3.4) : q < 0.05 ? 3 : q < 0.2 ? 4 : q < 0.38 ? 5 : 6; if (q < 0 && q > -0.3) x += ((time * 40) | 0) & 1; if (q >= 0.05 && q < 0.2) y += 2; }
      else if (e.state === 'toll' || e.state === 'call') { name = 'toll'; f = e.t * 11; }
      else if (e.state === 'reel') { name = 'toll'; f = e.t * 18; x += ((time * 40) | 0) % 3 - 1; }
      else if (e.state === 'dive') {
        name = 'tuck';
        if (e.done < 2) { f = Math.min(2, e.t * 8); sink = Math.floor(smooth((e.t - 0.3) / 0.4) * 188); } else { const q = e.t - e.up; f = q < 0.5 ? 2 : q < 0.65 ? 1 : 0; sink = Math.floor((1 - outCubic(q / 0.22)) * 188); }
      } else if (e.state === 'vigil') { if (e.t < 0.6) { name = 'tuck'; f = Math.min(2, e.t * 5); } else if (e.t > 7.2) { name = 'tuck'; f = 2 - Math.min(2, (e.t - 7.2) * 5); } else { name = 'vigil'; f = e.t * 7; } }
      if (p >= 2) name = 'hurt.' + name;
      const flip = e.face < 0;
      SP.boss(ctx, name, f, x, y, flip, layer ? 'glow' : '', sink);
      if (e.flash > 0.04 && layer === 1) { ctx.globalAlpha = 0.2; SP.boss(ctx, name, f, x, y, flip, 'flash', sink); ctx.globalAlpha = 1; }
      e.top = y - 150 + sink;
    }

    // ------------------------------------------------ weapons

    weaponsLow(ctx, run, alpha, hx, hy, ox, oy, time, L) {
      for (const w of run.weapons) {
        if (w.id === 'storm' && w.cloud) { const c = w.cloud, x = lerp(c.px, c.x, alpha) - ox, y = lerp(c.py, c.y, alpha) - oy; ctx.globalAlpha = 0.34; ctx.fillStyle = '#0a0813'; S.disc(ctx, x, y, c.r, c.r * 0.6); ctx.globalAlpha = 1; }
        if (w.id === 'gull' && w.birds) for (const b of w.birds) { ctx.globalAlpha = 0.7; SP.draw(ctx, w.form === 1 ? 'shadow40' : 'shadow12', 0, Math.round(lerp(b.px, b.x, alpha) - ox), Math.round(lerp(b.py, b.y, alpha) - oy) + (w.form === 1 ? 26 : 16)); ctx.globalAlpha = 1; }
        if (w.id === 'lamp' && run.state !== 'dying' && run.state !== 'dead') {
          const c = w.form === 2 ? 'brine' : w.form === 1 ? 'white' : 'lamp', a0 = w.pa === undefined ? w.angle : w.pa + turn(w.pa, w.angle) * alpha;
          for (let i = 0; i < w.s.count; i++) {
            const a = a0 + (i * TAU) / w.s.count, half = w.s.arc / 2;
            S.poly(L.shape(c, 0.4), S.wedge(hx, hy - 6, a, half * 1.25, w.reach * 1.04, 6), 0, this.stage.H);
            S.poly(L.shape(c, 0.4), S.wedge(hx, hy - 6, a, half * 0.7, w.reach * 0.92, 6), 0, this.stage.H);
          }
        }
      }
      for (const z of run.zones) if (z.kind === 'fire') L.add(z.x - ox, z.y - 4 - oy, z.r * 3, 'fire', 0.32 * Math.min(1, (z.life - z.t) * 3));
    }

    weaponsMid(ctx, run, alpha, hx, hy, ox, oy, time, L) {
      const rope = (x, y, colour) => { ctx.fillStyle = colour; const dx = x - hx, dy = y - (hy - 10), n = Math.max(1, Math.round(Math.hypot(dx, dy) / 4)); for (let i = 1; i < n; i++) { const t = i / n; ctx.fillRect(Math.round(hx + dx * t), Math.round(hy - 10 + dy * t + Math.sin(t * Math.PI) * 5), 2, 1); } };
      for (const s of run.shots) {
        const x = Math.round(lerp(s.px, s.x, alpha) - ox), y = Math.round(lerp(s.py, s.y, alpha) - oy);
        if (s.kind === 'harpoon') {
          rope(x, y, s.w.form === 2 ? '#7350b0' : '#a08d72');
          SP.draw(ctx, 'shot.harpoon', Math.round((mod(s.a, TAU) / TAU) * 32), x, y);
          if (s.w.form === 2) L.add(x, y, 40, 'violet', 0.6);
        } else if (s.kind === 'keg') {
          SP.draw(ctx, 'shadow18', 0, x, y + 4);
          SP.draw(ctx, 'shot.keg', s.t * 26, x, Math.round(y - s.z));
          L.add(x, y - s.z, 34, 'fire', 0.7);
        } else if (s.kind === 'lance') L.add(x, y, 64, 'white', 0.8);
        else if (s.kind === 'ship') L.add(x, y - 10, 110, 'fire', 0.95);
        else if (s.kind === 'wisp' || s.kind === 'hatchling') L.add(x, y, 28, s.kind === 'wisp' ? 'brine' : 'violet', 0.5);
      }
      for (const w of run.weapons) {
        if (w.id === 'anchor' && w.swing > 0) {
          const a0 = w.pa === undefined ? w.angle : w.pa + turn(w.pa, w.angle) * alpha, dir = w.form === 1 ? 1 : w.dir;
          for (let i = 0; i < w.arms; i++) {
            const a = a0 + (i * TAU) / w.arms, x = Math.round(hx + Math.cos(a) * w.reach), y = Math.round(hy - 6 + Math.sin(a) * w.reach);
            ctx.fillStyle = w.form === 1 ? '#f0a63c' : w.form === 2 ? '#7350b0' : '#6c818a';
            const n = Math.floor(w.reach / 6);
            for (let j = 1; j < n; j++) { const t = j / n; ctx.fillRect(Math.round(hx + (x - hx) * t) - 1, Math.round(hy - 8 + (y - hy + 8) * t) - 1, j & 1 ? 3 : 2, j & 1 ? 2 : 3); }
            SP.draw(ctx, 'shot.anchor', Math.round((mod(a, TAU) / TAU) * 32), x, y);
            L.add(x, y, w.form === 1 ? 80 : 40, w.form === 2 ? 'violet' : w.form === 1 ? 'fire' : 'white', w.form ? 0.9 : 0.35);
          }
          w.drawA = a0; w.drawDir = dir;
        }
        if (w.id === 'jelly' && w.pos) for (let i = 0; i < w.pos.length; i++) { const b = w.pos[i]; if (b) L.add(lerp(b.px, b.x, alpha) - ox, lerp(b.py, b.y, alpha) - oy, 34, ['brine', 'lamp', 'violet'][w.form], 0.55); }
        if (w.id === 'gull' && w.form === 1 && w.birds && w.birds[0]) L.add(w.birds[0].x - ox, w.birds[0].y - oy, 120, 'white', 0.7);
        if (w.id === 'undertow' && w.form === 1) L.add(hx, hy, w.s.area * run.mods.area * 1.5, 'lamp', 0.5);
      }
      if (run.boss && run.boss.state === 'vigil' && run.boss.beams) this.beams(L, run.boss, ox, oy, true);
    }

    weaponsHigh(ctx, run, alpha, hx, hy, ox, oy, time) {
      const H = this.stage.H;
      for (const z of run.zones) {
        if (z.kind === 'fire') {
          const n = z.w.id === 'keg' ? 3 : 2, x = Math.round(z.x - ox), y = Math.round(z.y - oy), s = z.life - z.t < 0.3 ? 9 : 0;
          for (let i = 0; i < n; i++) SP.glow(ctx, 'flame', time * 12 + i * 3 + z.x, x + Math.round((i - (n - 1) / 2) * 8), y + ((i * 5) % 7) - 1, i & 1, s);
        } else if (z.kind === 'pool' && z.w.form === 1) {
          const c = swirl(z.r, 1)[mod(Math.floor(time * 11), 8)];
          ctx.globalCompositeOperation = 'lighter';
          ctx.globalAlpha = 0.6;
          ctx.drawImage(c, hx - (c.width >> 1), hy - (c.height >> 1));
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = 'source-over';
        }
      }
      for (const w of run.weapons) {
        if (w.id === 'lamp' && run.state !== 'dying' && run.state !== 'dead') {
          const a0 = w.pa === undefined ? w.angle : w.pa + turn(w.pa, w.angle) * alpha, half = w.s.arc / 2;
          const c = w.form === 2 ? ['#1c7a6c', '#3cb592', '#83e6b8'] : w.form === 1 ? ['#a5641f', '#e6a934', '#fff4bf'] : ['#7a431a', '#bd7f25', '#ffe58a'];
          ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < w.s.count; i++) {
            const a = a0 + (i * TAU) / w.s.count;
            ctx.globalAlpha = 0.3; ctx.fillStyle = c[0]; S.poly(ctx, S.wedge(hx, hy - 6, a, half, w.reach, 8), 0, H);
            ctx.globalAlpha = 0.3; ctx.fillStyle = c[1]; S.poly(ctx, S.wedge(hx, hy - 6, a, half * 0.62, w.reach * 0.9, 8), 0, H);
            ctx.globalAlpha = 0.34; ctx.fillStyle = c[2]; S.poly(ctx, S.wedge(hx, hy - 6, a, half * 0.24, w.reach * 0.76, 8), 0, H);
          }
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = 'source-over';
        } else if (w.id === 'anchor' && w.swing > 0) {
          // The path it has just cut through the air
          const c = w.form === 1 ? ['#c4502a', '#fbd36c'] : w.form === 2 ? ['#4a3079', '#a585e0'] : ['#41525c', '#dce8df'];
          ctx.globalCompositeOperation = 'lighter';
          for (let i = 0; i < w.arms; i++) for (const [wide, back, col, al] of [[w.size * 0.9, 1.25, c[0], 0.5], [w.size * 0.42, 0.85, c[1], 0.42]]) {
            const a = w.drawA + (i * TAU) / w.arms, p = [], m = 9;
            for (let j = 0; j <= m; j++) { const t = j / m, g = a - w.drawDir * back * t, r = w.reach + wide * (1 - t) * 0.9; p.push(hx + Math.cos(g) * r, hy - 6 + Math.sin(g) * r); }
            for (let j = m; j >= 0; j--) { const t = j / m, g = a - w.drawDir * back * t, r = w.reach - wide * (1 - t) * 0.9; p.push(hx + Math.cos(g) * r, hy - 6 + Math.sin(g) * r); }
            ctx.globalAlpha = al; ctx.fillStyle = col; S.poly(ctx, p, 0, H);
          }
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = 'source-over';
          if (w.form === 1) for (let i = 0; i < w.arms; i++) { const a = w.drawA + (i * TAU) / w.arms; ctx.globalAlpha = 0.5; SP.flash(ctx, 'shot.anchor', Math.round((mod(a, TAU) / TAU) * 32), Math.round(hx + Math.cos(a) * w.reach), Math.round(hy - 6 + Math.sin(a) * w.reach)); ctx.globalAlpha = 1; }
        } else if (w.id === 'jelly' && w.pos) {
          for (let i = 0; i < w.pos.length; i++) { const b = w.pos[i]; if (!b) continue; const x = Math.round(lerp(b.px, b.x, alpha) - ox), y = Math.round(lerp(b.py, b.y, alpha) - oy); SP.draw(ctx, 'shot.jelly' + w.form, time * 8 + i * 2, x, y); }
        } else if (w.id === 'gull' && w.birds) {
          const name = w.form === 1 ? 'shot.albatross' : w.form === 2 ? 'shot.crow' : 'shot.gull';
          for (const b of w.birds) { const d = mod(Math.round((Math.atan2(b.vy, b.vx) / TAU) * 16), 16); SP.draw(ctx, name, d * 4 + mod(Math.floor(time * (w.form === 1 ? 6 : 12) + b.x * 0.02), 4), Math.round(lerp(b.px, b.x, alpha) - ox), Math.round(lerp(b.py, b.y, alpha) - oy)); }
        } else if (w.id === 'storm' && w.cloud) {
          const c = w.cloud;
          SP.draw(ctx, 'cloud', time * 3, Math.round(lerp(c.px, c.x, alpha) - ox), Math.round(lerp(c.py, c.y, alpha) - oy) - 66);
        }
      }
      for (const s of run.shots) {
        const x = Math.round(lerp(s.px, s.x, alpha) - ox), y = Math.round(lerp(s.py, s.y, alpha) - oy);
        if (s.kind === 'lance') {
          const c = Math.cos(s.a), q = Math.sin(s.a);
          ctx.fillStyle = '#f0a63c'; S.line(ctx, x - c * 46, y - q * 46, x, y, 5);
          ctx.fillStyle = '#ffe58a'; S.line(ctx, x - c * 40, y - q * 40, x + c * 6, y + q * 6, 3);
          ctx.fillStyle = '#ffffff'; S.line(ctx, x - c * 26, y - q * 26, x + c * 10, y + q * 10, 1);
        } else if (s.kind === 'dart') {
          const c = Math.cos(s.a), q = Math.sin(s.a);
          ctx.fillStyle = '#ffe58a'; S.line(ctx, x - c * 12, y - q * 12, x, y, 3);
          ctx.fillStyle = '#ffffff'; S.line(ctx, x - c * 7, y - q * 7, x + c * 3, y + q * 3, 1);
        } else if (s.kind === 'wisp') {
          const c = Math.hypot(s.vx, s.vy) || 1;
          ctx.fillStyle = '#1c7a6c'; S.line(ctx, x - (s.vx / c) * 11, y - (s.vy / c) * 11, x, y, 2);
          ctx.fillStyle = '#83e6b8'; ctx.fillRect(x - 2, y - 2, 4, 4);
          ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, y - 1, 2, 2);
        } else if (s.kind === 'hatchling') SP.draw(ctx, 'shot.jelly2', s.t * 9, x, y);
        else if (s.kind === 'keg') { ctx.fillStyle = ((time * 30) | 0) & 1 ? '#ffffff' : '#fbdb74'; ctx.fillRect(x + 2, Math.round(y - s.z) - 10, 3, 3); }
        else if (s.kind === 'harpoon' && s.w.form === 2) SP.glow(ctx, 'shot.harpoon', Math.round((mod(s.a, TAU) / TAU) * 32), x, y);
      }
    }

    beams(target, e, ox, oy, asLight) {
      const x = e.x - ox, y = e.y - 10 - oy, len = GT.BOSS_BEAM.length, half = GT.BOSS_BEAM.half, warm = 1.1, H = this.stage.H;
      const live = e.t > warm && e.t < 7.2, colours = ['#f7da7e', '#f79c79', '#83e6b8', '#a585e0'], lit = ['lamp', 'rose', 'brine', 'violet'];
      const bar = (a, w) => { const c = Math.cos(a), s = Math.sin(a); return [x + c * 30 - s * w * 0.6, y + s * 30 + c * w * 0.6, x + c * len - s * w, y + s * len + c * w, x + c * len + s * w, y + s * len - c * w, x + c * 30 + s * w * 0.6, y + s * 30 - c * w * 0.6]; };
      for (let i = 0; i < e.beams; i++) {
        const a = e.beamA + (i * TAU) / e.beams;
        if (asLight) { S.poly(target.shape(lit[i % 4], live ? 0.9 : 0.3), bar(a, half + 5), 0, H); continue; }
        if (!live) { target.globalAlpha = 0.8; target.fillStyle = '#e8705c'; S.line(target, x + Math.cos(a) * 34, y + Math.sin(a) * 34, x + Math.cos(a) * len, y + Math.sin(a) * len, 1); continue; }
        target.globalAlpha = 0.55; target.fillStyle = colours[i % 4]; S.poly(target, bar(a, half), 0, H);
        target.globalAlpha = 0.9; target.fillStyle = '#fffbe6'; S.poly(target, bar(a, half * 0.4), 0, H);
      }
      if (!asLight) target.globalAlpha = 1;
    }

    // Things thrown at the keeper. Always drawn last, so they are never lost in the glare.
    hostile(ctx, run, ox, oy, W, H, time) {
      if (run.boss && run.boss.state === 'vigil' && run.boss.beams) this.beams(ctx, run.boss, ox, oy, false);
      for (const h of run.hostile) {
        const x = Math.round(h.x - ox), y = Math.round(h.y - oy);
        if (h.kind === 'hymn') SP.draw(ctx, 'shot.hymn', h.t * 11, x, y - 8);
        else if (h.kind === 'ring') {
          const spans = [];
          if (h.gaps) { const g = h.gaps.map((a) => mod(a, TAU)).sort((a, b) => a - b); g.forEach((a, i) => spans.push([a + h.gapW, (i + 1 < g.length ? g[i + 1] : g[0] + TAU) - h.gapW])); } else spans.push([0, TAU]);
          const fade = h.r > h.max * 0.86 ? 0.55 : 1;
          ctx.globalAlpha = fade;
          for (const [a, b] of spans) {
            ctx.fillStyle = h.gaps ? '#c4502a' : '#6e3a1f'; S.arc(ctx, x, y, h.r - 3, 4, a, b, W, H);
            ctx.fillStyle = h.gaps ? '#fbd36c' : '#c9a468'; S.arc(ctx, x, y, h.r, 4, a, b, W, H);
          }
          ctx.globalAlpha = 1;
        }
      }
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
  const byY = (a, b) => a.y - b.y;

  GT.View = View;
  GT.skyAt = skyAt;
})(window.GT = window.GT || {});
