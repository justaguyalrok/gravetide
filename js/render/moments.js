// The keeper's own moments: the flare, levels, evolutions, wounds, finds, and the end.
(function (GT) {
  'use strict';

  const { TAU, outCubic } = GT.util;
  const { G, Z, wild } = GT;
  const cos = Math.cos, sin = Math.sin;

  // A thread wound in towards (x, y): k is how much of the way it has come.
  function spiral(fx, x, y, r, a0, k, kind, heat) {
    const q = r * (1 - k), a = a0 + k * 5, b = a - 0.3, p = r * (1 - k + 0.07);
    if (q > 9) fx.glow.stroke(x + cos(b) * p, y + sin(b) * p * 0.86, x + cos(a) * q, y + sin(a) * q * 0.86, 0.8, 1.8, heat * 0.5, heat, kind);
  }

  const see = {
    // A step of light: she leaves from one place and is in another.
    flarestep(v, e) {
      const { fx } = v, { x, y, a: r } = e;
      fx.shake(0.2);
      fx.sun(x, y - 8, 14, r * 1.7, G.ray, 0.3, { heat: 210, squash: 0.9 });
      fx.front(x, y - 4, r, G.sun, 0.22, { w: 6, heat: 236, rough: 0.3 });
      fx.front(x, y - 2, r * 1.3, G.gold, 0.3, { w: 2.4, heat: 170, wait: 0.05 });
      fx.front(x, y, r * 1.35, fx.wet(x, y) ? Z.spray : Z.dust, 0.42, { w: 7, heat: 150, haze: true });
      fx.lamp(x, y - 8, r * 3.6, 'white', 1, 0.4);
      fx.burst('spark', x, y, 18, 220, { glow: true, z: 8, g: 90, trail: G.gold });
      if (fx.wet(x, y)) fx.splash(x, y, 1, 130); else fx.traces.stain(x, y, r * 0.55, r * 0.4, 'scorch', 14);
    },

    levelup(v, e) {
      const { fx } = v, { x, y } = e;
      fx.lamp(x, y - 10, 200, 'brine', 0.8, 0.9);
      fx.front(x, y, 96, G.brine, 0.55, { w: 6, heat: 220, rough: 0.6 });
      fx.front(x, y, 66, G.gold, 0.5, { w: 3, heat: 210, wait: 0.12 });
      fx.front(x, y, 120, G.brine, 0.7, { w: 3, heat: 150, wait: 0.2, rough: 0.6 });
      fx.traces.dip(x, y, 14, 500);
      // The tide climbs around her in a ring, and lets go
      fx.act(0.8, (k, f) => { for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + k * 2.6, r = 21 + sin(k * 3) * 5, h = 46 * outCubic(k * 1.4), px = x + cos(a) * r, py = y + sin(a) * r * 0.5 - h * ((i * 0.37) % 1); f.glow.stroke(px, py + 9, px, py, 0.9, 1.7, 40, 190 * (1 - k), i & 1 ? G.brine : G.gold); } });
      for (let i = 0; i < 26; i++) { const a = Math.random() * TAU, r = 14 + Math.random() * 30; fx.bit(i % 3 ? 'brine' : 'spark', x + cos(a) * r, y + sin(a) * r * 0.6, 0, 0, 0, 40 + Math.random() * 90, 0.7 + Math.random() * 0.6, { glow: true, g: -10, drag: 0, size: i & 1 ? 2 : 1 }); }
    },

    evolving(v, e) { v.fx.lamp(e.x, e.y - 10, 220, 'violet', 0.8, 1); v.fx.front(e.x, e.y - 4, 130, G.deep, 0.8, { inward: true, w: 4, heat: 190 }); v.fx.front(e.x, e.y - 4, 100, G.gold, 0.7, { inward: true, w: 3, heat: 190, wait: 0.1 }); },
    evolved(v, e) {
      const { fx } = v, { x, y } = e;
      fx.stop(0.08);
      fx.waves = fx.waves.filter((w) => !w.inward);
      if (e.a === 1) {
        // Given to the Light: a small sunrise
        fx.shake(0.55); fx.flash(0.6);
        fx.lamp(x, y - 10, 330, 'white', 1, 1);
        fx.sun(x, y - 10, 17, 270, G.sun, 1.1, { heat: 236, spin: 0.09 });
        fx.front(x, y, 190, G.sun, 0.6, { w: 16, heat: 230, rough: 0.5 }); fx.front(x, y, 230, G.gold, 0.8, { w: 5, heat: 220, wait: 0.1 });
        fx.burst('spark', x, y, 56, 300, { glow: true, z: 10, g: 60, trail: G.gold });
        if (!fx.wet(x, y)) fx.traces.stain(x, y, 60, 42, 'scorch', 16);
      } else {
        // Given to the Deep: the ground opens, and arms come out of it
        fx.shake(0.6); v.gloom = 1;
        fx.lamp(x, y - 10, 280, 'violet', 1, 1.1);
        fx.front(x, y, 200, G.ink, 0.8, { w: 13, heat: 110, rough: 0.5 }); fx.front(x, y, 216, G.deep, 0.7, { w: 6, heat: 230, rough: 0.6 }); fx.sun(x, y - 6, 13, 200, G.dusk, 0.8, { heat: 170, spin: -0.12 });
        const a0 = Math.random() * TAU;
        for (let i = 0; i < 9; i++) {
          const a = a0 + (i / 9) * TAU, tall = 60 + (i % 3) * 22, bend = i & 1 ? 1 : -1;
          fx.act(0.95, (k) => {
            const up = sin(Math.min(1, k * 1.1) * Math.PI), bx = x + cos(a) * 58, by = y + sin(a) * 44;
            let px = bx, py = by;
            for (let j = 1; j <= 7; j++) { const t = j / 7, sway = sin(k * 9 + j * 0.8 + i) * 7 * t, nx = bx + cos(a) * 34 * t * t * up + bend * sin(t * 3) * 11 + sway, ny = by + sin(a) * 18 * t - tall * t * up; fx.glow.stroke(px, py, nx, ny, 6 * (1 - t * 0.8) + 0.7, 6 * (1 - (t + 0.14) * 0.8) + 0.6, 134, 134, G.ink); px = nx; py = ny; }
            fx.glow.disc(bx, by, 11 * up, 90, G.ink, 5 * up, 1.4, 0.4);
          }, i * 0.02);
        }
        fx.burst('violet', x, y, 46, 260, { glow: true, z: 10, g: 80, trail: G.deep });
        if (fx.wet(x, y)) fx.splash(x, y, 1.6, 160); else fx.traces.stain(x, y, 74, 52, 'ink', 28);
      }
    },

    wound(v, e) {
      const { fx } = v, x = e.x, y = e.y + 8, a = Math.random() * TAU;
      fx.number(e.x, e.y - 14, e.a, 'hurt');
      fx.shake(0.42); fx.stop(0.035);
      v.sting = 0.5;
      fx.sun(x, y, 9, 40, G.blush, 0.2, { heat: 200 });
      fx.glow.stroke(x - cos(a) * 18, y - sin(a) * 18, x + cos(a) * 18, y + sin(a) * 18, 1, 2.6, 160, 235, G.coral);
      fx.lamp(x, y, 80, 'red', 0.7, 0.22);
      fx.burst('blood', e.x, e.y + 22, 14, 150, { z: 16 });
    },
    mend(v, e) {
      const { fx } = v;
      fx.number(e.x, e.y - 8, e.a, 'mend');
      if (e.a < 1.5) return;
      fx.lamp(e.x, e.y + 14, 70, 'brine', 0.5, 0.5);
      for (let i = 0; i < 12; i++) fx.bit('brine', e.x + wild(13), e.y + 26 + wild(4), Math.random() * 12, 0, 0, 26 + Math.random() * 34, 0.8, { g: -10, glow: true, home: 1 + Math.random() * 5, size: i & 1 ? 2 : 1 });
    },
    glass(v, e) {
      v.glint = 0.12;
      if (v.fx.live > 900) return;
      const a = Math.random() * TAU, kind = [G.brine, G.storm, G.coral, G.gold][e.a];
      v.fx.glow.stroke(e.x + cos(a) * 5, e.y - 10 + sin(a) * 5, e.x + cos(a) * 11, e.y - 10 + sin(a) * 11, 0.7, 0.7, 210, 90, kind);
      if (e.a > 0) v.fx.star(e.x, e.y - 10, 4, 9 + e.a * 4, kind, 0.12);
      if (Math.random() < 0.4) v.fx.bit('glass' + e.a, e.x + wild(6), e.y, 12 + Math.random() * 14, wild(20), 0, 44, 0.34, { g: 0, glow: true });
    },
    find(v, e) { if (e.a !== 'pearl') { v.fx.star(e.x, e.y + 12, 8, 26, G.gold, 0.22); v.fx.front(e.x, e.y + 18, 30, G.gold, 0.26, { w: 2.4 }); } },
    pearl(v, e) {
      const { fx } = v, { x, y } = e;
      fx.stop(0.06); fx.shake(0.2);
      fx.lamp(x, y - 8, 220, 'violet', 1, 0.8);
      fx.sun(x, y - 10, 13, 110, G.dusk, 0.6, { heat: 220 });
      fx.front(x, y - 2, 118, G.deep, 0.6, { w: 6, heat: 225, rough: 0.6 }); fx.front(x, y - 2, 70, G.bone, 0.4, { w: 2, heat: 190 });
      fx.burst('violet', x, y, 26, 170, { glow: true, trail: G.deep, g: 80 });
      fx.traces.dip(x, y, 12, 500);
    },
    magnet(v, e) {
      for (let i = 0; i < 3; i++) v.fx.front(e.x, e.y - 4, 230 - i * 40, G.storm, 0.5, { inward: true, w: 3, heat: 190, wait: i * 0.1 });
      v.fx.lamp(e.x, e.y - 8, 160, 'storm', 0.8, 0.6);
    },
    flare(v, e) {
      const { fx } = v, { x, y } = e;
      fx.flash(0.8); fx.shake(0.6); fx.stop(0.05);
      fx.lamp(x, y - 10, 380, 'white', 1, 1);
      fx.sun(x, y - 10, 21, 380, G.sun, 1, { heat: 238, spin: 0.08 });
      fx.front(x, y, 330, G.sun, 0.55, { w: 13, heat: 239, rough: 0.5 }); fx.front(x, y, 250, G.gold, 0.7, { w: 4, heat: 220, wait: 0.1 });
      fx.front(x, y, 340, Z.dust, 0.7, { w: 12, heat: 150, haze: true });
      fx.burst('spark', x, y, 60, 380, { glow: true, z: 10, g: 40, trail: G.gold });
    },
    break(v, e) {
      const { fx } = v;
      fx.scatter(['plank', 'plank', 'hoop'], e.x, e.y, 8, 90);
      fx.burst('wood', e.x, e.y, 12, 120, { z: 8 }); fx.haze.disc(e.x, e.y - 4, 12, 170, Z.dust, 7, 1.4, 0.6);
      fx.star(e.x, e.y - 8, 6, 16, G.gold, 0.14);
    },
    escaped(v, e) { v.fx.burst('thief', e.x, e.y, 10, 90, { glow: true }); v.fx.haze.disc(e.x, e.y, 12, 180, Z.dust, 6, 1.4, 0.5); if (v.fx.wet(e.x, e.y)) v.fx.splash(e.x, e.y, 0.8); },

    // Her lamp goes out.
    death(v, e) {
      const { fx } = v, { x, y } = e;
      fx.shake(0.75); fx.stop(0.2);
      fx.sun(x, y - 14, 11, 90, G.blush, 0.5, { heat: 220 });
      fx.lamp(x, y - 10, 150, 'red', 1, 0.6);
      fx.burst('fire', x, y, 26, 150, { z: 20, glow: true, trail: G.flame }); fx.burst('blood', x, y, 20, 160, { z: 14 });
      for (let i = 0; i < 2; i++) fx.front(x, y, 330 - i * 60, G.ink, 1.7, { inward: true, w: 26 - i * 12, heat: 130, rough: 0.7, wait: 0.25 + i * 0.3 });
      for (let i = 0; i < 18; i++) fx.bit('soul', x + wild(10), y + wild(6), 8 + Math.random() * 20, 0, 0, 18 + Math.random() * 30, 1.6 + Math.random(), { g: -8, drag: 0, size: 2, glow: true, home: 0.1 + Math.random() * 6, trail: G.brine });
    },
  };

  function tick(v, run) {
    const k = run.keeper, { fx } = v, now = v.ticks;
    if (k.dash > 0 || v.trail > 0) {
      const p = v.past.get(k) || { x: k.x, y: k.y };
      fx.glow.stroke(p.x, p.y - 9, k.x, k.y - 9, 6, 7, 120, 165, G.sun);
      fx.glow.stroke(p.x, p.y - 14, k.x, k.y - 14, 1.4, 1.4, 180, 226, G.gold);
      if (fx.wet(k.x, k.y)) { fx.traces.dip(k.x, k.y, 6, 300); fx.haze.disc(k.x, k.y, 7, 190, Z.spray, 4, 1.3, 0.5); } else fx.haze.disc(k.x, k.y, 7, 150, Z.dust, 3.4, 1.3, 0.5);
      if (now % 2 === 0) v.ghosts.push({ name: 'hero.dash', frame: 0, x: k.x, y: k.y, flip: k.face < 0, t: 0, first: 'white', then: 'gold', bright: 0.6 });
    }
    v.past.set(k, { x: k.x, y: k.y });
    // Shards on their way to her draw lines after them.
    const quick = run.drops.length > 260 ? 3 : 1;
    for (let i = now % quick; i < run.drops.length; i += quick) {
      const g = run.drops[i];
      if (g.pulled && g.speed > 60 && v.near(g.x, g.y, 0)) fx.glow.stroke(g.px, g.py - 3, g.x, g.y - 3, 0.6, 0.9, 80, 150, g.kind === 'glass' ? [G.brine, G.storm, G.coral, G.gold][g.tier] : G.deep);
      else if (g.kind === 'pearl' && now % 4 === 0) { const a = now * 0.12; fx.glow.dot(g.x + cos(a) * 11, g.y - 5 + sin(a) * 6, 200, G.deep); fx.glow.dot(g.x - cos(a) * 11, g.y - 5 - sin(a) * 6, 200, G.gold); }
    }
    if (run.state === 'evolve') for (let i = 0; i < 6; i++) { const u = ((now / 46 + i / 6) % 1); spiral(fx, k.x, k.y - 6, 120, (i / 6) * TAU, u, i & 1 ? G.deep : G.gold, 90 + 120 * u); }
    if (k.hp <= 0 || run.state !== 'play' && run.state !== 'dawn') return;
    // Feet: prints on the sand, rings on the water
    if (k.moving && !(k.dash > 0) && now % 12 === 0) {
      v.foot = !v.foot;
      const x = k.x - k.dirY * (v.foot ? 3 : -3) - k.dirX * 3, y = k.y + k.dirX * (v.foot ? 1.4 : -1.4) - 1;
      if (fx.wet(x, y)) { fx.traces.dip(x, y, 4, 210); fx.haze.disc(x, y, 3, 130, Z.spray, 1.6, 1.4); fx.burst('sea', x, y, 2, 46, { z: 1 }); v.soaked = 16; }
      else { fx.traces.print(x, y, v.soaked > 0 ? 'wet' : 'gouge', v.soaked > 0 ? 12 + v.soaked : 12); if (v.soaked > 0) v.soaked--; else fx.haze.disc(x, y, 2.6, 80, Z.dust, 1.4, 1.4); }
    }
  }

  GT.sights = Object.assign(GT.sights || {}, see);
  GT.moments = { tick };
})(window.GT = window.GT || {});
