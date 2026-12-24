// Old Belfry: how it stands, walks, strikes, goes under, and falls.
(function (GT) {
  'use strict';

  const { TAU, smooth, outCubic } = GT.util;
  const { G, Z, wild } = GT;
  const { grain, pack, BAYER } = GT.paint;
  const SP = GT.sprites;
  const PANE = [pack('#e6a934'), pack('#7a4a24')];
  const cos = Math.cos, sin = Math.sin;
  const WARM = 1.1, SHUT = 7.2; // when the beams come on, and when they go out: as in sim/boss.js

  // Which picture, which frame, how far it is sunk, and any shiver.
  function stance(e, time) {
    const p = e.phase || 0, up = 0.86 / (1 + p * 0.12), o = { name: 'walk', f: e.anim * 8 * (1 + p * 0.2), sink: 0, dx: 0, dy: 0 };
    if (e.state === 'slam') { o.name = 'slam'; const q = e.t - up; o.f = q < 0 ? Math.min(2, (e.t / up) * 3.4) : q < 0.05 ? 3 : q < 0.2 ? 4 : q < 0.38 ? 5 : 6; if (q < 0 && q > -0.3) o.dx = ((time * 40) | 0) & 1; if (q >= 0.05 && q < 0.2) o.dy = 2; }
    else if (e.state === 'toll' || e.state === 'call') { o.name = 'toll'; o.f = e.t * 11; }
    else if (e.state === 'reel') { o.name = 'toll'; o.f = e.t * 18; o.dx = ((time * 40) | 0) % 3 - 1; }
    else if (e.state === 'dive') {
      o.name = 'tuck';
      if (e.done < 2) { o.f = Math.min(2, e.t * 8); o.sink = Math.floor(smooth((e.t - 0.3) / 0.4) * 188); if (e.t > 0.25) o.dx = ((time * 40) | 0) & 1; } else { const q = e.t - e.up; o.f = q < 0.5 ? 2 : q < 0.65 ? 1 : 0; o.sink = Math.floor((1 - outCubic(q / 0.22)) * 188); }
    } else if (e.state === 'vigil') { if (e.t < 0.6) { o.name = 'tuck'; o.f = Math.min(2, e.t * 5); } else if (e.t > SHUT) { o.name = 'tuck'; o.f = 2 - Math.min(2, (e.t - SHUT) * 5); } else { o.name = 'vigil'; o.f = e.t * 7; } }
    if (p >= 2) o.name = 'hurt.' + o.name;
    return o;
  }

  function draw(ctx, e, time, lit) {
    const o = stance(e, time), x = e.sx + o.dx, y = e.sy + o.dy, flip = e.face < 0;
    if (e.state === 'dive' && e.done === 1) return;
    SP.boss(ctx, o.name, o.f, x, y, flip, lit, o.sink);
    if (lit && e.flash > 0.03) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = e.flash > 0.066 ? 0.4 : 0.18; SP.boss(ctx, o.name, o.f, x, y, flip, false, o.sink); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    e.top = y - 150 + o.sink;
  }

  // ------------------------------------------------------------- the beams of the vigil

  // Light through old glass: chevrons of every colour in the great window running outwards along each beam,
  // with nothing between them where the lead was. Added to the picture, all but the coral edge that says keep out.
  const PANES = [['#3a2a08', '#8a6416', '#e0ac3c'], ['#40160f', '#983a26', '#ee7f5c'], ['#083026', '#1d7a5e', '#5fd8a6'], ['#23123f', '#5a3a96', '#a883ea']].map((l) => l.map((h) => pack(h)));
  const CORE = ['#2c281c', '#5c573f', '#a89f78'].map((h) => pack(h)), EDGE = pack('#e8705c'), EDGE_LIT = pack('#ffc09a');

  function beams(sheet, rays, e, ox, oy, time) {
    if (e.state !== 'vigil' || !e.beams || e.t >= SHUT) return;
    const { W, H } = sheet, bx = e.x - ox, by = e.y - 10 - oy, { length, half } = GT.BOSS_BEAM, live = e.t > WARM, open = live ? Math.min(1, (e.t - WARM) * 6) * Math.min(1, (SHUT - e.t) * 5) : 0;
    const hot = live ? Math.max(0, 1 - (e.t - WARM) * 4) : 0; // it comes on with a glare
    for (let i = 0; i < e.beams; i++) {
      const a = e.beamA + (i * TAU) / e.beams, c = cos(a), s = sin(a), w = half * open;
      // Every pixel of the strip, stepping along whichever way it runs furthest
      const flat = Math.abs(c) > Math.abs(s), n = Math.ceil(length * (flat ? Math.abs(c) : Math.abs(s))), reach = Math.ceil((w + 3.5) / Math.max(Math.abs(c), Math.abs(s))) + 1;
      for (let k = 12; k < n; k++) {
        const u = k / n, mx = bx + c * length * u, my = by + s * length * u;
        if (!live) { // only a line of coral dashes, while the windows warm
          const run = (k + time * 90) % 12;
          if (run < 7) sheet.dot(Math.round(mx), Math.round(my), run > 5 ? EDGE_LIT : EDGE);
          continue;
        }
        for (let j = -reach; j <= reach; j++) {
          const px = Math.round(flat ? mx : mx + j), py = Math.round(flat ? my + j : my);
          if (px < 0 || py < 0 || px >= W || py >= H) continue;
          const dx = px - bx, dy = py - by, along = dx * c + dy * s, across = dy * c - dx * s, d = Math.abs(across), b = BAYER[(((py + oy) & 3) << 2) | ((px + ox) & 3)] / 16;
          if (d > w + 3 || along > length || along < 14 + b * 12 || along > length * (0.8 + b * 0.2)) continue;
          if (d > w) { if (d < w + 1) sheet.dot(px, py, ((along + 400 - time * 150) % 34) < 6 ? EDGE_LIT : EDGE); else if (b < 0.5) rays.lit(px, py, PANES[1][0]); continue; }
          const t = along + d * 1.5 - time * 46 + 4000, row = Math.floor(t / 13), glass = PANES[(row + i) & 3], dust = grain[((across * 2 + row * 9) & 127) << 7 | ((along - time * 70) & 127)] / 255;
          if (d < w * 0.26) rays.lit(px, py, CORE[dust + b * 0.5 + hot > 0.86 ? 2 : 1]);
          if (t % 13 > 1.3) rays.lit(px, py, glass[dust + b * 0.4 + hot * 1.4 - (d / w) * 0.3 > 0.42 ? 2 : 1]);
        }
      }
    }
  }
  function beamLight(L, e, ox, oy) {
    if (e.state !== 'vigil' || !e.beams || e.t >= SHUT) return;
    const x = e.x - ox, y = e.y - 10 - oy, { length, half } = GT.BOSS_BEAM, live = e.t > WARM, lit = ['lamp', 'rose', 'brine', 'violet'];
    for (let i = 0; i < e.beams; i++) {
      const a = e.beamA + (i * TAU) / e.beams, c = cos(a), s = sin(a);
      for (const [w, k] of live ? [[half + 13, 0.36], [half + 5, 0.6]] : [[half, 0.3]]) L.fill([x + c * 30 - s * w * 0.6, y + s * 30 + c * w * 0.6, x + c * length - s * w, y + s * length + c * w, x + c * length + s * w, y + s * length - c * w, x + c * 30 + s * w * 0.6, y + s * 30 - c * w * 0.6], lit[i % 4], k);
    }
  }

  // ------------------------------------------------------------- sixty times a second

  function tick(v, run) {
    const e = run.boss, { fx } = v, now = v.ticks;
    if (v.fallen) falling(v);
    if (!e) return;
    const p = e.phase || 0, wet = fx.wet(e.x, e.y);
    if (e.state === 'dive' && e.done === 1) { // under the sand, and on its way
      const past = v.past.get(e) || { x: e.x, y: e.y }, d = Math.hypot(e.x - past.x, e.y - past.y);
      for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, x = e.x + cos(a) * 34, y = e.y + sin(a) * 17; fx.haze.disc(x, y, 5 + Math.random() * 4, 150, wet ? Z.spray : Z.dust, 3, 1.3, 0.6); }
      if (now % 2 === 0) fx.bit(wet ? 'sea' : 'sand', e.x + wild(32), e.y + wild(14), 6, wild(50), wild(30), 60 + Math.random() * 80, 0.5, { size: 2 });
      if (wet) fx.traces.dip(e.x, e.y, 22, 260); else if (d > 1 || now % 10 === 0) fx.traces.gouge(e.x + wild(26), e.y + wild(10), e.x + wild(30), e.y + wild(12), 2, 22);
      if (now % 14 === 0) fx.shake(0.14);
      v.past.set(e, { x: e.x, y: e.y });
      return;
    }
    v.past.delete(e);
    if (e.state === 'walk' || e.state === 'reel') { // eight feet and a church on top of them
      const beat = Math.floor(e.anim * 8 * (1 + p * 0.2) / 2);
      if (beat !== v.beat) {
        v.beat = beat;
        for (const side of [-1, 1]) { const x = e.x + side * (44 + Math.random() * 14), y = e.y + wild(5); if (fx.wet(x, y)) { fx.traces.dip(x, y, 9, 380); fx.haze.disc(x, y, 7, 170, Z.spray, 3.4, 1.3, 0.5); } else { fx.traces.stain(x, y, 6, 3, 'gouge', 24); fx.haze.disc(x, y, 9, 150, Z.dust, 4, 1.3, 0.5); } }
        fx.shake(0.07);
      }
    }
    if (e.state === 'dive' && e.done === 0 && e.t > 0.2 || e.state === 'dive' && e.done === 2 && e.t - e.up < 0.3) for (let i = 0; i < 4; i++) { fx.haze.disc(e.x + wild(60), e.y + wild(16), 7 + Math.random() * 5, 180, wet ? Z.spray : Z.dust, 5, 1.3, 0.5); fx.bit(wet ? 'sea' : 'sand', e.x + wild(60), e.y + wild(14), 4, wild(60), wild(40), 90 + Math.random() * 90, 0.6, { size: 2 }); }
    // It has been set alight inside, and more so as the night wears on
    if (p > 0 && e.state !== 'dive') {
      if (now % (p > 1 ? 3 : 7) === 0) fx.haze.disc(e.x + wild(16), e.y - 128, 5 + Math.random() * 6, 150, Z.smoke, 6, 1.3, 0.4);
      if (p > 1) { fx.glow.disc(e.x + wild(17), e.y - 116 - Math.random() * 10, 2 + Math.random() * 3, 190, G.flame, 4, 1.4); if (now % 5 === 0) fx.bit('fire', e.x + wild(20), e.y, 124, wild(20), 0, 30, 1, { glow: true, g: -20, home: 1 + Math.random() * 5 }); }
    }
    if (e.state === 'slam' && e.t < 0.6) { const x = e.x + e.face * 54; if (now % 2 === 0) fx.bit('sand', x + wild(20), e.y + 6, 60 + Math.random() * 40, 0, 0, -20, 0.5, { g: 300 }); }
    if (e.state === 'vigil' && e.t > WARM * 0.5 && e.t < SHUT) { const a = Math.random() * TAU; fx.bit('spark', e.x + cos(a) * 40, e.y + sin(a) * 18, 20 + Math.random() * 80, 0, 0, 24, 0.8, { glow: true, g: -10, home: 1 + Math.random() * 5 }); }
    if ((e.state === 'toll' || e.state === 'call') && e.t > 0.2 && now % 4 === 0) fx.traces.dip(e.x + wild(50), e.y + wild(20), 5, 160);
  }

  // Its fall. First it stands, shaking, while the light inside breaks out through one crack after another...
  const FALL = 1.7, SETTLED = FALL + 3;
  function falling(v) {
    const f = v.fallen, { fx } = v, now = v.ticks, t = f.t, side = f.flip ? 1 : -1, x = f.x + side * 6, y = f.y;
    if (t < FALL) {
      if (now % Math.max(3, 11 - ((t * 5) | 0)) === 0) { fx.sun(x + wild(18), y - 30 - Math.random() * 84, 2 + (Math.random() * 2 | 0), 80 + t * 90, G.ray, 0.6, { heat: 180 + t * 34, spin: wild(0.06) }); fx.shake(0.24 + t * 0.2); }
      if (now % 5 === 0) { fx.scatter(Math.random() < 0.5 ? ['block'] : ['slate', 'plank'], x + wild(20), y, 60 + Math.random() * 60, 90); fx.haze.disc(x + wild(34), y - 20 - Math.random() * 70, 9, 170, Z.dust, 8, 1.3, 0.5); }
      if (now % 2 === 0) fx.bit('belfry', x + wild(26), y + wild(8), 60 + Math.random() * 70, wild(20), wild(10), 0, 0.7, { size: 2 });
      if (now % 8 === 0) fx.traces.dip(x + wild(44), y + wild(16), 7, 300);
      return;
    }
    // ...and what it kept goes up out of the wreck.
    if (t < FALL + 2.8) {
      if (now % 2 === 0) fx.bit('soul', x + wild(60), y + wild(18), Math.random() * 70, 0, 0, 30 + Math.random() * 60, 1.6 + Math.random(), { g: -12, drag: 0, size: 2, glow: true, home: 0.1 + Math.random() * 6, trail: G.brine });
      fx.bit('spark', x + wild(64), y + wild(18), Math.random() * 90, 0, 0, 40 + Math.random() * 60, 0.9, { glow: true, g: -10, drag: 0 });
      if (t < FALL + 1.2) fx.haze.disc(x + wild(66), y + wild(18), 7 + Math.random() * 6, 170, fx.wet(x, y) ? Z.spray : Z.dust, 5, 1.3, 0.5);
      if (now % 9 === 0) fx.traces.dip(x + wild(40), y + wild(14), 10, 420);
    }
  }
  // The moment it goes.
  function burst(v, f) {
    const { fx } = v, x = f.x + (f.flip ? 6 : -6), y = f.y, wet = fx.wet(x, y);
    v.remains.add('motes', 'belfry', 0, f.x, f.y, f.flip, f.flip ? 0.4 : -0.4, -0.9, 6, 1);
    fx.flash(0.8); fx.shake(1); fx.stop(0.12);
    fx.lamp(x, y - 60, 420, 'white', 1, 1.6);
    fx.sun(x, y - 74, 19, 420, G.sun, 2, { heat: 238, spin: 0.12 });
    fx.front(x, y - 40, 400, G.sun, 1.1, { w: 14, heat: 236, squash: 0.9, rough: 0.6 }); fx.front(x, y - 40, 300, G.gold, 1.3, { w: 6, heat: 210, squash: 0.9, wait: 0.16 });
    fx.front(x, y, 220, wet ? Z.spray : Z.dust, 0.9, { w: 18, heat: 200, haze: true, squash: 0.66 });
    fx.burst('belfry', x, y, 70, 300, { z: 70 }); fx.burst('spark', x, y, 60, 330, { z: 80, glow: true, trail: G.gold });
    fx.scatter(['block', 'slate', 'plank', 'block', 'candle', 'skull', 'bone', 'slate', 'block', 'spar', 'plank', 'candle'], x, y, 60, 230);
    if (wet) { fx.splash(x, y, 2.4, 220); fx.traces.dip(x, y, 34, 700); } else fx.traces.cracks(x, y, 120, 31, Math.random());
  }

  // ------------------------------------------------------------- events

  const see = {
    // Old Belfry has chosen where to come up. The sand knows it first.
    mark(v, ev) {
      const { fx } = v, { x, y } = ev, wet = fx.wet(x, y);
      if (!wet) fx.traces.cracks(x, y, 50, 24, Math.random());
      fx.act(0.62, (k, f) => {
        const a = Math.random() * TAU, r = 48 * Math.sqrt(Math.random()), px = x + cos(a) * r, py = y + sin(a) * r * 0.8;
        f.bit(wet ? 'sea' : 'sand', px, py, 1, 0, 0, 60 + 130 * k, 0.4, { size: 2, g: 420 });
        if (Math.random() < 0.3 + k * 0.5) f.glow.stroke(px, py, px + wild(2), py - 6 - 22 * k * Math.random(), 1.6, 0.6, 130 + 70 * k, 40, G.coral);
        if (wet) f.traces.dip(px, py, 6, 200);
        f.shake(0.1 + 0.2 * k);
      });
    },

    // What it is about to do can be read off the tower before the claws move.
    boss(v, ev) {
      const e = v.run.boss, { fx } = v;
      if (!e) return;
      const side = e.face < 0 ? -1 : 1, { x, y } = ev;
      if (ev.a === 'slam') { fx.star(x + side * 66, y - 62, 4, 26, G.coral, 0.34, 0, { w: 2.2 }); fx.lamp(x + side * 66, y - 62, 80, 'rose', 0.9, 0.4); }
      else if (ev.a === 'toll' || ev.a === 'call') { fx.star(x - side * 24, y - 92, 6, 24, ev.a === 'toll' ? G.gold : G.deep, 0.4, 0, { w: 2 }); fx.lamp(x - side * 24, y - 92, 110, ev.a === 'toll' ? 'lamp' : 'violet', 0.9, 0.5); }
      else if (ev.a === 'vigil') { fx.sun(x - side * 22, y - 56, 15, 120, G.ray, 1.2, { heat: 190, spin: 0.06 }); fx.front(x, y, 70, fx.wet(x, y) ? Z.spray : Z.dust, 0.7, { haze: true, w: 9, heat: 180 }); fx.shake(0.3); }
    },

    slam(v, e) {
      const { fx } = v, { x, y } = e, wet = fx.wet(x, y);
      fx.shake(0.9); fx.stop(0.07);
      fx.lamp(x, y - 6, 120, 'white', 0.5, 0.2);
      fx.sun(x, y - 2, 13, 110, G.pale, 0.3, { heat: 220, squash: 0.62 });
      fx.front(x, y, 84, G.bone, 0.22, { w: 4, heat: 190, squash: 0.62 });
      fx.front(x, y, 118, wet ? Z.spray : Z.dust, 0.62, { w: 13, heat: 210, haze: true, rough: 0.6, squash: 0.66 });
      fx.burst('sand', x, y, 40, 250, { z: 3 });
      fx.scatter(['block', 'slate', 'bone'], x, y, 6, 170);
      if (wet) { fx.splash(x, y, 1.8, 200); fx.traces.dip(x, y, 26, 850); } else { fx.traces.cracks(x, y, 88, 31, Math.random()); fx.traces.stain(x, y, 26, 15, 'gouge', 28); }
    },
    toll(v, e) {
      const { fx } = v, b = v.lastBoss, x = e.x + (b && b.face < 0 ? 24 : -24), y = e.y - 2; // where the bell hangs
      fx.shake(0.32);
      fx.lamp(x, y, 210, 'lamp', 0.9, 0.5);
      for (let i = 0; i < 3; i++) fx.front(x, y, 54 + i * 16, G.gold, 0.4, { w: 2.6, heat: 210 - i * 40, squash: 1, wait: i * 0.07 });
      fx.traces.dip(e.x, e.y + 90, 30, 420);
    },
    dive(v, e) { const { fx } = v, wet = fx.wet(e.x, e.y); fx.shake(0.5); fx.front(e.x, e.y, 96, wet ? Z.spray : Z.dust, 0.6, { w: 12, heat: 200, haze: true, squash: 0.6 }); fx.burst(wet ? 'sea' : 'sand', e.x, e.y, 40, 190, { z: 4 }); fx.traces.stain(e.x, e.y, 54, 24, 'gouge', 22); if (wet) fx.traces.dip(e.x, e.y, 30, 800); },
    erupt(v, e) {
      const { fx } = v, { x, y } = e, wet = fx.wet(x, y);
      fx.shake(1); fx.stop(0.09);
      fx.lamp(x, y, 200, 'white', 0.6, 0.3);
      fx.front(x, y, 104, G.bone, 0.3, { w: 8, heat: 176, squash: 0.7, rough: 0.8 });
      fx.front(x, y, 170, wet ? Z.spray : Z.dust, 0.8, { w: 17, heat: 220, haze: true, squash: 0.66, rough: 0.7 });
      for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, c = cos(a), s = sin(a) * 0.6; fx.act(0.36, (k) => { const h = 60 * sin(Math.min(1, k * 1.2) * Math.PI); fx.haze.stroke(x + c * 46, y + s * 46, x + c * (58 + k * 30), y + s * (58 + k * 30) - h, 8 * (1 - k * 0.5), 2.4, 210, 130, wet ? Z.spray : Z.dust); }); }
      fx.burst(wet ? 'sea' : 'sand', x, y, 70, 300, { z: 4 }); fx.scatter(['block', 'plank', 'bone', 'skull', 'slate', 'block'], x, y, 8, 220);
      if (wet) { fx.splash(x, y, 2.4, 220); fx.traces.dip(x, y, 34, 900); } else { fx.traces.cracks(x, y, 118, 31, Math.random()); fx.traces.stain(x, y, 52, 28, 'gouge', 30); }
    },
    phase(v, e) {
      const { fx } = v, x = e.x, y = e.y;
      fx.shake(0.95); fx.stop(0.14); fx.flash(0.4); v.weather.strike(x + 90, y - 180, 0.95);
      fx.lamp(x, y - 80, 330, 'lamp', 1, 0.9);
      fx.sun(x, y - 84, 17, 240, G.sun, 0.9, { heat: 236, spin: 0.1 });
      fx.front(x, y - 60, 190, G.sun, 0.5, { w: 8, heat: 230, squash: 1, rough: 0.6 });
      fx.front(x, y, 210, Z.dust, 0.9, { w: 16, heat: 190, haze: true, squash: 0.66 });
      fx.burst('belfry', x, y, 54, 250, { z: 90 }); fx.burst('fire', x, y, 30, 230, { z: 100, glow: true, trail: G.flame });
      fx.scatter(['block', 'block', 'slate', 'slate', 'slate', 'plank', 'plank', 'candle', 'block'], x, y, 90, 170);
    },
    spike(v, e) { const { fx } = v, wet = fx.wet(e.x, e.y); fx.shake(0.14); fx.burst(wet ? 'sea' : 'sand', e.x, e.y, 5, 110, { z: 3 }); fx.haze.disc(e.x, e.y, 8, 170, wet ? Z.spray : Z.dust, 4, 1.3, 0.5); if (wet) fx.traces.dip(e.x, e.y, 5, 300); else fx.traces.stain(e.x, e.y, 9, 5, 'gouge', 20); },
    dawn: down, silence: down,
  };

  // Brought down, whether or not a morning comes of it.
  function down(v, e) {
    const { fx } = v, { x, y } = e, b = v.lastBoss;
    fx.flash(0.5); fx.shake(0.9); fx.stop(0.3);
    fx.lamp(x, y - 60, 300, 'white', 1, 0.9);
    fx.sun(x, y - 74, 5, 200, G.ray, 0.8, { heat: 220 });
    fx.front(x, y, 130, Z.dust, 0.8, { w: 14, heat: 190, haze: true, squash: 0.66 });
    if (b) v.fallen = { x: b.x, y: b.y, flip: b.face < 0, t: 0, gone: false };
  }

  // The body as it falls.
  function drawFallen(ctx, f, x, y, time, lit) {
    if (f.gone) return;
    const shiver = ((time * 34) | 0) % 3 - 1, sink = Math.round(f.t * f.t * 5);
    SP.boss(ctx, 'hurt.tuck', Math.min(2, f.t * 6), x + shiver, y, f.flip, lit, sink);
    if (!lit) return;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, 0.1 + 0.4 * f.t * (((time * 22) | 0) & 1 ? 1 : 0.7)); SP.boss(ctx, 'hurt.tuck', Math.min(2, f.t * 6), x + shiver, y, f.flip, false, sink); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }

  // Its lights lie on the water before it.
  function mirrored(F, e) { if (e.state !== 'dive') { const s = e.face < 0 ? 1 : -1; for (const u of [-14, 0, 13]) F.reflect(e.sx + s * 6 + u, e.sy + 8, 5, 70, PANE[0], PANE[1]); } }
  // Under the sand it is a hump that travels.
  function under(F, e, ox, oy) { if (e.state === 'dive' && e.done === 1) F.mound(e.x - ox, e.y - oy, 46, 21, 11); }
  function light(L, e, ox, oy) { L.add(e.x - ox, e.y - oy - 90, 170, 'lamp', e.state === 'vigil' ? 0.9 : 0.5); beamLight(L, e, ox, oy); }

  // A little bell, in rows of [x, y, width], for pointing at it from afar.
  const SIGN = [
    ['#d8a53c', [[0, -6, 1], [-1, -5, 3], [-2, -4, 5], [-3, -3, 7], [-3, -2, 7], [-3, -1, 7], [-3, 0, 7], [-4, 1, 9], [-5, 2, 11], [-1, 4, 3]]],
    ['#8a5a24', [[2, -3, 2], [2, -2, 2], [2, -1, 2], [2, 0, 2], [3, 1, 2], [-5, 3, 11]]],
    ['#ffe58a', [[-1, -4, 1], [-2, -3, 1], [-2, -2, 1], [-2, -1, 1], [-2, 0, 1], [-3, 1, 1]]],
  ];

  // Those who walk when the bell rings, by name. What the view asks of each:
  //
  //   sights                    how the events of its night look, where that is not as everywhere
  //   draw(ctx, e, time, lit)   its body, or only what of it gives light
  //   beams, light, mirrored, under   what it throws into the air, about itself, on the water; and what shows of it from below
  //   tick(v, run)              sixty times a second
  //   burst(v, f), drawFallen   its end, FALL seconds after the blow; the view forgets it after SETTLED
  //   stands(e)                 whether it is there to throw a shadow, half as wide as `half` and `tall` high
  //   tiptoe                    that it sees to its own feet, in `under`: they are nowhere near the middle of it
  //   sign, high                the sign that points at it, and how far above its feet to aim it
  GT.masters = GT.masters || {};
  GT.masters.belfry = { sights: see, draw, beams, light, mirrored, under, tick, drawFallen, burst, FALL, SETTLED, stands: (e) => e.state !== 'dive', half: 46, tall: 120, sign: SIGN, high: 120 };
})(window.GT = window.GT || {});
