// Darkness, and the things that push it back.
//
// A second small canvas is filled with the colour of the night, lights are added
// to it, and the result is multiplied over the scene. Lights fall off in dithered
// steps rather than smoothly, to sit with the rest of the drawing.
(function (GT) {
  'use strict';

  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const cache = new Map();

  const COLOURS = {
    lamp: [255, 206, 138], hearth: [255, 184, 104], candle: [255, 176, 96], fire: [255, 150, 74], white: [255, 250, 232],
    gas: [255, 188, 112], mantle: [255, 236, 190],
    storm: [150, 214, 255], brine: [98, 226, 188], violet: [168, 128, 255], pearl: [190, 160, 255], rose: [255, 132, 132], red: [255, 80, 64],
  };

  function glow(colour, r) {
    const step = r < 60 ? 6 : r < 130 ? 12 : 24;
    r = Math.max(8, Math.round(r / step) * step);
    const key = colour + r;
    let c = cache.get(key);
    if (c) return c;
    c = document.createElement('canvas');
    c.width = c.height = r * 2;
    const g = c.getContext('2d'), im = g.createImageData(r * 2, r * 2), d = im.data, [R, G, B] = COLOURS[colour], STEPS = 7;
    for (let y = 0, o = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++, o += 4) {
      const q = 1 - Math.hypot(x + 0.5 - r, y + 0.5 - r) / r;
      if (q <= 0) continue;
      const v = Math.min(1, Math.pow(q, 1.25) * 1.15) * STEPS, k = Math.min(STEPS, Math.floor(v + (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 * 0.55 + 0.2)) / STEPS;
      d[o] = R * k; d[o + 1] = G * k; d[o + 2] = B * k; d[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    if (cache.size > 140) cache.clear();
    cache.set(key, c);
    return c;
  }

  // The light of a street lamp on the ground, the same all over but for a little more of it in the middle, with an edge
  // that one can see: `squash` times as high as it is wide.
  const pools = new Map();
  function pool(colour, r, squash) {
    r = Math.max(8, Math.round(r / 4) * 4);
    const key = colour + r;
    let c = pools.get(key);
    if (c) return c;
    c = document.createElement('canvas');
    const w = r + 1, h = Math.ceil(r * squash) + 1, STEPS = 9;
    c.width = w * 2; c.height = h * 2;
    const g = c.getContext('2d'), im = g.createImageData(w * 2, h * 2), d = im.data, [R, G, B] = COLOURS[colour];
    for (let y = 0, o = 0; y < h * 2; y++) for (let x = 0; x < w * 2; x++, o += 4) {
      const q = 1 - Math.hypot(x + 0.5 - w, (y + 0.5 - h) / squash) / r;
      if (q <= 0) continue;
      const rim = q * r < 2 ? 0.16 : 0, k = Math.min(1, Math.floor((0.36 + rim + 0.64 * Math.pow(q, 0.8)) * STEPS + (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16) / STEPS);
      d[o] = R * k; d[o + 1] = G * k; d[o + 2] = B * k; d[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    if (pools.size > 60) pools.clear();
    pools.set(key, c);
    return c;
  }

  class Lights {
    constructor() {
      this.canvas = document.createElement('canvas');
      this.g = this.canvas.getContext('2d');
      this.taken = new Uint8Array(8192); this.id = 0; // where there is a light of many already: the small ones, then the broad
    }
    begin(W, H, ambient) {
      if (++this.id > 255) { this.id = 1; this.taken.fill(0); }
      if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
      const g = this.g;
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 1;
      g.fillStyle = `rgb(${ambient[0] | 0},${ambient[1] | 0},${ambient[2] | 0})`;
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter';
    }
    add(x, y, r, colour, strength) {
      if (r < 4 || strength <= 0) return;
      const c = glow(colour, r), h = c.width >> 1;
      x = Math.round(x) - h; y = Math.round(y) - h;
      if (x > this.canvas.width || y > this.canvas.height || x + c.width < 0 || y + c.height < 0) return;
      this.g.globalAlpha = Math.min(1, strength);
      this.g.drawImage(c, x, y);
    }
    // One of many. Where they stand close together, one of them is enough.
    small(x, y, r, colour, strength, broad) {
      const at = (broad ? 4096 : 0) | ((((y / (broad ? 46 : 22)) | 0) & 63) << 6) | (((x / (broad ? 62 : 44)) | 0) & 63);
      if (this.taken[at] === this.id) return;
      this.taken[at] = this.id;
      this.add(x, y, r, colour, strength);
    }
    pool(x, y, r, squash, colour, strength) {
      if (r < 6 || strength <= 0) return;
      const c = pool(colour, r, squash), px = Math.round(x) - (c.width >> 1), py = Math.round(y) - (c.height >> 1);
      if (px > this.canvas.width || py > this.canvas.height || px + c.width < 0 || py + c.height < 0) return;
      this.g.globalAlpha = Math.min(1, strength);
      this.g.drawImage(c, px, py);
    }
    // One with a shape of its own, given as [x0, y0, x1, y1, ...], such as a beam.
    fill(p, colour, strength) {
      const { g } = this, [r, h, b] = COLOURS[colour];
      g.globalAlpha = Math.min(1, strength);
      g.fillStyle = `rgb(${r},${h},${b})`;
      g.beginPath();
      for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
      g.fill();
    }
    lay(ctx) {
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(this.canvas, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
    }
  }

  // Dark corners, dithered.
  function vignette(W, H, colour, reach) {
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d'), im = g.createImageData(W, H), d = im.data;
    for (let y = 0, o = 0; y < H; y++) for (let x = 0; x < W; x++, o += 4) {
      const u = Math.abs(x + 0.5 - W / 2) / (W / 2), v = Math.abs(y + 0.5 - H / 2) / (H / 2);
      const q = (Math.pow(Math.pow(u, 3.2) + Math.pow(v, 3.2), 1 / 3.2) - (1 - reach)) / reach;
      if (q <= 0) continue;
      const k = Math.floor(q * 4 + BAYER[(y & 3) * 4 + (x & 3)] / 16) / 4;
      d[o] = colour[0]; d[o + 1] = colour[1]; d[o + 2] = colour[2]; d[o + 3] = Math.min(1, k) * 255;
    }
    g.putImageData(im, 0, 0);
    return c;
  }

  GT.Lights = Lights;
  GT.vignette = vignette;
})(window.GT = window.GT || {});
