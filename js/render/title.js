// The scene behind the main menu: dusk over the drowned parish.
//
// The lighthouse beam comes round every dozen seconds. It lights the name as it
// passes, and shows what is standing in the water. They only move in the dark.
(function (GT) {
  'use strict';

  const { TAU, clamp, lerp, smooth, hash, turn } = GT.util;
  const S = GT.shapes, SP = GT.sprites;

  const MARGIN = 14; // spare columns either side, for the waves to pull in
  const TURN = TAU / 12.5; // how fast the beam goes round
  const MOON = 96; // how far left of the tower the moon is painted in the sky
  const LOGO = { w: 302, h: 70 };
  const FIGURES = 8;

  class Title {
    constructor(stage) {
      this.stage = stage;
      this.back = document.createElement('canvas');
      this.dusk = document.createElement('canvas');
      this.clock = 0;
      this.beam = -0.6;
      this.bare = false; // without its lettering, when there is something else to read
    }

    resize() {
      const { W, H } = this.stage, T = GT.spriteTable.title, tall = W < H * 1.05;
      this.tall = tall;
      this.hz = Math.round(tall ? Math.min(H * 0.55, H - 170) : Math.max(H * 0.633, Math.min(205, H - 88)));
      this.tx = Math.round(W * (tall ? 0.7 : 0.745));
      this.mx = this.tx - (tall ? 0 : MOON); // behind the lantern when the window stands upright, clear of the menu
      this.ox = this.tx - T.towerX;
      this.px = Math.round(W * (tall ? 0.2 : 0.315)) - T.eyesX; // the belfry stands clear of the menu
      this.shoreY = H - (tall ? 100 : H < 330 ? 66 : 86);
      this.logo = { x: W < LOGO.w + 70 ? (W - LOGO.w) >> 1 : 36, y: tall ? Math.max(20, Math.round(this.hz * 0.13)) : Math.round(H * 0.1) };
      const kx = Math.round(W * (tall ? 0.36 : 0.555));
      this.keeper = { x: kx, y: this.shoreY + T.ridge[clamp(Math.round((kx - this.ox) / 10), 0, T.ridge.length - 1)] + 1 };
      this.back.width = W + MARGIN * 2; this.back.height = this.hz;

      // The sea darkens towards the shore, in dithered steps.
      const h = Math.max(1, H - this.hz), g = this.dusk.getContext('2d');
      this.dusk.width = W; this.dusk.height = h;
      const im = g.createImageData(W, h), d = im.data, B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
      for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < W; x++, o += 4) {
        const v = 0.36 + 0.5 * Math.min(1, y / (this.shoreY + 30 - this.hz)), k = Math.floor(v * 7 + B[(y & 3) * 4 + (x & 3)] / 16) / 7;
        d[o] = 8; d[o + 1] = 21; d[o + 2] = 31; d[o + 3] = 255 * k;
      }
      g.putImageData(im, 0, 0);
    }

    // The sky, the far parish and the lighthouse, drawn apart so the sea can mirror them.
    paintBack() {
      const g = this.back.getContext('2d'), { hz, ox, px, tx } = this, I = SP.img, T = GT.spriteTable.title, w = this.back.width, drift = Math.floor(this.clock * 3);
      g.imageSmoothingEnabled = false;
      g.fillStyle = '#070f17';
      g.fillRect(0, 0, w, hz);
      if (hz > T.skyH) { g.fillStyle = '#3f6a6e'; for (let i = 0; i < 60; i++) g.fillRect(Math.floor(hash(i, 1, 9) * w), Math.floor(hash(i, 2, 9) * (hz - T.skyH)), 1, 1); }
      g.drawImage(I.sky, ox + MARGIN + this.mx - tx + MOON, hz - T.skyH);
      const cw = I.clouds.width;
      for (let x = ((-120 - drift) % cw) - cw; x < w; x += cw) if (x + cw > 0) g.drawImage(I.clouds, x, hz - 215);
      g.drawImage(I.parish, px + MARGIN, hz - I.parish.height);
      // One of the towers out there has eyes. It does not keep them open for long.
      const watch = Math.floor(this.clock / 6.5), w1 = this.clock - watch * 6.5;
      if (hash(watch, 4, 4) > 0.35 && w1 > 2 && w1 < 4.6 && !(w1 > 3.2 && w1 < 3.32)) { g.fillStyle = '#ff5d48'; g.fillRect(px + MARGIN + T.eyesX - 3, hz - 5, 2, 1); g.fillRect(px + MARGIN + T.eyesX + 2, hz - 5, 2, 1); }
      g.drawImage(I.land, tx - T.landX + MARGIN, hz - T.landBase);
    }

    draw(dt) {
      const { ctx, W, H } = this.stage, { hz, tx, ox } = this, T = GT.spriteTable.title;
      this.clock += dt;
      this.beam += dt * TURN;
      const time = this.clock, a = this.beam, ca = Math.cos(a), sa = Math.sin(a), lampY = hz - T.landBase + T.lampY;

      this.paintBack();
      ctx.drawImage(this.back, -MARGIN, 0);

      // ------------------------------------------------ the sea
      const bottom = Math.min(H, this.shoreY + 62);
      for (let y = hz; y < bottom; y++) {
        const d = y - hz, amp = 0.7 + d * 0.05, src = Math.max(0, hz - 1 - Math.floor(d * 1.3));
        const off = Math.round(Math.sin(d * 0.62 - time * 1.7) * amp + Math.sin(d * 0.21 + time * 0.9) * amp * 0.7);
        ctx.drawImage(this.back, 0, src, W + MARGIN * 2, 1, clamp(off, -MARGIN, MARGIN) - MARGIN, y, W + MARGIN * 2, 1);
      }
      ctx.drawImage(this.dusk, 0, hz);
      ctx.fillStyle = '#33535a'; ctx.fillRect(0, hz, W, 1);
      this.glitter(ctx, W, hz, bottom, time, tx);

      // The beam laid on the water
      const spot = (g) => [tx + Math.cos(g) * 900, hz + 5 + Math.sin(g) * 340];
      const facing = Math.max(0, sa);
      if (sa > -0.05) {
        ctx.globalCompositeOperation = 'lighter';
        for (const [half, al] of [[0.17, 0.07], [0.1, 0.09], [0.045, 0.1]]) {
          const p = spot(a - half), q = spot(a + half);
          ctx.globalAlpha = al * smooth((sa + 0.05) / 0.3); ctx.fillStyle = '#f7da9e';
          S.poly(ctx, [tx - 4, hz + 3, p[0], p[1], q[0], q[1], tx + 4, hz + 3], hz + 1, this.shoreY + 66);
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      this.figures(ctx, W, time, a);

      // ------------------------------------------------ the near shore
      ctx.drawImage(SP.img.shore, ox, this.shoreY);
      const k = this.keeper, seen = this.lit(Math.atan2((k.y - 40 - hz) / 340, (k.x - tx) / 900), a, 0.3);
      SP.draw(ctx, 'shadow18', 0, k.x, k.y);
      ctx.globalCompositeOperation = 'lighter';
      const flick = ((time * 9) | 0) % 3;
      for (const [r, al] of [[34 + flick, 0.07], [22, 0.09], [11, 0.12]]) { ctx.globalAlpha = al; ctx.fillStyle = '#f79c49'; S.disc(ctx, k.x - 9, k.y - 27, r, r); }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      SP.draw(ctx, 'hero.idle', time * 5, k.x, k.y, true);
      if (seen > 0) { ctx.globalAlpha = seen * 0.3; SP.tint(ctx, 'white', 'hero.idle', time * 5, k.x, k.y, true); ctx.globalAlpha = 1; }

      // ------------------------------------------------ the beam in the air
      const far = ca * 780, drop = (0.045 - sa * 0.03) * 780 * Math.abs(ca), flare = 2 + (7 + 30 * (0.5 + 0.5 * sa)) * 1.7;
      ctx.globalCompositeOperation = 'screen';
      if (Math.abs(far) > 6) {
        const fade = ctx.createLinearGradient(tx, 0, tx + far, 0);
        for (let i = 0; i <= 4; i++) fade.addColorStop(i / 4, `rgba(255, 226, 160, ${Math.pow(1 - i / 4, 0.85)})`);
        ctx.fillStyle = fade;
        for (const [w, al] of [[1, 0.17], [0.55, 0.15], [0.22, 0.2]]) {
          ctx.globalAlpha = al * (0.45 + 0.55 * smooth(facing * 1.4 + 0.2));
          S.poly(ctx, [tx, lampY - 2 * w, tx + far, lampY + drop - flare * w, tx + far, lampY + drop + flare * w, tx, lampY + 2 * w], 0, hz);
        }
      }
      ctx.fillStyle = '#ffe2a0';
      // Looking straight into it
      const stare = smooth((sa - 0.86) / 0.14);
      for (const [r, al] of [[26 + 60 * stare, 0.1], [15 + 30 * stare, 0.16], [8 + 12 * stare, 0.3]]) { ctx.globalAlpha = al * (0.55 + 0.45 * stare); S.disc(ctx, tx, lampY, r, r); }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';

      if (!this.bare) this.name(ctx, a, time);
    }

    // How strongly the beam falls on something that lies in direction `at` from the lighthouse.
    lit(at, beam, spread) {
      return smooth(1 - Math.abs(turn(at, beam)) / spread);
    }

    glitter(ctx, W, hz, bottom, time, tx) {
      const { mx } = this;
      for (let i = 0; i < 74; i++) {
        const v = hash(i, 5, 3), moon = i < 34, d = Math.pow(v, 1.4) * (bottom - hz - 8), s = 0.8 + hash(i, 6, 3) * 1.6;
        if (Math.sin(time * s + i * 2.4) < 0.25) continue;
        const spread = 10 + d * 0.32, x = moon ? mx + (hash(i, 7, 3) - 0.5) * 2 * spread : hash(i, 7, 3) * W, w = 3 + Math.floor(hash(i, 8, 3) * (3 + d * 0.09));
        ctx.fillStyle = moon ? (hash(i, 9, 3) > 0.45 ? '#cfd0b2' : '#5d8484') : d < 26 ? '#a75558' : '#2a5058';
        ctx.fillRect(Math.round(x - w / 2), hz + 3 + Math.round(d), w, 1);
      }
    }

    // The drowned: each time the beam has gone by, they stand a little nearer.
    figures(ctx, W, time, beam) {
      const { hz, tx } = this, deep = this.shoreY + 8 - hz;
      for (let i = 0; i < FIGURES; i++) {
        const round = Math.floor((beam + 1.2) / TAU) + i * 3 + 40, stage = round % 5, walk = Math.floor(round / 5);
        const from = (0.02 + ((i + hash(i, walk, 21) * 0.8) / FIGURES)) * (this.keeper.x - 30), x = Math.round(lerp(from, lerp(from, this.keeper.x - 34, 0.32), stage / 4));
        const y = Math.round(hz + 7 + deep * [0.1, 0.24, 0.42, 0.62, 0.84][stage] + hash(i, walk, 22) * 9);
        const sink = [30, 26, 20, 14, 9][stage], name = 'drowned' + (i % 3), at = Math.atan2((y - hz - 5) / 340, (x - tx) / 900), lit = this.lit(at, beam, 0.24), flip = false;
        if (lit > 0.02) {
          ctx.globalAlpha = Math.ceil(lit * 5) / 5;
          SP.draw(ctx, 'ripple18', time * 5 + i, x, y + 1);
          SP.draw(ctx, name, i * 3, x, y, flip, sink);
        }
        ctx.globalAlpha = Math.max(lit, 0.75);
        SP.glow(ctx, name, i * 3, x, y, flip, sink);
        ctx.globalAlpha = 1;
      }
    }

    name(ctx, beam, time) {
      const { x, y } = this.logo, { w, h } = LOGO, table = GT.spriteTable.main, img = SP.img.main;
      const dry = table['logo.dry'].f[0], wet = table['logo.wet'].f[0], lit = table['logo.lit'].f[0];
      const tide = Math.round(h * (0.68 + 0.07 * Math.sin(time * 0.5)));
      ctx.drawImage(img, dry[0], dry[1], w, tide, x, y, w, tide);
      for (let r = tide; r < h; r++) ctx.drawImage(img, wet[0], wet[1] + r, w, 1, x + Math.round(Math.sin(r * 0.8 - time * 2.4) * Math.min(2, 0.4 + (r - tide) * 0.14)), y + r, w, 1);
      // Letter by letter, as the light reaches them
      const step = 3, middle = this.tx;
      for (let c = 0; c < w; c += step) {
        const k = Math.ceil(this.lit(Math.atan2(128, x + c - middle), beam, 0.3) * 5) / 5;
        if (k <= 0) continue;
        ctx.globalAlpha = k;
        ctx.drawImage(img, lit[0] + c, lit[1], Math.min(step, w - c), tide, x + c, y, Math.min(step, w - c), tide);
      }
      ctx.globalAlpha = 1;
    }
  }

  GT.Title = Title;

  // Closes the picture to a circle of lamplight, or opens it again.
  GT.iris = function (ctx, x, y, r, W, H) {
    ctx.fillStyle = '#050b10';
    if (r <= 0) { ctx.fillRect(0, 0, W, H); return; }
    for (let j = 0; j < H; j += 2) {
      const d = j + 1 - y, half = Math.abs(d) < r ? Math.sqrt(r * r - d * d) : 0;
      if (!half) { ctx.fillRect(0, j, W, 2); continue; }
      const a = Math.max(0, Math.round((x - half) / 2) * 2), b = Math.min(W, Math.round((x + half) / 2) * 2);
      if (a > 0) ctx.fillRect(0, j, a, 2);
      if (b < W) ctx.fillRect(b, j, W - b, 2);
    }
  };
})(window.GT = window.GT || {});
