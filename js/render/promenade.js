// What the dead of the Unlit Mile do that is worth seeing, what they throw, and how the lamps of the
// place catch, burn and go out. It adds to the tables of blows.js, crew.js and threats.js, and gives
// the scene of the Mile the hooks that scenes.js speaks of.
(function (GT) {
  'use strict';

  const { TAU, clamp, lerp, hash } = GT.util;
  const { G, Z, wild, street, omens, threats } = GT;
  const { pack } = GT.paint;
  const SP = GT.sprites, S = GT.shapes;
  const { poses, LEAVES } = GT.blows, { GREAT, BEARERS, MOUTH, about, windups, puff } = GT.crew, { dotted, lane } = GT.frozen;
  const { CORAL, CORAL_LIT, ripe } = GT.danger;
  const { round, floor, cos, sin, min, max, random, hypot, atan2, PI } = Math;

  // ------------------------------------------------------------- the lamps

  const HEAD = 72; // how far above its foot the flame of a lamp is
  const RX = 28, RY = 24; // the ring of tiles that each stands in: see cobbles.js
  const { REACH, SQUASH, LAMPS } = street;

  // Goes through the lamps that stand in the view, or no more than `pad` outside it: fn(i, x, y), in the world.
  function lamps(v, pad, fn) {
    const { W, H } = v.stage, cx = v.ox + W / 2, cy = v.oy + H / 2;
    for (let i = 0; i < LAMPS; i++) { const x = street.unwrap(street.x[i], cx), y = street.unwrap(street.y[i], cy); if (Math.abs(x - cx) < W / 2 + pad && Math.abs(y - cy) < H / 2 + pad) fn(i, x, y); }
  }
  // Every two that stand side by side, once each, and whichever two stand beside both of them.
  const pairs = [];
  for (const [a, b, c] of street.threes) for (const [p, q, r] of [[a, b, c], [b, c, a], [c, a, b]]) {
    const known = pairs.find((o) => (o.p === p && o.q === q) || (o.p === q && o.q === p));
    if (known) known.thirds.push(r); else pairs.push({ p, q, thirds: [r] });
  }

  const BULBS = [['#fff3bd', '#efb63f', '#7a5220'], ['#ffffff', '#efe0b4', '#75684e'], ['#dcffe0', '#3cb592', '#1c5a50']].map((p) => p.map((h) => pack(h))), WIRE = pack('#5d4a42'), DIM = [pack('#c28a3c'), pack('#6d4c2c')];
  // A string of bulbs from the head of one lamp to the head of another. k: how far along it they burn. hint: it only shows the way to a third.
  function string(sheet, x0, y0, x1, y1, k, time, seed, hint) {
    const d = hypot(x1 - x0, y1 - y0), n = Math.ceil(d), sag = 15, slide = time * 34;
    for (let i = 5; i < n - 5; i++) {
      const u = i / n, x = round(lerp(x0, x1, u)), y = round(lerp(y0, y1, u) + sag * 4 * u * (1 - u)), bulb = i % 10;
      if (hint) { if (bulb < 2 && ((i / 10 | 0) * 10 - slide) % 60 > -20) sheet.dot(x, y, DIM[bulb]); continue; }
      sheet.dot(x, y, WIRE);
      if (bulb !== 1 || u > k) continue;
      const m = (i / 10) | 0, c = BULBS[(m + seed) % 3], dull = hash(m, floor(time * 3), seed) > 0.93 ? 1 : 0; // and one of them is always about to go
      sheet.dot(x, y + 1, c[1]); sheet.dot(x, y + 2, c[dull]); sheet.dot(x, y + 3, c[dull]); sheet.dot(x, y + 4, c[1 + dull]);
      sheet.dot(x - 1, y + 2, c[1 + dull]); sheet.dot(x + 1, y + 2, c[1 + dull]); sheet.dot(x - 1, y + 3, c[1 + dull]); sheet.dot(x + 1, y + 3, c[1 + dull]);
    }
  }

  const RING = [pack('#ffe58a'), pack('#fffbe0'), pack('#a9793a')];
  const guttering = (left, time, i) => (left > 4 ? 1 : 0.62 + 0.38 * (hash(floor(time * 14), i, 5) > 0.24 + (1 - left / 4) * 0.4 ? 1 : 0)); // it struggles, before it goes

  Object.assign(GT.scenes.mile, {
    tick(v, run) {
      const { fx } = v, { land } = run, now = v.ticks;
      lamps(v, 30, (i, x, y) => {
        const top = y - HEAD, turn = now + i * 17, left = land.lit[i];
        if (left > 0) {
          if (turn % 47 === 0) fx.bit('spark', x + wild(4), y, HEAD - 6, wild(9), 0, 8, 1.1, { glow: true, g: 30, drag: 0.4 });
          if (left < 4 && turn % 9 === 0) { fx.bit('fire', x + wild(5), y, HEAD - 4, wild(24), 0, 20, 0.7, { glow: true, g: 130 }); fx.haze.disc(x + wild(3), top - 10, 3, 120, Z.smoke, 3, 1.3, 0.5); }
        } else if (land.hot[i] > 0) {
          if (turn % 11 === 0) fx.haze.disc(x + wild(2), top - 8, 2.4, 90 + land.hot[i] * 9, Z.smoke, 2.6, 1.4, 0.4);
        } else if (land.warm[i] > 0 && turn % 3 === 0) fx.bit('spark', x + wild(5), y, HEAD, wild(18), 0, 14, 0.4, { glow: true, g: 60 });
      });
      for (let i = alight.length - 1; i >= 0; i--) if ((alight[i].t += 1 / 60) > 0.75) alight.splice(i, 1);
      // The gust: first it tears at whatever is alight where it will pass, and then it is there
      for (const g of land.gusts) {
        const c = cos(g.a), s = sin(g.a);
        if (g.t < g.wait) {
          if (now % 3 === 0) lamps(v, 20, (i, x, y) => { const dx = x - g.x, dy = y - g.y; if (land.lit[i] > 0 && Math.abs(dy * c - dx * s) < g.wide) fx.bit('fire', x + wild(4), y, HEAD - 2 + wild(4), c * (110 + random() * 90), s * 90, 6, 0.5, { glow: true, g: 20, drag: 0.4 }); });
          continue;
        }
        for (let i = 0; i < 13; i++) {
          const o = wild(g.wide), back = random() * random() * 170, x = g.x + c * (g.at - back) - s * o, y = g.y + s * (g.at - back) + c * o, long = 26 + random() * 46, up = random() * 44;
          if (!v.near(x, y, 40)) continue;
          if (i < 5) fx.haze.disc(x, y - 4, 9, 170, Z.dust, 6, 1.3, 0.55); // what it drives along the ground in front of it...
          else if (i < 9) fx.glow.stroke(x, y - up, x - c * long, y - up - s * long, 1.1, 0.5, 120, 10, G.pale); // ...the wind itself...
          else fx.haze.stroke(x, y - up, x - c * long, y - up - s * long, 1.6, 0.6, 150, 30, Z.spray);
          if (i < 2) fx.bit('paper', x, y, 6 + random() * 34, c * (250 + random() * 110), s * 220 + wild(40), 20 + wild(40), 1.2, { size: 2, g: 40, drag: 0.4 }); // ...and tickets, programmes, somebody's newspaper
        }
      }
    },

    light(v, L, run, time) {
      const { land } = run;
      for (const { p, t } of alight) if (t > 0) L.fill(p.map((q, i) => q - (i & 1 ? v.oy : v.ox)), 'fire', min(1, t * 14) * (1 - t / 0.75));
      lamps(v, REACH + 8, (i, x, y) => {
        if (land.lit[i] > 0) L.pool(x - v.ox, y - v.oy, land.reach(i), SQUASH, 'gas', 0.86 * guttering(land.lit[i], time, i));
        else if (land.warm[i] > 0) L.add(x - v.ox, y - HEAD - v.oy, 40 + 30 * land.warm[i], 'gas', 0.3 + land.warm[i] * 0.4);
      });
    },

    halo(v, ctx, run, time) {
      const { land } = run;
      lamps(v, 70, (i, x, y) => { if (land.lit[i] > 0) v.weather.halo(ctx, x - v.ox, y - HEAD - v.oy, 1.2 * min(1, land.age[i] * 3) * guttering(land.lit[i], time, i), 54); });
    },

    shine(v, sheet, run, time) {
      const { land } = run, { ox, oy } = v, k = run.keeper;
      for (const o of pairs) {
        const a = land.lit[o.p] > 0, b = land.lit[o.q] > 0;
        if (!a && !b) continue;
        const x0 = street.unwrap(street.x[o.p], k.x), y0 = street.unwrap(street.y[o.p], k.y), x1 = street.unwrap(street.x[o.q], x0), y1 = street.unwrap(street.y[o.q], y0);
        if (!v.near((x0 + x1) / 2, (y0 + y1) / 2, 110)) continue;
        if (a && b) string(sheet, x0 - ox, y0 - HEAD - 8 - oy, x1 - ox, y1 - HEAD - 8 - oy, min(1, min(land.age[o.p], land.age[o.q]) * 3.4), time, o.p, false);
        else { // one more, and three will be alight
          const [from, to] = a ? [o.p, o.q] : [o.q, o.p];
          if (land.hot[to] > 0 || !o.thirds.some((t) => land.lit[t] > 0)) continue;
          if (a) string(sheet, x0 - ox, y0 - HEAD - 8 - oy, x1 - ox, y1 - HEAD - 8 - oy, 1, time, from, true); else string(sheet, x1 - ox, y1 - HEAD - 8 - oy, x0 - ox, y0 - HEAD - 8 - oy, 1, time, from, true);
        }
      }
      // The ring round a dead lamp fills with light as it is about to catch; a glint goes round one that is ready to
      lamps(v, 34, (i, x, y) => {
        if (land.lit[i] > 0) return;
        const px = x - ox, py = y - oy;
        if (land.hot[i] > 0) { if (hash(floor(time * 7), i, 9) < 0.7) { sheet.dot(px, py - HEAD, pack('#e8604c')); sheet.dot(px + 1, py - HEAD, pack('#7a2a2a')); } return; }
        const n = 64, warm = land.warm[i] * n, head = (time * 26 + i * 11) % (n * 1.8);
        for (let j = 0; j < n; j++) {
          const back = head - j, c = j < warm ? RING[(j & 1) ^ (floor(time * 20) & 1)] : back > 0 && back < 5 ? RING[back < 2 ? 1 : back < 3.4 ? 0 : 2] : 0;
          if (c) { const a = (j / n) * TAU - PI / 2; sheet.dot(round(px + cos(a) * RX), round(py + sin(a) * RY), c); if (j < warm) sheet.dot(round(px + cos(a) * RX), round(py + sin(a) * RY) + 1, c); }
        }
      });
    },
  });

  const alight = []; // triangles that have just gone up, for the light they give

  const see = {
    // It catches, and the light runs out over the stones as far as it will ever go.
    lamplit(v, ev) {
      const { fx } = v, { x, y } = ev, top = y - HEAD;
      if (!v.near(x, y, 120)) return;
      if (ev.b) { fx.star(x, top, 8, 34, G.gold, 0.4); fx.lamp(x, top + 20, 150, 'mantle', 0.9, 0.9); fx.burst('spark', x, y, 9, 70, { z: HEAD, glow: true, g: 60 }); return; } // by itself, now that he is out
      fx.front(x, y, REACH, G.gold, 0.44, { w: 5, heat: 214, squash: SQUASH, rough: 0.3 });
      fx.sun(x, top, 11, 84, G.ray, 0.75, { heat: 206, spin: 0.05 }); fx.star(x, top, 8, 28, G.gold, 0.26);
      fx.lamp(x, top + 20, 150, 'mantle', 0.8, 0.5); fx.shake(0.13);
      fx.burst('spark', x, y, 16, 84, { z: HEAD, glow: true, g: 170 });
      for (let i = 0; i < 6; i++) fx.haze.disc(x + wild(20), y + wild(9), 5, 120, Z.dust, 4, 1.3, 0.5); // whatever had settled there
    },
    // Out. How it goes depends on who has seen to it.
    lampout(v, ev) {
      const { fx } = v, { x, y } = ev, top = y - HEAD, how = ev.b;
      if (!v.near(x, y, 120)) return;
      fx.front(x, y, REACH, G.dusk, 0.5, { inward: true, w: 14, heat: 124, squash: SQUASH, rough: 1.1 });
      fx.act(0.9, (k, f) => { if (random() < 0.5) f.haze.disc(x + sin(k * 7) * 3, top - 6 - k * 18, 3 + k * 4, 170 * (1 - k * 0.6), Z.smoke, 3, 1.3, 0.5); });
      fx.star(x, top, 4, 11, G.bone, 0.16, 0, { w: 1.2 });
      if (how === 'wind') { const g = v.run.land.gusts.find((o) => o.t > o.wait), a = g ? g.a : 0; fx.burst('fire', x, y, 14, 190, { z: HEAD, glow: true, g: 90 }, a, 0.35); }
      else if (how === 'moth') fx.burst('moth', x, y, 8, 50, { z: HEAD, g: 60 });
      else if (how === 'hook') { fx.burst('spark', x, y, 16, 90, { z: HEAD, glow: true, g: 260 }); fx.lamp(x, top, 70, 'rose', 0.7, 0.3); }
      else fx.burst('ash', x, y, 6, 40, { z: HEAD, g: 60 });
    },
    // Three of them: the fire runs along the strings first, and then drops into the middle.
    blaze(v, ev) {
      const { fx } = v, p = ev.a, wait = ev.b * 0.1, area = Math.abs((p[2] - p[0]) * (p[5] - p[1]) - (p[4] - p[0]) * (p[3] - p[1])) / 2, many = round(clamp(area / 560, 12, 30) / (fx.thrift ? 2 : 1));
      if (!v.near(ev.x, ev.y, 130)) return;
      alight.push({ p, t: -wait - 0.05 });
      for (let i = 0; i < 6; i += 2) {
        const ax = p[i], ay = p[i + 1], bx = p[(i + 2) % 6], by = p[(i + 3) % 6];
        fx.act(0.3, (k, f) => { const u = min(1, k * 2.4), w = max(0, u - 0.4); f.glow.stroke(lerp(ax, bx, w), lerp(ay, by, w) - 4, lerp(ax, bx, u), lerp(ay, by, u) - 4, 1.6, 3.4, 150 * (1 - k), 235 * (1 - k * 0.6), G.gold); }, wait);
      }
      fx.act(0.46, (k, f) => {
        const up = sin(k * PI), hot = 235 - 90 * k;
        for (let i = 0; i < many; i++) {
          let a = random(), b = random();
          if (a + b > 1) { a = 1 - a; b = 1 - b; }
          const x = p[0] + (p[2] - p[0]) * a + (p[4] - p[0]) * b, y = p[1] + (p[3] - p[1]) * a + (p[5] - p[1]) * b, tall = (12 + random() * 26) * up, big = 1 - k * 0.6;
          f.glow.disc(x, y - 1, (6 + random() * 7) * big, hot * 0.72, G.flame, 7, 1.7, 0.8); // the ground is alight...
          if (i & 1) { f.glow.stroke(x, y, x + wild(4), y - tall, 4.5 * big, 0.8, hot, 60, i % 3 ? G.flame : G.gold); f.glow.stroke(x, y, x, y - tall * 0.5, 2 * big, 0.6, 250, 120, G.gold); } // ...and stands up in tongues
        }
        if (random() < 0.6) f.bit('fire', p[0] + (p[2] - p[0]) * random(), p[1] + (p[5] - p[1]) * random(), 6, wild(20), 0, 60 + random() * 70, 0.8, { glow: true, g: -10, drag: 0.6, size: 2 });
      }, wait + 0.07);
      fx.after(wait + 0.07, () => { fx.shake(0.5); fx.stop(0.04); fx.flash(0.1); fx.lamp(ev.x, ev.y, 190, 'fire', 1, 0.6); fx.lamp(ev.x, ev.y, 120, 'mantle', 0.7, 0.4); });
      for (let i = 0; i < 12; i++) { const a = random() * TAU, r = Math.sqrt(random()) * 62, x = ev.x + cos(a) * r, y = ev.y + sin(a) * r * SQUASH, w = 4 + random() * 7; fx.after(wait + 0.1 + random() * 0.3, () => { if (!fx.wet(x, y)) fx.traces.stain(x, y, w, w * 0.6, 'scorch', 7); }); }
    },
    gust(v, ev) { const { a } = ev.a, { W } = v.stage; for (let i = 0; i < 12; i++) { const x = v.ox + (cos(a) > 0 ? 0 : W) + wild(40), y = v.run.keeper.y + wild(100); v.fx.after(i * 0.12, () => v.fx.haze.stroke(x, y, x + cos(a) * 60, y + sin(a) * 60, 1.2, 0.6, 90, 20, Z.dust)); } },
  };

  // ------------------------------------------------------------- how the dead hold themselves

  Object.assign(poses, {
    // Down on its legs with it, up with the powder, and there it goes.
    pose(e, s, pose) { if (e.state === 'cast') pose.as(s + '.cast', e.t < 0.25 ? 0 : e.t < 0.85 ? 1 : e.t < 1.2 ? 2 : e.t < 1.29 ? 3 : 4); },
    ride(e, s, pose) { if (e.state === 'coil') pose.as(s + '.coil', min(2, e.t * 5)); else if (e.state === 'lunge') pose.as(s + '.lunge', e.t * 14); },
    vault(e, s, pose) {
      if (e.state === 'coil') pose.as(s + '.coil', min(2, e.t * 6)); else if (e.state === 'lunge') pose.as(s + '.vault', min(3, (e.t / e.dur) * 4));
      else if (e.state === 'rest') pose.as(s + '.rest', e.t * 6); else if (e.state === 'cast') pose.as(s + '.hook', e.t < 0.2 ? 0 : e.t < 0.55 ? 1 : 2);
    },
    omnibus(e, s, pose) { if (e.state === 'rest') pose.as(s + '.halt', 0); },
    deal(e, s, pose) { if (e.state === 'cast') pose.as(s + '.deal', min(4, e.t * 6.5)); },
    gallop(e, s, pose) {
      if (e.state === 'coil') pose.as(s + '.coil', min(2, e.t * 5)); else if (e.state === 'rest') pose.as(s + '.rest', e.t * 6);
      else if (e.state === 'lunge') { if (e.plan === 'round') pose.as(s, e.t * 17); else pose.as(s + '.lunge', min(3, (e.t / e.dur) * 4)); }
    },
  });

  Object.assign(LEAVES, {
    stroller0: ['topper', 'cane', 'tweed', 'bone'], stroller1: ['parasol', 'bone', 'arm'], stroller2: ['boater', 'bone', 'arm'],
    balloon0: ['rubber'], balloon1: ['rubber'], balloon2: ['rubber'], moth: ['net'],
    machine: ['panel', 'panel', 'spokes', 'plank', 'arm'], photographer: ['camera', 'tweed', 'bone'], rider: ['spokes', 'tyre', 'skull', 'bone'],
    apprentice: ['rod', 'rod', 'cap', 'skull', 'bone', 'bone', 'boot'], clairvoyant: ['turban', 'card', 'card', 'card', 'card', 'card', 'robe', 'skull', 'bone'],
    omnibus: ['spokes', 'spokes', 'tyre', 'panel', 'panel', 'panel', 'pane', 'pane', 'topper', 'topper', 'boater', 'hoof', 'skull', 'bone', 'bone'],
    galloper: ['hoof', 'hoof', 'hoof', 'saddle', 'gilt', 'gilt', 'gilt', 'rod', 'rod'],
  });

  Object.assign(GREAT, {
    apprentice: { eyes: [12, -36], light: ['candle', 70, 0.34], dark: G.dusk, near: G.gold, specks: 'apprentice' },
    omnibus: { eyes: [90, -44], light: ['violet', 130, 0.5], dark: G.dusk, near: G.deep, specks: 'omnibus' },
    clairvoyant: { eyes: [16, -35], light: ['violet', 96, 0.5], dark: G.dusk, near: G.deep, specks: 'clairvoyant' },
    galloper: { eyes: [32, -67], light: ['lamp', 88, 0.42], dark: G.ray, near: G.gold, specks: 'galloper' },
  });
  BEARERS.rider = { eyes: [13, -34], light: ['violet', 46, 0.5] };
  MOUTH.clairvoyant = [16, -36]; // it is the glass that does the talking

  // ------------------------------------------------------------- what they do

  const HIGH = 7; // whatever is thrown flies at the height of the keeper's middle
  const sideOf = (e) => (e.face < 0 ? -1 : 1);

  Object.assign(windups, {
    // He plants the pole, and leans back on it.
    vault(v, e, side) {
      const { fx } = v, x = e.x - side * 6;
      puff(fx, x, e.y, 7, 170); fx.burst('sand', x, e.y, 6, 60, { z: 2 });
      fx.star(e.x + side * 20, e.y - 62, 4, 14, G.coral, 0.26, 0, { w: 1.5 }); fx.lamp(e.x + side * 20, e.y - 62, 50, 'rose', 0.8, 0.3);
    },
    // Up on its hind legs, as it was carved.
    gallop(v, e, side) {
      const { fx } = v, x = e.x + side * 22, y = e.y - 66;
      for (const [r, wait] of [[24, 0], [34, 0.1], [44, 0.22]]) fx.front(x, y, r, G.gold, 0.36, { w: 2.2, heat: 185, squash: 1, rough: 0.4, wait });
      fx.lamp(x, y, 80, 'rose', 0.85, 0.5); fx.burst('spark', e.x - side * 18, e.y, 12, 110, { z: 2, glow: true, g: 300 }); fx.shake(0.16);
    },
  });

  Object.assign(see, {
    pose(v, ev) { const e = ev.a, { fx } = v, side = sideOf(e); if (!v.near(e.x, e.y, 20)) return; puff(fx, e.x + side * 12, e.y, 5, 140); fx.star(e.x + side * 20, e.y - 22, 4, 9, G.coral, 0.3, 0, { w: 1.2 }); },
    // Hold quite still.
    snap(v, ev) {
      const h = ev.a, { fx } = v, x = h.x + (cos(h.a) < 0 ? -1 : 1) * 2, y = h.y - 41;
      if (!v.near(h.x, h.y, 190)) return;
      fx.flash(0.14); fx.lamp(x, y, 150, 'white', 1, 0.3); fx.star(x, y, 9, 38, G.bone, 0.2, undefined, { w: 1.6 });
      fx.burst('spark', h.x, h.y, 14, 110, { z: 41, glow: true, g: 120 });
      fx.act(0.5, (k, f) => f.haze.disc(x + wild(7 + k * 8), y - 6 - k * 22, 6 + k * 5, 190 * (1 - k * 0.7), Z.smoke, 5, 1.3, 0.7));
    },
    // Two rings on the bell.
    trill(v, ev) {
      const e = ev.a, { fx } = v, side = sideOf(e), x = e.x + side * 9, y = e.y - 40;
      if (!v.near(e.x, e.y, 20)) return;
      for (const [r, wait] of [[9, 0], [15, 0.07], [9, 0.2], [15, 0.27]]) fx.front(x, y, r, G.gold, 0.24, { w: 1.2, heat: 130, squash: 1, wait });
      fx.star(e.x + side * 5, e.y - 52, 4, 10, G.coral, 0.24, 0, { w: 1.2 });
    },
    ride(v, ev) { const e = ev.a, { fx } = v; if (!v.near(e.x, e.y, 20)) return; for (let i = 0; i < 3; i++) puff(fx, e.x - e.ax * i * 7 + wild(4), e.y + wild(3), 6, 170); fx.burst(fx.wet(e.x, e.y) ? 'sea' : 'sand', e.x, e.y, 7, 110, { z: 2 }, atan2(e.ay, e.ax) + PI, 0.6); },

    hook(v, ev) { const e = ev.a, side = sideOf(e); v.fx.after(0.2, () => v.fx.star(e.x + side * 20, e.y - 80, 4, 11, G.bone, 0.3, 0, { w: 1.2 })); },
    vault(v, ev) { const e = ev.a, { fx } = v; fx.burst('sand', e.x, e.y, 12, 100, { z: 2 }); for (let i = 0; i < 3; i++) puff(fx, e.x + wild(8), e.y + wild(3), 7, 170); },
    bound(v, ev) { const e = ev.a, { fx } = v; fx.burst('spark', e.x, e.y, 14, 120, { z: 2, glow: true, g: 300 }); for (let i = 0; i < 4; i++) puff(fx, e.x + wild(14), e.y + wild(4), 8, 180); fx.shake(0.12); },
    // And down.
    land(v, ev) {
      const e = ev.a, { fx } = v, { x, y } = e, horse = e.def.id === 'galloper';
      if (!v.near(x, y, 40)) return;
      fx.shake(horse ? 0.42 : 0.26); fx.stop(horse ? 0.035 : 0.02);
      fx.front(x, y, 38, horse ? G.gold : G.bone, 0.26, { w: 4, heat: 195, squash: 0.86 }); fx.front(x, y, 52, Z.dust, 0.5, { haze: true, w: 8, heat: 170, squash: 0.7 });
      if (fx.wet(x, y)) fx.splash(x, y, 1.1, 140); else { fx.traces.cracks(x, y, horse ? 30 : 20, 22, random()); fx.burst('sand', x, y, 14, 130, { z: 2 }); }
      if (horse) fx.burst('spark', x, y, 18, 170, { z: 2, glow: true, g: 320 });
      fx.lamp(x, y - 6, 70, horse ? 'lamp' : 'rose', 0.7, 0.24);
    },

    // It can be felt in the stones before it can be seen.
    route(v, ev) { const { fx } = v; fx.shake(0.14); fx.after(0.4, () => fx.shake(0.16)); fx.after(0.8, () => fx.shake(0.22)); },
    omnibus(v, ev) { v.fx.shake(0.42); },
    halt(v, ev) {
      const e = ev.a, { fx } = v, side = sideOf(e), x = e.x - side * 30, y = e.y - 26;
      fx.shake(0.4); fx.lamp(x, y, 120, 'violet', 0.9, 0.7); fx.front(e.x, e.y, 100, Z.dust, 0.7, { haze: true, w: 12, heat: 180, squash: 0.5 });
      for (let i = 0; i < 9; i++) puff(fx, e.x + wild(80), e.y + wild(4), 10, 180);
      fx.sun(x, y, 9, 62, G.dusk, 0.9, { heat: 190 });
    },

    deal(v, ev) {
      const e = ev.a, { fx } = v, x = e.x + sideOf(e) * 16, y = e.y - 36;
      fx.star(x, y, 10, 36, G.coral, 0.22, undefined, { w: 1.6 }); fx.front(x, y, 52, G.deep, 0.4, { w: 4, heat: 200, squash: 1 });
      fx.lamp(x, y, 120, 'violet', 0.95, 0.4); fx.shake(0.12); fx.burst('violet', e.x, e.y, 14, 120, { z: 36, glow: true, g: 60 });
    },
    cardhit(v, ev) {
      const { fx } = v, { x, y } = ev;
      fx.star(x, y - HIGH, 6, 18, G.coral, 0.17, ev.a); fx.lamp(x, y - HIGH, 48, 'rose', 0.8, 0.2);
      fx.burst('paper', x, y, 8, 110, { z: 8, g: 160 }); fx.scatter(['card'], x, y, 10, 70);
    },

    rear(v, ev) { const e = ev.a; windups.gallop(v, e, sideOf(e)); },
    canter(v, ev) { const e = ev.a, { fx } = v; for (let i = 0; i < 5; i++) puff(fx, e.x + wild(18), e.y + wild(5), 9, 190); fx.burst('spark', e.x, e.y, 16, 150, { z: 2, glow: true, g: 300 }); fx.shake(0.28); },

    pop(v, ev) {
      const e = ev.a, { fx } = v, { x, y } = e, ramp = ['balloon', 'violet', 'brine'][e.variant];
      if (!v.near(x, y, 30)) return;
      fx.front(x, y, 34, [G.bone, G.deep, G.brine][e.variant], 0.24, { w: 2.6, heat: 190, squash: 0.62 });
      fx.burst(ramp, x, y, v.crowded ? 5 : 11, 130, { z: 34, g: 260 });
      if (v.crowded) return;
      fx.star(x, y - 38, 7, 19, G.bone, 0.13); fx.lamp(x, y - 30, 54, 'white', 0.5, 0.16);
    },
  });

  // ------------------------------------------------------------- what goes about with them

  Object.assign(about, {
    apprentice(v, e, now) { // soot, off the end of the pole and out of the bag
      const { fx } = v, side = sideOf(e), step = floor((e.anim * e.def.fps) / 4);
      if (now % 6 === 0) fx.bit('ash', e.x + side * (e.state === 'move' ? 44 : 14), e.y, 20 + random() * 6, wild(8), 0, 0, 0.7, { g: 60 });
      if (e.state === 'move' && step !== e.trod) { e.trod = step; puff(fx, e.x + wild(5), e.y, 4, 120); }
      if (e.high > 0 && now % 2 === 0) fx.glow.stroke(e.x - side * 4, e.y - e.high - 8, e.x - side * 12, e.y - e.high - 16, 0.8, 0.5, 90, 20, G.pale);
    },
    omnibus(v, e, now) {
      if (e.hidden) return;
      const { fx } = v, side = sideOf(e), p = v.past.get(e);
      if (e.state === 'lunge') {
        fx.shake(0.17);
        for (const wheel of [-62, 2]) { if (now & 1) puff(fx, e.x + side * wheel, e.y - 1 + wild(2), 8, 160); if (p && Math.abs(p.x - e.x) < 30) fx.traces.gouge(p.x + side * wheel, p.y, e.x + side * wheel, e.y, 1, 16); }
        fx.burst(fx.wet(e.x, e.y) ? 'sea' : 'spark', e.x + side * (56 + wild(24)), e.y, 2, 130, { z: 2, glow: !fx.wet(e.x, e.y), g: 320 }, side > 0 ? PI : 0, 0.7);
        if (now % 3 === 0) fx.glow.stroke(e.x - side * 82, e.y - 34 + wild(12), e.x - side * 118, e.y - 34 + wild(12), 1.6, 0.5, 90, 20, G.dusk); // whatever is on board trails out behind
      } else if (now % 3 === 0) fx.haze.disc(e.x + wild(84), e.y + wild(3), 7, 120, Z.murk, 4, 1.3, 0.5); // cold comes off it
      v.past.set(e, { x: e.x, y: e.y });
    },
    clairvoyant(v, e, now) {
      const { fx } = v, x = e.x + sideOf(e) * 16, y = e.y - 35;
      if (now % 3 === 0) fx.glow.disc(e.x + wild(9), e.y - 4 + wild(2), 2.5 + random() * 2, 110, G.ink, 2, 1.4, 0.4);
      if (now % 9 === 0) fx.star(x + wild(6), y + wild(6), 4, 6, now & 1 ? G.brine : G.deep, 0.16, 0, { w: 1 });
      if (now % 14 === 0) fx.bit('violet', x, e.y, 36, wild(9), 0, 12, 1, { glow: true, g: -12, drag: 0, home: 0.1 + random() * 6 });
    },
    galloper(v, e, now) { // sparks wherever a hoof comes down, and gilt off all the rest of it
      const { fx } = v, side = sideOf(e), step = floor((e.anim * e.def.fps) / 4), up = e.high || 0;
      if (now % 9 === 0) fx.star(e.x + wild(20), e.y - up - 24 - random() * 50, 4, 6, G.gold, 0.16, 0, { w: 1 });
      if (e.state === 'move' && step !== e.trod) { e.trod = step; const x = e.x + side * (step & 1 ? 17 : -21); puff(fx, x, e.y, 6, 140); fx.burst('spark', x, e.y, 4, 70, { z: 1, glow: true, g: 300 }); }
      if (up > 0) fx.glow.disc(e.x + wild(18), e.y - up - 10 + wild(8), 3, 130, G.gold, 4, 1.4, 0.5);
      if (e.state === 'rest' && now % 7 === 0) fx.haze.disc(e.x + side * 40, e.y - 54 + wild(3), 4, 150, Z.smoke, 3, 1.3, 0.5);
    },
    machine(v, e, now) { // it has never been dry since
      const { fx } = v, turn = now + e.id * 7, side = sideOf(e);
      if (turn % 7 === 0) fx.bit('sea', e.x - side * 4 + wild(22), e.y, 10 + random() * 20, 0, 0, 0, 0.5, { g: 200 });
      if (turn % 34 === 0) { puff(fx, e.x + side * 34, e.y, 5, 130); fx.traces.stain(e.x - side * 18, e.y, 7, 4, 'wet', 14); }
    },
    photographer(v, e) { // the lens has seen her
      if (e.state !== 'cast' || e.t > 1.2) return;
      const k = e.t / 1.2; v.fx.glow.disc(e.x + sideOf(e) * 20, e.y - 21, 1 + k * 2.4, 90 + 130 * k, G.coral, undefined, 1.8);
    },
    moth(v, e, now) { // it drinks
      if (!(e.lamp >= 0) || (now + e.id * 5) % 15) return;
      const x = street.unwrap(street.x[e.lamp], e.x), y = street.unwrap(street.y[e.lamp], e.y);
      v.fx.bit('spark', x + wild(4), y, HEAD - 3, (e.x - x) * 1.8, (e.y - y) * 1.8, -70, 0.55, { glow: true, g: 0, drag: 0 });
    },
    balloon(v, e, now) { if (e.fuse > 0 && now % 2 === 0) v.fx.star(e.x, e.y - 38, 4, 9, G.bone, 0.09, 0, { w: 1.2 }); },
  });

  // ------------------------------------------------------------- what is coming

  // The way through the air from (x, y) to a place dx, dy from there.
  function arch(dot, x, y, dx, dy, high, time) {
    const n = max(6, round(hypot(dx, dy) / 9)), slide = (time * 5) % 1;
    for (let i = 0; i < n; i++) { const k = (i + slide) / n, px = round(x + dx * k), py = round(y + dy * k - sin(k * PI) * high); dot(px - 1, py - 1, 2, 2, k > 0.8 ? CORAL_LIT : CORAL); }
  }
  Object.assign(omens, {
    ride(dot, e, x, y, time) { if (e.state === 'coil') { const set = e.t > 0.45; dotted(dot, x, y - 3, atan2(e.ay, e.ax), 16, 330, set ? 6 : 9, set ? 0 : time * 60, set && ((time * 16) | 0) & 1); } },
    vault(dot, e, x, y, time) { if (e.state === 'coil' && e.mark) arch(dot, x, y, e.mark.x - e.x, e.mark.y - e.y, 58, time); },
    // Where it means to put its feet: to one place after another, or all the way round her.
    gallop(dot, e, x, y, time) {
      if (e.state !== 'coil') return;
      if (e.plan === 'bounds') { if (e.mark) arch(dot, x, y, e.mark.x - e.x, e.mark.y - e.y, 34, time); return; }
      const n = 88, k = clamp(e.t / 0.6, 0, 1) * n, slide = floor(time * 26);
      for (let i = 0; i < n; i++) {
        const a = e.a0 + (e.way * i * TAU) / n, px = round(x + e.mid.x - e.x + cos(a) * 92), py = round(y + e.mid.y - e.y + sin(a) * 92 * 0.84);
        if (((i - slide) % 11 + 11) % 11 < 6 || i < k) dot(px - 1, py - 1, 2, 2, i < k ? CORAL_LIT : CORAL);
      }
    },
  });

  // The ground in front of a lens, as a list of corners.
  function cone(h, x, y, r) { const p = [x, y]; for (let i = 0; i <= 8; i++) { const a = h.a + (i / 4 - 1) * h.half; p.push(x + cos(a) * r, y + sin(a) * r); } return p; }
  const fresh = (h) => (h.up ? 1 - clamp((h.t - h.wait) / 0.25, 0, 1) : 0);

  Object.assign(threats, {
    snap: {
      light(L, h, x, y) { if (h.up) L.fill(cone(h, x, y, h.r), 'white', fresh(h)); else L.add(x + cos(h.a) * 60, y + sin(h.a) * 60, 90, 'rose', 0.25 + 0.4 * ripe(h)); },
      warn(dot, h, x, y, time) {
        if (h.up) return;
        const k = ripe(h), blink = k > 0.7 && ((time * 16) | 0) & 1;
        for (const s of [-1, 1]) dotted(dot, x, y, h.a + s * h.half, 14, h.r, 6, 0, blink);
        for (let i = 0; i <= 26; i++) { const a = h.a + (i / 13 - 1) * h.half; dot(round(x + cos(a) * h.r) - 1, round(y + sin(a) * h.r) - 1, 2, 2, blink ? CORAL_LIT : CORAL); }
        for (let r = 22, row = 0; r < h.r - 4; r += 9, row++) { // it fills up from the lens outwards
          const edge = k * h.r * 1.15 - r;
          if (edge < 0) break;
          const n = max(1, round((r * h.half * 2) / 11)), big = edge < 20 ? 2 : 1;
          for (let i = 0; i < n; i++) { const a = h.a + ((i + (row & 1 ? 0.25 : 0.75)) / n - 0.5) * 2 * h.half; dot(round(x + cos(a) * r), round(y + sin(a) * r), big, big, big > 1 ? CORAL_LIT : CORAL); }
        }
      },
      draw(ctx, h, x, y) {
        const k = fresh(h);
        if (k <= 0) return;
        ctx.globalCompositeOperation = 'lighter';
        for (const [r, a, colour] of [[h.r, 0.2, '#ffe9b0'], [h.r * 0.74, 0.18, '#fff0c8'], [h.r * 0.48, 0.22, '#fff6da'], [h.r * 0.24, 0.3, '#ffffff']]) { ctx.globalAlpha = a * k; ctx.fillStyle = colour; S.poly(ctx, cone(h, x, y, r), 0, ctx.canvas.height); }
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
      },
    },

    // Everything between these lines will have an omnibus on it.
    route: {
      warn(dot, h, x, y, time) { lane(dot, x, y, h.a, h.r, h.len, ripe(h), h.t > 0.6, time); },
    },

    // Fire, where a gilded hoof has been.
    hoof: {
      tick(v, h) {
        if (!v.near(h.x, h.y, 14)) return;
        const { fx } = v, up = h.t - h.wait, s = min(1, (h.life - h.t) * 2.4);
        if (up < 0) { if (v.ticks % 4 === 0) fx.bit('spark', h.x + wild(5), h.y + wild(3), 1, 0, 0, 40, 0.3, { glow: true }); return; }
        if (up < 0.02) fx.burst('spark', h.x, h.y, 4, 80, { z: 2, glow: true, g: 300 });
        fx.glow.disc(h.x + wild(4), h.y + wild(2.6) - 1, 2.4 + random() * 2.4, (140 + random() * 80) * s, random() < 0.3 ? G.coral : G.flame, 4, 1.5, 0.7);
        if ((v.ticks + round(h.x)) & 1) { const x = h.x + wild(5); fx.glow.stroke(x, h.y, x + wild(2), h.y - 7 - random() * 9, 2.2, 0.6, 210 * s, 60, G.gold); }
      },
      floor(v, F, h, x, y) { if (h.t > h.wait) F.shade(x, y, 9, 6, 1); },
      light(L, h, x, y) { if (h.t > h.wait) L.small(x, y - 4, 34, 'fire', 0.6 * min(1, (h.life - h.t) * 2.4)); },
      warn(dot, h, x, y) { if (h.life - h.t > 0.25) for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; dot(round(x + cos(a) * h.r), round(y + sin(a) * h.r * 0.84), 1, 1, h.t < h.wait ? CORAL_LIT : CORAL); } },
    },

    card: {
      tick(v, h) { if (h.t > h.wait + 0.02 && v.near(h.x, h.y, 10)) v.fx.glow.stroke(h.px, h.py - HIGH, h.x, h.y - HIGH, 1.4, 2, 60, 112, G.coral); },
      floor(v, F, h, x, y) { if (h.t > h.wait) F.shade(x, y + 3, 6, 3, 0.7); },
      light(L, h, x, y) { if (h.t > h.wait) L.small(x, y - HIGH, 26, 'rose', 0.55); },
      warn(dot, h, x, y, time) { // it has stopped, and is making up its mind
        const t = h.t - h.wait, { HANG } = GT.card, set = t > HANG - 0.25;
        if (h.way === 'turn' && t > 0.55 && t < HANG && h.aim !== undefined) dotted(dot, x, y - HIGH, h.aim, 12, 130, set ? 6 : 9, set ? 0 : time * 60, set && ((time * 16) | 0) & 1);
      },
      draw(ctx, h, x, y) { const t = h.t - h.wait; if (t > 0) SP.draw(ctx, 'shot.card' + (floor(t * 5 + h.suit) & 1), round(((t * 13 + h.a) / TAU) * 16) & 15, round(x), round(y - HIGH)); },
    },
  });

  Object.assign(GT.sights, see);
})(window.GT = window.GT || {});
