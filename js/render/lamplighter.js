// The Lamplighter: a coat, a lantern and a pole, up on two stilts. There is no picture of him walking, or of
// anything else that he does. He is put together out of his pieces for every frame, from where his feet stand
// upon the street and what his hands are about. His rules are in sim/lamplighter.js.
// What the view asks of the master of a place is set down at the foot of belfry.js.
(function (GT) {
  'use strict';

  const { TAU, clamp, lerp, smooth, outCubic, turn } = GT.util;
  const { G, Z, wild, threats, omens } = GT;
  const { CORAL, CORAL_LIT, ripe } = GT.danger, { dotted } = GT.frozen;
  const { pack } = GT.paint;
  const SP = GT.sprites, S = GT.shapes;
  const { PI, cos, sin, round, floor, min, max, abs, random, atan2, hypot, acos, sqrt } = Math;

  const HIP = 66, TRUNK = 58; // from the ground to his hips when he stands at ease, and from there to his shoulders
  const UPPER = 25, LOWER = 27, REACH = 138; // his arm above and below the elbow, and the length of the pole
  const FLAME = 72; // how far above its foot the flame of a lamp is
  const TAKE = 0.34; // how long one of his great strides takes
  const LINK = 250; // how far out he can set a foot down without letting go of it
  const STANCE = [[17, -2], [-16, 3]]; // where his feet would like to be: the far one, and the near one
  const PANE = [pack('#ffcf6a'), pack('#a5641f')];

  const sideOf = (e) => (e.face < 0 ? -1 : 1);
  const own = (a, side) => (side > 0 ? a : PI - a); // an angle on the street, as he sees it when he faces right

  // ------------------------------------------------------------- sticks

  // outline, then from the dark side of it to the light
  const WOOD = ['#180f12', '#523527', '#785235', '#a07848', '#c9a468'], FAR = ['#120b0e', '#31201c', '#4a3024', '#654330', '#785235'];
  const IRON = ['#0c0e13', '#2f353d', '#4c555c', '#778184', '#abb3b0'], BRASS = ['#26160f', '#54331b', '#8b5e28', '#c2953e', '#ecce73'];
  const across = (u) => (u < 0.2 ? 3 : u < 0.46 ? 4 : u < 0.66 ? 3 : u < 0.86 ? 2 : 1);
  // A round stick from one point to another, w0 to w1 pixels to each side of its middle, with the light on its left or its top.
  function rod(ctx, x0, y0, x1, y1, w0, w1, tones) {
    const steep = abs(y1 - y0) >= abs(x1 - x0);
    if (steep ? y1 < y0 : x1 < x0) { [x0, x1] = [x1, x0]; [y0, y1] = [y1, y0]; [w0, w1] = [w1, w0]; }
    const from = round(steep ? y0 : x0), to = max(from + 1, round(steep ? y1 : x1)), n = to - from;
    const box = steep ? (at, l, long, wide) => ctx.fillRect(l, at, wide, long) : (at, l, long, wide) => ctx.fillRect(at, l, long, wide);
    const runs = [];
    for (let i = 0, last = null; i < n; i++) {
      const u = (i + 0.5) / n, mid = steep ? lerp(x0, x1, u) : lerp(y0, y1, u), w = lerp(w0, w1, u), l = round(mid - w), wide = max(2, round(w * 2));
      if (last && last[1] === l && last[3] === wide) last[2]++; else runs.push(last = [from + i, l, 1, wide]);
    }
    ctx.fillStyle = tones[0];
    const first = runs[0], end = runs[runs.length - 1];
    box(first[0] - 1, first[1], 1, first[3]); box(end[0] + end[2], end[1], 1, end[3]);
    for (const [at, l, long, wide] of runs) box(at, l - 1, long, wide + 2);
    for (let c = 0; c < 8; c++) {
      let any = false;
      for (const [at, l, long, wide] of runs) if (c < wide) { if (!any) any = true; ctx.fillStyle = tones[across((c + 0.5) / wide)]; box(at, l + c, long, 1); }
      if (!any) break;
    }
  }
  function knob(ctx, x, y, r) { x = round(x); y = round(y); ctx.fillStyle = BRASS[0]; S.disc(ctx, x, y, r + 1); ctx.fillStyle = BRASS[2]; S.disc(ctx, x, y, r); ctx.fillStyle = BRASS[4]; ctx.fillRect(x - r + 1, y - r + 1, max(1, r - 1), max(1, r - 1)); }

  // From the hip to where the foot is. Within a stride it is a plain stilt; further out it has a knee to it, high up, and comes down
  // from there. Nobody has ever made out how much of him there is in that coat.
  const bent = (dx, dy) => smooth((hypot(dx, dy) - 92) / 60);
  function leg(ctx, hx, hy, fx, fy, tones, side) {
    const dx = fx - hx, dy = fy - hy, bend = bent(dx, dy), u = 0.62 + 0.2 * bend, kx = lerp(hx, fx, u), ky = lerp(hy, fy, 0.62) - bend * (hypot(dx, dy) * 0.5 + 40);
    if (bend > 0) { rod(ctx, hx, hy, kx, ky, 2.4, 2.2, tones); rod(ctx, kx, ky, fx, fy - 2, 2.2, 2, tones); knob(ctx, kx, ky, 3); } else rod(ctx, hx, hy, fx, fy - 2, 2.4, 2, tones);
    rod(ctx, fx, fy - 8, fx, fy, 2.4, 2.8, IRON);
    const q = bend > 0 ? 0.3 : 0.24;
    SP.boss(ctx, 'boot', 0, round(lerp(hx, bend > 0 ? kx : fx, q)) + 2 * side, round(lerp(hy, bend > 0 ? ky : fy, q)) + 1, side < 0, false);
  }

  // ------------------------------------------------------------- how he holds himself

  // Everything as if he faced right, and counted from between his shoulders:
  //   hx, hy      his near hand, on the pole
  //   a, up, b    which way the pole points from there, how much of it is beyond the hand, and how much is behind
  //   gap         how much further along it his far hand is
  //   nx, ny, nk  a near hand that has let go: where it is, and how far it has let go. f the same for the far one
  //   lean, dip, nod   how far he leans out, how far he has sunk down, and how far he hangs his head
  //   open        how wide open his coat is            k   how quickly he gets to all this
  const EASE = { hx: 24, hy: 26, a: -1.43, up: 80, b: 58, gap: 22, nx: -24, ny: 30, nk: 0, fx: 34, fy: 20, fk: 0, lean: 0, dip: 0, nod: 0, open: 0, k: 0.2 };
  const hold = (o) => Object.assign({}, EASE, o);
  // Reaches for a point with the end of the pole. x, y: from between his feet.
  function reach(s, x, y, o) {
    const p = hold(o), dx = x - p.lean - p.hx, dy = y + s.H - p.dip + TRUNK - p.hy, far = hypot(dx, dy);
    p.a = atan2(dy, dx); p.up = clamp(far - 12, 14, 150);
    if (o.b === undefined) p.b = clamp(REACH - p.up, 24, 88);
    return p;
  }
  // The butt of the pole goes down upon the street. left: how long until then.
  const stamp = (s, left) => (left > 0.09 ? hold({ hx: 22, hy: -14, a: -1.5, b: 96, up: 42, gap: 20, lean: -4, dip: -5, k: 0.22 }) : hold({ hx: 27, hy: s.H - 9 + TRUNK - 96, a: -1.57, b: 96, up: 42, gap: 20, lean: 5, dip: 9, k: 0.62 }));

  function intent(e, s, run, time) {
    const { t, done } = e, p = e.phase || 0;
    switch (e.state) {
      case 'douse': {
        if (done < 2) return hold({ hx: 27, hy: 20, a: -0.95, up: 74, b: 64, lean: 5 + min(7, s.speed * 0.05) });
        if (t > 0.66) return hold({ hx: 21, hy: 14, a: -1.95, lean: -4, k: 0.16 });
        const St = GT.street, x = (St.unwrap(St.x[e.lamp], e.x) - e.x) * s.side, y = St.unwrap(St.y[e.lamp], e.y) - e.y - FLAME;
        return reach(s, x, y - (t < 0.36 ? 22 : -4), { hx: -13, hy: 17, gap: 26, lean: 7, dip: 4, k: t < 0.36 ? 0.24 : 0.5 }); // like somebody bending over a billiard table
      }
      case 'sweep': {
        const h = run.hostile.find((o) => o.kind === 'arc' && o.from === e);
        let quick = 0.2;
        if (h) { // back as far as it will go, and then all the way round
          const way = (h.hand || 1) * (cos(h.a) < 0 ? -1 : 1), u = clamp((h.t - h.wait + 0.03) / 0.13, 0, 1);
          s.swing = h.a + way * lerp(-1.35 - 0.3 * min(1, h.t / h.wait), 1.4, outCubic(u));
          if (u > 0) quick = 0.85;
        } else if (t < 0.32) s.swing = (e.aim || 0) - 0.9;
        const g = own(s.swing || 0, s.side), c = cos(g), q = sin(g);
        return reach(s, c * 116, q * 110 - 12, { hx: 10 + c * 13, hy: 29 + max(0, q) * 9, gap: 19, b: 40, lean: c * 8, dip: 8 + max(0, q) * 6, k: quick });
      }
      case 'stilts': return hold({ hx: -17, hy: 23, a: 0.05 + 0.14 * sin(t * 8.7), up: 78, b: 58, gap: 34, lean: 3 * sin(t * 8.7 + 1), dip: -4, k: 0.3 }); // a rope-dancer
      case 'mantles': return hold({ hx: 34, hy: 19, a: -1.5, gap: 0, nx: t < 0.5 ? -28 : -44, ny: t < 0.5 ? 32 : 8, nk: 1, open: clamp((t - 0.16) / 0.2, 0, 1) * clamp((1.24 - t) / 0.2, 0, 1), lean: t < 0.5 ? -6 : 5, k: 0.26 });
      case 'mains': return t < 0.95 ? stamp(s, 0.45 - t) : EASE;
      case 'star': {
        const n = 3 + p, since = (t - 0.5) % 0.78, over = t > 0.5 + (n - 1) * 0.78;
        return t < 0.5 ? stamp(s, 0.5 - t) : over && since > 0.4 ? EASE : stamp(s, since < 0.3 || over ? 0 : 0.78 - since);
      }
      case 'glare': { const b = s.H + TRUNK - 12; return hold({ hx: 36, hy: 12, a: -1.55, b, up: REACH - b, gap: 0, nx: done ? -17 : -8, ny: done ? -30 : -24, nk: 1, lean: -3, nod: done ? -2 : 2 }); } // with one hand on its little door
      case 'dusk': return hold({ hx: 41, hy: 6, a: -1.3, gap: 0, nx: -43, ny: 9 + 2 * sin(time * 5), nk: 1, open: clamp((t - 0.2) / 0.25, 0, 1), dip: -7, nod: 3 });
      case 'blackout': {
        if (done < 2) return hold({ hx: 27, hy: 28, gap: 14, nx: 7, ny: -27, nk: 1, lean: 3, dip: 12 * smooth(t / 0.7), nod: 5 }); // turns himself down
        const q = t - e.up;
        return q < 0.55 ? hold({ hx: -17, hy: 30, a: 0.04, up: 78, b: 58, gap: 34, dip: 25 * (1 - smooth(q / 0.5)), k: 0.6 }) : EASE;
      }
      case 'round': return hold({ hx: 27, hy: -4 + 11 * sin(t * 15), a: -1.57 + 0.16 * sin(t * 7.5), b: 78, up: 60, gap: 16, nx: -27, ny: 20, nk: 1, lean: -3, dip: -3 + 3 * sin(t * 15), k: 0.45 }); // as in front of a band
      case 'reel': return hold({ hx: 20 + 9 * sin(t * 13), hy: 12 + 12 * sin(t * 9.3), a: -1.75 + 0.7 * sin(t * 7.1), gap: 0, nx: -37 + 6 * sin(t * 11), ny: -6 + 17 * sin(t * 12.4), nk: 1, lean: 8 * sin(t * 6.7), dip: 5, nod: 3 * sin(t * 15), k: 0.3 });
    }
    return hold({ hy: 26 + s.bob * 2, a: -1.43 + s.bob * 0.05, lean: clamp(s.vx * s.side * 0.07, -7, 9), nod: s.bob });
  }

  // ------------------------------------------------------------- where his feet are

  const foot = (e, i, side) => ({ x: e.x + STANCE[i][0] * side, y: e.y + STANCE[i][1], z: 0, t: 1, dur: 1, high: 0, x0: 0, y0: 0, x1: 0, y1: 0, far: false, rest: 0 });
  const stand = (e) => { const side = sideOf(e); return { side, feet: [foot(e, 0, side), foot(e, 1, side)], H: HIP, vx: 0, vy: 0, speed: 0, bob: 0, swing: 0, flame: 1, shine: 0, bars: 0, drop: 0, hurt: false, at: 0, v: null, pose: Object.assign({}, EASE) }; };
  function step(f, x, y, dur, high, far) { f.x0 = f.x; f.y0 = f.y; f.x1 = x; f.y1 = y; f.t = 0; f.dur = dur; f.high = high; f.far = far; f.rest = 0; }

  // A foot comes down: more of a noise in water, and more of one if it was meant for somebody.
  function plant(v, f) {
    if (f.far || !v.near(f.x, f.y, 20)) return; // the rules say when that is
    const { fx } = v, { x, y } = f;
    if (fx.wet(x, y)) { fx.splash(x, y, 0.3, 60); fx.traces.dip(x, y, 6, 240); } else { fx.haze.disc(x, y - 1, 5, 150, Z.dust, 3, 1.3, 0.5); fx.traces.stain(x, y, 3, 2, 'gouge', 24); }
    fx.shake(0.05);
  }

  function stride(v, e, s, n) {
    const { feet } = s, dt = n / 60;
    let vx = (e.x - e.px) * 60, vy = (e.y - e.py) * 60;
    if (hypot(vx, vy) > 900) { vx = vy = 0; } // put down somewhere else altogether
    s.vx += (vx - s.vx) * 0.16; s.vy += (vy - s.vy) * 0.16; s.speed = hypot(s.vx, s.vy);
    for (const f of feet) {
      if (f.rest > 0) f.rest -= dt;
      if (f.t >= 1) continue;
      f.t = min(1, f.t + dt / f.dur);
      if (f.far) { // up, across, and straight down
        const k = smooth(f.t / 0.72), up = f.t < 0.4 ? outCubic(f.t / 0.4) : 1 - smooth((f.t - 0.72) / 0.28) ** 2;
        f.x = lerp(f.x0, f.x1, k); f.y = lerp(f.y0, f.y1, k); f.z = f.high * up;
      } else { const k = smooth(f.t); f.x = lerp(f.x0, f.x1, k); f.y = lerp(f.y0, f.y1, k); f.z = f.high * sin(PI * f.t); }
      if (f.t >= 1) { f.z = 0; plant(v, f); }
    }
    if (feet[0].t < 1 || feet[1].t < 1) return;
    const poised = e.state === 'stilts' && e.t > 0.3 && e.t < 0.4 + (5 + (e.phase || 0) * 2) * 0.36 + 0.3; // he is choosing where to put them
    const quick = clamp(0.32 - s.speed / 800, 0.14, 0.32), want = (i) => [e.x + STANCE[i][0] * s.side + s.vx * quick * 1.15, e.y + STANCE[i][1] + s.vy * quick * 1.15];
    let worst = -1, most = poised ? 130 : s.speed > 12 ? 19 : 13;
    feet.forEach((f, i) => { if (f.rest > 0) return; const [x, y] = want(i), d = hypot(f.x - x, f.y - y); if (d > most) { most = d; worst = i; } });
    if (worst < 0) return;
    const [x, y] = want(worst);
    if (most > 420) { feet[worst].x = x; feet[worst].y = y; } else step(feet[worst], x, y, most > 60 ? 0.26 : quick, 7 + min(46, most * 0.3), false);
  }

  // One of his feet goes to where the rules say that a stilt will come down, if there is one to spare.
  function lend(e, s, h) {
    if (h.leg !== undefined || h.wait - h.t > TAKE) return;
    h.leg = -1; // only for show, as is everything of his but his rules
    if (e.hidden || hypot(h.x - e.x, h.y - e.y) > LINK) return;
    const { feet } = s, i = h.side > 0 ? 0 : 1, free = (k) => !(feet[k].t < 1 && feet[k].far) && !(feet[k].rest > 0), j = free(i) ? i : free(1 - i) ? 1 - i : -1, other = feet[1 - j];
    if (j < 0 || other.t < 1 && other.far) return;
    if (other.t < 1) other.dur *= 0.4; // the other had better be down by then
    h.leg = j;
    step(s.feet[j], h.x, h.y, max(0.12, h.wait - h.t), 70 + 0.2 * hypot(h.x - e.x, h.y - e.y), true);
    s.feet[j].rest = h.wait - h.t + 0.2;
  }

  // ------------------------------------------------------------- himself

  function joint(sx, sy, hx, hy) {
    const d = clamp(hypot(hx - sx, hy - sy), LOWER - UPPER + 1, UPPER + LOWER - 1), g = atan2(hy - sy, hx - sx), q = acos(clamp((UPPER * UPPER + d * d - LOWER * LOWER) / (2 * UPPER * d), -1, 1));
    const ex = sx + cos(g + q) * UPPER, ey = sy + sin(g + q) * UPPER, a = atan2(sy + sin(g) * d - ey, sx + cos(g) * d - ex);
    return [g + q, a, ex, ey];
  }
  const part = (a) => round((a / TAU) * 32) & 31;
  const lantern = (s) => [s.side * (s.pose.lean + 1 + s.pose.nod * 0.4), -(s.H - s.pose.dip + TRUNK) - 50]; // from between his feet, on the screen

  // x, y: where he stands on the screen. lit: only what of him gives light.
  function puppet(ctx, e, s, x, y, time, lit) {
    const { side, pose: p, feet, v } = s, flip = side < 0, h = s.hurt ? 'hurt.' : '', Y = s.drop - (s.H - p.dip + TRUNK), X = p.lean;
    const piece = (name, i, lx, ly) => SP.boss(ctx, name, i, x + round(side * lx), y + round(ly), flip, lit);
    const open = p.open > 0.12, head = s.flame < 0.25 ? 'out' : s.shine > 0.3 ? 'glare' : 'head', c = cos(p.a), q = sin(p.a);
    const n = [lerp(X + p.hx, X + p.nx, p.nk), Y + lerp(p.hy, p.ny, p.nk)], f = [lerp(X + p.hx + c * p.gap, X + p.fx, p.fk), Y + lerp(p.hy + q * p.gap, p.fy, p.fk)];
    if (!lit) {
      const hip = Y + TRUNK, at = (i) => [round(feet[i].x) - v.ox, round(feet[i].y) - v.oy - round(feet[i].z) + s.drop];
      leg(ctx, x + side * (X * 0.5 + 6), y + hip, ...at(0), FAR, side);
      const far = joint(X + 9, Y + 3, ...f);
      piece(h + 'arm0', part(far[0]), X + 9, Y + 3); piece(h + 'arm1', part(far[1]), far[2], far[3]);
      leg(ctx, x + side * (X * 0.5 - 5), y + hip, ...at(1), WOOD, side);
    }
    if (!lit || !(e.state === 'dusk')) { if (open) piece(h + 'open', min(2, p.open * 2.99), X * 0.6, Y); else piece(h + 'coat', e.anim * 6, X * 0.6, Y); }
    const near = joint(X - 8, Y + 4, ...n);
    if (!lit) { piece(h + 'arm0', part(near[0]), X - 8, Y + 4); piece(h + 'cape', e.anim * 6, X, Y); }
    piece(h + head, time * (head === 'glare' ? 8 : 9), X + 1 + p.nod * 0.4, Y - 8 + max(0, p.nod) * 0.6);
    if (lit) return;
    const gx = X + p.hx, gy = Y + p.hy, on = (d) => [x + side * (gx + c * d), y + gy + q * d];
    if (s.pole !== false) {
      const [bx, by] = on(-p.b), [tx, ty] = on(p.up);
      rod(ctx, bx, by, tx, ty, 1.5, 1.6, WOOD);
      for (const d of [8 - p.b, 10, p.up * 0.76]) knob(ctx, ...on(d), 2);
      piece('hook', part(p.a), gx + c * (p.up + 2), gy + q * (p.up + 2));
    }
    piece(h + 'arm1', part(near[1]), near[2], near[3]);
  }

  // Three moths that have never left him.
  function company(ctx, s, x, y, time) {
    const [lx, ly] = lantern(s);
    if (s.flame < 0.25) return;
    for (let i = 0; i < 3; i++) {
      const a = time * (2.3 + i * 0.7) + i * 2.1, r = 21 + 7 * sin(time * 1.9 + i * 4), wide = ((time * 16 + i * 3) | 0) & 1 ? 3 : 1;
      ctx.fillStyle = i ? '#cdb394' : '#f6ead0';
      ctx.fillRect(round(x + lx + cos(a) * r) - (wide >> 1), round(y + ly + s.drop + sin(a * 1.3) * r * 0.55), wide, 1);
    }
  }

  function draw(ctx, e, time, lit) {
    const s = e.show;
    if (!s || !s.v || e.hidden) return;
    puppet(ctx, e, s, e.sx, e.sy, time, lit);
    if (!lit) return;
    company(ctx, s, e.sx, e.sy, time);
    if (e.flash > 0.03) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = e.flash > 0.066 ? 0.34 : 0.15; puppet(ctx, e, s, e.sx, e.sy, time, false); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
  }

  function light(L, e, ox, oy, time) {
    const s = e.show;
    if (!s) return;
    const [lx, ly] = lantern(s), x = e.x - ox + lx, y = e.y - oy + ly, flick = ((time * 12) | 0) % 3 * 4, k = min(1.2, s.flame);
    if (k > 0.05) { L.add(x, y, (128 + flick) * (0.6 + 0.4 * k), 'lamp', 0.85 * k); L.add(x, y, 56, 'white', 0.4 * k); L.add(e.x - ox, e.y - oy - 26, 104, 'hearth', 0.5 * k); }
    if (s.shine > 0.02) beams(L, e.x - ox, e.y - oy, s, 0.4 + 0.24 * s.pulse);
  }
  // What comes out of the lantern when it stands open: light in four fans, and between them the shadows of its bars.
  const FAN = PI / 4 - 0.32;
  function beams(L, x, y, s, strength) {
    for (let i = 0; i < 4; i++) {
      const m = s.bars + PI / 4 + (i * TAU) / 4, fan = [];
      for (const [r, w] of [[430, 1], [250, 0.95]]) {
        fan.length = 0; fan.push(x + cos(m) * 10, y + sin(m) * 10);
        for (let j = -2; j <= 2; j++) fan.push(x + cos(m + (j / 2) * FAN * w) * r, y + sin(m + (j / 2) * FAN * w) * r);
        L.fill(fan, r > 300 ? 'gas' : 'lamp', strength * s.shine);
      }
    }
  }
  function mirrored(F, e) { const s = e.show; if (!e.hidden && s && s.flame > 0.3) F.reflect(e.sx + s.side * s.pose.lean, e.sy + 6, 7, 96, PANE[0], PANE[1]); }
  // The ends of his stilts take very little room; the rest of him is a long way up.
  function under(F, e, ox, oy, time) {
    const s = e.show;
    if (!s || !s.v) return;
    if (e.hidden) { const k = smooth((e.t - 1) / 1.6); F.shade(e.x - ox, e.y - oy, 14 + 34 * k, 9 + 24 * k, 0.3 + 0.4 * k); return; } // he is up there, and coming nearer
    F.shade(e.x - ox, e.y - oy, 30, 11, 0.34);
    for (const f of s.feet) if (f.t >= 1) F.foot(round(f.x - ox), round(f.y - oy), 12, s.v.fx.wet(f.x, f.y), time * 5 + f.x0); else F.shade(f.x - ox, f.y - oy, 6 + f.z * 0.05, 3 + f.z * 0.03, 0.8 * (1 - min(0.6, f.z / 160)));
  }

  // ------------------------------------------------------------- sixty times a second

  function settle(s, p, n) { // moves him towards a pose
    const k = 1 - (1 - p.k) ** n, now = s.pose;
    for (const key in EASE) if (key !== 'k') now[key] += (key === 'a' ? turn(now.a, p.a) : p[key] - now[key]) * k;
  }
  // How far up his hips are: down when his feet are apart, as with a pair of compasses.
  function sinking(e, s, n) {
    let H = HIP + 3;
    for (const f of s.feet) { const d = abs(f.x - e.x); if (f.t >= 1 && d < 64) H = min(H, sqrt(74 * 74 - d * d) - 3); }
    s.H += (H - s.H) * (1 - 0.76 ** n);
    const up = s.feet.findIndex((f) => f.t < 1 && !f.far);
    s.bob += ((up < 0 ? 0 : (up ? 1 : -1) * sin(PI * s.feet[up].t)) - s.bob) * 0.3;
  }

  function tick(v, run) {
    const { fx } = v, now = v.ticks;
    if (v.fallen) falling(v);
    const e = run.boss;
    if (!e) return;
    const s = e.show || (e.show = stand(e)), n = clamp(now - s.at, 1, 6), p = e.phase || 0;
    s.at = now; s.v = v; s.side = sideOf(e); s.hurt = p > 1;
    for (const h of run.hostile) if (h.kind === 'stilt') lend(e, s, h);
    if (e.hidden) { // all of him is somewhere overhead
      for (let i = 0; i < 2; i++) { s.feet[i] = foot(e, i, s.side); }
      s.H = HIP; s.flame = 0;
      if (now % 5 === 0) fx.haze.disc(e.x + wild(24), e.y + wild(16), 5, 120, Z.murk, 4, 1.3, 0.5);
      if (now % 21 === 0) fx.bit('fire', e.x + wild(20), e.y, 150, wild(10), 0, 0, 0.9, { glow: true, g: 160 }); // and drops a spark now and then
      return;
    }
    stride(v, e, s, n); sinking(e, s, n); settle(s, intent(e, s, run, v.clock), n);

    // How brightly he burns
    const dark = e.state === 'blackout' ? (e.done < 2 ? 1 - smooth(e.t / 0.72) : smooth((e.t - e.up - 0.12) / 0.2) * 1.4) : e.state === 'dusk' ? 0.45 : e.state === 'reel' ? 0.55 + 0.5 * abs(sin(e.t * 17)) : 1;
    s.flame += (dark - s.flame) * 0.2;
    s.shine += ((e.state === 'glare' && e.done > 0 && e.t < 1.05 + (5 + p) * (0.7 - p * 0.05) + 0.3 ? 1 : 0) - s.shine) * 0.1;
    if (e.state === 'glare' && e.done) { if (s.shine < 0.12) s.bars = e.bars; s.bars += turn(s.bars, e.bars) * (1 - 0.86 ** n); s.pulse = e.t < 1.05 ? smooth((e.t - 0.6) / 0.45) : 1 - smooth(((e.t - 1.05) % (0.7 - p * 0.05)) / 0.3); }

    const [lx, ly] = lantern(s), x = e.x + lx, y = e.y + ly;
    if (s.flame > 0.3) {
      if (now % 9 === 0) fx.haze.disc(x + wild(3), y - 24, 2.6, 110, Z.smoke, 3, 1.3, 0.4);
      if (now % (p ? 9 : 17) === 0) fx.bit('spark', x + wild(8), e.y, -ly + 8, wild(14), 0, 18, 1.1, { glow: true, g: 26, drag: 0.4 });
    }
    if (p > 1) { // his hat has caught, and he does not seem to have noticed
      fx.glow.disc(x + s.side * -4 + wild(9), y - 48 - random() * 8, 2 + random() * 2.6, 185, G.flame, 4, 1.4);
      if (now % 4 === 0) fx.bit('fire', x + wild(9), e.y, -ly + 48, wild(20), 0, 34, 0.9, { glow: true, g: -20, home: 1 + random() * 5 });
      if (now % 6 === 0) fx.haze.disc(x + wild(6), y - 60, 4 + random() * 4, 140, Z.smoke, 5, 1.3, 0.4);
    }
    if (e.state === 'dusk') { const a = random() * TAU, r = 60 + random() * 80; for (let i = 0; i < 2; i++) fx.haze.stroke(e.x + cos(a + i * 3) * r, e.y - 70 + sin(a + i * 3) * r * 0.7, e.x + cos(a + i * 3) * r * 0.6, e.y - 74 + sin(a + i * 3) * r * 0.42, 1, 2.4, 60, 170, Z.murk); } // drawing it in
    if (e.state === 'reel' && now % 5 === 0) fx.bit('fire', x + wild(10), e.y, -ly, wild(80), 0, 60 + random() * 40, 0.8, { glow: true, g: 200 });
    if (e.state === 'blackout' && e.done < 2 && now % 2 === 0) { const a = random() * TAU; fx.glow.stroke(x + cos(a) * 60, y + sin(a) * 44, x + cos(a) * 34, y + sin(a) * 24, 0.7, 1.4, 40, 140, G.dusk); }
  }

  // ------------------------------------------------------------- the end of him

  // He staggers; then he stands up straight, sets his pole at his side, and takes hold of the brim of his hat...
  const FALL = 2, SETTLED = FALL + 3, STEADY = 0.75;
  function falling(v) {
    const f = v.fallen, { fx } = v, now = v.ticks, { t, e } = f, s = e.show;
    if (t < FALL && s) {
      const n = clamp(now - s.at, 1, 6), b = HIP + TRUNK - 12;
      s.at = now;
      e.px = e.x; e.py = e.y;
      stride(v, e, s, n); sinking(e, s, n);
      settle(s, t < STEADY ? hold({ hx: 20 + 8 * sin(t * 13), hy: 14 + 9 * sin(t * 9), a: -1.7 + 0.5 * sin(t * 7), gap: 0, nx: -36, ny: 2 + 15 * sin(t * 12), nk: 1, lean: 9 * sin(t * 6), dip: 7, nod: 2, k: 0.24 })
        : hold({ hx: 36, hy: 12, a: -1.56, b, up: REACH - b, gap: 0, nx: t < 1.2 ? -22 : 13, ny: t < 1.2 ? 26 : -40, nk: 1, nod: t > 1.56 ? 6 : 0, k: 0.13 }), n);
      s.flame = 1 + t * 0.5; s.shine *= 0.8;
      const [lx, ly] = lantern(s), x = e.x + lx, y = e.y + ly;
      if (now % 13 === 0) { fx.sun(x, y, 3 + ((random() * 3) | 0), 90 + t * 110, G.ray, 0.6, { heat: 96 + max(0, t - 1.4) * 170, spin: wild(0.05) }); fx.shake(0.08 + t * 0.1); }
      if (now % 3 === 0) fx.bit('spark', x + wild(10), e.y, -ly + wild(12), wild(34 + 40 * t), 0, 20 + random() * 40, 1.2, { glow: true, g: -8, drag: 0.4 });
      if (t < STEADY && now % 7 === 0) fx.scatter(['pane'], x, e.y, -ly, 90);
      return;
    }
    // ...and what he was made of goes home along the street.
    if (t < FALL + 2.6) {
      const { x, y } = f;
      if (now % 2 === 0) { const a = random() * TAU; fx.bit('spark', x + wild(24), y + wild(8), 20 + random() * 150, cos(a) * 90, sin(a) * 60, 10 + random() * 30, 1.5, { g: -4, drag: 0.2, glow: true, trail: G.gold }); }
      if (now % 3 === 0) fx.bit('soul', x + wild(30), y + wild(10), random() * 160, 0, 0, 26 + random() * 40, 1.6, { g: -10, drag: 0, size: 2, glow: true, home: 0.1 + random() * 6 });
      if (t < FALL + 0.8) fx.haze.disc(x + wild(34), y + wild(8), 6 + random() * 5, 150, Z.dust, 5, 1.3, 0.5);
    }
  }
  function drawFallen(ctx, f, x, y, time, lit) {
    const { e } = f;
    if (f.gone || !e.show) return;
    puppet(ctx, e, e.show, x, y, time, lit);
    if (!lit) return;
    company(ctx, e.show, x, y, time);
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = min(1, 0.02 + 0.26 * f.t * f.t * (((time * 22) | 0) & 1 ? 0.6 : 0.5)); puppet(ctx, e, e.show, x, y, time, false); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  }
  function burst(v, f) {
    const { fx } = v, { x, y } = f;
    v.remains.add('motes', 'lamplighter', 0, x, y, f.flip, f.flip ? 0.3 : -0.3, -0.95, 5, 1);
    fx.flash(0.8); fx.shake(0.8); fx.stop(0.12);
    fx.lamp(x, y - 120, 460, 'white', 1, 1.6); fx.lamp(x, y - 20, 300, 'lamp', 1, 2.6);
    fx.sun(x, y - 124, 21, 430, G.ray, 1.5, { heat: 238, spin: 0.1 }); fx.sun(x, y - 124, 9, 260, G.sun, 0.9, { heat: 220, spin: -0.12 });
    fx.front(x, y - 40, 420, G.gold, 1, { w: 14, heat: 230, squash: 0.86, rough: 0.9 });
    fx.burst('lamplighter', x, y, 44, 240, { z: 110 }); fx.burst('spark', x, y, 80, 340, { z: 130, glow: true, trail: G.gold });
    fx.scatter(['topper', 'rod', 'rod', 'rod', 'pane', 'pane', 'pane', 'pane', 'bar', 'bar', 'silk', 'boot', 'boot'], x, y, 120, 200);
  }

  // ------------------------------------------------------------- what he sends at the keeper

  // A place that something is about to come down on: a ring about it, which fills from the middle until it does.
  function spot(dot, x, y, r, k, time) {
    const n = max(16, round(r * 1.3)), spin = floor(time * 11), hot = k > 0.7 && ((time * 14) | 0) & 1;
    for (let i = 0; i < n; i++) if ((i + spin) & 3) { const a = (i / n) * TAU; dot(round(x + cos(a) * r), round(y + sin(a) * r), 2, 1, hot ? CORAL_LIT : CORAL); }
    const q = k * r;
    for (let j = -floor(q); j <= q; j += 2) { const half = floor(sqrt(max(0, q * q - j * j))); for (let i = -half + ((j >> 1) & 1); i <= half; i += 3) dot(round(x) + i, round(y) + j, 1, 1, CORAL); }
  }
  const CAST = 0.2; // from high up to the ground
  // A stilt of his with nobody to be seen at the top of it.
  function lone(ctx, x, y, side, up) { rod(ctx, x + side * 9, y - up - 380, x, y - up - 2, 2.8, 2.1, WOOD); rod(ctx, x, y - up - 8, x, y - up, 2.4, 2.8, IRON); }

  // A flame of gas: round and hot at the foot, with a slim tip to it, and the rest is left to rise.
  function blue(fx, x, y, tall, hot, w) {
    fx.glow.disc(x, y - w, w, hot, G.gas, w * 1.5, 1.5, 0.5);
    if (tall > 7) fx.glow.disc(x + wild(1.6), y - tall * 0.55, w * 0.5, hot * 0.7, G.gas, tall * 0.5, 1.4, 0.7);
  }
  Object.assign(threats, {
    stilt: {
      floor(v, F, h, x, y) { if (!h.up) { const k = ripe(h); F.shade(x, y, 3 + h.r * k, 2 + h.r * 0.7 * k, 0.35 + 0.5 * k); } },
      light(L, h, x, y) { if (!h.up) L.add(x, y, 36, 'rose', 0.3 + 0.5 * ripe(h)); },
      warn(dot, h, x, y, time) { if (!h.up) spot(dot, x, y, h.r, ripe(h), time); },
      stands: (h) => !h.up && !(h.leg >= 0) && h.wait - h.t < CAST,
      body(ctx, h, x, y) { lone(ctx, x, y, h.side || 1, round(((h.wait - h.t) / CAST) * 330)); },
    },
    // What was left in the lamp: it lies about it, blue, and wants only a spark.
    gas: {
      tick(v, h) {
        if (!v.near(h.x, h.y, h.r)) return;
        const { fx } = v, k = ripe(h);
        for (let i = 0; i < 2; i++) { const a = random() * TAU, r = h.r * sqrt(random()) * (0.4 + 0.6 * k); fx.glow.disc(h.x + cos(a) * r, h.y + sin(a) * r, 2 + random() * 3, 40 + 70 * k, G.gas, 4, 1.4, 0.6); if (k > 0.4 && random() < 0.5) blue(fx, h.x + cos(a) * r, h.y + sin(a) * r, 5, 130, 1.6); }
        if (v.ticks % 3 === 0) { const a = random() * TAU, q = h.r * (0.5 + 0.4 * random()); for (let j = 0; j < 7; j++) fx.glow.disc(h.x + cos(a + j * 0.07) * q, h.y + sin(a + j * 0.07) * q, 1.5, 30 + j * 13, G.gas, 1.2); } // it creeps about
      },
      light: (L, h, x, y) => L.add(x, y - 6, h.r * 1.5, 'gas', 0.3 + 0.5 * ripe(h)),
      warn: (dot, h, x, y, time) => spot(dot, x, y, h.r, ripe(h), time),
    },
    // A burning mantle, thrown high. The later it means to come down, the higher it goes.
    mantle: {
      tick(v, h) { const [x, y, z] = flight(h); h.fx = x; h.fy = y; h.fz = z; if (!v.near(x, y - z, 12)) return; v.fx.glow.disc(x + wild(2), y - z + wild(2), 2.6, 170, G.gold, 3, 1.4, 0.8); if (v.ticks % 3 === 0) v.fx.bit('spark', x, y, z, wild(16), 0, 0, 0.6, { glow: true, g: 60 }); },
      floor(v, F, h, x, y) { const k = ripe(h); F.shade(x, y, 2 + 7 * k, 1 + 4 * k, 0.4 + 0.4 * k); },
      light(L, h, x, y) { if (h.fx !== undefined) L.add(x + h.fx - h.x, y + h.fy - h.y - h.fz, 46, 'mantle', 0.7); L.add(x, y, 34, 'rose', 0.2 + 0.4 * ripe(h)); },
      warn: (dot, h, x, y, time) => spot(dot, x, y, h.r, ripe(h), time),
      draw(ctx, h, x, y, time) { if (h.fx !== undefined) SP.draw(ctx, 'shot.mantle', time * 12 + h.look * 9, round(x + h.fx - h.x), round(y + h.fy - h.y - h.fz)); },
    },
    // The dark itself. It has a face to it, here and there.
    dusk: {
      tick(v, h) {
        const { fx } = v, { land } = v.run;
        for (let i = 0; i < 3; i++) { const a = random() * TAU, x = h.x + cos(a) * (h.r + 16), y = h.y + sin(a) * (h.r + 16); if (!v.near(x, y, 8) || h.gaps.some((g) => abs(turn(a, g)) < h.gapW + 0.05) || land.lamp(x, y) >= 0) continue; fx.haze.disc(x, y - 3, 4 + random() * 5, 150, Z.murk, 6, 1.3, 0.6); if (i === 0) fx.bit('ink', x, y, 2, -cos(a) * 60, -sin(a) * 60, 20, 0.6, { size: 2 }); }
      },
      wall(sheet, v, h, time) { const { land } = v.run; GT.walls.closing(sheet, h.x, h.y, h.r, h.width / 2 + 4, h.gaps, h.gapW, (x, y) => land.lamp(x, y) >= 0, time, v.ox, v.oy); },
    },
    // The gas main. It hisses, and blue lights run along the cracks; then it is a hedge of fire.
    main: {
      tick(v, h) {
        const { fx } = v, c = cos(h.a), s = sin(h.a), k = ripe(h), many = round((h.len / (h.up ? 30 : 74)) / (fx.thrift ? 2 : 1));
        const going = h.up ? clamp((h.wait + h.burns - h.t) / 0.16, 0, 1) : 0, hot = h.up ? clamp((h.t - h.wait) / 0.05, 0.4, 1) : 0;
        for (let i = 0; i < many; i++) {
          const d = random() * h.len, o = wild(h.up ? h.r * 0.7 : 1.5), x = h.x + c * d - s * o, y = h.y + s * d + c * o;
          if (!v.near(x, y, 10)) continue;
          if (h.up) { blue(fx, x, y, (8 + random() * 14) * going, (170 + random() * 80) * hot * going, 2.4 + random() * 2); if (random() < 0.08) fx.bit('storm', x, y, 8, wild(20), 0, 60 + random() * 60, 0.5, { glow: true, g: 60 }); }
          else blue(fx, x, y, 3, 60 + 80 * k, 1.1 + k);
        }
      },
      light(L, h, x, y) {
        const c = cos(h.a), s = sin(h.a), u = x + c * h.len, q = y + s * h.len, strip = (w, colour, k) => L.fill([x - s * w, y + c * w, u - s * w, q + c * w, u + s * w, q - c * w, x + s * w, y - c * w], colour, k);
        if (!h.up) { strip(12, 'rose', 0.2 + 0.3 * ripe(h)); return; }
        const k = clamp((h.wait + h.burns - h.t) / 0.2, 0, 1);
        for (let i = 0; i < 5; i++) strip(9 + i * i * 2.4 + i * 3, i ? 'gas' : 'storm', k * (0.5 - i * 0.08)); // it falls off to either side
      },
      warn(dot, h, x, y, time) {
        if (h.up) return;
        const c = cos(h.a), s = sin(h.a), k = ripe(h), hot = k > 0.72 && ((time * 14) | 0) & 1, w = h.r + 2;
        for (const o of [-1, 1]) dotted(dot, x - s * w * o, y + c * w * o, h.a, 0, h.len, 7, hot ? 0 : time * 30, hot);
        for (let d = 0; d < h.len; d += 5) { const e = ((d * 7.7) % (w * 2)) - w; if (((d * 13) % 97) / 97 < k) dot(round(x + c * d - s * e), round(y + s * d + c * e), 1, 1, hot ? CORAL_LIT : CORAL); } // fills up at random until it is full
      },
    },
  });
  function flight(h) { const k = clamp(h.t / h.wait, 0, 1), HAND = 96, high = 30 + 62 * h.wait; return [lerp(h.x0, h.x, k), lerp(h.y0 + HAND, h.y, k), HAND * (1 - k) + 4 * high * k * (1 - k)]; }

  // Where the light of the open lantern will burn, and where the shadows of its four bars will be.
  omens.lamplighter = function (dot, e, x, y, time) {
    if (e.state !== 'glare' || e.done !== 1) return;
    const k = clamp((e.t - 0.3) / 0.75, 0, 1), hot = k > 0.7 && ((time * 14) | 0) & 1;
    for (let i = 0; i < 4; i++) {
      const m = e.bars + PI / 4 + (i * TAU) / 4;
      for (const o of [-1, 1]) dotted(dot, x, y, m + o * FAN, 26, 60 + 320 * outCubic(k * 1.6), 8, time * 60, hot);
      for (let r = 36; r < 40 + 330 * k; r += 22) { const n = round((r * FAN * 2) / 9), d = r + ((time * 80) % 22); for (let j = 1; j < n; j++) { const a = m + ((j / n) * 2 - 1) * FAN; dot(round(x + cos(a) * d), round(y + sin(a) * d), 1, 1, hot ? CORAL_LIT : CORAL); } }
    }
  };

  // ------------------------------------------------------------- events

  const his = (type, own) => function (v, ev) { if (ev.a && ev.a.def && ev.a.def.boss) own(v, ev); else GT.sights[type](v, ev); }; // his, unless it is somebody else's
  const headOf = (e) => { const s = e && e.show; if (!s) return [e ? e.x : 0, (e ? e.y : 0) - 170]; const [x, y] = lantern(s); return [e.x + x, e.y + y]; };

  const see = {
    // All along the front the lamps burn low, and something with a light for a head steps over the rail.
    arrive(v, ev) {
      if (!ev.a.boss) { GT.sights.arrive(v, ev); return; }
      const { fx } = v, { W, H } = v.stage, x = clamp(ev.x, v.ox - 8, v.ox + W + 8), y = clamp(ev.y, v.oy - 8, v.oy + H + 8);
      v.gloom = 1; fx.shake(0.55); fx.flash(0.14);
      fx.sun(x, y - 120, 13, max(W, H) * 0.6, G.ray, 2.4, { heat: 186, spin: 0.05 }); fx.lamp(x, y - 100, 330, 'lamp', 0.95, 2.4);
      fx.front(x, y, 330, G.dusk, 1.6, { w: 30, heat: 178, rough: 0.8 }); fx.front(x, y, 320, G.gold, 1.4, { w: 5, heat: 130, wait: 0.3 });
      for (let i = 0; i < 6; i++) fx.after(i * 0.28, () => { fx.shake(0.26); fx.traces.dip(x + wild(60), y + wild(30), 16, 560); fx.front(x + wild(20), y + (i & 1 ? 10 : -10), 26, Z.dust, 0.4, { w: 5, heat: 170, haze: true, squash: 0.5 }); });
    },

    // Each thing that he does begins with his hands.
    boss(v, ev) {
      const e = v.run.boss, { fx } = v;
      if (!e) return;
      const side = sideOf(e), { x, y } = ev, [hx, hy] = headOf(e);
      if (ev.a === 'sweep') { fx.star(x + side * 60, y - 96, 4, 24, G.coral, 0.34, 0, { w: 2.1 }); fx.lamp(x + side * 60, y - 96, 76, 'rose', 0.9, 0.4); }
      else if (ev.a === 'stilts') { fx.star(x, y - 66, 4, 22, G.coral, 0.36, 0, { w: 2 }); fx.lamp(x, y - 66, 80, 'rose', 0.8, 0.4); fx.front(x, y, 46, Z.dust, 0.5, { w: 7, heat: 180, haze: true, squash: 0.5 }); }
      else if (ev.a === 'mantles') { fx.star(x, y - 84, 6, 26, G.gold, 0.5, 0.3, { w: 1.8 }); fx.lamp(x, y - 80, 130, 'mantle', 0.9, 0.8); }
      else if (ev.a === 'mains' || ev.a === 'star') { fx.star(x + side * 26, y - 160, 4, 22, G.storm, 0.36, 0, { w: 2 }); fx.lamp(x + side * 26, y - 120, 90, 'gas', 0.8, 0.45); }
      else if (ev.a === 'glare') { fx.front(hx, hy, 56, G.gold, 0.6, { inward: true, w: 9, heat: 180, squash: 1, rough: 1.2 }); fx.lamp(hx, hy, 140, 'white', 0.7, 0.6); }
      else if (ev.a === 'dusk') { fx.front(x, y - 70, 150, Z.murk, 0.8, { inward: true, w: 14, heat: 190, haze: true, squash: 0.8 }); fx.front(x, y - 70, 120, G.dusk, 0.7, { inward: true, w: 20, heat: 150, squash: 0.8, rough: 1.1 }); }
      else if (ev.a === 'blackout') { fx.front(hx, hy, 180, G.dusk, 0.8, { inward: true, w: 24, heat: 160, squash: 0.9, rough: 1.1 }); v.gloom = max(v.gloom, 0.7); }
      else if (ev.a === 'round') { fx.star(x + side * 27, y - 200, 5, 20, G.gold, 0.4, 0, { w: 1.9 }); }
    },

    // The pole is over the flame.
    hook: his('hook', (v, ev) => { const { fx } = v, e = ev.a, St = GT.street, x = St.unwrap(St.x[e.lamp], e.x), y = St.unwrap(St.y[e.lamp], e.y) - FLAME; fx.star(x, y, 4, 16, G.coral, 0.46, 0, { w: 1.6 }); fx.lamp(x, y, 60, 'rose', 0.8, 0.5); }),
    gas(v, ev) { const { fx } = v, { x, y } = ev; fx.front(x, y, 50, G.gas, 0.5, { w: 8, heat: 150, rough: 1 }); fx.lamp(x, y - 10, 110, 'gas', 0.8, 0.5); for (let i = 0; i < 8; i++) { const a = random() * TAU; fx.act(0.4, (k, f) => f.glow.disc(x + cos(a + k) * 44 * k, y + sin(a + k) * 44 * k - 6 * (1 - k), 3, 150 * (1 - k), G.gas, 4)); } },
    gasburst(v, ev) {
      const { fx } = v, { x, y } = ev, { r } = ev.a;
      fx.shake(0.5); fx.stop(0.05); fx.lamp(x, y - 14, 190, 'gas', 1, 0.4); fx.lamp(x, y - 10, 90, 'white', 0.8, 0.16);
      fx.act(0.2, (k, f) => { const q = r * outCubic(k * 1.1), n = f.thrift ? 14 : 28, o = random(); for (let i = 0; i < n; i++) { const a = ((i + o + wild(0.3)) / n) * TAU; blue(f, x + cos(a) * q, y + sin(a) * q + 3, 9 + random() * 12, 255 - 60 * k, 3.4 + random() * 3); } }); // a hedge of it, running outwards
      fx.front(x, y, r + 26, Z.smoke, 0.7, { w: 12, heat: 160, haze: true, squash: 0.8 });
      fx.act(0.4, (k, f) => { const wide = min(1, 0.35 + k * 2.6); for (let i = 0; i < 10; i++) { const a = random() * TAU, d = r * wide * sqrt(random()), big = 1 - k * 0.7; blue(f, x + cos(a) * d, y + sin(a) * d, (12 + random() * 26) * big, (190 + random() * 65) * (1 - k * 0.5), (3 + random() * 4) * big); } });
      fx.burst('storm', x, y, 26, 220, { z: 10, glow: true }); fx.traces.stain(x, y, r * 0.8, r * 0.7, 'scorch', 14); if (fx.wet(x, y)) fx.splash(x, y, 1.6, 180);
    },

    swing(v, ev) {
      const { fx } = v, e = ev.a, h = v.run.hostile.find((o) => o.kind === 'arc' && o.from === e);
      if (!h) return;
      const { x, y } = ev, way = (h.hand || 1) * (cos(h.a) < 0 ? -1 : 1);
      fx.after(h.wait - 0.02, () => {
        if (e.state !== 'sweep') return;
        fx.shake(0.4); fx.lamp(x + cos(h.a) * 80, y + sin(h.a) * 80, 120, 'white', 0.4, 0.2);
        fx.act(0.13, (k, f) => { const a = h.a + way * lerp(-h.half, h.half, k); for (let i = 0; i < 3; i++) { const d = h.r * (0.72 + random() * 0.3), px = x + cos(a) * d, py = y + sin(a) * d, wet = f.wet(px, py); f.haze.disc(px, py, wet ? 4 : 6, wet ? 120 : 170, wet ? Z.spray : Z.dust, 4, 1.3, 0.5); if (wet) f.bit('sea', px, py, 3, -sin(a) * way * 70, cos(a) * way * 70, 60 + random() * 60, 0.5, { g: 320 }); f.bit('spark', px, py, 4, -sin(a) * way * 160, cos(a) * way * 160, 30, 0.4, { glow: true, g: 200 }); } });
      });
    },

    // One foot, set down where she was.
    stilt(v, ev) {
      const { fx } = v, { x, y } = ev, h = ev.a, e = v.run.boss, held = h.leg >= 0 && e && e.show;
      if (held) { const f = e.show.feet[h.leg]; f.x = x; f.y = y; f.z = 0; f.t = 1; }
      if (!v.near(x, y, 30)) return;
      fx.shake(0.26); fx.lamp(x, y - 6, 60, 'white', 0.5, 0.14);
      fx.front(x, y, h.r + 6, G.bone, 0.2, { w: 3.4, heat: 190, squash: 0.8 });
      if (fx.wet(x, y)) { fx.splash(x, y, 0.7, 130); fx.traces.dip(x, y, 10, 260); } else { fx.front(x, y, h.r + 16, Z.dust, 0.42, { w: 7, heat: 200, haze: true, squash: 0.7 }); fx.traces.cracks(x, y, 26, 21, random()); fx.burst('sand', x, y, 9, 130, { z: 3 }); }
      if (!held) v.guests.push({ x, y, t: 0, life: 0.52, draw(ctx, px, py, g) { lone(ctx, px, py, h.side || 1, g.t < 0.2 ? 0 : round(((g.t - 0.2) / 0.32) ** 2 * 420)); } });
    },

    // Out of his coat, and up.
    mantles(v, ev) {
      const { fx } = v, e = ev.a, x = e.x + sideOf(e) * 6, y = e.y - 88;
      fx.shake(0.2); fx.lamp(x, y, 200, 'mantle', 1, 0.5); fx.sun(x, y, 9, 110, G.ray, 0.5, { heat: 210, spin: 0.1 });
      fx.front(x, y, 44, G.gold, 0.34, { w: 5, heat: 220, squash: 1 }); fx.burst('spark', x, e.y, 24, 190, { z: 88, glow: true });
    },
    mantle(v, ev) {
      const { fx } = v, { x, y } = ev;
      if (!v.near(x, y, 30)) return;
      fx.shake(0.12); fx.lamp(x, y - 8, 84, 'mantle', 0.9, 0.3); fx.front(x, y, 24, G.gold, 0.22, { w: 4, heat: 225, squash: 0.9 }); fx.burst('fire', x, y, 9, 130, { z: 4, glow: true });
      for (let i = 0; i < 3; i++) fx.after(i * 0.04, () => fx.glow.stroke(x + wild(8), y, x + wild(12), y - 14 - random() * 16, 4, 0.8, 230, 80, i ? G.flame : G.gold));
    },

    // The butt of the pole, on the cover of the main. It is felt all along the street before anything is seen.
    mains(v, ev) {
      const { fx } = v, e = ev.a, x = e.x + sideOf(e) * 27, { y } = e;
      fx.shake(0.4); fx.stop(0.04); fx.front(x, y, 30, G.bone, 0.2, { w: 4, heat: 190, squash: 0.6 }); fx.front(x, y, 52, Z.dust, 0.5, { w: 9, heat: 190, haze: true, squash: 0.6 });
      for (let i = 0; i < 7; i++) { const a = random() * TAU; fx.act(0.3, (k, f) => blue(f, x + cos(a) * 46 * k, y + sin(a) * 30 * k, 5, 190 * (1 - k * 0.6), 2)); } // it runs off along the cracks
      fx.lamp(x, y - 6, 130, 'gas', 0.9, 0.4); fx.traces.cracks(x, y, 54, 25, random()); fx.burst('storm', x, y, 14, 150, { z: 3, glow: true });
    },
    main(v, ev) {
      const { fx } = v, h = ev.a, c = cos(h.a), s = sin(h.a);
      fx.shake(h.len > 400 ? 0.34 : 0.1);
      for (let d = 0; d < h.len; d += 38) { const x = h.x + c * d, y = h.y + s * d; if (!v.near(x, y, 12)) continue; if (!fx.wet(x, y)) fx.traces.stain(x, y, 8, 5, 'scorch', 14); fx.act(0.1, (k, f) => blue(f, x + wild(16) * c, y + wild(16) * s, 14 + random() * 18 * (1 - k), 250, 4.4)); }
    },

    // The little door stands open.
    lantern(v, ev) { const { fx } = v, [x, y] = headOf(ev.a); fx.shake(0.16); fx.star(x, y, 4, 34, G.gold, 0.5, PI / 4, { w: 2.4 }); fx.lamp(x, y, 170, 'white', 0.9, 0.7); },
    glare(v, ev) { const { fx } = v, e = ev.a, [x, y] = headOf(e); fx.shake(0.16); fx.lamp(x, y, 150, 'white', 0.8, 0.3); fx.star(x, y, 8, 40, G.gold, 0.22, undefined, { w: 2 }); },

    // All round her, and coming in.
    dusk(v, ev) { const { fx } = v, { x, y } = ev; v.gloom = max(v.gloom, 0.75); fx.shake(0.2); for (let i = 0; i < 34; i++) { const a = (i / 34) * TAU, px = x + cos(a) * 262, py = y + sin(a) * 262; if (v.near(px, py, 20)) fx.after(random() * 0.2, () => { fx.haze.disc(px, py, 9, 180, Z.murk, 8, 1.3, 0.6); fx.bit('ink', px, py, 2, wild(20), wild(20), 50 + random() * 50, 0.7, { size: 2 }); }); } },

    // And there was no light at all.
    blackout(v, ev) {
      const { fx } = v, { x, y } = ev;
      v.gloom = 1; fx.shake(0.4); fx.stop(0.06);
      fx.front(x, y - 60, 400, G.dusk, 0.8, { w: 9, heat: 84, rough: 0.9 }); fx.front(x, y - 150, 60, Z.smoke, 0.8, { w: 12, heat: 180, haze: true, squash: 1 });
      fx.act(0.5, (k, f) => f.haze.disc(x + wild(10), y - 176 - 40 * k, 6 + 6 * k, 190 * (1 - k), Z.smoke, 6, 1.3, 0.5)); // a wick, just blown out
      for (let i = 0; i < 8; i++) fx.after(random() * 0.3, () => fx.bit('ink', x + wild(30), y, random() * 160, 0, 0, 160, 0.6, { size: 2, g: -200 })); // and he is gone, upwards
    },
    // He has stopped, straight above.
    mark: his('mark', (v, ev) => {
      const { fx } = v, { x, y } = ev, e = ev.a, s = e.show;
      fx.front(x, y, 62, G.coral, 0.74, { inward: true, w: 4, heat: 180 });
      fx.act(0.72, (k, f) => { const a = random() * TAU, r = 52 * sqrt(random()); f.haze.disc(x + cos(a) * r, y + sin(a) * r * 0.8, 4, 130, Z.dust, 3, 1.3, 0.5); if (random() < 0.5) f.bit('fire', x + wild(24), y, 190 * (1 - k * 0.5), wild(8), 0, -120, 0.7, { glow: true, g: 260 }); f.shake(0.05 + 0.14 * k); });
      if (!s) return;
      v.guests.push({ x, y, t: 0, life: 0.78, draw(ctx, px, py, g, time) {
        const left = 0.78 - g.t;
        if (left > CAST || !e.hidden || !s.v) return;
        s.drop = -round((left / CAST) * 330); Object.assign(s.pose, EASE, { a: 0.04, hx: -17, hy: 30, gap: 34 });
        puppet(ctx, e, s, px, py, time, false);
        s.drop = 0;
      } });
    }),
    // Both feet at once.
    erupt(v, ev) {
      const { fx } = v, { x, y } = ev, e = v.run.boss, s = e && e.show;
      if (s) { s.feet = [foot(e, 0, sideOf(e)), foot(e, 1, sideOf(e))]; s.pose.dip = 26; s.H = HIP; s.drop = 0; }
      fx.shake(1); fx.stop(0.1); fx.flash(0.16);
      fx.lamp(x, y - 10, 210, 'white', 0.7, 0.3); fx.after(0.16, () => { fx.lamp(x, y - 150, 300, 'lamp', 1, 0.7); fx.sun(x, y - 160, 13, 210, G.ray, 0.8, { heat: 220, spin: 0.1 }); fx.front(x, y - 150, 70, G.gold, 0.4, { w: 6, heat: 220, squash: 1 }); }); // and he lights up again
      fx.front(x, y, 62, G.bone, 0.24, { w: 8, heat: 200, squash: 0.8 }); fx.front(x, y, 170, Z.dust, 0.8, { w: 16, heat: 215, haze: true, squash: 0.66, rough: 0.7 });
      fx.traces.cracks(x, y, 120, 31, random()); fx.burst('sand', x, y, 44, 270, { z: 4 });
      if (fx.wet(x, y)) { fx.splash(x, y, 1.8, 220); fx.traces.dip(x, y, 26, 420); }
    },

    // They used to follow him along his round, and they follow him now.
    round(v, ev) {
      const { fx } = v, e = ev.a;
      v.gloom = max(v.gloom, 0.4); fx.shake(0.2);
      for (const f of v.run.foes) if (f.rise >= 0.86 && !f.def.boss && v.near(f.x, f.y, 20)) { const { x, y } = f; fx.after(random() * 0.3, () => { fx.front(x, y, 15, G.deep, 0.5, { w: 3.4, heat: 150, squash: 0.5, rough: 1 }); fx.haze.disc(x, y - 4, 6, 160, Z.murk, 4, 1.3, 0.5); }); }
    },

    // Caught between three lamps. It is a long time since anybody shone a light on him.
    dazzled(v, ev) {
      const { fx } = v, e = ev.a, [x, y] = headOf(e);
      fx.shake(0.6); fx.stop(0.1); fx.flash(0.2);
      fx.lamp(x, y, 260, 'white', 1, 0.7); fx.sun(x, y, 13, 190, G.ray, 0.8, { heat: 230, spin: 0.12 }); fx.front(x, y, 90, G.gold, 0.34, { w: 5, heat: 220, squash: 1 });
      fx.burst('spark', e.x, e.y, 30, 240, { z: 160, glow: true }); fx.scatter(['pane', 'pane', 'bar'], e.x, e.y, 160, 130);
    },

    // A pane goes, and then the hat.
    phase(v, ev) {
      const { fx } = v, { x, y } = ev, e = v.run.boss, [hx, hy] = headOf(e), last = ev.a > 1;
      fx.shake(0.95); fx.stop(0.14); fx.flash(0.4);
      fx.lamp(hx, hy, 340, 'lamp', 1, 0.9); fx.sun(hx, hy, 17, 250, G.ray, 0.9, { heat: 236, spin: 0.1 });
      fx.front(hx, hy, 150, G.gold, 0.42, { w: 7, heat: 230, squash: 1, rough: 0.6 }); fx.front(x, y, 220, Z.dust, 0.9, { w: 16, heat: 190, haze: true, squash: 0.66 });
      fx.burst('lamplighter', x, y, 40, 220, { z: 150 }); fx.burst('fire', x, y, 34, 240, { z: 165, glow: true, trail: G.flame });
      fx.scatter(last ? ['pane', 'pane', 'pane', 'pane', 'bar', 'bar', 'silk', 'topper'] : ['pane', 'pane', 'bar', 'silk'], x, y, 165, 170);
    },
    dawn: down, silence: down,
  };

  function down(v, ev) {
    const { fx } = v, { x, y } = ev, b = v.lastBoss, [hx, hy] = headOf(b || { x, y });
    fx.flash(0.5); fx.shake(0.9); fx.stop(0.3);
    fx.lamp(hx, hy, 320, 'white', 1, 0.9); fx.sun(hx, hy, 5, 220, G.ray, 0.8, { heat: 220 });
    fx.front(x, y, 130, Z.dust, 0.8, { w: 14, heat: 190, haze: true, squash: 0.66 }); fx.scatter(['pane', 'pane', 'bar'], x, y, 165, 140);
    if (b) { v.fallen = { x: b.x, y: b.y, flip: b.face < 0, t: 0, gone: false, e: b }; if (b.show) b.show.hurt = true; }
  }

  // A lantern
  const SIGN = [
    ['#7fae94', [[-1, -8, 3], [-3, -7, 7], [-5, -6, 11], [-4, 5, 9], [-2, 6, 5]]],
    ['#ffcf6a', [[-4, -5, 9], [-4, -4, 9], [-4, -3, 9], [-3, -2, 7], [-3, -1, 7], [-3, 0, 7], [-3, 1, 7], [-2, 2, 5], [-2, 3, 5], [-2, 4, 5]]],
    ['#fffbe0', [[0, -3, 1], [-1, -2, 3], [-1, -1, 3], [-1, 0, 3], [-1, 1, 3], [0, 2, 1]]],
    ['#33463f', [[-5, -5, 1], [5, -5, 1], [-5, -4, 1], [5, -4, 1], [-5, -3, 1], [5, -3, 1], [-4, -2, 1], [4, -2, 1], [-4, -1, 1], [4, -1, 1], [-4, 0, 1], [4, 0, 1], [-4, 1, 1], [4, 1, 1], [-3, 2, 1], [3, 2, 1], [-3, 3, 1], [3, 3, 1], [-3, 4, 1], [3, 4, 1]]],
  ];

  GT.masters = GT.masters || {};
  GT.masters.lamplighter = { sights: see, draw, beams() {}, light, mirrored, under, tick, drawFallen, burst, FALL, SETTLED, stands: (e) => !e.hidden, tiptoe: true, half: 20, tall: 128, sign: SIGN, high: 130 };
})(window.GT = window.GT || {});
