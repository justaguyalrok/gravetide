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
    lamp: [255, 206, 138], candle: [255, 176, 96], fire: [255, 150, 74], white: [255, 250, 232],
    storm: [150, 214, 255], brine: [98, 226, 188], violet: [168, 128, 255], pearl: [190, 160, 255], rose: [255, 132, 132], red: [255, 80, 64],
  };

  function glow(colour, r) {
    r = Math.max(8, Math.round(r / 6) * 6);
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

  class Lights {
    constructor() {
      this.canvas = document.createElement('canvas');
      this.g = this.canvas.getContext('2d');
    }
    begin(W, H, ambient) {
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
    // For lights with a shape of their own, such as beams.
    shape(colour, strength) {
      const [r, g, b] = COLOURS[colour];
      this.g.globalAlpha = Math.min(1, strength);
      this.g.fillStyle = `rgb(${r},${g},${b})`;
      return this.g;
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
