// What every weapon looks like, in its plain form and in both evolutions.
//
//   tick   runs sixty times a second: heat, sparks, smoke, marks on the sand
//   floor  painted into the ground, under everybody
//   solid  things with a body, which need a lamp to be seen by
//   light  what they throw on the shore around them
//   bright things that shine by themselves, drawn after the dark
//
// Blows, launches and explosions arrive as events: see the table at the end.
(function (GT) {
  'use strict';

  const { TAU, clamp, lerp, turn, outCubic } = GT.util;
  const { G, Z, wild } = GT;
  const SP = GT.sprites;
  const LIGHT = 1, DEEP = 2;
  const cos = Math.cos, sin = Math.sin, R = Math.round;
  const facing = (a) => R((((a % TAU) + TAU) % TAU) / TAU * 32);
  const angle = (w, alpha) => (w.pa === undefined ? w.angle : w.pa + turn(w.pa, w.angle) * alpha);

  // ------------------------------------------------------------- sixty times a second

  const tick = {
    lamp(v, run, w) {
      if (run.state === 'dying' || run.state === 'dead') return;
      const { x, y } = run.keeper, { glow } = v.fx, half = w.s.arc / 2, flow = v.ticks, n = w.s.count;
      for (let i = 0; i < n; i++) {
        const a = w.angle + (i * TAU) / n, c = cos(a), s = sin(a), y0 = y - 6;
        if (w.form === LIGHT) {
          glow.beam(x, y0, a, half * 1.1, 13, w.reach, 150, G.sun, 0.3, flow * 1.5);
          glow.beam(x, y0, a, half * 0.46, 13, w.reach * 0.94, 226, G.sun, 0.22, flow * 2.2);
          const r = w.reach * (0.5 + Math.random() * 0.5), g = a + wild(half);
          if (flow & 1) v.fx.bit('fire', x + cos(g) * r, y + sin(g) * r, 4, c * 30, s * 30, 26, 0.5, { glow: true, g: -40 });
        } else if (w.form === DEEP) {
          glow.beam(x, y0, a, half, 13, w.reach, 138, G.fathom, 0.42, flow * 0.6);
          glow.beam(x, y0, a, half * 0.5, 13, w.reach * 0.86, 190, G.fathom, 0.42, flow * 0.9 + 40);
          if ((flow & 3) === 0) { const r = w.reach * Math.random(), g = a + wild(half); v.fx.bit('brine', x + cos(g) * r, y + sin(g) * r, 2, 0, 0, 16, 0.8, { glow: true, g: -26, home: 1 + Math.random() * 6 }); }
        } else {
          glow.beam(x, y0, a, half * 1.1, 12, w.reach, 138, G.ray, 0.2, flow * 1.2);
          glow.beam(x, y0, a, half * 0.5, 12, w.reach * 0.86, 208, G.ray, 0.24, flow * 1.7);
        }
      }
    },

    anchor(v, run, w) {
      const past = v.past.get(w), now = w.angle;
      if (!(w.swing > 0)) { v.past.delete(w); return; }
      v.past.set(w, now);
      if (past === undefined) return;
      const k = run.keeper, { glow, haze, traces } = v.fx, far = turn(past, now), steps = Math.max(1, Math.ceil(Math.abs(far) / 0.1));
      const wide = w.size * 0.5 * (w.form === LIGHT ? 1 : clamp(Math.min((TAU + 0.35 - w.swing) / 0.7, w.swing / 0.4), 0.12, 1)); // thin where a swing begins and ends
      for (let i = 0; i < w.arms; i++) {
        const a0 = past + (i * TAU) / w.arms;
        let px = k.x + cos(a0) * w.reach, py = k.y - 6 + sin(a0) * w.reach;
        for (let j = 1; j <= steps; j++) {
          const a = a0 + (far * j) / steps, x = k.x + cos(a) * w.reach, y = k.y - 6 + sin(a) * w.reach;
          if (w.form === LIGHT) {
            glow.stroke(px, py, x, y, wide, wide, 170, 176, G.blaze);
            if ((v.ticks + j) % 3 === 0) { glow.disc(x + wild(5), y - 2 + wild(5), 3 + Math.random() * 3, 190, G.flame, 4, 1.4); if (!v.fx.wet(x, y + 6)) traces.stain(x, y + 7, 7, 4, 'scorch', 9); }
          } else if (w.form === DEEP) {
            glow.stroke(px, py, x, y, wide * 1.25, wide * 1.25, 84, 84, G.deep);
            glow.stroke(px, py, x, y, wide * 0.7, wide * 0.7, 126, 126, G.ink);
          } else {
            // The sweep: a broad film of torn air, and along its outer edge the bright cut of the flukes
            glow.stroke(px, py, x, y, wide, wide, 108, 108, G.pale);
            const qa = a0 + (far * (j - 1)) / steps;
            for (const [r, h, t] of [[0.5, 226, 2.1], [-0.42, 150, 1]]) { const q = w.reach + w.size * r; glow.stroke(k.x + cos(qa) * q, k.y - 6 + sin(qa) * q, k.x + cos(a) * q, k.y - 6 + sin(a) * q, t, t, h, h, G.bone); }
          }
          px = x; py = y;
        }
        if (v.fx.wet(px, py + 8)) { traces.dip(px, py + 8, 7, 120); haze.disc(px, py + 7, 6, 150, Z.spray, 2.6, 1.3, 0.6); }
        else if (w.form !== DEEP) haze.disc(px, py + 8, 6, 104, Z.dust, 3, 1.3, 0.6);
        if (w.form === LIGHT && (v.ticks & 1)) v.fx.bit('fire', px, py + 6, 6, wild(30) - sin(now) * 40, wild(30), 40, 0.6, { glow: true, g: 60 });
      }
    },

    storm(v, run, w) {
      const c = w.cloud;
      if (w.form !== DEEP || !c) return;
      for (let i = 0; i < 2; i++) { // where the drops land
        const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * c.r, x = c.x + cos(a) * r, y = c.y + sin(a) * r * 0.62;
        if (v.fx.wet(x, y)) v.fx.traces.dip(x, y, 1.8, 130); else { v.fx.haze.disc(x, y, 2.6, 150, Z.spray, 1.3, 1.4); if ((v.ticks & 7) === 0) v.fx.traces.stain(x, y, 5, 3, 'wet', 10); }
      }
      if (v.ticks % 3 === 0) v.fx.glow.disc(c.x + wild(26), c.y - 62 + wild(7), 4 + Math.random() * 5, 40 + Math.random() * 46, G.cold, 3, 1.4, 0.3);
    },

    jelly(v, run, w) {
      if (!w.pos) return;
      const kind = [G.fathom, G.ray, G.dusk][w.form], heat = [150, 170, 140][w.form];
      for (const p of w.pos) if (p) {
        v.fx.glow.stroke(p.px, p.py, p.x, p.y, 3.4, 3.4, heat, heat, kind);
        if (((v.ticks + (p.x | 0)) & 15) === 0) v.fx.bit(['brine', 'spark', 'violet'][w.form], p.x + wild(4), p.y + 10, 8, 0, 0, -10, 0.6, { glow: true, g: 30, home: 1 + Math.random() * 5 });
        if (v.fx.wet(p.x, p.y + 12) && v.ticks % 9 === 0) v.fx.traces.dip(p.x, p.y + 12, 3, 60);
      }
    },

    undertow() {},

    gull(v, run, w) {
      if (!w.birds) return;
      const { glow, haze, traces } = v.fx;
      for (const b of w.birds) {
        const s = Math.hypot(b.vx, b.vy) || 1, c = b.vx / s, q = b.vy / s;
        if (w.form === LIGHT) {
          // Air torn by the tips of its wings, and whatever lies below stirred up
          const flap = 27 + sin(v.clock * 9) * 4;
          for (const side of [-1, 1]) { const x = b.x - q * flap * side, y = b.y + c * flap * side * 0.8; glow.stroke(x - c * 6, y - q * 6, x, y, 1, 1.3, 90, 142, G.bone); }
          glow.stroke(b.px, b.py, b.x, b.y, 8, 8, 64, 64, G.pale);
          if (v.fx.wet(b.x, b.y + 26)) { traces.dip(b.x, b.y + 26, 9, 130); haze.disc(b.x + wild(16), b.y + 26, 5, 130, Z.spray, 2, 1.3, 0.6); }
          else { haze.disc(b.x + wild(18), b.y + 26, 7, 118, Z.dust, 3.4, 1.3, 0.6); if ((v.ticks & 7) === 0) traces.print(b.x + wild(14), b.y + 26, 'lip', 8); }
          if (v.ticks % 23 === 0) v.fx.piece('feather', b.x + wild(20), b.y + 26, 26, wild(20) - c * 20, wild(12), 10, { g: 26, spin: 5, life: 1.6 });
        } else if (b.mark) {
          if (w.form === DEEP) glow.stroke(b.px, b.py, b.x, b.y, 2.2, 2.2, 104, 112, G.ink);
          else glow.stroke(b.px, b.py, b.x, b.y, 1.2, 1.5, 96, 118, G.bone);
        } else if (w.form === DEEP && (v.ticks & 1)) glow.stroke(b.px, b.py, b.x, b.y, 1, 1, 30, 30, G.deep);
      }
    },
  };

  // Things in flight.
  const fly = {
    harpoon(v, run, s, p) {
      const { glow, traces } = v.fx, deep = s.w.form === DEEP;
      if (deep) {
        glow.stroke(p.x, p.y, s.x, s.y, 2.6, 2.6, 96, 104, G.deep);
        glow.stroke(p.x, p.y, s.x, s.y, 1.3, 1.3, 130, 130, G.ink);
        for (const c of s.caught) if (c.e.hp > 0 && !c.e.wet) { if ((v.ticks & 1) === 0) traces.print(c.e.x + wild(3), c.e.y + 1, 'gouge', 16); if (((v.ticks + c.e.id) & 3) === 0) v.fx.haze.disc(c.e.x, c.e.y, 5, 110, Z.dust, 2.4, 1.4, 0.5); }
      } else glow.stroke(p.x, p.y, s.x, s.y, s.back ? 0.8 : 1.1, s.back ? 0.8 : 1.4, s.back ? 60 : 96, s.back ? 70 : 150, G.bone);
      if (v.fx.wet(s.x, s.y + 9) && (v.ticks & 3) === 0) { traces.dip(s.x, s.y + 9, 3, 130); v.fx.haze.disc(s.x, s.y + 8, 3, 130, Z.spray, 1.6, 1.3); }
    },

    lance(v, run, s, p) {
      const { glow, traces } = v.fx, c = cos(s.a), q = sin(s.a), back = 30;
      glow.stroke(p.x - c * back, p.y - q * back, s.x - c * 4, s.y - q * 4, 2.2, 5.4, 110, 190, G.sun);
      glow.stroke(p.x - c * back, p.y - q * back, s.x, s.y, 0.8, 2.6, 180, 239, G.sun);
      if (v.fx.wet(s.x, s.y + 8)) { traces.dip(s.x, s.y + 8, 5, 230); v.fx.haze.disc(s.x, s.y + 7, 6, 180, Z.spray, 4, 1.3, 0.5); }
      else for (let t = 0; t < 1; t += 0.34) traces.stain(lerp(p.x, s.x, t), lerp(p.y, s.y, t) + 8, 5, 3, 'scorch', 17);
      v.fx.bit('fire', s.x, s.y + 8, 8, -c * 40 + wild(50), -q * 40 + wild(40), 40, 0.45, { glow: true, g: 60 });
    },

    keg(v, run, s) {
      const { glow, haze } = v.fx, x = s.x + 3, y = s.y - s.z - 9;
      glow.disc(x, y, 1.6, 150, G.flame);
      if (v.ticks & 1) v.fx.bit('spark', s.x + 3, s.y, s.z + 9, wild(50), wild(40), 20 + Math.random() * 40, 0.22, { glow: true, g: 200 });
      if (v.ticks % 3 === 0) haze.disc(x - 1, y - 3, 2.4, 110, Z.smoke, 2.4, 1.4);
    },

    ship(v, run, s) {
      if (s.delay > 0) return;
      const { glow, haze, traces } = v.fx, f = Math.hypot(s.vx, s.vy) || 1, c = s.vx / f, q = s.vy / f;
      for (let i = 0; i < 7; i++) { const u = wild(27); glow.disc(s.x + u, s.y - 7 - Math.random() * 9 + Math.abs(u) * 0.12, 2.6 + Math.random() * 3.4, 170 + Math.random() * 60, G.flame, 4 + Math.random() * 3, 1.5, 0.55); }
      glow.disc(s.x + wild(10), s.y - 22 - Math.random() * 12, 3.6, 205, G.flame, 8, 1.4, 0.6);
      if (v.ticks % 3 === 0) haze.disc(s.x + wild(12), s.y - 44, 6 + Math.random() * 5, 150, Z.smoke, 6, 1.3, 0.5);
      if (v.ticks & 1) v.fx.bit('fire', s.x + wild(24), s.y, 14 + Math.random() * 20, wild(36) - c * 40, wild(20), 50 + Math.random() * 40, 0.9, { glow: true, g: 40, drag: 1 });
      // A bow wave, of water or of sand
      for (const side of [-1, 1]) {
        const x = s.x + c * 26 - q * 9 * side, y = s.y + q * 20 + c * 7 * side + 4;
        if (v.fx.wet(x, y)) { haze.disc(x, y, 5, 180, Z.spray, 3, 1.3, 0.5); traces.dip(x, y, 7, 190); v.fx.bit('sea', x, y, 3, -q * side * 60 + wild(20), c * side * 50, 50 + Math.random() * 40, 0.4); }
        else { haze.disc(x, y, 5, 150, Z.dust, 3, 1.3, 0.5); v.fx.bit('sand', x, y, 3, -q * side * 60 + wild(20), c * side * 50, 40 + Math.random() * 40, 0.4); }
      }
      if (!v.fx.wet(s.x, s.y + 4)) for (const side of [-1, 1]) traces.gouge(s.x - q * 7 * side, s.y + c * 5 * side + 5, s.x - q * 7 * side + c * 3, s.y + c * 5 * side + 5 + q * 3, 2, 18);
    },

    dart(v, run, s, p) { v.fx.glow.stroke(p.x - cos(s.a) * 8, p.y - sin(s.a) * 8, s.x, s.y, 0.7, 1.8, 90, 220, G.gold); },
    wisp(v, run, s, p) { v.fx.glow.stroke(p.x, p.y, s.x, s.y, 2, 2.6, 120, 176, G.brine); if ((v.ticks & 7) === 0) v.fx.bit('brine', s.x, s.y + 6, 6, 0, 0, 6, 0.5, { glow: true, g: 0 }); },
    hatchling(v, run, s, p) { v.fx.glow.stroke(p.x, p.y, s.x, s.y, 2.4, 2.8, 50, 64, G.deep); },
  };

  // Patches of ground.
  const burn = {
    fire(v, run, z) {
      const { glow, haze, traces } = v.fx, left = z.life - z.t, s = Math.min(1, left * 2.2), wet = v.fx.wet(z.x, z.y);
      if (!v.past.get(z)) { v.past.set(z, true); if (!wet) traces.stain(z.x, z.y, z.r * 0.8, z.r * 0.5, 'scorch', 24); }
      const n = z.w.id === 'keg' ? 3 : 2;
      for (let i = 0; i < n; i++) { const a = Math.random() * TAU, r = Math.random() * z.r * 0.72; glow.disc(z.x + cos(a) * r, z.y + sin(a) * r * 0.6, 1.8 + Math.random() * 2.6, (130 + Math.random() * 100) * s, G.flame, 2.6 + Math.random() * 3, 1.5, 0.45); }
      if (((v.ticks + (z.x | 0)) & 15) === 0) { haze.disc(z.x + wild(6), z.y - 16, 4, 100, wet ? Z.spray : Z.smoke, 4, 1.4, 0.4); v.fx.bit('fire', z.x + wild(9), z.y, 6, wild(12), 0, 40, 0.8, { glow: true, g: -20, home: 1 + Math.random() * 5 }); }
    },

    pool(v, run, z) {
      const { glow, haze, traces } = v.fx, r = z.r;
      if (z.follow) { // the moonwell: light rising out of the ground
        for (let i = 0; i < 2; i++) { const a = Math.random() * TAU, q = Math.sqrt(Math.random()) * r * 0.96; v.fx.bit('spark', z.x + cos(a) * q, z.y + sin(a) * q * 0.86, 0, 0, 0, 22 + Math.random() * 26, 0.6 + Math.random() * 0.4, { glow: true, g: -10, drag: 0, size: 1 }); }
        if (v.ticks % 5 === 0) { const a = Math.random() * TAU, q = r * (0.86 + Math.random() * 0.12), x = z.x + cos(a) * q, y = z.y + sin(a) * q * 0.86; glow.stroke(x, y, x, y - 14 - Math.random() * 12, 1, 0.6, 130, 20, G.ray); }
        return;
      }
      const deep = z.w.form === DEEP, a = Math.random() * TAU;
      if (deep) GT.jaws.rise(v, z);
      const open = Math.min(1, z.t * 5, (z.life - z.t) * 6), x = z.x + cos(a) * r * open, y = z.y + sin(a) * r * 0.84 * open;
      haze.disc(x, y, 3.6, 150, Z.spray, 2, 1.3, 0.5);
      v.fx.bit(deep ? 'violet' : 'sea', x, y, 1, -cos(a) * 40 - sin(a) * 70, (-sin(a) * 40 + cos(a) * 70) * 0.84, 18, 0.42, { glow: deep, g: 60, drag: 0 });
      if (v.ticks % 6 === 0) traces.dip(x, y, 5, 150);
      if (deep) { const g = Math.random() * TAU, q = Math.random() * r * 0.7; glow.disc(z.x + cos(g) * q, z.y + sin(g) * q * 0.84, 3 + Math.random() * 3, 90, G.ink, 2.4, 1.4, 0.3); }
    },

    // A sunk charge drawing breath
    sink(v, run, z) {
      const { glow, haze, traces } = v.fx, k = z.t / z.life, r = z.r * 1.3 * (1 - k * 0.55);
      for (let i = 0; i < 3; i++) {
        const a = Math.random() * TAU, x = z.x + cos(a) * r, y = z.y + sin(a) * r * 0.84;
        v.fx.bit('violet', x, y, 1, -cos(a) * 110 - sin(a) * 60, (-sin(a) * 110 + cos(a) * 60) * 0.84, 10, 0.34, { glow: true, g: 20, drag: 0, trail: G.deep });
      }
      haze.disc(z.x + wild(r), z.y + wild(r * 0.7), 3, 130, Z.spray, 2, 1.3, 0.5);
      if (v.ticks % 5 === 0) traces.dip(z.x, z.y, r * 0.5, -120);
      if (k > 0.55) glow.disc(z.x, z.y, 3 + (k - 0.55) * 18, 150 + k * 80, G.cold, 2 + (k - 0.55) * 12, 1.5, 0.3);
    },
  };

  // ------------------------------------------------------------- under everybody

  function floor(v, run, q) {
    const F = v.floor;
    for (const z of run.zones) {
      if (z.kind === 'pool') {
        const x = (z.follow ? q.kx : z.x) - q.ox, y = (z.follow ? q.ky : z.y) - q.oy;
        if (z.follow) F.seal(x, y, z.r, v.clock * 0.035, v.clock); else F.whirl(x, y, z.r, z.w.form === DEEP ? 'maw' : 'deep', v.clock * 1.1, Math.min(1, z.t * 5, (z.life - z.t) * 6));
      } else if (z.kind === 'sink') F.whirl(z.x - q.ox, z.y - q.oy, z.r * 1.3, 'sink', v.clock * 1.4 + z.t * 2, clamp(z.t * 7, 0, 1) * (1 - (z.t / z.life) * 0.5));
    }
    for (const w of run.weapons) if (w.id === 'storm' && w.cloud) F.shade(lerp(w.cloud.px, w.cloud.x, q.alpha) - q.ox, lerp(w.cloud.py, w.cloud.y, q.alpha) - q.oy, w.cloud.r * 1.1, w.cloud.r * 0.66, 0.9);
    // What shines on the water
    for (const w of run.weapons) {
      if (w.id === 'jelly' && w.pos) for (const p of w.pos) { if (p) F.reflect(lerp(p.px, p.x, q.alpha) - q.ox, lerp(p.py, p.y, q.alpha) - q.oy + 8, 5, 26, [BRINE[0], GOLD[0], VIOLET[0]][w.form], [BRINE[1], GOLD[1], VIOLET[1]][w.form]); }
      if (w.id === 'gull' && w.form === LIGHT && w.birds && w.birds[0]) F.reflect(w.birds[0].x - q.ox, w.birds[0].y - q.oy + 24, 16, 26, PALE[0], PALE[1]);
      if (w.id === 'anchor' && w.form === LIGHT && w.swing > 0) for (let i = 0; i < w.arms; i++) { const a = angle(w, q.alpha) + (i * TAU) / w.arms; F.reflect(q.hx + cos(a) * w.reach, q.hy - 6 + sin(a) * w.reach + 8, 7, 34, FIRE[0], FIRE[1]); }
    }
    for (const s of run.shots) {
      if (s.kind === 'ship' && !(s.delay > 0)) F.reflect(s.x - q.ox, s.y - q.oy + 6, 24, 44, FIRE[0], FIRE[1]);
      else if (s.kind === 'lance') F.reflect(s.x - q.ox, s.y - q.oy + 8, 12, 24, GOLD[0], GOLD[1]);
      else if (s.kind === 'wisp') F.reflect(s.x - q.ox, s.y - q.oy + 8, 3, 20, BRINE[0], BRINE[1]);
    }
    let n = 0;
    for (const z of run.zones) if (z.kind === 'fire' && ++n < 26) F.reflect(z.x - q.ox, z.y - q.oy + 3, z.r * 0.6, 24, FIRE[0], FIRE[1]);
  }
  const pair = (a, b) => [GT.paint.pack(a), GT.paint.pack(b)];
  const BRINE = pair('#83e6b8', '#2f8f7c'), GOLD = pair('#ffe58a', '#b8842f'), VIOLET = pair('#a585e0', '#5a3f94'), FIRE = pair('#f79c3c', '#a8391f'), PALE = pair('#b9d0cf', '#5f7f88');

  // ------------------------------------------------------------- with a body

  // The harpoon's line, hanging between the keeper's hand and the end of the shaft.
  function rope(ctx, q, x, y, slack) {
    const x0 = q.hx, y0 = q.hy - 10, dx = x - x0, dy = y - y0, n = Math.max(1, R(Math.hypot(dx, dy) / 2));
    for (let i = 1; i < n; i++) {
      const t = i / n, px = R(x0 + dx * t), py = R(y0 + dy * t + sin(t * Math.PI) * slack);
      ctx.fillStyle = i % 3 ? '#c9a876' : '#8a6c48'; ctx.fillRect(px, py, 1, 1);
      ctx.fillStyle = '#2a2320'; ctx.fillRect(px, py + 1, 1, 1);
    }
  }
  const swung = (ctx, q, w, a, x, y) => GT.chain(ctx, ['iron', 'hot', 'drowned'][w.form], [x - cos(a) * 12, y - sin(a) * 12, q.hx + cos(a) * 9, q.hy - 9 + sin(a) * 7]);

  function solid(v, ctx, run, q) {
    for (const w of run.weapons) if (w.id === 'anchor' && w.swing > 0) {
      const a0 = angle(w, q.alpha);
      for (let i = 0; i < w.arms; i++) {
        const a = a0 + (i * TAU) / w.arms, x = q.hx + cos(a) * w.reach, y = q.hy - 6 + sin(a) * w.reach;
        if (w.form === LIGHT) continue; // red hot: drawn after the dark
        swung(ctx, q, w, a, x, y);
        SP.draw(ctx, 'shot.anchor' + w.form, facing(a), R(x), R(y));
      }
    }
    for (const s of run.shots) {
      const x = R(lerp(s.px, s.x, q.alpha) - q.ox), y = R(lerp(s.py, s.y, q.alpha) - q.oy);
      if (s.kind === 'harpoon') {
        const deep = s.w.form === DEEP;
        if (deep) GT.chain(ctx, 'drowned', [x - cos(s.a) * 11, y - sin(s.a) * 11, q.hx, q.hy - 10]); else rope(ctx, q, x - cos(s.a) * 13, y - sin(s.a) * 13, s.back ? 0 : 7 * (1 - Math.min(1, s.gone / s.far)) + 1);
        SP.draw(ctx, deep ? 'shot.hook' : 'shot.harpoon', facing(s.a), x, y);
      } else if (s.kind === 'keg') { SP.draw(ctx, 'shadow18', 0, x, y + 4); SP.draw(ctx, 'shot.keg', s.t * 26, x, R(y - s.z)); }
    }
  }

  // ------------------------------------------------------------- what it throws on the shore

  function light(v, L, run, q) {
    const alive = run.state !== 'dying' && run.state !== 'dead';
    for (const w of run.weapons) {
      if (w.id === 'lamp' && alive) {
        const c = ['lamp', 'white', 'brine'][w.form], a0 = angle(w, q.alpha), half = w.s.arc / 2;
        for (let i = 0; i < w.s.count; i++) {
          const a = a0 + (i * TAU) / w.s.count;
          L.fill(GT.shapes.wedge(q.hx, q.hy - 6, a, half * 1.4, w.reach * 1.06, 6), c, 0.34);
          L.fill(GT.shapes.wedge(q.hx, q.hy - 6, a, half * 0.9, w.reach, 6), c, 0.4);
          L.add(q.hx + cos(a) * w.reach * 0.92, q.hy - 4 + sin(a) * w.reach * 0.92, 30 + w.reach * w.s.arc * 0.5, c, 0.36);
        }
      } else if (w.id === 'anchor' && w.swing > 0) {
        const a0 = angle(w, q.alpha);
        for (let i = 0; i < w.arms; i++) { const a = a0 + (i * TAU) / w.arms; L.add(q.hx + cos(a) * w.reach, q.hy - 6 + sin(a) * w.reach, [40, 92, 54][w.form], ['white', 'fire', 'violet'][w.form], [0.4, 0.95, 0.8][w.form]); }
      } else if (w.id === 'jelly' && w.pos) { for (const p of w.pos) if (p) L.add(lerp(p.px, p.x, q.alpha) - q.ox, lerp(p.py, p.y, q.alpha) - q.oy, w.form === LIGHT ? 48 : 38, ['brine', 'lamp', 'violet'][w.form], 0.6); }
      else if (w.id === 'gull' && w.form === LIGHT && w.birds && w.birds[0]) L.add(w.birds[0].x - q.ox, w.birds[0].y - q.oy, 120, 'white', 0.7);
      else if (w.id === 'storm' && w.cloud) L.add(w.cloud.x - q.ox, w.cloud.y - q.oy, w.cloud.r * 1.5, 'violet', 0.3);
    }
    let n = 0;
    const most = 40 >> v.fx.thrift;
    for (const z of run.zones) {
      if (z.kind === 'fire') { if (++n < most) L.small(z.x - q.ox, z.y - 4 - q.oy, z.r * 3, 'fire', 0.5 * Math.min(1, (z.life - z.t) * 3)); }
      else if (z.follow) { L.add(q.hx, q.hy, z.r * 1.24, 'lamp', 0.62); L.add(q.hx, q.hy, z.r * 0.9, 'white', 0.3); }
      else L.add(z.x - q.ox, z.y - q.oy, z.r * 1.7, z.kind === 'pool' && z.w.form === DEEP ? 'rose' : 'violet', 0.62);
    }
    for (const s of run.shots) {
      const x = s.x - q.ox, y = s.y - q.oy;
      if (s.kind === 'lance') L.add(x, y, 90, 'white', 0.9);
      else if (s.kind === 'ship') { if (!(s.delay > 0)) L.add(x, y - 14, 132 + ((v.ticks >> 2) % 3) * 4, 'fire', 1); }
      else if (s.kind === 'keg') L.add(x, y - s.z, 40, 'fire', 0.8);
      else if (s.kind === 'harpoon') { if (s.w.form === DEEP) L.add(x, y, 46, 'violet', 0.7); }
      else if (s.kind === 'dart') L.add(x, y, 26, 'lamp', 0.5);
      else L.add(x, y, 30, s.kind === 'wisp' ? 'brine' : 'violet', 0.6);
    }
  }

  // ------------------------------------------------------------- by their own light

  const CHAINED = 0.62; // how long the mooring's chains stay up

  function bright(v, ctx, run, q) {
    const time = v.clock;
    for (const w of run.weapons) {
      if (w.id === 'anchor' && w.form === LIGHT && w.swing > 0) {
        const a0 = angle(w, q.alpha);
        for (let i = 0; i < w.arms; i++) { const a = a0 + (i * TAU) / w.arms, x = q.hx + cos(a) * w.reach, y = q.hy - 6 + sin(a) * w.reach; swung(ctx, q, w, a, x, y); SP.draw(ctx, 'shot.anchor1', facing(a), R(x), R(y)); }
      } else if (w.id === 'jelly' && w.pos) {
        for (let i = 0; i < w.pos.length; i++) { const p = w.pos[i]; if (p) SP.draw(ctx, 'shot.jelly' + w.form, time * 8 + i * 2, R(lerp(p.px, p.x, q.alpha) - q.ox), R(lerp(p.py, p.y, q.alpha) - q.oy)); }
      } else if (w.id === 'gull' && w.birds) {
        const name = ['shot.gull', 'shot.albatross', 'shot.crow'][w.form];
        for (const b of w.birds) { const d = ((R((Math.atan2(b.vy, b.vx) / TAU) * 16) % 16) + 16) % 16; SP.draw(ctx, name, d * 4 + (Math.floor(time * (w.form === LIGHT ? 6 : 12) + b.x * 0.02) & 3), R(lerp(b.px, b.x, q.alpha) - q.ox), R(lerp(b.py, b.y, q.alpha) - q.oy)); }
      } else if (w.id === 'storm' && w.cloud) {
        const c = w.cloud;
        SP.draw(ctx, 'cloud', time * 3, R(lerp(c.px, c.x, q.alpha) - q.ox), R(lerp(c.py, c.y, q.alpha) - q.oy) - 66);
      }
    }
    for (const s of run.shots) if (s.kind === 'hatchling') SP.draw(ctx, 'shot.jelly2', s.t * 9, R(lerp(s.px, s.x, q.alpha) - q.ox), R(lerp(s.py, s.y, q.alpha) - q.oy));
      else if (s.kind === 'harpoon' && s.w.form === DEEP) SP.glow(ctx, 'shot.hook', facing(s.a), R(lerp(s.px, s.x, q.alpha) - q.ox), R(lerp(s.py, s.y, q.alpha) - q.oy));
    // Chains that leap out of the ground, pull taut, and are dragged back under
    for (const c of v.chains) {
      const k = c.t / CHAINED, up = outCubic(Math.min(1, k * 4.5)), low = k > 0.55 ? (k - 0.55) * 110 : 0;
      for (let i = 0; i < 5; i++) {
        const a = c.turned + (i / 5) * TAU, far = c.r * (0.94 + (i % 2) * 0.16) * up, dx = cos(a) * far, dy = sin(a) * far * 0.82, high = (24 + (i % 3) * 6) * (1.3 - 0.3 * up), line = [];
        for (let j = 0; j <= 14; j++) { const t = j / 14, h = sin(t * Math.PI) * high - low; if (h >= 0) line.push(c.x + dx * t - q.ox, c.y + dy * t - h - q.oy); }
        if (line.length > 2) GT.chain(ctx, 'drowned', line, true);
      }
    }
    GT.jaws.draw(v, ctx, q.ox, q.oy);
  }

  // Water in the air, thrown up or raining from the squall: [sheet] is the bright one.
  function water(v, sheet, run, q) {
    GT.spout.draw(v, sheet, q.ox, q.oy);
    for (const w of run.weapons) if (w.id === 'storm' && w.cloud) GT.downpour(sheet, lerp(w.cloud.px, w.cloud.x, q.alpha) - q.ox, lerp(w.cloud.py, w.cloud.y, q.alpha) - q.oy, w.cloud.r, w.cloud.r * 0.62, 52, 46, v.clock);
  }

  // ------------------------------------------------------------- events

  const see = {
    throw(v, e) {
      const k = v.run.keeper, x = e.x + k.face * 8, y = e.y - 12;
      if (e.a === LIGHT) { v.fx.star(x, y, 8, 20, G.gold, 0.16); v.fx.lamp(x, y, 90, 'white', 0.7, 0.18); } else if (e.a === DEEP) { v.fx.glow.disc(x, y, 7, 130, G.ink, 7, 1.4, 0.4); v.fx.burst('violet', e.x, e.y, 6, 80, { glow: true, z: 12 }); }
      else { v.fx.star(x, y, 4, 9, G.bone, 0.1); v.fx.haze.disc(e.x, e.y, 6, 110, Z.dust, 3, 1.4, 0.5); }
    },
    swing(v, e) {
      if (e.a === LIGHT) return;
      v.fx.haze.ring(e.x, e.y, 10, 4, 120, Z.dust, 0.5, 0.5);
    },
    pierce(v, e) { if (e.a === DEEP) v.fx.burst('ink', e.x, e.y + 8, 4, 90, { z: 8 }); else v.fx.burst('blood', e.x, e.y + 8, 3, 80, { z: 8 }); },
    mooring(v, e) {
      const { fx } = v, { x, y, a: r } = e, turned = Math.random() * TAU, wet = fx.wet(x, y);
      fx.shake(0.4);
      fx.lamp(x, y, r * 2, 'violet', 0.9, 0.4);
      fx.front(x, y, r, G.deep, 0.32, { w: 5, heat: 210, rough: 0.6 });
      fx.front(x, y, r * 1.3, wet ? Z.spray : Z.dust, 0.42, { w: 7, heat: 160, haze: true });
      if (wet) fx.splash(x, y, 1.1, 130); else { fx.traces.cracks(x, y, r * 0.86, 28, turned); fx.traces.stain(x, y, r * 0.5, r * 0.36, 'ink', 26); fx.burst('sand', x, y, 14, 150, { z: 3 }); }
      v.chains.push({ x, y, r, turned, t: 0 });
    },
    hookburst(v, e) {
      const { fx } = v, { x, y, a: r } = e;
      fx.shake(0.3); fx.lamp(x, y, r * 2.4, 'violet', 0.9, 0.34);
      fx.front(x, y - 4, r, G.deep, 0.3, { w: 5, heat: 220, rough: 0.7 });
      fx.sun(x, y - 4, 9, r * 1.35, G.dusk, 0.28, { heat: 235, spin: 0.7 });
      fx.star(x, y - 6, 10, r * 0.62, G.deep, 0.1, undefined, { w: 2.6 });
      fx.burst('violet', x, y, 22, 230, { glow: true, g: 120, trail: G.deep });
      if (!fx.wet(x, y)) fx.traces.stain(x, y, r * 0.7, r * 0.5, 'ink', 18);
    },

    bolt(v, e) {
      const { fx } = v, path = e.a, form = e.b, kind = [G.storm, G.gold, G.deep][form], thick = form === DEEP ? 1.7 : 2.3;
      let jag = GT.jagged(path, 13), forks = fork(jag), again = false;
      fx.act(form === DEEP ? 0.12 : 0.2, (k) => {
        if (k > 0.42 && !again) { again = true; jag = GT.jagged(path, 15); forks = fork(jag); }
        if (form !== DEEP) fx.glow.path(jag, thick * 2.4, 78 * (1 - k), kind);
        fx.glow.path(jag, thick * (1 - k * 0.55), 239 - k * 60, kind);
        for (const f of forks) fx.glow.path(f, 1.1 * (1 - k * 0.6), 180 - k * 90, kind, 0.8);
      });
      const some = form === DEEP ? 0.4 : 1;
      for (let i = 1; i < path.length; i++) {
        const { x, y } = path[i], base = i === 1 ? e.y : y + 10;
        if (Math.random() > some) continue;
        fx.star(x, y, 5, i === 1 ? 20 : 12, kind, 0.12);
        fx.burst(['storm', 'spark', 'violet'][form], x, base, i === 1 ? 7 : 3, 130, { glow: true, z: 6, g: 260 });
        fx.lamp(x, y, i === 1 ? 120 : 70, ['storm', 'lamp', 'violet'][form], form === DEEP ? 0.5 : 0.95, 0.2);
        if (i > 1) continue;
        // Where it goes to ground
        if (fx.wet(x, base)) { fx.traces.dip(x, base, 9, 420); fx.front(x, base, 30, kind, 0.24, { w: 2, heat: 150, squash: 0.6 }); fx.haze.disc(x, base - 2, 9, 200, Z.spray, 6, 1.3, 0.4); }
        else { fx.traces.stain(x, base, 9, 5, 'scorch', 24); for (let j = 0; j < 4; j++) { const a = Math.random() * TAU; crawl(fx, x, base, a, 16 + Math.random() * 14, kind); } }
      }
      if (form !== DEEP) { fx.shake(0.15); v.weather.strike(path[1].x, path[1].y, 0.34); } else if (Math.random() < 0.16) v.weather.strike(path[1].x, path[1].y, 0.2);
    },
    saint(v, e) {
      const { fx } = v, { x, y, a: r } = e;
      fx.lamp(x, y - 8, r * 2.6, 'lamp', 0.8, 0.3);
      // A cross of light, longest upwards, and a crown of small flames that stands on whoever it touched
      fx.act(0.26, (k) => {
        const g = outCubic(k * 1.8), h = 235 * (1 - k * 0.5), w = 1.9 * (1 - k * 0.7);
        for (const [c, s, l] of [[0, -1, 1.5], [0, 1, 0.55], [-1, 0, 0.9], [1, 0, 0.9]]) fx.glow.stroke(x, y - 8, x + c * r * l * g, y - 8 + s * r * l * g, w, 0.5, h, 40, G.gold);
      });
      fx.front(x, y, r * 0.9, G.ray, 0.2, { w: 1.6, heat: 120, squash: 0.62 });
      for (let i = -2; i <= 2; i++) fx.act(0.34, (k) => { const l = (11 - Math.abs(i) * 2.4) * Math.sin(Math.min(1, k * 1.2) * Math.PI); fx.glow.stroke(x + i * 4, y - 14, x + i * 5.4, y - 14 - l, 1.3, 0.5, 210, 90, G.sun); }, 0.04);
      fx.burst('spark', x, y, 3, 110, { glow: true, z: 10 });
    },

    ship(v) { v.fx.shake(0.1); },
    lob(v, e) { v.fx.haze.disc(e.x, e.y - 12, 5, 120, Z.smoke, 4, 1.4, 0.4); },
    blast(v, e) { (e.b === 1 ? geyser : explosion)(v, e.x, e.y, e.a); },
    splash(v, e) { v.fx.splash(e.x, e.y, 0.9, 110); v.fx.front(e.x, e.y, 24, G.cold, 0.24, { w: 2.4, heat: 150, squash: 0.7 }); },

    dart(v, e) { v.fx.star(e.x, e.y, 4, 9, G.gold, 0.1); },
    sting(v, e) {
      const kind = [G.brine, G.gold, G.deep][e.a], { x, y } = e;
      v.fx.star(x, y + 2, 5, 11, kind, 0.12);
      if (e.a === 0) crawl(v.fx, x, y + 4, Math.random() * TAU, 14, G.brine);
      v.fx.burst(['brine', 'spark', 'violet'][e.a], x, y + 8, 3, 90, { glow: true, z: 8 });
    },
    wisp(v, e) { v.fx.star(e.x, e.y, 6, 13, G.brine, 0.14); v.fx.burst('soul', e.x, e.y + 6, 5, 90, { glow: true, z: 6 }); },
    undertow(v, e) { v.fx.glow.disc(e.x, e.y - 10, 8, 120, G.deep, 8, 1.4, 0.4); },
    peck(v, e) {
      const kind = [G.bone, G.gold, G.deep][e.a], dark = e.a === DEEP;
      v.fx.star(e.x, e.y, 4, 12, kind, 0.11);
      if (Math.random() < (v.crowded ? 0.16 : 0.4)) v.fx.piece(dark ? 'quill' : 'feather', e.x, e.y + 10, 12, wild(34), wild(20), 42, { g: 60, spin: 6, life: 1.5 });
    },
  };

  // Side shoots from a crooked path.
  function fork(jag) {
    const out = [];
    for (let i = 2; i + 3 < jag.length; i += 2) if (Math.random() < 0.3) {
      const x = jag[i], y = jag[i + 1], a = Math.atan2(jag[i + 3] - y, jag[i + 2] - x) + wild(1.1), l = 12 + Math.random() * 20;
      out.push(GT.jagged([{ x, y }, { x: x + cos(a) * l, y: y + sin(a) * l }], 8));
    }
    return out;
  }
  // Sparks that run along the ground.
  function crawl(fx, x, y, a, l, kind) { const p = GT.jagged([{ x, y }, { x: x + cos(a) * l, y: y + sin(a) * l * 0.7 }], 9); fx.act(0.14, (k) => fx.glow.path(p, 1.1, 210 - k * 120, kind, 0.7)); }

  function explosion(v, x, y, r) {
    const { fx } = v, wet = fx.wet(x, y), n = 6 + R(r / 9), turned = Math.random() * TAU;
    fx.shake(0.22 + r * 0.0022); if (r > 52) fx.stop(0.02);
    fx.lamp(x, y - 6, r * 3, 'fire', 1, 0.42);
    fx.sun(x, y - 6, 13, r * 2, G.sun, 0.24, { heat: 230 });
    // The ball of fire: one in the middle, others thrown out from it
    fx.act(0.1, (k) => fx.glow.disc(x, y - 6, r * (0.42 + 0.3 * k), 239, G.blaze, r * (0.36 + 0.26 * k), 2, 0.2));
    for (let i = 0; i < n; i++) {
      const a = turned + (i / n) * TAU + wild(0.3), far = r * (0.5 + Math.random() * 0.36), size = r * (0.2 + Math.random() * 0.16), late = Math.random() * 0.07;
      fx.act(0.2 + Math.random() * 0.12, (k) => { const f = far * outCubic(k * 1.5); fx.glow.disc(x + cos(a) * f, y - 6 + sin(a) * f * 0.8 - k * 9, size * (1 - k * 0.55), 234 * (1 - k * 0.55), G.blaze, size * 0.9 * (1 - k * 0.55), 1.8, 0.4); }, late);
    }
    fx.front(x, y - 2, r * 1.16, G.bone, 0.17, { w: 3, heat: 190, rough: 0.2 });
    fx.front(x, y + 2, r * 1.5, wet ? Z.spray : Z.dust, 0.5, { w: 8, heat: 170, rough: 0.7, haze: true });
    // Then the smoke
    for (let i = 0; i < 7; i++) { const a = Math.random() * TAU, q = Math.random() * r * 0.6, s = r * (0.16 + Math.random() * 0.14), late = 0.1 + Math.random() * 0.18; fx.act(0.3, (k) => fx.haze.disc(x + cos(a) * q, y - 8 + sin(a) * q * 0.7 - k * 12, s * (0.7 + k * 0.5), 190 * (1 - k * 0.6), Z.smoke, s * (0.7 + k * 0.5), 1.5, 0.5), late); }
    fx.burst('fire', x, y, 8 + R(r / 6), 210, { glow: true, z: 8, g: 200, trail: G.flame });
    fx.burst('spark', x, y, 8, 260, { glow: true, z: 8, g: 160 });
    fx.scatter(Math.random() < 0.5 ? ['plank', 'plank', 'hoop'] : ['plank', 'plank'], x, y, 8, 150);
    if (wet) { fx.splash(x, y, 1.3, 150); fx.traces.dip(x, y, r * 0.5, 700); return; }
    fx.burst('sand', x, y, 10, 160, { z: 3 });
    fx.traces.stain(x, y, r * 0.78, r * 0.56, 'scorch', 31, 0.9);
    fx.traces.cracks(x, y, r * 0.9, 16, Math.random());
  }

  // A depth charge.
  function geyser(v, x, y, r) {
    const { fx } = v, turned = Math.random() * TAU;
    GT.spout.rise(v, x, y, r);
    fx.shake(0.42); fx.stop(0.03);
    fx.lamp(x, y - r * 0.5, r * 3, 'violet', 1, 0.7);
    fx.front(x, y, r * 1.1, G.deep, 0.34, { w: 5, heat: 216, rough: 0.6 });
    fx.front(x, y, r * 1.5, Z.spray, 0.55, { w: 9, heat: 200, rough: 0.6, haze: true, wait: 0.05 });
    fx.traces.dip(x, y, r * 0.55, 900);
    for (let i = 0; i < 30; i++) { const a = turned + Math.random() * TAU, s = Math.random() * r * 1.5; fx.bit(i % 3 ? 'violet' : 'sea', x + wild(r * 0.3), y + wild(r * 0.2), 10, cos(a) * s, sin(a) * s * 0.7, 150 + Math.random() * 190, 1 + Math.random() * 0.4, { glow: i % 3 > 0, g: 380, drag: 0.4, size: i & 1 ? 2 : 1 }); }
    if (!fx.wet(x, y)) { fx.traces.stain(x, y, r * 1.05, r * 0.74, 'wet', 31, 0.6); fx.traces.stain(x, y, r * 0.5, r * 0.36, 'ink', 24); }
  }

  // ------------------------------------------------------------- all together

  GT.arms = {
    tick(v, run) {
      for (const w of run.weapons) if (tick[w.id]) tick[w.id](v, run, w);
      for (const s of run.shots) { const p = v.past.get(s) || { x: s.px, y: s.py }; if (v.near(s.x, s.y, 90)) fly[s.kind](v, run, s, p); p.x = s.x; p.y = s.y; v.past.set(s, p); }
      for (const z of run.zones) if (v.near(z.x, z.y, z.r + 30)) burn[z.kind](v, run, z);
    },
    floor, solid, light, bright, water, CHAINED,
  };
  GT.sights = Object.assign(GT.sights || {}, see);
})(window.GT = window.GT || {});
