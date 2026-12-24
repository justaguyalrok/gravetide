// The Patience: how she sails, goes under, breaches, snaps and sings, and how she comes to her end.
// Her rules are in sim/patience.js. What the view asks of the master of a place is set down at the foot of belfry.js.
(function (GT) {
  'use strict';

  const { TAU, clamp, lerp, smooth, outCubic, turn } = GT.util;
  const { G, Z, wild, threats, ice } = GT;
  const { CORAL, CORAL_LIT, ripe } = GT.danger, { shatter, dotted, lane } = GT.frozen;
  const { pack } = GT.paint;
  const SP = GT.sprites;
  const { cos, sin, round, floor, min, max, random, atan2, hypot } = Math;

  const PANE = [pack('#e6a934'), pack('#7a4a24')];
  const AFLOAT = 156, ASHORE = 207; // how many rows of her there are to go under, on the water and up on the ice
  const SNAP = 0.62; // from the opening of her mouth to the closing of it: as in sim/patience.js

  const landed = (e) => e.state === 'beached' || e.state === 'under' || (e.state === 'reel' && !!e.up);
  const sideOf = (e) => (e.face < 0 ? -1 : 1);
  // Where things are on her when she faces right: afloat, and ashore.
  const PARTS = {
    main: [[-10, -118], [-33, -171]], fore: [[29, -104], [6, -157]], bow: [[87, -55], [64, -109]], stern: [[-53, -32], [-75, -85]], deck: [[4, -46], [-19, -98]],
    hole: [[74, -14], [96, -92]], mouth: [[90, -6], [92, -20]], eye: [[80, -8], [52, -32]], ribs: [[-30, -8], [-22, -26]],
  };
  const part = (e, what) => { const [x, y] = PARTS[what][landed(e) ? 1 : 0]; return [e.x + x * sideOf(e), e.y + y]; };
  // How long ago she last opened her mouth
  const gaping = (e) => (e.done > 0 ? e.t - (e.bite - 1.05 + (e.phase || 0) * 0.12) : 9);
  // Which way she is going, under the ice as well as on it. Only for show.
  function heading(e) {
    if (!e.hidden) return (e.swam = e.state === 'ram' ? e.aim || 0 : e.heading || 0);
    const dx = e.x - e.px, dy = e.y - e.py;
    if (hypot(dx, dy) > 0.4) e.swam += turn(e.swam || 0, atan2(dy, dx)) * 0.12;
    return e.swam || 0;
  }

  // ------------------------------------------------------------- herself

  // Which picture, which frame, how much of it is under, and any shiver.
  function stance(e, time) {
    const o = { name: 'adrift', f: time * 4.5, sink: 0, dx: 0 }, shiver = (((time * 40) | 0) % 3) - 1, ride = 1 + round(1.5 + 1.5 * sin(time * 1.7)); // she rides up and down in her own lead
    switch (e.state) {
      case 'beached': {
        const q = gaping(e);
        o.name = 'beached'; o.f = time * 3;
        if (q < SNAP + 0.12) { o.name = 'gape'; o.f = q < 0.1 ? 0 : q < 0.24 ? 1 : q < SNAP - 0.03 ? 2 : 3; if (q > 0.3 && q < SNAP - 0.03) o.dx = shiver; }
        o.sink = floor((1 - outCubic(e.t / 0.3)) * ASHORE);
        break;
      }
      case 'under': o.name = 'beached'; o.f = 0; o.sink = floor(smooth(e.t / 0.78) * ASHORE); break;
      case 'dive': o.f = 0; o.sink = max(ride, floor(smooth(e.t / 0.72) * AFLOAT)); break;
      case 'ram': o.name = 'ram'; o.f = time * 10; o.sink = ride; if (e.done < 2) o.dx = shiver; break;
      case 'volley': o.name = 'aim'; o.f = min(2, e.t * 7); o.sink = ride; break;
      case 'reel': o.name = e.up ? 'gape' : 'ram'; o.f = time * 14; o.dx = shiver; o.sink = e.up ? 0 : ride; break;
      default: o.sink = max(ride, e.rose === undefined ? 0 : floor((1 - outCubic((e.anim - e.rose) / 0.7)) * AFLOAT));
    }
    if ((e.phase || 0) > 1) o.name = 'hurt.' + o.name;
    return o;
  }

  function draw(ctx, e, time, lit) {
    if (e.hidden) return;
    const o = stance(e, time), x = e.sx + o.dx, y = e.sy, flip = e.face < 0;
    SP.boss(ctx, o.name, o.f, x, y, flip, lit, o.sink);
    if (lit && e.flash > 0.03) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = e.flash > 0.066 ? 0.34 : 0.15; SP.boss(ctx, o.name, o.f, x, y, flip, false, o.sink); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  }

  // The rest of her, seen from above through the ice. When she is on her way up it draws together: that is her head.
  function under(F, e, ox, oy) {
    if (landed(e)) return;
    const k = e.hidden ? smooth((e.t - 2) / 0.8) : 0;
    F.beneath(e.x - ox, e.y - oy, heading(e), lerp(248, 128, k), lerp(37, 48, k), e.hidden ? 0.86 + 0.14 * k : 0.6, 0);
  }
  function mirrored(F, e) { if (e.hidden || landed(e)) return; const s = sideOf(e); F.reflect(e.sx - 57 * s, e.sy + 5, 4, 44, PANE[0], PANE[1]); F.reflect(e.sx - 50 * s, e.sy + 5, 4, 44, PANE[0], PANE[1]); }

  function light(L, e, ox, oy, time) {
    const lamp = (what, r, colour, k) => { const [x, y] = part(e, what); L.add(x - ox, y - oy, r, colour, k); }, flick = ((time * 13) | 0) % 3 * 4, up = landed(e) ? 60 : 30;
    L.add(e.x - ox, e.y - up - oy, 150, 'storm', 0.5);
    lamp('main', 58 + flick, 'storm', 0.75); lamp('bow', 46 + flick, 'storm', 0.6); lamp('stern', 74, 'lamp', 0.75);
    if ((e.phase || 0) < 2) lamp('fore', 50 + flick, 'storm', 0.6);
    if (landed(e)) lamp('eye', 58, (e.phase || 0) > 1 ? 'rose' : 'brine', 0.7);
  }

  // ------------------------------------------------------------- sixty times a second

  function tick(v, run) {
    const e = run.boss, { fx } = v, now = v.ticks;
    if (v.fallen) falling(v);
    if (!e) return;
    const p = e.phase || 0, side = sideOf(e);
    if (e.hidden) { // somewhere below, and looking for you
      const a = random() * TAU, c = cos(a), s = sin(a), near = e.marked ? 1 : 0;
      if (now % 2 === 0) fx.haze.disc(e.x + c * (26 + near * 14), e.y + s * (17 + near * 14), 4, 120 + near * 60, Z.spray, 2.2, 1.3, 0.6);
      if (now % 9 === 0) { fx.traces.cracks(e.x + wild(34), e.y + wild(22), 13 + near * 14, 19, random()); fx.shake(0.1 + near * 0.24); }
      if (now % 5 === 0) fx.bit('ice', e.x + wild(30), e.y + wild(18), 1, 0, 0, 40 + random() * 60 * (1 + near), 0.4, { g: 300 });
      return;
    }

    // Saint Elmo's fire on the ends of everything, and at times it runs along the rigging
    if (now % 2 === 0) for (const what of p > 1 ? ['main', 'bow'] : ['main', 'fore', 'bow']) { const [x, y] = part(e, what); fx.glow.stroke(x, y + 2, x + wild(2.6), y - 4 - random() * 8, 1.3, 0.5, 190, 60, G.storm); }
    if (now % 41 === 0 && stanceSteady(e)) {
      const [ax, ay] = part(e, 'main'), [bx, by] = part(e, random() < 0.5 ? 'bow' : p > 1 ? 'deck' : 'fore'), path = GT.jagged([{ x: ax, y: ay }, { x: bx, y: by }], 9);
      fx.act(0.16, (k) => fx.glow.path(path, 1, 200 - k * 130, G.storm, 0.6)); fx.lamp((ax + bx) / 2, (ay + by) / 2, 90, 'storm', 0.5, 0.2);
    }
    if (now % 13 === 0) { const [x, y] = part(e, 'deck'); fx.bit('sand', x + wild(60), e.y, e.y - y + 20 + random() * 40, wild(8), 0, 0, 1.1, { g: 60, drag: 0 }); } // snow, off the yards
    if (p > 1 && now % 4 === 0) { const [x, y] = part(e, 'ribs'); fx.bit('soul', x + wild(26), e.y, e.y - y + wild(12), wild(12), 0, 20 + random() * 26, 1.2, { glow: true, g: -10, drag: 0.3, size: 2, home: 0.1 + random() * 6 }); }

    if (landed(e)) {
      const [mx, my] = part(e, 'mouth'), open = e.state === 'beached' && gaping(e) < SNAP;
      if (now % (open ? 2 : 7) === 0) fx.haze.disc(mx + side * random() * 12, my + wild(5), open ? 7 : 5, 160, Z.spray, 5, 1.3, 0.6); // her breath, and there is a good deal of it
      if (e.t < 0.7) for (let i = 0; i < 3; i++) fx.bit('sea', e.x + wild(110), e.y, 30 + random() * 130, wild(20), 0, -20, 0.7, { g: 340, size: 2 }); // the sea, running off her
      else if (now % 5 === 0) fx.bit('sea', e.x + wild(100), e.y, 20 + random() * 50, 0, 0, 0, 0.5, { g: 300 });
      if (e.state === 'under') for (let i = 0; i < 4; i++) { const u = wild(118); fx.haze.disc(e.x + u, e.y + wild(6), 6 + random() * 5, 185, Z.spray, 4.4, 1.3, 0.6); fx.bit('sea', e.x + u, e.y + wild(5), 2, wild(40), wild(24), 60 + random() * 90, 0.5, { size: 2, g: 340 }); }
      return;
    }

    // Afloat: foam along her sides, and the ice parting in front of her
    const way = heading(e), c = cos(way), s = sin(way), fast = e.state === 'ram' && e.done > 1, sinking = e.state === 'dive';
    for (let i = 0, n = fast ? 5 : sinking ? 4 : 1; i < n; i++) { const u = wild(88); fx.haze.disc(e.x + u, e.y + wild(4) + 2, (fast || sinking ? 6 : 3) + random() * 3, 175, Z.spray, fast || sinking ? 4 : 2, 1.3, 0.6); }
    if (now % (fast ? 1 : 5) === 0) fx.bit('ice', e.x + c * 60 + wild(26), e.y + s * 44 + wild(16), 2, c * 40 + wild(30), s * 30 + wild(20), 50 + random() * (fast ? 150 : 60), 0.5, { g: 320, size: random() < 0.4 ? 2 : 1 });
    if (now % 8 === 0) fx.traces.dip(e.x + wild(70), e.y + 6, fast ? 14 : 7, fast ? 500 : 240);
    if (fast) {
      fx.shake(0.3);
      for (const w of [-1, 1]) for (let i = 0; i < 2; i++) { const d = random() * 60, x = e.x + c * (70 - d) - s * w * (14 + d * 0.5), y = e.y + s * (50 - d * 0.8) + c * w * (12 + d * 0.4); fx.haze.disc(x, y - 6, 8, 200, Z.spray, 7, 1.2, 0.8); fx.bit('sea', x, y, 6, -s * w * 90, c * w * 60, 70 + random() * 110, 0.6, { size: 2, g: 330 }); }
      if (now % 7 === 0) fx.scatter([random() < 0.5 ? 'floe' : 'chip'], e.x + c * 70, e.y + s * 50, 6, 120);
    }
    if (e.state === 'song' && now % 3 === 0) { const [x, y] = part(e, 'hole'), a = random() * TAU, r = 30 + random() * 26; fx.glow.stroke(x + cos(a) * r, y + sin(a) * r * 0.7, x + cos(a) * r * 0.6, y + sin(a) * r * 0.42, 0.8, 1.6, 40, 150, G.brine); }
  }
  const stanceSteady = (e) => e.state !== 'dive' && e.state !== 'under' && !(e.state === 'beached' && e.t < 0.4);

  // ------------------------------------------------------------- the end of her

  // One last breach: she stands up out of the sea, higher than ever, and hangs there while the light gets in...
  const FALL = 2, SETTLED = FALL + 3, REARED = 1.05;
  function falling(v) {
    const f = v.fallen, { fx } = v, now = v.ticks, t = f.t, s = f.flip ? -1 : 1, { x, y } = f;
    if (t < FALL) {
      if (t < REARED) for (let i = 0; i < 4; i++) { const u = wild(112); fx.haze.disc(x + u, y + wild(6), 7 + random() * 5, 190, Z.spray, 5, 1.3, 0.6); fx.bit('sea', x + u, y + wild(6), 4, wild(50), wild(30), 90 + random() * 150, 0.7, { size: 2, g: 340 }); }
      if (now % 2 === 0) fx.bit('sea', x + wild(100), y, 40 + random() * 120, 0, 0, 0, 0.7, { size: 2, g: 320 });
      if (now % Math.max(3, 12 - ((t * 5) | 0)) === 0) { fx.sun(x + s * (-22 + wild(44)), y - 18 - random() * 60, 2 + ((random() * 2) | 0), 90 + t * 90, G.ray, 0.6, { heat: 170 + t * 32, spin: wild(0.06) }); fx.shake(0.24 + t * 0.2); }
      if (now % 7 === 0) { fx.scatter(random() < 0.6 ? ['plank'] : ['floe', 'chip'], x + s * (-40 + wild(50)), y, 90 + random() * 50, 90); fx.traces.cracks(x + wild(110), y + wild(40), 26, 22, random()); }
      if (now % 11 === 0) fx.traces.dip(x + wild(80), y + wild(18), 12, 500);
      return;
    }
    // ...and then all her people go home.
    if (t < FALL + 2.8) {
      if (now % 2 === 0) fx.bit('soul', x + wild(96), y + wild(20), random() * 90, 0, 0, 30 + random() * 60, 1.6 + random(), { g: -12, drag: 0, size: 2, glow: true, home: 0.1 + random() * 6, trail: G.brine });
      fx.bit('ice', x + wild(110), y + wild(24), random() * 120, 0, 0, -10 - random() * 20, 1.2, { glow: true, g: 0, drag: 0 });
      if (t < FALL + 1.4) { fx.haze.disc(x + wild(110), y + wild(22), 7 + random() * 7, 180, Z.spray, 5, 1.3, 0.5); if (now % 6 === 0) fx.traces.dip(x + wild(90), y + wild(22), 12, 460); }
    }
  }
  function drawFallen(ctx, f, x, y, time, lit) {
    if (f.gone) return;
    const shiver = (((time * 34) | 0) % 3) - 1, rear = f.up ? 0 : floor((1 - outCubic(f.t / REARED)) * ASHORE), name = 'hurt.gape', i = f.t < REARED * 0.6 ? 0 : f.t < REARED ? 1 : 2, high = round(-7 * smooth(f.t / FALL));
    SP.boss(ctx, name, i, x + shiver, y + high, f.flip, lit, max(0, rear + high));
    if (!lit) return;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = min(1, 0.06 + 0.34 * f.t * (((time * 22) | 0) & 1 ? 1 : 0.7)); SP.boss(ctx, name, i, x + shiver, y + high, f.flip, false, max(0, rear + high)); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  // The moment she goes.
  function burst(v, f) {
    const { fx } = v, { x, y } = f, s = f.flip ? -1 : 1;
    v.remains.add('brine', 'patience', 0, x, y - 7, f.flip, 0, 0, 2.4);
    fx.flash(0.8); fx.shake(1); fx.stop(0.12); v.weather.leap(1);
    fx.lamp(x, y - 60, 440, 'white', 1, 1.6);
    fx.sun(x, y - 60, 19, 430, G.pale, 2, { heat: 236, spin: 0.12 }); fx.sun(x - s * 20, y - 30, 9, 300, G.ray, 1.5, { heat: 220, spin: -0.08 });
    fx.after(0.34, () => { // and when all that water lands
      fx.shake(0.9); fx.splash(x, y, 4, 320); shatter(fx, x, y, 60, 300, 16);
      fx.front(x, y, 420, G.pale, 1.2, { w: 13, heat: 226, squash: 0.8, rough: 0.7 }); fx.front(x, y, 300, G.brine, 1.4, { w: 6, heat: 200, squash: 0.8, wait: 0.14 });
      fx.front(x, y, 260, Z.spray, 1.1, { w: 20, heat: 220, haze: true, squash: 0.66 });
      fx.traces.dip(x, y, 60, 1100); fx.traces.cracks(x, y, 170, 31, random());
    });
    fx.burst('patience', x, y, 50, 280, { z: 60 }); fx.burst('spark', x, y, 50, 330, { z: 80, glow: true, trail: G.gold });
    fx.scatter(['plank', 'plank', 'plank', 'spar', 'spar', 'harpoon', 'harpoon', 'plank', 'plank', 'bone', 'bone', 'bone', 'skull', 'candle', 'plank', 'harpoon', 'furcap', 'woolcap', 'boot'], x - s * 24, y, 90, 240);
  }

  // ------------------------------------------------------------- what she sends at the keeper

  const FALLS = 0.27, SONG = ['#0d2c3c', '#1a5266', '#2d8294', '#66bcc6', '#b8eeee', '#f4ffff'].map((h) => pack(h));
  Object.assign(threats, {
    // Ice out of the sky. First its shadow.
    icicle: {
      floor(v, F, h, x, y) { if (!h.up) { const k = ripe(h); F.shade(x, y, 3 + (h.r + 2) * k, 2 + h.r * 0.75 * k, 0.4 + 0.6 * k); } },
      light(L, h, x, y) { if (!h.up) L.add(x, y, 34, 'rose', 0.3 + 0.5 * ripe(h)); },
      warn(dot, h, x, y, time) {
        if (h.up) return;
        const k = ripe(h), n = 26, spin = floor(time * 11), ry = h.r * 0.8;
        for (let i = 0; i < n; i++) if ((i + spin) & 3) { const a = (i / n) * TAU; dot(round(x + cos(a) * h.r), round(y + sin(a) * ry), 2, 1, k > 0.68 ? CORAL_LIT : CORAL); }
        const q = k * h.r; // filled from the middle by the time it lands
        for (let j = -floor(q * 0.8); j <= q * 0.8; j += 2) { const half = floor(Math.sqrt(max(0, q * q - (j / 0.8) * (j / 0.8)))); for (let i = -half + ((j >> 1) & 1); i <= half; i += 3) dot(x + i, y + j, 1, 1, CORAL); }
      },
      draw(ctx, h, x, y) { const left = h.wait - h.t; if (!h.up && left < FALLS) SP.draw(ctx, 'shot.icicle' + floor(h.look * 2.99), 0, round(x), round(y - (left / FALLS) * 270)); },
    },

    // Her song: cold, and it does not hurt. But the thin ice in front of it had better be left.
    song: {
      before(v, run, h) {
        const { land } = run, soon = [[], [], []];
        for (let i = 0; i < ice.PLATES; i++) {
          if (land.open[i] > 0 || land.slack(i) <= 0) continue;
          const d = hypot(ice.unwrap(ice.x[i], h.x) - h.x, ice.unwrap(ice.y[i], h.y) - h.y) - h.r;
          if (d > 0 && d < 78 && h.r + d < h.max) soon[d < 22 ? 0 : d < 50 ? 1 : 2].push(i);
        }
        soon.forEach((list, i) => { if (list.length) v.ground.warn(list, 1 - i * 0.3); });
      },
      wall(sheet, v, h, time) { GT.walls.sound(sheet, h.x, h.y, h.r, null, 0, h.r > h.max * 0.84, 34, time, v.ox, v.oy, 1, SONG); },
    },

    // Somebody up on her deck has taken aim.
    line: { warn(dot, h, x, y, time) { const set = h.t > 0.4; dotted(dot, x, y - 7, h.a, 14, h.len, set ? 6 : 9, set ? 0 : time * 60, set && ((time * 16) | 0) & 1); } },

    // The way she means to go, and everything on it with her.
    lane: {
      before(v, run, h) {
        if (!h.plates) { const all = new Set(); for (let d = 0; d < h.len; d += 22) for (const p of run.land.within(h.x + cos(h.a) * d, h.y + sin(h.a) * d, h.r)) all.add(p); h.plates = [...all]; } // kept only for show
        v.ground.warn(h.plates, ripe(h) * 0.9);
      },
      warn(dot, h, x, y, time) { lane(dot, x, y, h.a, h.r, h.len, ripe(h), h.t > 0.2, time); },
    },
  });

  // ------------------------------------------------------------- events

  const hers = (type, own) => function (v, ev) { if (ev.a && ev.a.def && ev.a.def.boss) own(v, ev); else GT.sights[type](v, ev); }; // hers, unless it is somebody else's
  // A jet of water: up from (x, y), leaning over as it goes, thin at the foot and ragged at the top.
  const jet = (fx, x, y, lean, high, thick, dur, wait) => fx.act(dur, (k) => {
    const h = high * outCubic(min(1, k * 2.1)) * (1 - 0.35 * smooth((k - 0.6) / 0.4)), fade = 1 - smooth((k - 0.42) / 0.58), n = 5 + round(high / 9);
    for (let i = 0; i < n; i++) { const u = i / (n - 1), w = thick * (0.34 + 0.8 * u * u) * (0.7 + random() * 0.6); fx.haze.disc(x + lean * u * u + wild(1 + u * thick * 0.7), y - h * u, w, (lerp(232, 160, u) + wild(24)) * fade, Z.spray, w * 1.7, 1.2, 0.9); }
    if (high > 100) fx.glow.stroke(x, y, x + lean * 0.5, y - h * 0.82, thick * 0.34, thick * 0.6, 170 * fade, 40 * fade, G.pale); // or it would not show against the snow
    if (k < 0.6 && random() < 0.8) fx.bit(random() < 0.35 ? 'ice' : 'sea', x + lean * 0.4 + wild(4), y, h * (0.3 + random() * 0.6), lean * 1.2 + wild(high * 0.32), wild(high * 0.16), high * (0.7 + random() * 1.1), 0.9, { size: 2, g: 400 });
  }, wait);

  const see = {
    // The ice booms from one end to the other, and the sky answers.
    arrive(v, ev) {
      if (!ev.a.boss) { GT.sights.arrive(v, ev); return; }
      const { fx } = v, { W, H } = v.stage, x = clamp(ev.x, v.ox - 8, v.ox + W + 8), y = clamp(ev.y, v.oy - 8, v.oy + H + 8);
      v.gloom = 1; fx.shake(0.6); fx.flash(0.14); v.weather.leap(1);
      fx.sun(x, y, 15, max(W, H) * 0.6, G.sky, 2.4, { heat: 190, spin: 0.05 }); fx.lamp(x, y + 30, 330, 'storm', 0.9, 2.2);
      fx.front(x, y, 340, G.fathom, 1.6, { w: 30, heat: 180, rough: 0.8 }); fx.front(x, y, 300, G.pale, 1.3, { w: 6, heat: 140, wait: 0.3 });
      for (let i = 0; i < 6; i++) { const cx = x + wild(120), cy = y + 40 + random() * 90; fx.after(i * 0.22, () => { fx.traces.cracks(cx, cy, 44, 26, random()); fx.shake(0.32); fx.burst('ice', cx, cy, 8, 90, { z: 2 }); }); }
    },

    // Whatever she is about to do, something on her shows it.
    boss(v, ev) {
      const e = v.run.boss, { fx } = v;
      if (!e) return;
      const { x, y } = ev, was = e.was, [hx, hy] = part(e, 'hole'), [dx, dy] = part(e, 'deck');
      e.was = ev.a; // only for show, as is the next: she comes up to the surface again after having been under
      if (ev.a === 'sail') { if (was !== 'under') return; e.rose = e.anim; fx.splash(x, y, 2, 180); shatter(fx, x, y, 18, 150, 6); fx.front(x, y, 100, Z.spray, 0.7, { w: 13, heat: 200, haze: true, squash: 0.5 }); fx.shake(0.4); return; }
      if (ev.a === 'spout') { fx.front(hx, hy, 46, G.pale, 0.42, { inward: true, w: 3, heat: 190, squash: 0.7 }); fx.lamp(hx, hy, 80, 'storm', 0.8, 0.45); }
      else if (ev.a === 'song') { fx.front(x, y - 6, 130, G.brine, 0.7, { inward: true, w: 5, heat: 190, squash: 0.6 }); fx.lamp(x, y - 20, 170, 'brine', 0.8, 0.8); }
      else if (ev.a === 'crew') { fx.star(dx, dy, 6, 26, G.deep, 0.42, 0, { w: 2 }); fx.lamp(dx, dy, 110, 'violet', 0.9, 0.6); for (const [r, wait] of [[40, 0], [58, 0.12], [48, 0.26]]) fx.front(dx, dy, r, G.pale, 0.4, { w: 2.2, heat: 180, squash: 1, rough: 0.3, wait }); }
      else if (ev.a === 'dive') { fx.shake(0.3); fx.splash(x, y, 1.6, 150); fx.front(x, y, 110, G.pale, 0.7, { inward: true, w: 4, heat: 170, squash: 0.5 }); }
      else if (ev.a === 'under') { fx.shake(0.34); fx.splash(x, y, 2, 170); }
    },
    dive(v, ev) { const { fx } = v, { x, y } = ev; fx.shake(0.5); fx.splash(x, y, 2.6, 200); fx.front(x, y, 90, G.pale, 0.6, { w: 4, heat: 180, squash: 0.62 }); fx.front(x, y, 120, Z.spray, 0.7, { w: 14, heat: 210, haze: true, squash: 0.6 }); fx.traces.dip(x, y, 44, 800); },

    // She has stopped, straight below.
    mark: hers('mark', (v, ev) => {
      const { fx } = v, { x, y } = ev;
      fx.traces.cracks(x, y, 66, 27, random());
      fx.front(x, y, 62, G.coral, 0.74, { inward: true, w: 4, heat: 180 });
      fx.act(0.7, (k, f) => {
        const a = random() * TAU, r = 50 * Math.sqrt(random()), px = x + cos(a) * r, py = y + sin(a) * r * 0.8;
        f.bit('ice', px, py, 1, 0, 0, 60 + 140 * k, 0.4, { size: 2, g: 420 }); f.haze.disc(px, py, 4, 150, Z.spray, 2.4, 1.3, 0.6);
        if (random() < 0.3 + k * 0.5) f.glow.stroke(px, py, px + wild(2), py - 6 - 24 * k * random(), 1.6, 0.6, 130 + 70 * k, 40, G.coral);
        f.shake(0.12 + 0.26 * k);
      });
    }),
    // Up she comes, ship and all.
    erupt(v, ev) {
      const { fx } = v, { x, y } = ev;
      fx.shake(1); fx.stop(0.1); fx.flash(0.2);
      fx.lamp(x, y - 30, 270, 'white', 0.8, 0.4);
      fx.splash(x, y, 3.4, 280); shatter(fx, x, y, 54, 290, 18);
      fx.front(x, y, 120, G.pale, 0.36, { w: 9, heat: 210, squash: 0.7, rough: 0.8 });
      fx.front(x, y, 200, Z.spray, 0.9, { w: 18, heat: 225, haze: true, squash: 0.62, rough: 0.7 });
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) jet(fx, x + s * (88 + i * 11), y + wild(8), s * (26 + i * 9), 150 - i * 24 + wild(14), 10 - i, 0.75, i * 0.035 + random() * 0.05); // the sea stands up at both ends of her
      for (let i = 0; i < 9; i++) jet(fx, x + (i - 4) * 21, y + 14 + wild(4), wild(16), 26 + random() * 18, 7, 0.4, random() * 0.08);
      fx.traces.cracks(x, y, 158, 31, random()); fx.traces.dip(x, y, 50, 1000);
    },

    // Another wave of it runs out from under her.
    wave(v, ev) {
      const { fx } = v, { x, y } = ev;
      fx.shake(0.3); fx.lamp(x, y - 6, 150, 'storm', 0.7, 0.4);
      fx.front(x, y, 74, Z.spray, 0.5, { w: 12, heat: 200, haze: true, squash: 0.7 }); fx.traces.dip(x, y, 46, 700);
      for (let i = 0; i < 14; i++) { const a = random() * TAU, px = x + cos(a) * 58, py = y + sin(a) * 40; fx.bit('sea', px, py, 4, cos(a) * 90, sin(a) * 60, 60 + random() * 90, 0.6, { size: 2, g: 330 }); if (i % 3 === 0) fx.haze.disc(px, py, 7, 180, Z.spray, 5, 1.3, 0.6); }
    },
    gape(v, ev) {
      const e = ev.a, { fx } = v, [x, y] = part(e, 'mouth');
      fx.star(x, y - 10, 4, 24, G.coral, 0.32, 0, { w: 2.1 }); fx.lamp(x, y - 8, 90, 'rose', 0.9, 0.5);
      fx.front(x, y - 6, 54, G.pale, 0.5, { inward: true, w: 3, heat: 170, squash: 0.8 });
      fx.after(SNAP, () => { if (e.state !== 'beached') return; fx.shake(0.55); fx.stop(0.05); fx.star(x, y, 9, 38, G.bone, 0.2, undefined, { w: 2 }); shatter(fx, x, y + 12, 14, 170, 4); fx.front(x, y + 8, 60, Z.spray, 0.5, { w: 9, heat: 200, haze: true, squash: 0.6 }); });
    },

    lane(v, ev) {
      const e = v.run.boss, { fx } = v, c = cos(ev.a), s = sin(ev.a);
      if (!e) return;
      fx.star(e.x + c * 84, e.y - 26 + s * 40, 4, 26, G.coral, 0.4, 0, { w: 2.2 }); fx.lamp(e.x + c * 84, e.y - 20 + s * 40, 100, 'rose', 0.9, 0.7);
      fx.front(e.x, e.y, 110, G.coral, 0.85, { inward: true, w: 5, heat: 160, squash: 0.5 }); fx.shake(0.26);
    },
    ram(v, ev) {
      const { fx } = v, { x, y } = ev, a = ev.a.aim;
      fx.shake(0.7); fx.stop(0.05); fx.splash(x, y, 2.8, 240); shatter(fx, x + cos(a) * 40, y + sin(a) * 30, 30, 230, 9);
      fx.burst('sea', x - cos(a) * 60, y - sin(a) * 40, 40, 260, { z: 4, size: 2 }, a + Math.PI, 0.6);
      fx.front(x, y, 130, Z.spray, 0.7, { w: 15, heat: 215, haze: true, squash: 0.55 }); fx.lamp(x, y - 20, 170, 'storm', 0.8, 0.4);
    },

    // Out of the blowhole and into the sky, where it freezes.
    spout(v, ev) {
      const { fx } = v, [x, y] = part(ev.a, 'hole');
      fx.shake(0.36); fx.lamp(x, y - 60, 170, 'storm', 0.9, 0.8);
      jet(fx, x, y, wild(10), 200, 11, 1.1); for (const s of [-1, 1]) jet(fx, x + s * 3, y, s * 42, 150, 7, 0.95, 0.06);
      fx.star(x, y - 4, 9, 34, G.pale, 0.24, undefined, { w: 1.8 });
    },
    icicle(v, ev) {
      const { fx } = v, { x, y } = ev, i = (random() * 2) | 0, flip = random() < 0.5;
      if (!v.near(x, y, 30)) return;
      fx.shake(0.12); shatter(fx, x, y, 9, 120, 2);
      fx.front(x, y, 24, G.pale, 0.24, { w: 2.6, heat: 200, squash: 0.62 }); fx.lamp(x, y - 8, 52, 'storm', 0.8, 0.22);
      if (fx.wet(x, y)) { fx.splash(x, y, 0.8); return; }
      fx.traces.cracks(x, y, 22, 24, random());
      v.guests.push({ x, y, t: 0, life: 1.5 + random() * 0.6, draw: (ctx, px, py, g) => SP.draw(ctx, 'shot.stump' + i, 0, px, py, flip, g.life - g.t < 0.4 ? floor((0.4 - g.life + g.t) * 70) : 0) });
    },

    // One note. Everything loose upon the ice jumps.
    song(v, ev) {
      const { fx } = v, { x, y } = ev;
      fx.shake(0.3); v.weather.leap(0.7);
      fx.lamp(x, y - 14, 230, 'brine', 0.9, 0.8);
      fx.front(x, y, 76, G.pale, 0.5, { w: 7, heat: 210, squash: 0.86 }); fx.front(x, y, 52, G.brine, 0.6, { w: 4, heat: 200, squash: 0.86, wait: 0.08 });
      fx.traces.dip(x, y, 50, 700);
      for (let i = 0; i < 22; i++) { const px = v.ox + random() * v.stage.W, py = v.oy + random() * v.stage.H, d = hypot(px - x, py - y); fx.after(d / 150, () => fx.bit('ice', px, py, 1, 0, 0, 40 + random() * 40, 0.4, { g: 300 })); }
    },

    aim: hers('aim', (v, ev) => { // all along the rail
      const e = ev.a, { fx } = v, side = sideOf(e);
      for (const [x, y, wait] of [[-22, -52, 0], [14, -54, 0.07], [48, -60, 0.14]]) fx.after(wait, () => { fx.star(e.x + side * x, e.y + y, 4, 15, G.coral, 0.3, 0, { w: 1.5 }); fx.lamp(e.x + side * x, e.y + y, 40, 'rose', 0.8, 0.35); });
    }),
    spear: hers('spear', (v, ev) => { const { fx } = v, { x, y } = ev; fx.star(x, y - 7, 5, 13, G.coral, 0.16); fx.haze.disc(x, y - 6, 5, 150, Z.spray, 4, 1.3, 0.6); }),

    // Over the side with them, and each comes up out of the ice where he landed.
    crew(v, ev) {
      const { fx } = v, [sx, sy] = part(ev.a, 'deck');
      v.gloom = max(v.gloom, 0.5); fx.shake(0.24);
      for (const f of v.run.foes) {
        if (f.rise < 0.86 || f.def.boss) continue;
        const { x, y } = f, wait = random() * 0.16, x0 = sx + wild(34);
        fx.act(0.36, (k) => { const px = lerp(x0, x, k), py = lerp(sy, y, k) - sin(k * Math.PI) * 44; fx.glow.disc(px, py, 2.4, 190, G.deep, 2.4); fx.haze.dot(px, py, 160, Z.murk); }, wait);
        fx.after(wait + 0.36, () => { if (fx.wet(x, y)) fx.splash(x, y, 0.5); else fx.traces.cracks(x, y, 13, 19, random()); fx.front(x, y, 15, G.deep, 0.5, { w: 2.6, heat: 190, squash: 0.5 }); fx.burst('ice', x, y, 5, 70, { z: 2 }); });
      }
    },

    // Badly hurt: she rolls, and half the ship comes off her.
    phase(v, ev) {
      const { fx } = v, { x, y } = ev, e = v.run.boss, up = e && landed(e) ? 50 : 0;
      fx.shake(1); fx.stop(0.14); fx.flash(0.4); v.weather.leap(1); v.weather.strike(x + 90, y - 180, 0.8);
      fx.lamp(x, y - 60 - up, 330, 'storm', 1, 0.9);
      fx.sun(x, y - 60 - up, 17, 250, G.pale, 0.9, { heat: 232, spin: 0.1 });
      fx.front(x, y - 30, 200, G.storm, 0.5, { w: 8, heat: 228, squash: 0.9, rough: 0.6 }); fx.front(x, y, 230, Z.spray, 0.9, { w: 17, heat: 205, haze: true, squash: 0.62 });
      fx.burst('patience', x, y, 50, 250, { z: 50 + up }); fx.burst('ice', x, y, 40, 260, { z: 20, glow: true });
      fx.scatter(['plank', 'plank', 'plank', 'spar', 'spar', 'harpoon', 'harpoon', 'plank', 'plank', 'bone', 'plank', 'floe', 'floe', 'chip'], x, y, 60 + up, 190);
      fx.splash(x, y, 2.4, 220);
    },
    dawn: down, silence: down,
  };

  function down(v, ev) {
    const { fx } = v, { x, y } = ev, b = v.lastBoss;
    fx.flash(0.5); fx.shake(0.9); fx.stop(0.3); v.weather.leap(1);
    fx.lamp(x, y - 50, 300, 'white', 1, 0.9); fx.sun(x, y - 50, 5, 200, G.ray, 0.8, { heat: 220 });
    fx.splash(x, y, 2.6, 220); fx.front(x, y, 140, Z.spray, 0.8, { w: 14, heat: 200, haze: true, squash: 0.62 });
    if (b) v.fallen = { x: b.x, y: b.y, flip: b.face < 0, t: 0, gone: false, up: landed(b) };
  }

  // The flukes of a whale, going down
  const SIGN = [
    ['#8fb4c0', [[-8, -6, 4], [5, -6, 4], [-8, -5, 6], [3, -5, 6], [-7, -4, 7], [1, -4, 7], [-6, -3, 13], [-4, -2, 9], [-2, -1, 5], [-1, 0, 3], [-1, 1, 3], [-2, 2, 5], [-2, 3, 5]]],
    ['#4a6a7c', [[6, -5, 3], [4, -4, 4], [2, -3, 5], [1, -2, 4], [1, -1, 2], [1, 0, 1], [1, 1, 1], [1, 2, 2], [1, 3, 2]]],
    ['#e6f6f4', [[-8, -6, 2], [-7, -5, 2], [-8, 5, 5], [0, 5, 7], [-5, 6, 9]]],
  ];

  GT.masters = GT.masters || {};
  GT.masters.patience = { sights: see, draw, beams() {}, light, mirrored, under, tick, drawFallen, burst, FALL, SETTLED, stands: (e) => !e.hidden && e.state !== 'dive' && e.state !== 'under', half: 62, tall: 128, sign: SIGN, high: 110 };
})(window.GT = window.GT || {});
