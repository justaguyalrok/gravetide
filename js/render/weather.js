// Every tide has its own weather, and it comes and goes over some seconds. Which it is depends
// on the place (scenes.js), and in the later rounds of an endless night on whoever leads the tide:
//
//   mist     lying on the ground
//   wind     blows sand or snow about, and roughens the water
//   rain, storm, snow
//   gleam    how readily water shines by itself where it is touched
//   patch    moonlight between the clouds, sliding over the ground
//   aurora   the same, but green and violet
(function (GT) {
  'use strict';

  const { hash, clamp } = GT.util;
  const { pack, grain, BAYER, add } = GT.paint;

  const FINE = { mist: 0, wind: 0.1, rain: 0, storm: 0, gleam: 0, patch: 0, snow: 0, aurora: 0 };

  // Soft shapes that tile, built up from the grain at three sizes. make: turns a value from 0 to 1, and the dither, into a colour.
  // long: how far they are drawn out sideways. lean: how far they lean over.
  function clouds(w, h, long, make, lean = 0) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d'), im = g.createImageData(w, h), out = new Uint32Array(im.data.buffer), ease = (t) => t * t * (3 - 2 * t);
    const at = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j), p = (a, b) => grain[((b & 127) << 7) | (a & 127)]; return (p(i, j) * (1 - u) + p(i + 1, j) * u) * (1 - v) + (p(i, j + 1) * (1 - u) + p(i + 1, j + 1) * u) * v; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = (y / h) * 128 * long, u = (x / w) * 128 + v * lean;
      const n = (at(u, v) * 0.7 + at(u * 2 + 40, v * 2 + 70) * 0.3) / 255;
      out[y * w + x] = make(n, BAYER[((y & 3) << 2) | (x & 3)] / 16);
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  let moon = null, curtains = null;
  const fogs = {}, halos = {}; // by their colour, and by their size
  function haloed(r) {
    const c = document.createElement('canvas'), COLOUR = ['#1a1408', '#2c220e', '#443516', '#64501f', '#8f7433'].map((h) => pack(h));
    c.width = c.height = r * 2;
    const g = c.getContext('2d'), im = g.createImageData(r * 2, r * 2), out = new Uint32Array(im.data.buffer);
    for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) { const q = Math.max(0, 1 - Math.hypot(x + 0.5 - r, y + 0.5 - r) / r), k = Math.floor(q * q * 5 + BAYER[((y & 3) << 2) | (x & 3)] / 16 - 0.96); if (k >= 0) out[y * r * 2 + x] = COLOUR[Math.min(4, k)]; }
    g.putImageData(im, 0, 0);
    return c;
  }
  // Fine steps for the mist, since it lies over everything; coarse ones, dithered, for the light on the ground.
  function fog(colour) {
    const FOG = Array.from({ length: 17 }, (_, i) => (i ? pack(colour, i * 0.026) : 0));
    return clouds(1024, 512, 1, (n, b) => FOG[clamp(Math.round((n - 0.54) * 38 + b * 0.5), 0, 16)]);
  }
  function moonlit() {
    const LIT = ['#000000', '#0a1018', '#121b29', '#1b2a3d'].map((h) => pack(h));
    return clouds(512, 512, 1, (n, b) => LIT[clamp(Math.floor((n - 0.5) * 14 + b), 0, 3)]);
  }

  // The light of an aurora on the ground: two sheets of it, which slide over each other.
  function hang() {
    const sheet = (colours, from) => { const c = colours.map((h) => pack(h)); return clouds(512, 512, 0.5, (n, b) => c[clamp(Math.floor((n - from) * 21 + b), 0, c.length - 1)], 1); };
    curtains = [sheet(['#000000', '#031310', '#06241d', '#0b3a2d', '#12543f', '#1a6c50'], 0.47), sheet(['#000000', '#080612', '#110c22', '#1a1234', '#251a47'], 0.53)];
  }

  // Added to the picture. Far from the lamp, nearer, and in its light: the length of a streak, then its end
  const RAIN = [['#0f1b22', '#1d333e'], ['#1c2f38', '#3b5a66'], ['#38474a', '#7f9490']].map((p) => p.map((h) => pack(h))), BLOWN = { sand: ['#15130d', '#26231a', '#47412f'].map((h) => pack(h)), snow: ['#1b272d', '#33454d', '#66767a'].map((h) => pack(h)), grime: ['#17120c', '#2b2218', '#4f3f2a'].map((h) => pack(h)) }, FLAKE = [['#2f444f', '#4b6470'], ['#54707b', '#85a0a6'], ['#a5ada0', '#efe9d4']].map((p) => p.map((h) => pack(h))), SQUALL = [pack('#7350b0', 0.6), pack('#c9b2f4', 0.86)];

  class Weather {
    constructor() { this.clear(); }
    clear(scene) {
      if (scene) this.scene = scene;
      Object.assign(this, this.scene ? this.scene.tides[0] : FINE);
      this.flash = 0; this.from = [0, 0]; this.next = 7; this.drift = 0; this.t = 0; this.rumble = -1;
      this.sparse = 1; // how much of the rain to show
      this.leapt = 0; // an aurora may leap up all at once, and die down again
    }

    // Light from a bolt: how bright, and from where.
    leap(k) { this.leapt = Math.max(this.leapt, k); }
    strike(x, y, power) { if (power > this.flash) { this.flash = power; this.from = [x, y]; } }

    step(dt, run, v) {
      const fine = run.state === 'dawn' || run.state === 'won' || run.calm > 0, { tides, brings } = this.scene, to = fine ? FINE : tides[run.lead ? brings[run.lead] : run.tide.index], f = 1 - Math.exp(-dt * (fine ? 1.6 : 0.24)), { thrift } = v.fx;
      for (const k in FINE) this[k] += (((k === 'mist' || k === 'patch') && thrift || k === 'aurora' && thrift > 1 ? 0 : to[k]) - this[k]) * f;
      this.sparse = thrift ? 0.6 / thrift : 1;
      this.t += dt;
      this.drift += dt * (5 + this.wind * 30);
      this.flash = Math.max(0, this.flash - dt * (this.flash > 0.5 ? 3.4 : 2));
      this.leapt = thrift > 1 ? 0 : Math.max(0, this.leapt - dt * 0.32);
      if (this.storm > 0.3 && (this.next -= dt) <= 0) {
        const { W, H } = v.stage;
        this.next = 5 + Math.random() * 9;
        this.strike(v.ox + (Math.random() < 0.5 ? -120 : W + 120), v.oy + Math.random() * H * 0.5 - 60, 0.95);
        this.again = 0.13;
        this.rumble = 0.35 + Math.random() * 0.9;
      }
      if (this.again > 0 && (this.again -= dt) <= 0) this.strike(this.from[0], this.from[1], 0.7);
      if (this.rumble > 0 && (this.rumble -= dt) <= 0 && GT.sound) GT.sound.play('thunder', { rate: 0.8 + Math.random() * 0.35, gain: 0.7 + Math.random() * 0.3, pan: this.from[0] < v.ox + v.stage.W / 2 ? -0.5 : 0.5, wet: 0.5 });
      v.fx.glow.wind = v.fx.haze.wind = this.wind > 0.55 ? 1 : 0;
    }

    tick(v) {
      const { W, H } = v.stage, { traces, haze } = v.fx, wet = (x, y) => v.fx.wet(x, y);
      for (let i = this.rain * (W * H) / 52000; i > 0; i--) {
        if (i < 1 && Math.random() > i) break;
        const x = v.ox + Math.random() * W, y = v.oy + Math.random() * H;
        if (wet(x, y)) traces.dip(x, y, 1.4, 105); else { haze.dot(x - 1, y - 1, 130, GT.Z.spray); haze.dot(x + 1, y - 1, 130, GT.Z.spray); haze.dot(x, y, 110, GT.Z.spray); if (Math.random() < 0.2) traces.spot(x | 0, y | 0, 1, 5); }
      }
      // The wind roughens the water, and in the last tide something under it stirs.
      if (Math.random() < this.wind * 0.5 + this.gleam * 0.16) { const x = v.ox + Math.random() * W, y = v.oy + Math.random() * H; if (wet(x, y)) traces.dip(x, y, 3 + Math.random() * 4, 70 + this.gleam * 90); }
      if (this.wind > 0.4 && Math.random() < this.wind * 0.5) { const x = v.ox + Math.random() * W, y = v.oy + Math.random() * H; if (!wet(x, y)) haze.stroke(x, y, x + 8 + Math.random() * 14, y + 1, 1, 1.6, 40, 78, GT.Z.dust); }
    }

    // What the dark is multiplied by, once the lightning has been added to it.
    sky(rgb, bright) { const k = this.flash * (bright ? 1 : 0.22); return k > 0 ? [rgb[0] + 150 * k, rgb[1] + 168 * k, rgb[2] + 190 * k] : rgb; }

    // Moonlight between the clouds, or the light of an aurora, sliding over the ground. Added to the lights.
    moonlight(g, W, H, ox, oy) {
      const lay = (image, x, y, k) => {
        g.globalAlpha = Math.min(1, k);
        const x0 = -((((ox + x) % 512) + 512) % 512) | 0, y0 = -((((oy + y) % 512) + 512) % 512) | 0;
        for (let v = y0; v < H; v += 512) for (let u = x0; u < W; u += 512) g.drawImage(image, u, v);
        g.globalAlpha = 1;
      };
      if (this.patch >= 0.05) { if (!moon) moon = moonlit(); lay(moon, this.drift * 0.8, this.drift * 0.24, this.patch); }
      const aurora = this.aurora + this.leapt * 1.1;
      if (aurora < 0.04) return;
      if (!curtains) hang();
      const { t } = this, high = aurora > 1 ? 0.75 + 0.45 * Math.sin(t * 0.9) * Math.sin(t * 0.37 + 1) : 0.8 + 0.2 * Math.sin(t * 0.3); // it breathes, and in a storm it leaps
      lay(curtains[0], t * 9, t * -2, aurora * high);
      lay(curtains[1], t * -6 + 200, t * 3, aurora * (1.7 - high));
      if (aurora > 1.1) lay(curtains[0], t * -14 + 90, t * 5 + 260, (aurora - 1) * high * 1.3);
    }

    // Laid over the bodies but under the dark, so that it takes the light of the lamps.
    mistOver(ctx, W, H, ox, oy) {
      if (this.mist < 0.04) return;
      const colour = this.scene.fog || '#9fbcc0', image = fogs[colour] || (fogs[colour] = fog(colour));
      ctx.globalAlpha = Math.min(1, this.mist);
      const x0 = -((((ox + this.drift) % 1024) + 1024) % 1024) | 0, y0 = -((((oy + this.t * 0.7) % 512) + 512) % 512) | 0;
      for (let y = y0; y < H; y += 512) for (let x = x0; x < W; x += 1024) ctx.drawImage(image, x, y);
      ctx.globalAlpha = 1;
    }

    // Rain, snow, and whatever the wind blows about: light caught by things too quick or too small to have a shape. It is strongest about the lamp at (lx, ly).
    fall(sheet, ox, oy, lx, ly, lamp) {
      const { W, H, pixels } = sheet, t = this.t, any = this.rain > 0.02 || this.wind > 0.3 || this.snow > 0.02, dust = BLOWN[this.scene.grit];
      if (!any) return;
      sheet.touch(0, 0, W - 1, H - 1);
      const near = (x, y) => { const d = ((x - lx) * (x - lx) + (y - ly) * (y - ly)) / lamp; return d < 4200 ? 2 : d < 17000 ? 1 : 0; };
      const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) { const o = y * W + x; pixels[o] = pixels[o] === 0 ? c : add(pixels[o], c); } };
      const many = Math.round(this.sparse * this.rain * (W * H) / (this.storm > 0.4 ? 1000 : 1500)), slant = 0.1 + this.wind * 0.36;
      for (let i = 0; i < many; i++) {
        const a = hash(i, 1, 5), life = t * (2 + a * 0.8) + hash(i, 2, 5), turn = Math.floor(life), z = (1 - life + turn) * 210;
        const wx = hash(i, turn, 6) * (W + 90), wy = hash(i, turn, 7) * (H + 60), x = ((((wx - ox) % (W + 90)) + W + 90) % (W + 90)) - 30 - z * slant, y = ((((wy - oy) % (H + 60)) + H + 60) % (H + 60)) - 20 - z;
        const c = RAIN[near(x, y)], n = 9 + ((a * 7) | 0);
        for (let j = 0; j < n; j++) put(Math.round(x + slant * j), Math.round(y) + j, c[j > n - 5 ? 1 : 0]);
      }
      const blown = Math.round(Math.max(0, this.wind - 0.25) * W / 8);
      for (let i = 0; i < blown; i++) {
        const v = 170 + hash(i, 3, 5) * 220, x = Math.round(((((hash(i, 4, 5) * 900 + t * v - ox) % (W + 60)) + W + 60) % (W + 60)) - 30), y = Math.round(((((hash(i, 5, 5) * 700 - oy) % H) + H) % H) + Math.sin(t * 2 + i) * 4), n = 5 + ((hash(i, 6, 5) * 20) | 0), k = near(x, y);
        for (let j = 0; j < n; j++) put(x + j, y + (j > n / 2 ? 1 : 0), dust[j > n * 0.7 ? Math.min(2, k + 1) : k]);
      }
      // Flakes wander down, large ones nearest; a wind lays them almost level and draws them out
      const flakes = Math.round(this.sparse * this.snow * (W * H) / 620), blow = this.wind * 1.9, w = W + 60, h = H + 40;
      for (let i = 0; i < flakes; i++) {
        const a = hash(i, 11, 5), near2 = a > 0.72 ? 1 : 0, down = 26 + a * 34 + this.wind * 46, x = Math.round(((((hash(i, 12, 5) * 1900 + t * down * blow + Math.sin(t * (0.7 + a) + i) * 7 - ox) % w) + w) % w) - 30), y = Math.round(((((hash(i, 13, 5) * 1300 + t * down - oy) % h) + h) % h) - 20);
        const c = FLAKE[near(x, y)][near2], n = 1 + near2 + Math.round(this.wind * 3 * (0.5 + a));
        for (let j = 0; j < n; j++) put(x + j, y + (j * 0.5 | 0), c);
        if (near2) for (let j = 0; j < 2; j++) put(x + j, y + 1, c);
      }
    }

    // A lamp's own glow, hanging in the mist.
    halo(ctx, x, y, lamp, r = 74) {
      const k = Math.max(this.mist, this.rain * 0.7, this.snow * 0.6) * lamp;
      if (k < 0.05) return;
      const image = halos[r] || (halos[r] = haloed(r));
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(1, k);
      ctx.drawImage(image, Math.round(x) - r, Math.round(y) - r);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  // A shower of its own over a small patch, for the black squall.
  GT.downpour = function (sheet, cx, cy, rx, ry, high, n, t) {
    const { W, H, pixels } = sheet;
    for (let i = 0; i < n; i++) {
      const life = t * 3 + hash(i, 1, 8), turn = Math.floor(life), q = life - turn, a = hash(i, turn, 9) * 6.283, r = Math.sqrt(hash(i, turn, 10)), x = Math.round(cx + Math.cos(a) * r * rx), y = Math.round(cy + Math.sin(a) * r * ry - (1 - q) * high);
      for (let j = 0; j < 7; j++) { const py = y - j, px = x - (j >> 2); if (px >= 0 && py >= 0 && px < W && py < H) { pixels[py * W + px] = SQUALL[j < 3 ? 1 : 0]; sheet.touch(px, py, px, py); } }
    }
  };

  GT.Weather = Weather;
})(window.GT = window.GT || {});
