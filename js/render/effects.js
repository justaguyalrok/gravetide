// Everything that flares up and is gone again: debris, sparks, rings, bolts,
// blasts, the fallen sinking back into the sand, and the numbers above them.
(function (GT) {
  'use strict';

  const { TAU, clamp, outCubic } = GT.util;
  const S = GT.shapes;
  const MAX_BITS = 700, MAX_NUMBERS = 48;

  const RAMPS = {
    drowned: ['#b9cda6', '#6b8d78', '#41635a', '#26403b'], skitter: ['#e9a07a', '#b64a43', '#7f2c36', '#4a1a2a'], thief: ['#fff0a6', '#eebb45', '#a9671f', '#6e3a1f'],
    brute: ['#b8cbcd', '#879fb0', '#58708a', '#33445a'], oldbrute: ['#d2deb4', '#8fae8d', '#5c8470', '#2e5247'], bosun: ['#c37d45', '#96502f', '#663024', '#3b1d1b'],
    chorister: ['#fbf3d6', '#b8a88a', '#a33a40', '#66202f'], choirmaster: ['#fff4bf', '#e6a934', '#7350b0', '#2b1c4c'], eel: ['#c3cde0', '#7f8db4', '#4e5a86', '#30375a'],
    matriarch: ['#ffd0a8', '#f79c79', '#dd6655', '#66202f'], jelly: ['#dcc8ff', '#a585e0', '#7350b0', '#4a3079'], belfry: ['#d6d3b4', '#aeb097', '#7e8579', '#38444b'],
    wood: ['#c9a468', '#a07848', '#785235', '#31201c'], sand: ['#63645a', '#4b524c', '#31393b', '#1e252a'], sea: ['#dcffe0', '#83e6b8', '#3cb592', '#1c7a6c'],
    spark: ['#ffffff', '#fff4bf', '#fbdb74', '#e6a934'], fire: ['#fff4bf', '#fbd36c', '#ef9440', '#c4502a', '#7a2a1e'], storm: ['#ffffff', '#d6f3ff', '#8fd0f0', '#3f7fa8'],
    brine: ['#dcffe0', '#83e6b8', '#3cb592', '#1c7a6c'], violet: ['#ffffff', '#dcc8ff', '#a585e0', '#7350b0'], soul: ['#f2fff2', '#c8f5dc', '#83cfb4', '#3f8f84'], blood: ['#ffd0a8', '#f79c79', '#dd6655', '#a33a40'],
    glass0: ['#dcffe0', '#83e6b8', '#3cb592'], glass1: ['#e6f6ff', '#8fd0f0', '#4a90c0'], glass2: ['#ffe0ea', '#f08fb0', '#c04a78'], glass3: ['#fffbd9', '#ffe58a', '#eebb45'],
  };

  class Effects {
    constructor() { this.clear(); }
    clear() {
      this.bits = [];
      this.list = [];
      this.numbers = [];
      this.trauma = 0;
      this.hold = 0; // seconds the action should hang for
      this.white = 0;
    }

    bit(ramp, x, y, z, vx, vy, vz, life, o) {
      if (this.bits.length >= MAX_BITS) this.bits.splice(0, 40);
      this.bits.push(Object.assign({ ramp: RAMPS[ramp], x, y, z, vx, vy, vz, life, max: life, g: 260, drag: 1.6, size: 1, glow: false }, o));
    }
    // A handful thrown outwards. `along` leans the throw in one direction.
    burst(ramp, x, y, n, speed, o, along) {
      for (let i = 0; i < n; i++) {
        const a = along === undefined ? Math.random() * TAU : along + (Math.random() - 0.5) * 1.5, v = speed * (0.35 + Math.random() * 0.75);
        this.bit(ramp, x, y, (o && o.z) || 4, Math.cos(a) * v, Math.sin(a) * v * 0.7, 30 + Math.random() * speed * 0.9, 0.3 + Math.random() * 0.4, Object.assign({ size: Math.random() < 0.4 ? 2 : 1 }, o));
      }
    }
    add(type, x, y, dur, o) { const f = Object.assign({ type, x, y, t: 0, dur }, o); this.list.push(f); return f; }
    ring(x, y, r, colour, dur, o) { return this.add('ring', x, y, dur || 0.34, Object.assign({ r, colour, w: 3 }, o)); }
    shake(v) { this.trauma = Math.min(1, Math.max(this.trauma, v)); }
    stop(s) { this.hold = Math.max(this.hold, s); }

    // Blows on the same body in quick succession add up to one number.
    number(x, y, value, kind, owner) {
      const v = Math.max(1, Math.round(value)), list = this.numbers, last = owner && owner.tally;
      if (last && last.t < 0.2 && list.includes(last)) {
        last.value += v; last.text = String(last.value); last.t = Math.min(last.t, 0.08);
        if (kind === 'crit') last.kind = 'crit';
        return;
      }
      if (list.length >= MAX_NUMBERS) {
        if (kind === 'plain' && Math.random() < 0.6) return;
        list.shift();
      }
      const n = { x: x + (Math.random() - 0.5) * 12, y, value: v, text: String(v), kind, t: 0, vx: (Math.random() - 0.5) * 18 };
      list.push(n);
      if (owner) owner.tally = n;
    }

    step(dt) {
      this.trauma = Math.max(0, this.trauma - dt * 1.9);
      this.white = Math.max(0, this.white - dt * 3.2);
      const b = this.bits;
      for (let i = b.length - 1; i >= 0; i--) {
        const p = b[i];
        if ((p.life -= dt) <= 0) { b[i] = b[b.length - 1]; b.pop(); continue; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.vz -= p.g * dt;
        const f = 1 - p.drag * dt;
        p.vx *= f; p.vy *= f;
        if (p.z < 0 && p.g > 0) { p.z = 0; p.vz *= -0.35; p.vx *= 0.5; p.vy *= 0.5; }
        if (p.home) { const k = 1 - Math.exp(-5 * dt); p.vx += (Math.sin(p.life * 9 + p.home) * 26 - p.vx) * k; }
      }
      const l = this.list;
      for (let i = l.length - 1; i >= 0; i--) if ((l[i].t += dt) >= l[i].dur) l.splice(i, 1);
      const n = this.numbers;
      for (let i = n.length - 1; i >= 0; i--) if ((n[i].t += dt) > 0.7) n.splice(i, 1);
    }

    drawBits(ctx, ox, oy, W, H, glow) {
      for (const p of this.bits) {
        if (p.glow !== glow) continue;
        const x = Math.round(p.x - ox), y = Math.round(p.y - p.z - oy);
        if (x < -2 || y < -2 || x > W || y > H) continue;
        const k = 1 - p.life / p.max;
        ctx.fillStyle = p.ramp[Math.min(p.ramp.length - 1, (k * p.ramp.length) | 0)];
        const s = p.size > 1 && k > 0.6 ? p.size - 1 : p.size;
        ctx.fillRect(x, y, s, s);
      }
    }

    // Under the light: shapes that belong to the ground or the bodies on it.
    drawLow(ctx, ox, oy) {
      for (const f of this.list) {
        const x = Math.round(f.x - ox), y = Math.round(f.y - oy), k = f.t / f.dur;
        if (f.type === 'husk') {
          const s = GT.sprites.get(f.sprite), sink = Math.floor(clamp((f.t - 0.07) / (f.dur - 0.07), 0, 1) * s.ay);
          if (f.t < 0.07) GT.sprites.flash(ctx, f.sprite, f.frame, x, y, f.flip);
          else GT.sprites.draw(ctx, f.sprite, f.frame, x + ((f.t * 40) & 1), y, f.flip, sink);
        } else if (f.type === 'splash') GT.sprites.draw(ctx, 'splash', k * 7, x, y);
        else if (f.type === 'crack') {
          ctx.fillStyle = '#0b1116';
          for (let i = 0; i < 7; i++) { const a = f.seed + i * 0.9, r = f.r * outCubic(k * 4) * (0.6 + ((i * 37) % 10) / 22); S.line(ctx, x + Math.cos(a) * 5, y + Math.sin(a) * 3, x + Math.cos(a + 0.12) * r, y + Math.sin(a + 0.12) * r * 0.7, k < 0.7 ? 2 : 1); }
        }
      }
    }

    // Over the darkness: everything made of light.
    drawHigh(ctx, ox, oy, lights) {
      for (const f of this.list) {
        const x = Math.round(f.x - ox), y = Math.round(f.y - oy), k = f.t / f.dur;
        switch (f.type) {
          case 'ring': {
            const r = f.r * (f.inward ? 1 - outCubic(k) : outCubic(k * 1.1));
            if (r < 2) break;
            ctx.globalAlpha = k < 0.55 ? 0.95 : k < 0.8 ? 0.6 : 0.3;
            ctx.fillStyle = f.colour;
            S.ring(ctx, x, y, r, Math.max(1, Math.round(f.w * (1 - k))), r * (f.squash || 0.86));
            ctx.globalAlpha = 1;
            break;
          }
          case 'blast': {
            const name = f.cold ? 'blast.cold' : f.small ? 'blast.small' : 'blast', n = GT.sprites.get(name).f.length;
            const at = (dx, dy, lag) => { const q = (f.t - lag) / (f.dur - lag); if (q >= 0 && q < 1) GT.sprites.draw(ctx, name, Math.floor(q * n), x + dx, y + dy); };
            at(0, f.small ? 0 : -6, 0);
            // Bigger charges go off as a cluster rather than as a stretched picture.
            if (f.r > 48 && !f.small) for (let i = 0; i < 4; i++) { const a = f.seed + i * 1.57; at(Math.round(Math.cos(a) * (f.r - 34)), Math.round(Math.sin(a) * (f.r - 34) * 0.8) - 6, 0.05 + i * 0.03); }
            break;
          }
          case 'bolt': {
            if (k > 0.35 && k < 0.5) break; // a flicker
            const j = k < 0.4 ? f.jag : f.jag2;
            ctx.fillStyle = f.outer;
            for (let i = 0; i + 3 < j.length; i += 2) S.line(ctx, j[i] - ox, j[i + 1] - oy, j[i + 2] - ox, j[i + 3] - oy, k < 0.6 ? 3 : 1);
            if (k < 0.75) { ctx.fillStyle = f.inner; for (let i = 0; i + 3 < j.length; i += 2) S.line(ctx, j[i] - ox, j[i + 1] - oy, j[i + 2] - ox, j[i + 3] - oy, 1); }
            break;
          }
          case 'ghost':
            ctx.globalAlpha = 0.55 * (1 - k);
            GT.sprites.flash(ctx, 'hero.dash', 0, x, y, f.flip);
            ctx.globalAlpha = 1;
            break;
          case 'pillar': {
            const w = f.w * (k < 0.15 ? k / 0.15 : 1 - Math.pow((k - 0.15) / 0.85, 2));
            for (const [part, a] of [[1, 0.24], [0.6, 0.34], [0.24, 0.85]]) { const h = Math.max(1, Math.round(w * part)); ctx.globalAlpha = a; ctx.fillStyle = part < 0.3 ? '#ffffff' : f.colour; ctx.fillRect(x - h, -4, h * 2, y + 6); }
            ctx.globalAlpha = 1;
            break;
          }
          case 'maw': {
            const shut = k < 0.32 ? outCubic(k / 0.32) : 1, open = k > 0.62 ? (k - 0.62) / 0.38 : 0, r = f.r, n = Math.max(6, Math.round(r / 5));
            for (let i = 0; i < n; i++) {
              const u = ((i + 0.5) / n) * 2 - 1, e = Math.sqrt(1 - u * u) * r * 0.8, px = Math.round(x + u * r);
              GT.sprites.draw(ctx, 'fang.down', 0, px, Math.round(y - e * (1 - shut) - 17 - open * 10), false);
            }
            for (let i = 0; i <= n; i++) {
              const u = (i / n) * 2 - 1, e = Math.sqrt(Math.max(0, 1 - u * u)) * r * 0.8, px = Math.round(x + u * r);
              GT.sprites.draw(ctx, 'fang.up', 0, px, Math.round(y + e * (1 - shut) + 6), false, Math.round(open * 19));
            }
            break;
          }
        }
        }
    }

    light(lights, ox, oy) {
      for (const f of this.list) if (f.light) lights.add(f.x - ox, f.y - oy, f.light.r, f.light.c, f.light.s * (1 - f.t / f.dur));
    }

    drawNumbers(ctx, ox, oy) {
      for (const n of this.numbers) {
        const s = GT.sprites.get('num.' + n.kind), step = s.w - 2, w = n.text.length * step, pop = n.t < 0.06 ? 2 : 0;
        if (n.t > 0.56 && ((n.t * 60) | 0) & 1) continue; // blinks out rather than fading
        let x = Math.round(n.x + n.vx * n.t - ox - w / 2);
        const y = Math.round(n.y - 26 * outCubic(n.t * 1.5) - oy - pop);
        for (let i = 0; i < n.text.length; i++, x += step) GT.sprites.draw(ctx, 'num.' + n.kind, n.text.charCodeAt(i) - 48, x, y);
      }
    }
  }

  // Turns a list of points into a crooked path.
  GT.jagged = function (path, rough) {
    const out = [];
    for (let i = 0; i + 1 < path.length; i++) {
      const a = path[i], b = path[i + 1], d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.round(d / 13)), nx = -(b.y - a.y) / (d || 1), ny = (b.x - a.x) / (d || 1);
      for (let k = 0; k < n; k++) { const t = k / n, o = k ? (Math.random() - 0.5) * rough : 0; out.push(a.x + (b.x - a.x) * t + nx * o, a.y + (b.y - a.y) * t + ny * o); }
    }
    const z = path[path.length - 1];
    out.push(z.x, z.y);
    return out;
  };

  GT.Effects = Effects;
  GT.RAMPS = RAMPS;
})(window.GT = window.GT || {});
