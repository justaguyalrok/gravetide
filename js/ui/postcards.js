// The views on the screen that asks where to keep the lamp: a small painting of each place
// (tools/art/postcards.mjs) in which something always moves, and the keeper in whichever is in hand.
(function (GT) {
  'use strict';

  const { clamp, hash } = GT.util, { BAYER, pack } = GT.paint;
  const { h } = GT.dom;
  const T = GT.spriteTable.postcards, W = T.w, H = T.h;

  const dot = (g, x, y, w) => g.fillRect(Math.round(x), Math.round(y), w || 1, 1);
  const soft = (x, s) => { const i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return hash(i, s) * (1 - k) + hash(i + 1, s) * k; };

  // An aurora: two curtains that sway, each a row of upright streaks, brightest along the hem.
  const GREEN = ['#1c1f52', '#2c2f74', '#22506e', '#1d7a72', '#2fae86', '#63e0a4', '#c6ffdc'].map((c) => pack(c));
  const sky = document.createElement('canvas'), LOW = 60;
  sky.width = W; sky.height = LOW;
  const ink = sky.getContext('2d'), field = ink.createImageData(W, LOW), cells = new Uint32Array(field.data.buffer);
  function aurora(t, k) {
    cells.fill(0);
    for (const [s, y0, tall, bright] of [[1, 27, 20, 0.62], [2, 39, 30, 1]]) for (let x = 0; x < W; x++) {
      const hem = Math.round(y0 + Math.sin(x * 0.034 + t * 0.17 + s * 2) * 8 + Math.sin(x * 0.083 - t * 0.29 + s) * 3), up = tall * (0.45 + soft(x * 0.13 + t * 0.7, s) * 0.75);
      const strong = bright * (0.72 + 0.4 * k) * clamp(soft(x * 0.038 - t * 0.13, s + 5) * 1.5 + 0.02, 0, 1) * (0.7 + soft(x * 0.5 + t * 1.6, s + 9) * 0.45);
      for (let y = Math.max(0, Math.round(hem - up)); y <= hem && y < LOW; y++) {
        const v = 1 - (hem - y) / up, q = Math.pow(v, 1.5) * strong, b = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
        if (q > b * 0.62) cells[y * W + x] = GREEN[clamp(Math.floor(q * 6.4 + (b - 0.5) * 1.2), 0, 6)];
      }
      for (let y = Math.max(0, hem + 1); y < hem + 9 && y < LOW; y++) if (strong * (1 - (y - hem) / 9) * 0.8 > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16) cells[y * W + x] = GREEN[y - hem < 3 ? 3 : 2]; // and a little light beneath it
    }
    ink.putImageData(field, 0, 0);
  }

  // Lamplight, as dots that thin out with the distance.
  const glows = new Map();
  function glow(g, x, y, r, k) {
    if (!glows.has(r)) {
      const c = document.createElement('canvas'), n = r * 2, i = (c.width = c.height = n, c.getContext('2d')), d = i.createImageData(n, n), to = new Uint32Array(d.data.buffer);
      for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) { const far = Math.hypot(u + 0.5 - r, v + 0.5 - r) / r; if (far < 1) to[v * n + u] = pack('#f79c49', Math.floor(Math.pow(1 - far, 1.5) * 7 + BAYER[(v & 3) * 4 + (u & 3)] / 16) * 0.075); }
      i.putImageData(d, 0, 0); glows.set(r, c);
    }
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = k; g.drawImage(glows.get(r), Math.round(x - r), Math.round(y - r)); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
  }

  // behind: between the far side of the painting and the near; before: over all of it. t: seconds, k: how much it is in hand,
  // c: what the painter has noted down, held: for how many seconds it has been in hand
  const LIVE = {
    parish: {
      behind(g, t, k, c) {
        const [mx, line] = c.moon;
        for (let i = 0; i < 34; i++) { // moonlight on the water
          const beat = Math.floor(t * 1.7 + hash(i, 1) * 9), y = line + 2 + hash(i, beat, 2) * 24, spread = 3 + (y - line) * 0.62;
          if (hash(i, beat, 3) < 0.36 - k * 0.16) continue;
          g.fillStyle = hash(i, beat, 4) > 0.6 ? '#f2f0d0' : '#a9c9a9';
          dot(g, mx + (hash(i, beat, 5) - 0.5) * 2 * spread, y, 1 + Math.floor(hash(i, beat, 6) * 4));
        }
      },
      before(g, t, k, c) { // whatever is up there has a light, and it is not steady
        if (hash(Math.floor(t * 3), 7) > 0.8) { g.fillStyle = '#0a1016'; g.fillRect(c.bell[0], c.bell[1], 6, 7); } else glow(g, c.bell[0] + 3, c.bell[1] + 3, 9, 0.7);
      },
    },
    hulks: {
      behind(g, t, k) { aurora(t, k); g.drawImage(sky, 0, 0); },
      before(g, t, k, c) {
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.13; // it shines on the ice as well
        g.save(); g.scale(1, -1); g.drawImage(sky, 0, 0, W, LOW, 0, -H - 4, W, H - 64); g.restore();
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        const [x, y] = c.lantern;
        glow(g, x, y, 15 + (Math.floor(t * 8) % 3), 1);
        g.fillStyle = '#ffe58a'; g.fillRect(x - 1, y - 1, 2, 2);
        for (let i = 0; i < 38; i++) { // snow, of which there is always some
          const near = hash(i, 11), sp = 5 + near * 11;
          g.fillStyle = near > 0.6 ? '#ffffff' : near > 0.3 ? '#a9c8d4' : '#56788c';
          dot(g, (((hash(i, 12) * W - t * sp * 0.8 + Math.sin(t * 0.8 + i) * 3) % W) + W) % W, (hash(i, 13) * H + t * sp) % H);
        }
      },
    },
  };

  const BULBS = ['#fff4bf', '#f0a0a8', '#9fe0cc', '#fff4bf', '#c9b0f0'];
  LIVE.mile = {
    behind(g, t, k, c) { // the fog goes by, and is in no hurry
      for (let i = 0; i < 24; i++) {
        const y = 12 + hash(i, 21) * 46, w = 8 + hash(i, 22) * 26, x = ((hash(i, 23) * (W + 60) + t * (1.2 + hash(i, 24) * 2.6)) % (W + 60)) - 40, near = 1 - Math.min(1, Math.hypot(x + w / 2 - c.him[0], y - c.him[1]) / 70);
        g.globalAlpha = 0.12 + near * 0.2; g.fillStyle = near > 0.4 ? '#bd8c4a' : '#51312d';
        dot(g, x, y, Math.round(w)); if (i & 1) dot(g, x + w * 0.2, y + 1, Math.round(w * 0.5));
      }
      g.globalAlpha = 1;
    },
    before(g, t, k, c, held) {
      const [hx, hy] = c.him, on = (i) => held > 0.3 + i * 0.2, beat = Math.floor(t * 9);
      glow(g, hx, hy, 24 + (beat % 3), 0.62); glow(g, hx, hy + 1, 9, 0.5 + 0.4 * hash(beat, 31));
      // Somebody is still up, on the second floor, and walks about
      const [x0, y0, x1, y1] = c.open, by = x0 - 3 + ((t * 1.7) % 46);
      g.fillStyle = '#d99a3e'; g.fillRect(x0, y0, x1 - x0 + 1, y1 - y0 + 1); g.fillStyle = '#ffe08a'; g.fillRect(x0 + 1, y0 + 1, x1 - x0 - 1, 3);
      if (by < x1) { g.fillStyle = '#3a1f1c'; g.fillRect(Math.max(x0, Math.round(by)), y0 + 4, Math.min(3, x1 + 1 - Math.round(by)), y1 - y0 - 3); }
      // One lamp after another, for as long as it is this place that is looked at
      c.lamps.forEach(([x, y, w, foot], i) => {
        if (!on(i)) return;
        glow(g, x, y, 5 + w * 8 + (hash(beat, i) > 0.7 ? 1 : 0), 1);
        g.fillStyle = '#f7b64e'; g.fillRect(x - w, y - w, w * 2 + 1, w * 2 + 1); g.fillStyle = '#fffbe0'; g.fillRect(x - (w >> 1), y - w + (beat & 1), (w >> 1) * 2 + 1, w * 2);
        for (let j = 0; j < 3 + w * 3; j++) { const far = hash(j, i, 33), low = foot + 1 + far * (4 + w * 7); g.fillStyle = far < 0.5 ? '#ffd98a' : '#a86a34'; if (hash(j, Math.floor(t * 3 + far * 5), 34) > 0.3) dot(g, x + (hash(j, i, 35) - 0.5) * 3 * w - w * 0.5, low, 1 + Math.floor(hash(j, i, 36) * w * 1.6)); } // and again in the wet
      });
      for (const [i, [x, y, from]] of c.string.entries()) if (on(from + 1)) { g.fillStyle = BULBS[i % 5]; g.globalAlpha = hash(i, Math.floor(t * 2 + i * 0.37), 37) > 0.12 ? 1 : 0.4; dot(g, x, y + 1); }
      g.globalAlpha = 1;
      if (on(0)) for (let i = 0; i < 4; i++) { const [x, y] = c.lamps[0], a = t * (1.6 + i * 0.5) + i * 2, r = 6 + i * 2 + Math.sin(t * 2.1 + i) * 2; g.fillStyle = Math.sin(t * 17 + i) > 0 ? '#f0e0bf' : '#9c8a88'; dot(g, x + Math.cos(a) * r, y + Math.sin(a * 1.3) * r * 0.6); } // moths
    },
  };

  class View {
    constructor(id, open, empty) {
      this.id = id; this.open = open; this.empty = empty;
      this.canvas = h('canvas', { 'aria-hidden': 'true' });
      this.el = h('div.view', this.canvas);
      this.g = this.canvas.getContext('2d');
      this.t = 40 + Math.random() * 60;
      this.k = 0; // how much it is the one in hand, and
      this.held = 0; // for how many seconds it has been
    }
    // still: for those who would rather that nothing moved
    step(dt, here, still) {
      if (!still) this.t += dt;
      this.k = still ? +here : clamp(this.k + (here ? dt * 5 : -dt * 4), 0, 1);
      this.held = here ? (still ? 99 : this.held + dt) : 0;
      // Only as many of its pixels as there is room for, so that each stays exactly one pixel of the interface.
      const u = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 1, w = Math.min(W, Math.ceil(this.el.clientWidth / u)), tall = Math.min(H, Math.ceil(this.el.clientHeight / u));
      if (!w || !tall) return;
      const { canvas, g } = this;
      if (canvas.width !== w || canvas.height !== tall) { canvas.width = w; canvas.height = tall; canvas.style.width = `calc(${w} * var(--u))`; canvas.style.height = `calc(${tall} * var(--u))`; }
      this.draw(g, w, tall);
    }
    draw(g, w, tall) {
      const c = T.views[this.id], live = LIVE[this.id], { t, k } = this, img = GT.sprites.img.postcards;
      const left = clamp(c.mid - (w >> 1), 0, W - w), top = Math.floor((H - tall) * (c.sky || 0.62)); // sky: how much of what has to go goes at the top
      g.setTransform(1, 0, 0, 1, -left, -top);
      g.drawImage(img, 0, c.top, W, H, 0, 0, W, H);
      live.behind(g, t, k, c);
      g.drawImage(img, W, c.top, W, H, 0, 0, W, H);
      live.before(g, t, k, c, this.held);
      if (k < 1) { g.globalAlpha = (1 - k) * (this.open ? 0.42 : 0.74); g.fillStyle = '#050b10'; g.fillRect(0, 0, W, H); g.globalAlpha = 1; }
      if (k > 0 && !this.empty) this.keeper(g, Math.min(c.x - left, w - 15), c.y - top, Math.ceil(k * 4) / 4);
    }
    // She comes with her light, a step at a time.
    keeper(g, x, y, k) {
      const SP = GT.sprites;
      g.setTransform(1, 0, 0, 1, 0, 0);
      glow(g, x - 9, y - 27, 38 + (Math.floor(this.t * 9) % 3), k);
      g.globalAlpha = k;
      SP.draw(g, 'shadow18', 0, x, y);
      SP.draw(g, 'hero.idle', this.t * 5, x, y, true);
      g.globalAlpha = 1;
    }
  }

  GT.postcards = { view: (id, open, empty) => new View(id, open, empty) }; // empty: without the keeper
})(window.GT = window.GT || {});
