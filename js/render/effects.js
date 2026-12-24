// The box of tricks everything else draws its effects from.
//
//   glow, haze  two fields of heat (field.js): what shines, and what only catches the light
//   traces      marks on the sand and waves on the water (traces.js)
//   bits        single specks that fly, fall and go out
//   pieces      hats, bones and planks that tumble, land and lie there for a while
//   acts        something that goes on for a moment, stamping heat as it does
//   waves       rings and bursts of light (waves.js)
//   lamps       a light that flares up and dies
//   numbers     how much that hurt
(function (GT) {
  'use strict';

  const { TAU, outCubic } = GT.util;
  const { pack } = GT.paint;
  const MAX_BITS = 1500, MAX_PIECES = 70, MAX_NUMBERS = 36;

  const RAMPS = {
    drowned: ['#b9cda6', '#6b8d78', '#41635a', '#26403b'], skitter: ['#e9a07a', '#b64a43', '#7f2c36', '#4a1a2a'], thief: ['#fff0a6', '#eebb45', '#a9671f', '#6e3a1f'],
    brute: ['#b8cbcd', '#879fb0', '#58708a', '#33445a'], oldbrute: ['#d2deb4', '#8fae8d', '#5c8470', '#2e5247'], bosun: ['#c37d45', '#96502f', '#663024', '#3b1d1b'],
    chorister: ['#fbf3d6', '#b8a88a', '#a33a40', '#66202f'], choirmaster: ['#fff4bf', '#e6a934', '#7350b0', '#2b1c4c'], eel: ['#c3cde0', '#7f8db4', '#4e5a86', '#30375a'],
    matriarch: ['#ffd0a8', '#f79c79', '#dd6655', '#66202f'], jelly: ['#dcc8ff', '#a585e0', '#7350b0', '#4a3079'], belfry: ['#d6d3b4', '#aeb097', '#7e8579', '#38444b'],
    winterer: ['#c8c6b8', '#7f8a94', '#4d5a6a', '#2a3444'], haniver: ['#e4d2a8', '#b48f60', '#7c5a3e', '#46302a'], trypot: ['#c9c4b4', '#7d7f86', '#4a4a54', '#25242c'],
    harpooner: ['#d8c9a8', '#8f7c60', '#564a3e', '#2b2a2e'], narwhal: ['#d2dadc', '#8d9ca6', '#566572', '#2d3a47'], breath: ['#ffffff', '#cfeef0', '#8cc8d2', '#4a8798'],
    flenser: ['#dfe9ea', '#8a9aa6', '#4c5a6c', '#74303c'], whitebear: ['#ffffff', '#e6e3d2', '#b9b59e', '#7a786a'], figurehead: ['#ffe58a', '#d8a24a', '#8a5a3a', '#48302a'], unicorn: ['#ffeaa8', '#d9b45a', '#8a949c', '#3a4650'],
    patience: ['#e4e8e2', '#a5afb2', '#6c7882', '#39434e'],
    stroller: ['#cdb9a5', '#9c7a88', '#5c4a5e', '#2b2434'], moth: ['#f6ead0', '#cdb394', '#8f7a70', '#5a4a4e'], machine: ['#e4d8b8', '#a33a40', '#66483a', '#2f2a30'], photographer: ['#e0c48c', '#a87f4e', '#6a4a34', '#30242a'],
    rider: ['#e0ece8', '#9fb0b4', '#7c566e', '#38303c'], balloon: ['#ffd0a8', '#f79c79', '#dd6655', '#7f2c36'],
    apprentice: ['#ead9b4', '#b08a5c', '#6d4a3c', '#33262c'], omnibus: ['#ffe58a', '#c2853a', '#6a2c3c', '#2b1c2e'], clairvoyant: ['#ffe58a', '#a585e0', '#5c3c94', '#2b1c4c'], galloper: ['#fff4bf', '#e6c06a', '#b0a08e', '#5a4c4c'],
    lamplighter: ['#fff4bf', '#c2853a', '#5a5464', '#26222e'],
    paper: ['#efe6cc', '#c2b294', '#8a7c68', '#544a44'],
    wood: ['#c9a468', '#a07848', '#785235', '#31201c'], sand: ['#8a8874', '#63645a', '#4b524c', '#31393b'], sea: ['#eefbee', '#a9d6c4', '#5fa198', '#2f7076'], ash: ['#6f6a66', '#4a474a', '#2f2d33', '#1c1b21'],
    spark: ['#ffffff', '#fff4bf', '#fbdb74', '#e6a934'], fire: ['#fff4bf', '#fbd36c', '#ef9440', '#c4502a', '#7a2a1e'], storm: ['#ffffff', '#d6f3ff', '#8fd0f0', '#3f7fa8'], steel: ['#ffffff', '#dce8df', '#a0b4b5', '#6c818a'],
    brine: ['#dcffe0', '#83e6b8', '#3cb592', '#1c7a6c'], ice: ['#ffffff', '#d2f0f0', '#8cc4d0', '#46788c'], violet: ['#ffffff', '#dcc8ff', '#a585e0', '#7350b0'], ink: ['#7350b0', '#4a3079', '#2b1c4c', '#160f2a'], soul: ['#f2fff2', '#c8f5dc', '#83cfb4', '#3f8f84'],
    blood: ['#ffd0a8', '#f79c79', '#dd6655', '#a33a40'], murk: ['#9cb795', '#6b8d78', '#41635a', '#26403b'],
    glass0: ['#dcffe0', '#83e6b8', '#3cb592'], glass1: ['#e6f6ff', '#8fd0f0', '#4a90c0'], glass2: ['#ffe0ea', '#f08fb0', '#c04a78'], glass3: ['#fffbd9', '#ffe58a', '#eebb45'],
  };
  for (const k of Object.keys(RAMPS)) RAMPS[k] = Uint32Array.from(RAMPS[k], (h) => pack(h));
  // What flies up off the ground. Whatever that is, it goes by the name of sand.
  const GRIT = { sand: RAMPS.sand, snow: Uint32Array.from(['#ffffff', '#d5e6e8', '#93b0bb', '#5a7888'], (h) => pack(h)), grime: Uint32Array.from(['#a89a82', '#7a6c5e', '#4c4248', '#2c2832'], (h) => pack(h)) };

  const wild = (v) => (Math.random() - 0.5) * 2 * v;

  class Effects {
    constructor() {
      this.glow = new GT.Field(GT.KINDS.glow);
      this.haze = new GT.Field(GT.KINDS.haze, true);
      this.traces = new GT.Traces();
      this.bits = Array.from({ length: MAX_BITS }, () => ({ ramp: null, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, life: 0, max: 1, g: 0, drag: 0, size: 1, glow: false, home: 0, trail: 0 }));
      this.thrift = 0; // how much ornament to go without: 0 none of it, 1 some, 2 most. See core/pace.js
      this.bright = true; // whether the whole picture may flash
      this.land = null; // the rule of the place, which knows where there is water
      this.under = () => false; // the same for a spot of the map: see easel.js
      this.clear();
    }
    // Another night, perhaps somewhere else.
    stand(land, grit) { this.land = land; RAMPS.sand = GRIT[grit]; this.haze.dye(GT.Z.dust, GT.DUST[grit]); this.haze.dye(GT.Z.murk, GT.MURK[grit]); }
    clear() {
      this.live = 0; // how many of the bits are in use
      this.tally = 7; // plain numbers that may still appear in this frame
      this.oldest = 0;
      this.pieces = []; this.acts = []; this.waves = []; this.lamps = []; this.numbers = [];
      this.trauma = 0;
      this.idle = [0, 1]; // ticks the two fields have not burned for yet
      this.hold = 0; // seconds the action should hang for
      this.white = 0;
      this.glow.clear(); this.haze.clear(); this.traces.clear();
    }

    // ------------------------------------------------ making things happen

    bit(ramp, x, y, z, vx, vy, vz, life, o) {
      const most = MAX_BITS >> this.thrift;
      const p = this.live < most ? this.bits[this.live++] : this.bits[(this.oldest = (this.oldest + 7) % most)];
      p.ramp = RAMPS[ramp]; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.life = p.max = life;
      p.g = 260; p.drag = 1.6; p.size = 1; p.glow = false; p.home = 0; p.trail = 0;
      if (o) for (const k in o) p[k] = o[k];
      return p;
    }
    // A handful thrown outwards. `along` leans the throw in one direction, `spread` says how strictly.
    burst(ramp, x, y, n, speed, o, along, spread) {
      if (this.thrift) n = Math.ceil(n * (this.thrift > 1 ? 0.4 : 0.65));
      for (let i = 0; i < n; i++) {
        const a = along === undefined ? Math.random() * TAU : along + wild(spread === undefined ? 0.75 : spread), v = speed * (0.35 + Math.random() * 0.75);
        const p = this.bit(ramp, x, y, (o && o.z) || 4, Math.cos(a) * v, Math.sin(a) * v * 0.7, 30 + Math.random() * speed * 0.9, 0.3 + Math.random() * 0.4, o);
        if (!(o && o.size)) p.size = Math.random() < 0.4 ? 2 : 1;
      }
    }
    piece(name, x, y, z, vx, vy, vz, o) {
      if (this.pieces.length >= MAX_PIECES) this.pieces.shift();
      const p = Object.assign({ name: 'bit.' + name, x, y, z, vx, vy, vz, a: Math.random() * 8, spin: 14 + Math.random() * 12, life: 5 + Math.random() * 4, still: false, wet: false, g: 330 }, o);
      if (Math.random() < 0.5) p.spin = -p.spin;
      this.pieces.push(p);
      return p;
    }
    // Several at once, thrown from about a height of z.
    scatter(names, x, y, z, speed, along, o) {
      for (const n of names) {
        const a = along === undefined ? Math.random() * TAU : along + wild(0.7), v = speed * (0.5 + Math.random() * 0.7);
        this.piece(n, x + wild(3), y + wild(2), z + wild(z * 0.3), Math.cos(a) * v, Math.sin(a) * v * 0.7, 70 + Math.random() * 90, o);
      }
    }
    // Calls fn(k, fx) every tick for `dur` seconds while k runs from 0 to 1. wait: seconds before it starts.
    act(dur, fn, wait) { this.acts.push({ t: -(wait || 0), dur, fn }); }
    // Once, a little later.
    after(wait, fn) { this.acts.push({ t: -wait, dur: Infinity, fn, once: true }); }
    // A wall of force running outwards (or inwards). Kinds from GT.G. In dust or spray (haze) it is a skirt of puffs instead of a line.
    front(x, y, r, kind, dur, o) {
      const { w = 4, heat = 220, squash = 0.86, rough = 0.5, inward = false, haze = false, from = 0.12, wait = 0 } = o || {};
      if (haze) { this.skirt(x, y, r, kind, dur, w, heat, squash, wait); return; }
      this.waves.push({ x, y, r, kind, dur, w, heat, squash, rough, inward, from, t: -wait, seed: (Math.random() * 128) | 0, sun: false });
    }
    skirt(x, y, r, kind, dur, w, heat, squash, wait) {
      const n = Math.max(4, Math.round((9 + r / 7) * (this.thrift ? 0.36 : 0.6)));
      let a0 = Math.random() * TAU;
      this.act(dur, (k) => {
        const q = r * (0.2 + 0.8 * outCubic(k)), hot = heat * (1 - k * 0.7);
        a0 += 2.4; // never twice along the same spoke, so that they run together into a cloud
        for (let i = 0; i < n; i++) {
          const a = a0 + ((i + wild(0.45)) / n) * TAU, f = q * (0.78 + Math.random() * 0.28), z = Math.max(1.4, w * (0.45 + Math.random() * 0.45) * (1 - k * 0.45));
          this.haze.disc(x + Math.cos(a) * f, y + Math.sin(a) * f * squash - k * 3, z * 1.15, hot + 30, kind, z * 0.8, 1.15, 0.95);
        }
      }, wait);
    }
    // A burst of light in shafts. Kinds that are only light: ray, sun, fathom, pale, sky, blush, dusk.
    sun(x, y, n, r, kind, dur, o) {
      const { heat = 200, squash = 1, spin = 0.05, wait = 0 } = o || {};
      this.waves.push({ x, y, r, kind, dur, heat, squash, spin, t: -wait, shafts: GT.waves.shafts(n), sun: true });
    }
    // Spokes of light, long and short by turns.
    star(x, y, n, r, kind, dur, turned, o) {
      const { w = 1.6, heat = 230, squash = 1 } = o || {}, a0 = turned === undefined ? Math.random() * TAU : turned;
      this.act(dur, (k) => {
        for (let i = 0; i < n; i++) {
          const a = a0 + (i / n) * TAU, far = r * (i & 1 ? 0.56 : 1) * outCubic(k * 1.6), near = far * k * 0.8, c = Math.cos(a), s = Math.sin(a) * squash;
          this.glow.stroke(x + c * near, y + s * near, x + c * far, y + s * far, w * (1 - k * 0.6), 0.6, heat * (1 - k * 0.5), heat * 0.4 * (1 - k), kind);
        }
      });
    }
    lamp(x, y, r, colour, strength, dur) { this.lamps.push({ x, y, r, colour, strength: this.bright || r < 80 ? strength : strength * 0.4, t: 0, dur: dur || 0.3 }); }
    shake(v) { this.trauma = Math.min(1, Math.max(this.trauma, v)); }
    stop(s) { this.hold = Math.max(this.hold, s); }
    flash(v) { this.white = Math.max(this.white, this.bright ? v : v * 0.14); }

    // Spray and a spreading ring where something meets the water.
    splash(x, y, size, speed) {
      this.traces.dip(x, y, 3 + size * 5, 240 + size * 260);
      this.burst('sea', x, y, Math.round(5 + size * 12), speed || 60 + size * 70, { z: 2, drag: 0.8 });
      this.haze.disc(x, y - 2, 4.6 + size * 8, 215, GT.Z.spray, 2.8 + size * 4.6, 1.2, 0.85);
    }
    wet(x, y) { return this.land !== null && this.land.depth(x | 0, y | 0) > 0.012; }

    // Blows on the same body in quick succession add up to one number.
    number(x, y, value, kind, owner) {
      const v = Math.max(1, Math.round(value)), list = this.numbers, last = owner && owner.tally;
      if (last && last.t < 0.2 && list.includes(last)) {
        last.value += v; last.text = String(last.value); last.t = Math.min(last.t, 0.08);
        if (kind === 'crit') last.kind = 'crit';
        return;
      }
      if (kind === 'plain' && --this.tally < 0) return; // so many in one frame, and no more
      if (list.length >= MAX_NUMBERS) {
        if (kind === 'plain' && Math.random() < 0.6) return;
        list.shift();
      }
      const n = { x: x + wild(6), y, value: v, text: String(v), kind, t: 0, vx: wild(9) };
      list.push(n);
      if (owner) owner.tally = n;
    }

    // ------------------------------------------------ keeping them going

    // The shaking and the glare die down even while everything else hangs still.
    settle(dt) { this.trauma = Math.max(0, this.trauma - dt * 1.9); this.white = Math.max(0, this.white - dt * 3.6); }

    // Moves whatever flies. Runs once a frame.
    step(dt) {
      this.settle(dt);
      this.tally = 7;
      const b = this.bits;
      for (let i = this.live - 1; i >= 0; i--) {
        const p = b[i];
        if ((p.life -= dt) <= 0) { const q = b[--this.live]; b[this.live] = p; b[i] = q; continue; }
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.vz -= p.g * dt;
        const f = Math.max(0, 1 - p.drag * dt);
        p.vx *= f; p.vy *= f;
        if (p.z < 0 && p.g > 0) {
          if (p.vz < -70 && this.wet(p.x, p.y)) { this.traces.dip(p.x, p.y, 1.6, 90); p.life = 0; continue; }
          p.z = 0; p.vz *= -0.35; p.vx *= 0.5; p.vy *= 0.5;
        }
        if (p.home) { const k = 1 - Math.exp(-5 * dt); p.vx += (Math.sin(p.life * 9 + p.home) * 26 - p.vx) * k; }
      }
      const g = this.pieces;
      for (let i = g.length - 1; i >= 0; i--) {
        const p = g[i];
        if ((p.life -= dt) <= 0) { g.splice(i, 1); continue; }
        if (p.still) continue;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.a += p.spin * dt;
        p.vz -= p.g * dt;
        if (p.z > 0) continue;
        p.z = 0;
        if (this.wet(p.x, p.y)) { this.splash(p.x, p.y, 0.3); p.still = p.wet = true; p.life = Math.min(p.life, 0.9); continue; }
        this.haze.disc(p.x, p.y, 4, 120, GT.Z.dust, 2, 1.4, 0.4);
        if (p.vz > -50) { p.still = true; continue; }
        p.vz *= -0.38; p.vx *= 0.55; p.vy *= 0.55; p.spin *= 0.6;
      }
      for (const l of [this.lamps, this.waves]) for (let i = l.length - 1; i >= 0; i--) if ((l[i].t += dt) >= l[i].dur) { l[i] = l[l.length - 1]; l.pop(); }
      const n = this.numbers;
      for (let i = n.length - 1; i >= 0; i--) if ((n[i].t += dt) > (n[i].kind === 'plain' ? 0.46 : 0.7)) n.splice(i, 1);
    }

    // Lets the fields burn and the water move. `n`: how many sixtieths of a second have gone by.
    tick(n) {
      const list = this.acts, { traces, glow, haze } = this;
      // Smoke is in no hurry, and burns for two ticks at once. On a slow machine so does the fire, and never in the same picture as the smoke.
      const { idle } = this;
      idle[0] += n; idle[1] += n;
      let fire = true, smoke = idle[1] > 1;
      if (this.thrift > 1) { fire = idle[0] > 1 && !(smoke && idle[1] >= idle[0]); smoke = smoke && !fire; }
      if (fire) { glow.step(idle[0]); idle[0] = 0; }
      if (smoke) { haze.step(idle[1]); idle[1] = 0; }
      for (let i = 0; i < n; i++) { traces.step(this.under); traces.flow(); }
      for (let i = 0; i < list.length; i++) {
        const a = list[i];
        if (a.t >= 0) { a.fn(Math.min(1, a.t / a.dur), this); if (a.once) a.dur = -1; }
        a.t += n / 60;
      }
      for (let i = list.length - 1; i >= 0; i--) if (list[i].t > list[i].dur) list.splice(i, 1);
      for (let i = 0; i < this.live; i++) { const p = this.bits[i]; if (p.trail) glow.dot(p.x, p.y - p.z, 200 * (p.life / p.max), p.trail); }
    }

    // Everything here lives in the part of the world that can be seen, and a little beyond.
    cover(ox, oy, W, H) { this.glow.cover(ox, oy, W, H); this.haze.cover(ox, oy, W, H); this.traces.cover(ox, oy, W, H); }

    // ------------------------------------------------ showing them

    paintWaves(glow, rays, ox, oy) {
      const { W, H } = glow;
      for (const w of this.waves) {
        const k = w.t / w.dur;
        if (k < 0 || w.x + w.r < ox || w.x - w.r > ox + W || w.y + w.r < oy || w.y - w.r > oy + H) continue;
        if (w.sun) GT.waves.sun(this.glow, rays, w, k, ox, oy);
        else GT.waves.ring(this.glow, glow, rays, w.x, w.y, Math.max(2, w.r * (w.inward ? 1 - k * 0.94 : w.from + (1 - w.from) * outCubic(k))), 2 + w.w * (w.inward ? 3 : 3.4 * (1 - k * 0.6)), w.heat * (w.inward ? Math.min(1, k * 4) : 1 - k * k * k), w.kind, w.squash, w.rough * (0.4 + k), w.inward, ox, oy, w.seed);
      }
    }

    paintBits(sheet, ox, oy, glow) {
      const { W, H } = sheet, b = this.bits;
      for (let i = 0; i < this.live; i++) {
        const p = b[i];
        if (p.glow !== glow) continue;
        const x = Math.round(p.x - ox), y = Math.round(p.y - p.z - oy);
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const k = 1 - p.life / p.max, colour = p.ramp[Math.min(p.ramp.length - 1, (k * p.ramp.length) | 0)], s = p.size > 1 && k > 0.6 ? p.size - 1 : p.size;
        if (s > 1) sheet.block(x, y, s, colour); else sheet.dot(x, y, colour);
      }
    }

    // Lying ones go under the bodies, flying ones over them.
    drawPieces(ctx, ox, oy, still) {
      const SP = GT.sprites;
      for (const p of this.pieces) {
        if (p.still !== still) continue;
        const x = Math.round(p.x - ox), y = Math.round(p.y - oy);
        if (!still) SP.draw(ctx, 'shadow12', 0, x, y);
        const s = SP.get(p.name), sink = p.wet ? Math.floor((0.9 - p.life) * 14) : p.still ? Math.max(0, Math.floor((1.2 - p.life) * 8)) : 0;
        SP.draw(ctx, p.name, p.a & 7, x, y - Math.round(p.z), false, still ? (s.h - s.ay) + sink : 0);
      }
    }

    light(lights, ox, oy) { for (const l of this.lamps) lights.add(l.x - ox, l.y - oy, l.r * (1 - 0.3 * (l.t / l.dur)), l.colour, l.strength * (1 - l.t / l.dur)); }

    drawNumbers(ctx, ox, oy) {
      for (const n of this.numbers) {
        const s = GT.sprites.get('num.' + n.kind), step = s.w - 2, w = n.text.length * step, pop = n.t < 0.06 ? 2 : 0;
        if (n.t > (n.kind === 'plain' ? 0.38 : 0.58) && ((n.t * 60) | 0) & 1) continue; // blinks out rather than fading
        let x = Math.round(n.x + n.vx * n.t - ox - w / 2);
        const y = Math.round(n.y - 26 * outCubic(n.t * 1.5) - oy - pop);
        for (let i = 0; i < n.text.length; i++, x += step) GT.sprites.draw(ctx, 'num.' + n.kind, n.text.charCodeAt(i) - 48, x, y);
      }
    }
  }

  // Turns a list of points into a crooked path, [x, y, x, y, ...].
  GT.jagged = function (path, rough) {
    const out = [];
    for (let i = 0; i + 1 < path.length; i++) {
      const a = path[i], b = path[i + 1], d = Math.hypot(b.x - a.x, b.y - a.y), n = Math.max(1, Math.round(d / 13)), nx = -(b.y - a.y) / (d || 1), ny = (b.x - a.x) / (d || 1);
      for (let k = 0; k < n; k++) { const t = k / n, o = k ? wild(rough / 2) : 0; out.push(a.x + (b.x - a.x) * t + nx * o, a.y + (b.y - a.y) * t + ny * o); }
    }
    const z = path[path.length - 1];
    out.push(z.x, z.y);
    return out;
  };

  GT.Effects = Effects;
  GT.RAMPS = RAMPS;
  GT.wild = wild;
})(window.GT = window.GT || {});
