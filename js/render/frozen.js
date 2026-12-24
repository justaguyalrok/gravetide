// What the dead of the Winter Hulks do that is worth seeing, what they throw, and how the ice
// behaves when it goes. It adds to the tables of blows.js, crew.js and threats.js, and gives the
// scene of the Hulks the hooks that scenes.js speaks of.
(function (GT) {
  'use strict';

  const { TAU, clamp, lerp, makeRng, outCubic } = GT.util;
  const { G, Z, wild, ice, omens, threats } = GT;
  const SP = GT.sprites;
  const { poses, LEAVES, look } = GT.blows, { GREAT, BEARERS, MOUTH, about, windups, crescent, puff, mouthOf } = GT.crew;
  const { CORAL, CORAL_LIT, ripe } = GT.danger;
  const { round, floor, cos, sin, min, max, atan2, random } = Math;
  const facing = (a) => round(((((a % TAU) + TAU) % TAU) / TAU) * 32);

  // ------------------------------------------------------------- how they hold themselves

  Object.assign(poses, {
    // Draws the arm back, holds it there, and lets go.
    aim(e, s, pose) {
      const t = e.anim - e.thrown;
      if (e.state === 'cast') pose.as(s + '.cast', min(2, e.t * 5)); else if (t < 0.32) pose.as(s + '.cast', t < 0.14 ? 3 : 4);
    },
    // Up through the hole and down again, just far enough out to be struck.
    lurk(e, s, pose) {
      const left = (e.def.elite ? (e.leaps % 3 ? 0.42 : 2.6) : 1.7) - e.t, k = min(e.t, left) / 0.045;
      if (e.state === 'rest' && k < 3) pose.as(s + '.up', max(0, k));
    },
    sweep(e, s, pose) {
      if (e.state !== 'coil') return;
      const back = e.cuts === 2 && e.hand < 0, k = (e.t - 0.93) / 0.045;
      if (k < 0) { if (back) pose.as(s + '.cut', 2); else pose.as(s + '.coil', min(2, e.t * 6)); } else pose.as(s + '.cut', back ? max(0, 2 - k) : min(2, k));
    },
    charge(e, s, pose) {
      if (e.state === 'coil') pose.as(s + '.coil', min(2, e.t * 5)); else if (e.state === 'lunge') pose.as(s + '.lunge', e.t * 13); else if (e.state === 'rest') pose.as(s + '.rest', e.t * 6);
    },
    broadside(e, s, pose) { if (e.state === 'cast') pose.as(s + '.sing', min(4, e.t * 6.5)); },
  });

  Object.assign(LEAVES, {
    winterer0: ['ruff', 'boot', 'bone'], winterer1: ['woolcap', 'boot', 'arm'], winterer2: ['furcap', 'boot', 'bone'], haniver: ['wing', 'bone'], trypot: ['lid', 'ladle', 'hide', 'boot'],
    harpooner: ['furcap', 'harpoon', 'bone'], breath: ['chip', 'chip'], narwhal: ['tusk', 'blubber', 'bone'],
    flenser: ['officer', 'knife', 'apron', 'skull', 'bone', 'bone', 'boot'], whitebear: ['pelt', 'pelt', 'pelt', 'harpoon', 'harpoon', 'bone', 'bone', 'skull'],
    figurehead: ['face', 'scroll', 'scroll', 'scroll', 'plank', 'plank', 'plank'], unicorn: ['goldtusk', 'blubber', 'blubber', 'bone', 'bone'],
  });

  Object.assign(GREAT, {
    flenser: { eyes: [8, -43], light: ['storm', 68, 0.32], dark: G.fathom, near: G.bone, specks: 'flenser' },
    whitebear: { eyes: [39, -35], light: ['white', 86, 0.24], dark: G.sky, near: G.storm, specks: 'whitebear' },
    figurehead: { eyes: [2, -63], light: ['candle', 90, 0.46], dark: G.dusk, near: G.gold, specks: 'figurehead' },
    unicorn: { eyes: [13, -38], light: ['lamp', 88, 0.44], dark: G.ray, near: G.gold, specks: 'unicorn' },
  });
  BEARERS.trypot = { eyes: [0, -60], light: ['fire', 82, 0.62] };
  MOUTH.figurehead = [2, -60];

  // Chips and slabs of ice, thrown up from (x, y).
  function shatter(fx, x, y, many, speed, slabs) {
    fx.burst('ice', x, y, many, speed, { z: 3, g: 330 });
    for (let i = 0; i < slabs; i++) fx.scatter([i % 3 ? 'chip' : 'floe'], x + wild(8), y + wild(5), 5, speed * 0.7);
  }

  // ------------------------------------------------------------- what they do

  Object.assign(windups, {
    // The light runs out along the knife.
    sweep(v, e, side) {
      const { fx } = v;
      fx.act(0.24, (k, f) => f.glow.stroke(e.x - side * lerp(4, 22, k), e.y - lerp(34, 46, k), e.x - side * lerp(4, 40, k), e.y - lerp(34, 56, k), 1.2, 1.5, 180, 235, G.bone));
      fx.after(0.24, () => { fx.star(e.x - side * 36, e.y - 54, 4, 16, G.coral, 0.28, 0, { w: 1.7 }); fx.lamp(e.x - side * 36, e.y - 54, 54, 'rose', 0.9, 0.3); });
    },
    // It rears up, and roars.
    charge(v, e, side) {
      const { fx } = v, x = e.x + side * 38, y = e.y - 30;
      for (const [r, wait] of [[30, 0], [46, 0.12], [38, 0.26], [60, 0.38]]) fx.front(x, y, r, G.pale, 0.4, { w: 2.6, heat: 200, squash: 1, rough: 0.5, wait });
      fx.front(e.x, e.y, 66, G.coral, 0.9, { inward: true, w: 4, heat: 165, squash: 0.5 });
      fx.lamp(x, y, 84, 'rose', 0.85, 0.6); fx.shake(0.32);
    },
  });

  const see = {
    aim(v, ev) { const e = ev.a, side = e.face < 0 ? -1 : 1; if (v.near(e.x, e.y, 20)) v.fx.star(e.x + side * 4, e.y - 38, 4, 10, G.coral, 0.26, 0, { w: 1.2 }); },
    spear(v, ev) {
      const e = ev.a, { fx } = v;
      e.thrown = e.anim; // only for show: see the pose
      if (v.near(e.x, e.y, 20)) puff(fx, e.x - e.ax * 8, e.y, 5, 150);
    },
    // It stands there quivering, and is gone the next time one looks.
    stick(v, ev) {
      const { fx } = v, { x, y } = ev, flip = cos(ev.a) < 0;
      if (!v.near(x, y, 30)) return;
      if (fx.wet(x, y)) { fx.splash(x, y, 0.35); return; }
      v.guests.push({ x, y, t: 0, life: 2.4, draw: (ctx, px, py, g) => SP.draw(ctx, 'shot.stuck', 0, px + (g.t < 0.35 ? round(sin(g.t * 70) * 1.2 * (1 - g.t / 0.35)) : 0), py, flip, g.t > 2.1 ? floor((g.t - 2.1) * 80) : 0) });
      fx.burst('ice', x, y, 5, 80, { z: 2 }, ev.a + Math.PI, 0.9);
      fx.traces.cracks(x, y, 9, 17, random());
    },
    shardhit(v, ev) {
      const { fx } = v, { x, y } = ev;
      fx.star(x, y - 8, 7, 20, G.coral, 0.17, ev.a); fx.lamp(x, y - 8, 50, 'rose', 0.8, 0.2);
      fx.burst('ice', x, y, 10, 120, { z: 9, glow: true, g: 260 }, ev.a, 0.9);
    },

    mark(v, ev) { v.fx.front(ev.x, ev.y, ev.a.def.elite ? 46 : 30, G.coral, 0.6, { inward: true, w: 2.4, heat: 170 }); },
    // Up through the ice.
    breach(v, ev) {
      const { fx } = v, { x, y } = ev, big = ev.a.def.elite;
      if (!v.near(x, y, 60)) return;
      fx.shake(big ? 0.5 : 0.2); if (big) fx.stop(0.045);
      fx.splash(x, y, big ? 2 : 0.8, big ? 200 : 120);
      shatter(fx, x, y, big ? 26 : 11, big ? 190 : 130, big ? 8 : 3);
      fx.front(x, y, big ? 50 : 28, big ? G.gold : G.pale, 0.32, { w: big ? 5 : 3, heat: 205, squash: 0.62 });
      fx.lamp(x, y - 16, big ? 120 : 58, big ? 'lamp' : 'storm', 0.8, 0.32);
      if (big) fx.sun(x, y - 20, 11, 90, G.ray, 0.45, { heat: 200 });
    },
    under(v, ev) { const big = ev.a.def.elite; if (v.near(ev.x, ev.y, 40)) { v.fx.splash(ev.x, ev.y, big ? 1.3 : 0.6); v.fx.front(ev.x, ev.y, big ? 40 : 24, G.pale, 0.5, { w: 2, heat: 130, squash: 0.62 }); } },

    // The knife goes round.
    sweep(v, ev) {
      const h = ev.a, { fx } = v, n = 12;
      if (!v.near(h.x, h.y, 60)) return;
      fx.shake(h.hand ? 0.36 : 0.5); fx.stop(0.03);
      fx.lamp(h.x + cos(h.a) * h.r * 0.5, h.y + sin(h.a) * h.r * 0.5 - 6, 110, 'white', 0.7, 0.2);
      for (let i = 0; i <= n; i++) {
        const a = h.a + (i / n - 0.5) * 2 * h.half, x = h.x + cos(a) * h.r * 0.86, y = h.y + sin(a) * h.r * 0.86, b = a - (2 * h.half) / n, wet = fx.wet(x, y);
        fx.burst(wet ? 'sea' : 'sand', x, y, 2, 100, { z: 2 }, a + (h.hand || 0) * 1.2, 0.5);
        if (wet) { if (i & 1) fx.traces.dip(x, y, 3, 90); } else if (i) fx.traces.gouge(h.x + cos(b) * h.r * 0.86, h.y + sin(b) * h.r * 0.86, x, y, 2, 23);
      }
    },
    charge(v, ev) {
      const e = ev.a, { fx } = v, a = atan2(e.ay, e.ax);
      for (let i = 0; i < 7; i++) puff(fx, e.x - e.ax * i * 7 + wild(7), e.y + wild(5), 10 - i * 0.6, 190);
      fx.burst('sand', e.x, e.y, 22, 170, { z: 3 }, a + Math.PI, 0.6); fx.shake(0.34);
      fx.front(e.x, e.y, 46, Z.dust, 0.5, { haze: true, w: 9, heat: 180, squash: 0.5 });
    },
    // Every port of hers at once.
    broadside(v, ev) {
      const e = ev.a, { fx } = v, [x, y] = mouthOf(e);
      fx.shake(0.24); fx.star(x, y, 10, 32, G.coral, 0.2, undefined, { w: 1.6 });
      fx.front(x, y, 48, G.pale, 0.34, { w: 4, heat: 190, squash: 1 }); fx.lamp(x, y, 130, 'storm', 0.9, 0.35);
      for (const h of v.run.hostile) if (h.kind === 'shard' && h.t < 0.03 && h.by === e.def) fx.haze.disc(h.x, h.y - 7, 6, 200, Z.spray, 5, 1.2, 0.8);
    },
    // The pot goes over.
    spill(v, ev) {
      const { fx } = v, { x, y } = ev;
      fx.burst('fire', x, y, 22, 130, { glow: true, z: 26, g: 250 }); fx.lamp(x, y - 8, 100, 'fire', 0.95, 0.5); fx.shake(0.14);
      fx.front(x, y, 30, G.flame, 0.34, { w: 5, heat: 230, squash: 0.7, rough: 0.8 });
      for (let i = 0; i < 4; i++) fx.haze.disc(x + wild(12), y - 10 + wild(6), 9, 170, Z.smoke, 7, 1.3, 0.7);
    },

    // ----------------------------------------------------------- and what the ice does

    // A plate of it gives way. Whatever lay on it goes too.
    broke(v, ev) {
      const { fx } = v, { x, y } = ev, p = ev.a, wide = ice.span[p];
      v.lost.add(p);
      for (const q of fx.pieces) if (q.still && ice.at(q.x, q.y) === p) q.life = min(q.life, 0.12);
      if (!v.near(x, y, 24)) return;
      const rush = v.clock - v.brokeAt < 0.09; // a great many of them together
      v.brokeAt = v.clock;
      fx.traces.dip(x, y, wide * 0.6, 420);
      fx.burst('ice', x, y, rush ? 3 : 8, 90, { z: 2, g: 320 });
      fx.haze.disc(x, y - 2, wide * 0.8, 165, Z.spray, wide * 0.5, 1.3, 0.8);
      if (!rush) { fx.scatter(['chip', 'floe'], x + wild(wide * 0.5), y + wide * 0.2, 3, 50); fx.front(x, y, wide * 1.3, G.pale, 0.3, { w: 1.6, heat: 110, squash: 0.8 }); }
    },
    // It has cracked from one side of the night to the other, and has not opened yet.
    fault(v, ev) {
      const { fx } = v, path = ev.a, n = path.length / 2;
      fx.shake(0.36);
      for (let i = 0; i < n; i += 2) { const x = path[i * 2], y = path[i * 2 + 1]; fx.after((i / n) * 0.45, () => { if (v.near(x, y, 0)) { fx.burst('ice', x, y, 2, 70, { z: 1 }); fx.haze.disc(x, y, 4, 130, Z.spray, 2, 1.3, 0.6); } }); }
    },
    // In goes somebody who will be out again; for those who will not, see `sunk`.
    plunge(v, ev) {
      const e = ev.a, { fx } = v, { x, y } = ev, big = e && e.def.mass > 30;
      fx.splash(x, y, big ? 2.2 : 1.2, big ? 210 : 160); shatter(fx, x, y, big ? 16 : 9, 110, big ? 5 : 2);
      fx.front(x, y, big ? 56 : 34, G.pale, 0.5, { w: 3, heat: 170, squash: 0.62 });
      if (e) { fx.shake(big ? 0.4 : 0.16); return; }
      fx.shake(0.5); fx.stop(0.06); fx.lamp(x, y - 6, 120, 'storm', 0.9, 0.4);
    },
    climb(v, ev) {
      const { fx } = v, { x, y } = ev;
      fx.burst('sea', x, y, 10, 60, { z: 14, g: 280 }); fx.haze.disc(x, y - 2, 8, 170, Z.spray, 4, 1.3, 0.7); puff(fx, x, y, 9, 130);
      fx.traces.stain(x, y, 11, 6, 'wet', 24);
    },
    // Gone, hat and all.
    sunk(v, ev) {
      const e = ev.a, { fx } = v, { x, y } = ev;
      if (!v.near(x, y, 30)) return;
      const { name, frame } = look(e), flip = e.face < 0, tall = SP.get(name).ay + 2, big = e.def.mass > 5, i = frame | 0;
      if (v.guests.length < 36) v.guests.push({ x, y, t: 0, life: 0.7, draw: (ctx, px, py, g) => { const k = g.t / 0.7; SP.draw(ctx, name, i, px + round(sin(g.t * 27) * 1.5 * (1 - k)), py + round(k * 2), flip, 5 + floor(k * k * tall), 'chilled'); } });
      fx.splash(x, y, big ? 1 : 0.34, big ? 130 : 80);
      if (!v.crowded || big) fx.after(0.7, () => { fx.traces.dip(x, y, 4, 260); for (let j = 0; j < 3; j++) fx.bit('ice', x + wild(5), y + wild(3), 0, 0, 0, 14, 0.5, { g: 0 }); });
      if (random() < 0.3) fx.bit('soul', x, y, 8, 0, 0, 30, 1 + random() * 0.4, { g: -14, drag: 0, size: 2, glow: true, home: 0.1 + random() * 6, trail: G.brine });
    },
  };

  // ------------------------------------------------------------- what goes about with them

  Object.assign(about, {
    flenser(v, e, now) { // the point of the knife is never off the ice
      const { fx } = v, side = e.face < 0 ? -1 : 1, x = e.x - side * 27, y = e.y + 2, p = v.past.get(e);
      if (e.state === 'move' && p && Math.hypot(p.x - x, p.y - y) < 30) {
        if (!fx.wet(x, y)) fx.traces.gouge(p.x, p.y, x, y, 1, 21);
        if (now % 5 === 0) fx.bit('ice', x, y, 1, -side * 30, wild(12), 40 + random() * 30, 0.4, { g: 300 });
        if (now % 34 === 0) fx.star(x, y - 2, 4, 6, G.bone, 0.14, 0, { w: 1 });
      }
      v.past.set(e, { x, y });
    },
    whitebear(v, e, now) {
      const { fx } = v, side = e.face < 0 ? -1 : 1, step = floor((e.anim * e.def.fps) / 4), mx = e.x + side * 41, my = e.y - 29;
      if (e.state === 'move' && step !== e.trod) { e.trod = step; fx.traces.stain(e.x + (step & 1 ? 19 : -15) * side, e.y + 1, 7, 4, 'gouge', 20); puff(fx, e.x + (step & 1 ? 19 : -15) * side, e.y, 7, 130); fx.shake(0.07); }
      if (now % (e.state === 'rest' ? 9 : 30) === 0) fx.haze.disc(mx + side * 4, my, 5, 170, Z.spray, 3.4, 1.3, 0.5); // it is still breathing, or something in it is
      if (e.state === 'coil') { // pawing at the snow
        fx.bit('sand', e.x + side * 24, e.y, 2, -side * (60 + random() * 60), wild(20), 60 + random() * 60, 0.45, { size: 2, g: 360 });
        fx.shake(0.05 + 0.12 * clamp(e.t, 0, 1));
      }
    },
    figurehead(v, e, now) { // the gilt comes off her, and frost along with it
      const { fx } = v;
      if (now % 17 === 0) fx.star(e.x + wild(13), e.y - 20 - random() * 40, 4, 6, G.gold, 0.16, 0, { w: 1 });
      if (now % 4 === 0) fx.bit('ice', e.x + wild(14), e.y, 8 + random() * 36, wild(6), 0, -8, 1, { g: 12, drag: 0 });
      if (now % 5 === 0) fx.haze.disc(e.x + wild(11), e.y + wild(2), 4, 110, Z.dust, 2.4, 1.3, 0.5);
    },
    unicorn(v, e, now) {
      const { fx } = v, side = e.face < 0 ? -1 : 1;
      if (e.hidden) { if (now % 9 === 0) fx.star(e.x + wild(22), e.y + wild(9), 4, 6, G.gold, 0.2, 0, { w: 1 }); return; } // the gold of it shows through the ice
      if (now % 3 === 0) fx.bit('sea', e.x + wild(15), e.y, 10 + random() * 24, 0, 0, 0, 0.5, { g: 240 });
      if (now % 7 === 0) fx.star(e.x + side * (14 + random() * 22), e.y - 44 - random() * 40, 4, 7, G.gold, 0.18, 0, { w: 1 });
      if (now % 19 === 0) fx.traces.dip(e.x, e.y + 2, 9, 200);
    },
    narwhal(v, e, now) { if (!e.hidden && now % 5 === 0) v.fx.bit('sea', e.x + wild(9), e.y, 8 + random() * 14, 0, 0, 0, 0.45, { g: 240 }); },
    trypot(v, e, now) { // the fire under the pot has never gone out
      const { fx } = v, turn = now + e.id * 7;
      if (turn % 5 === 0) fx.haze.disc(e.x + wild(6), e.y - 60, 3.6, 120, Z.smoke, 3.4, 1.4, 0.4);
      if (turn % 7 === 0) fx.bit('fire', e.x + wild(13), e.y, 50, wild(10), 0, 26, 0.8, { glow: true, g: -26, drag: 0.4 });
      if (turn % 4 === 0) fx.glow.disc(e.x + wild(9), e.y - 57, 2 + random() * 1.6, 150 + random() * 70, G.flame, 3, 1.5, 0.4);
    },
    breath(v, e, now) { if ((now + e.id * 5) % 19 === 0) v.fx.bit('ice', e.x + wild(8), e.y, 12 + random() * 16, wild(4), 0, -6, 0.8, { g: 10, drag: 0, glow: true }); },
  });

  // ------------------------------------------------------------- what is coming

  // Little coral marks from (x, y) along a, between two distances
  function dotted(dot, x, y, a, from, to, gap, slide, lit) {
    const c = cos(a), s = sin(a);
    for (let r = from + (slide % gap); r < to; r += gap) { const px = round(x + c * r), py = round(y + s * r); dot(px - 1, py - 1, 2, 2, lit ? CORAL_LIT : CORAL); }
  }

  // The way something large means to go: both edges of it, r to each side, and arrowheads running along it as far as k says.
  function lane(dot, x, y, a, r, long, k, set, time) {
    const c = cos(a), s = sin(a), blink = set && ((time * 14) | 0) & 1;
    for (const w of [-1, 1]) dotted(dot, x - s * r * w, y + c * r * w, a, 16, long, 8, set ? 0 : time * 70, blink);
    for (let i = 0; i < 6; i++) {
      const d = 30 + ((i * (long / 6) + time * 190) % (long - 30)), hot = d < long * k;
      for (const w of [-1, 1]) for (let j = 0; j < 7; j++) dot(round(x + c * (d - j) - s * w * j), round(y + s * (d - j) + c * w * j), 1, 1, hot ? CORAL_LIT : CORAL);
    }
  }

  Object.assign(omens, {
    // Where the harpoon will go. He goes on correcting his aim until the line stops creeping.
    aim(dot, e, x, y, time) {
      if (e.state !== 'cast') return;
      const set = e.t > 0.5, blink = set && ((time * 16) | 0) & 1;
      dotted(dot, x, y - 7, atan2(e.ay, e.ax), 14, e.def.range + 60, set ? 6 : 9, set ? 0 : time * 60, blink);
    },
    // The bear will be all the way down there before it can stop.
    charge(dot, e, x, y, time) {
      if (e.state === 'coil') lane(dot, x, y, atan2(e.ay, e.ax), e.r, 343, clamp(e.t / 0.98, 0, 1), e.t > 0.55, time);
    },
    // The ports, before anything comes out of them
    broadside(dot, e, x, y, time) {
      if (e.state !== 'cast' || e.fired || e.verse === 1) return;
      const a = e.aim, c = cos(a), s = sin(a), k = clamp(e.t / 0.85, 0, 1);
      for (let i = 0; i < 11; i++) { const off = (i - 5) * 24 * min(1, k * 2.2), px = round(x - s * off + c * 6), py = round(y + c * off + s * 6) - 7, w = 1 + round(k * 2); dot(px - w, py, w * 2 + 1, 1, CORAL); dot(px, py - w, 1, w * 2 + 1, CORAL); if (k > 0.65 && ((time * 14) | 0) & 1) dot(px - 1, py - 1, 3, 3, CORAL_LIT); }
    },
  });

  const BLADE = [['#1c3f58', 12], ['#6fa8c4', 9], ['#cfeaf4', 6], ['#ffffff', 3]];
  const wayOf = (h) => (h.hand || 1) * (cos(h.a) < 0 ? -1 : 1);
  // Two rows of teeth, meeting.
  function jaws(ctx, h, x, y) {
    const t = clamp((h.t - h.wait) / 0.3, 0, 1), gap = h.half * (1 - outCubic(t * 2.6)), n = 8;
    if (t > 0.86) return;
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const d = h.r * (0.34 + (0.66 * i) / n), a = h.a + s * (gap + 0.02), px = round(x + cos(a) * d), py = round(y + sin(a) * d) - 6, tall = round((9 - i * 0.6) * (1 - t * 0.6)), ox = -sin(h.a) * s, oy = cos(h.a) * s;
      for (let j = 0; j < tall; j++) { ctx.fillStyle = j > tall - 3 ? '#ffffff' : j > tall * 0.4 ? '#cfeaf4' : '#6fa8c4'; const w = max(1, round((tall - j) * 0.45)); ctx.fillRect(round(px - ox * j) - (w >> 1), round(py - oy * j) - (w >> 1), w, w); }
    }
  }
  const HIGH = 7; // whatever is thrown flies at the height of the keeper's middle
  // Something with a point to it, and its shadow on the ice below.
  const thrown = (name, half, light) => ({
    tick(v, h) { if (v.near(h.x, h.y, 10)) v.fx.glow.stroke(h.px - cos(h.a) * half, h.py - HIGH - sin(h.a) * half, h.x - cos(h.a) * half, h.y - HIGH - sin(h.a) * half, 1, 1.7, 60, 128, G.coral); },
    floor(v, F, h, x, y) { F.shade(x, y + 3, half * 0.7 + 2, 3, 0.8); },
    light: (L, h, x, y) => L.add(x, y - HIGH, light, 'rose', 0.55),
    draw: (ctx, h, x, y) => SP.draw(ctx, name, facing(h.a), round(x), round(y - HIGH)),
  });

  Object.assign(threats, {
    spear: thrown('shot.spear', 13, 30),
    shard: thrown('shot.shard', 7, 24),

    // Burning oil. It is not the keeper's own fire: a line of coral runs round it.
    oil: {
      tick(v, h) {
        if (!v.near(h.x, h.y, h.r)) return;
        const { fx } = v, s = min(1, (h.life - h.t) * 2, h.t * 6);
        for (let i = 0; i < 4; i++) { const a = random() * TAU, d = Math.sqrt(random()) * (h.r - 3), w = 1.8 + random() * 2.2; fx.glow.disc(h.x + cos(a) * d, h.y + sin(a) * d * 0.8 - 2, w, (130 + random() * 90) * s, i ? G.flame : G.coral, w * 1.6, 1.5); }
        if (v.ticks % 6 === 0) fx.haze.disc(h.x + wild(10), h.y - 16, 4, 110 * s, Z.smoke, 4, 1.4, 0.5);
        if (v.ticks % 40 === 0) fx.traces.stain(h.x, h.y, h.r * 0.8, h.r * 0.6, 'scorch', 15);
      },
      floor(v, F, h, x, y) { F.shade(x, y, h.r, h.r * 0.8, 1); },
      light: (L, h, x, y) => L.add(x, y - 6, 74 * min(1, (h.life - h.t) * 2), 'fire', 0.8),
      warn(dot, h, x, y, time) {
        if (h.life - h.t < 0.25) return;
        const n = 40, spin = floor(time * 5);
        for (let i = 0; i < n; i++) if (((i + spin) & 3) < 2) { const a = (i / n) * TAU; dot(round(x + cos(a) * h.r), round(y + sin(a) * h.r * 0.8), 2, 1, CORAL); }
      },
    },

    // All the ground that a long knife is about to pass over: it fills up, and then the knife is there.
    // It comes over the top and down in front of him, whichever way he faces, unless it is on its way back.
    // In no hand at all it is a pair of jaws, which close from both sides.
    arc: {
      light(L, h, x, y) { if (!h.up) L.add(x + cos(h.a) * h.r * 0.55, y + sin(h.a) * h.r * 0.55, h.r * 0.8, 'rose', 0.3 + 0.5 * ripe(h)); },
      warn(dot, h, x, y, time) {
        if (h.up) return;
        const k = ripe(h), n = round(h.r * h.half * 0.5), way = wayOf(h), bite = h.hand === 0, beat = ((time * 14) | 0) & 1;
        for (let i = 0; i <= n; i++) { const a = h.a + (i / n - 0.5) * 2 * h.half; dot(round(x + cos(a) * h.r), round(y + sin(a) * h.r), 2, 2, k > 0.7 && beat ? CORAL_LIT : CORAL); }
        for (const s of [-1, 1]) dotted(dot, x, y, h.a + s * h.half, 12, h.r, 5, 0, k > 0.7 && beat);
        // The filling goes the way the knife will
        const lit = k * (bite ? 1 : 2) * h.half, r2 = h.r * h.r;
        for (let j = -h.r; j < h.r; j += 3) for (let i = -h.r + ((j / 3) & 1 ? 2 : 0); i < h.r; i += 4) {
          const d2 = i * i + j * j;
          if (d2 > r2 || d2 < 120) continue;
          const off = GT.util.turn(atan2(j, i), h.a) * way * -1;
          const from = bite ? h.half - Math.abs(off) : off + h.half; // how far round from where it starts
          if (from >= 0 && from < lit) dot(round(x + i), round(y + j), 1, 1, lit - from < 0.16 ? CORAL_LIT : CORAL);
        }
      },
      // The blade, in the moment that it lands
      draw(ctx, h, x, y) {
        if (!h.up) return;
        if (h.hand === 0) { jaws(ctx, h, x, y); return; }
        const t = (h.t - h.wait) / 0.3, way = wayOf(h), head = h.a + way * lerp(-h.half, h.half * 1.1, outCubic(clamp(t / 0.36, 0, 1))), tail = h.a + way * lerp(-h.half, h.half * 1.05, outCubic(clamp((t - 0.25) / 0.7, 0, 1)));
        if (Math.abs(head - tail) < 0.05) return;
        const thin = 1 - clamp((t - 0.5) / 0.5, 0, 1) * 0.7, H = ctx.canvas.height;
        for (const [colour, w] of BLADE) { ctx.fillStyle = colour; crescent(ctx, round(x), round(y) - 6, h.r + 3 - (12 - w) * 0.4, tail, head, w * 1.7 * thin, 1, H); }
      },
    },
  });

  // ------------------------------------------------------------- the place itself

  Object.assign(GT.scenes.hulks, {
    tick(v, run, n) {
      const { fx } = v, k = run.keeper, now = v.ticks;
      v.frost = max(clamp(k.cold / 1.1, 0, 1), v.frost - 0.012 * n); // it comes at once, and goes slowly
      if (k.dunk > 0 && now % 4 < n) { fx.splash(k.x + wild(9), k.y + wild(3), 0.2, 70); fx.bit('ice', k.x + wild(10), k.y, 2, wild(40), wild(20), 60, 0.4); }
      for (const e of run.foes) if (e.dunk > 0 && now % 6 < n && v.near(e.x, e.y, 20)) fx.splash(e.x + wild(e.r), e.y + wild(4), 0.3, 80);
      // Her breath in the cold, more of it when she has been in the water
      if (k.hp > 0 && !(k.dunk > 0) && now % (k.cold > 0 ? 22 : k.moving ? 62 : 104) < n) for (let i = 0; i < 3; i++) fx.haze.disc(k.x + k.face * (7 + i * 3), k.y - 25 - i, 2.2 + i * 0.6, 140, Z.spray, 1.8, 1.3, 0.4);
    },
    before(v, run) { for (const f of run.land.faults) v.ground.warn(f.done ? f.plates.slice(f.done) : f.plates, clamp(f.t / f.wait, 0, 1)); },
    floor(v, F, run, time) {
      for (const f of run.land.faults) F.rift(f.path, f.done / f.plates.length, clamp(f.t / 0.45, 0, 1));
      for (const e of run.foes) { // whoever is on the way to her from below
        if (!e.hidden || !v.near(e.x, e.y, 60)) continue;
        const big = e.def.elite, dx = e.x - e.px, dy = e.y - e.py, a = dx || dy ? atan2(dy, dx) : e.swam || 0, k = e.state === 'coil' ? clamp(e.t / 0.8, 0, 1) : 0;
        e.swam = a; // only for show
        F.beneath(e.x - v.ox, e.y - v.oy, a, lerp(big ? 76 : 48, big ? 54 : 32, k), lerp(big ? 14 : 9, big ? 18 : 12, k), 0.82 + 0.18 * k, (big ? 34 : 20) * (1 - k));
      }
    },
    edge(v, ctx, run) {
      if (!(v.frost > 0)) return;
      if (!v.rime) v.rime = rime(v.stage.W, v.stage.H);
      ctx.globalAlpha = 0.85 * v.frost; ctx.drawImage(v.rime, 0, 0); ctx.globalAlpha = 1;
    },
  });

  // Frost, as it grows in from the edges of a pane of glass: ferns of it, longest in the corners.
  function rime(W, H) {
    const c = document.createElement('canvas'), rng = makeRng(29);
    c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.globalAlpha = 0.5; g.drawImage(GT.vignette(W, H, [122, 178, 196], 0.13), 0, 0); g.globalAlpha = 1;
    const grow = (x, y, a, long, barbs) => {
      for (let i = 0; i < long; i++) {
        const px = round(x + cos(a) * i), py = round(y + sin(a) * i);
        g.fillStyle = i < long * 0.3 ? '#eefaf8' : i < long * 0.65 ? '#b4dce0' : '#78afbc';
        g.fillRect(px, py, 1, 1);
        if (barbs && i % 4 === 2) for (const s of [-1, 1]) grow(px, py, a + s * 1.05, (long - i) * 0.4, false);
      }
    };
    const edge = (length, at) => { for (let i = 0; i < length; i += rng.range(5, 13)) { const corner = Math.pow(Math.abs(i / length - 0.5) * 2, 3), [x, y, a] = at(i); grow(x, y, a + rng.range(-0.5, 0.5), rng.range(6, 17) + corner * rng.range(12, 40), true); } };
    edge(W, (i) => [i, 0, Math.PI / 2]); edge(W, (i) => [i, H - 1, -Math.PI / 2]); edge(H, (i) => [0, i, 0]); edge(H, (i) => [W - 1, i, Math.PI]);
    return c;
  }

  Object.assign(GT.sights, see);
  GT.frozen = { shatter, dotted, lane, facing, thrown };
})(window.GT = window.GT || {});
