// The canvas everything is drawn on, one canvas pixel to one game pixel.
//
// The browser enlarges it by a whole number of screen pixels, so every game
// pixel is the same size on any display. How much of the shore fits on screen
// follows from that: about 640 by 360, a little more or less.
//
// The interface has a pixel size of its own (--u in the stylesheet). It is
// usually the same, but on a phone it is larger so that the words stay readable.
// How many of those fit decides the layout: side by side or stacked (.tall), close
// together (.tight), as flat as can be (.low), or with room for large lettering (.ample).
(function (GT) {
  'use strict';

  // Whether the screens fit into a window this many interface pixels wide and high.
  const roomy = (w, h) => (w >= 400 && h >= 252) || (w >= 288 && h >= 345);

  const stage = {
    canvas: null, ctx: null, W: 0, H: 0,
    unit: 1, // size of one game pixel in CSS pixels
    init(canvas) {
      stage.canvas = canvas;
      stage.ctx = canvas.getContext('2d', { alpha: false });
      stage.fit();
    },
    // Returns true if the size changed.
    fit() {
      const dpr = window.devicePixelRatio || 1;
      const w = Math.max(1, Math.round(window.innerWidth * dpr)), h = Math.max(1, Math.round(window.innerHeight * dpr));
      const most = Math.max(1, Math.floor(Math.min(w / 320, h / 236)));
      const scale = Math.min(most, Math.max(1, Math.round(Math.sqrt((w * h) / (640 * 360)))));
      const W = Math.ceil(w / scale), H = Math.ceil(h / scale), unit = scale / dpr;
      if (W === stage.W && H === stage.H && unit === stage.unit) return false;
      let words = Math.max(scale, Math.ceil(1.3 * dpr));
      while (words > 1 && !roomy(w / words, h / words)) words--;
      const root = document.documentElement, tall = w / words < 400 || h >= w;
      root.style.setProperty('--u', words / dpr + 'px');
      root.classList.toggle('tall', tall);
      root.classList.toggle('tight', tall && h / words < 400);
      root.classList.toggle('low', !tall && h / words < 285);
      root.classList.toggle('ample', w / words >= 345 && h / words >= 330);
      Object.assign(stage, { W, H, unit });
      stage.canvas.width = W; stage.canvas.height = H;
      stage.canvas.style.width = W * unit + 'px';
      stage.canvas.style.height = H * unit + 'px';
      stage.ctx.imageSmoothingEnabled = false;
      return true;
    },
  };

  GT.stage = stage;
})(window.GT = window.GT || {});
