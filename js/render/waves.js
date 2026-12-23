// Walls of force and bursts of light: things that travel too fast to be stamped
// into a field. They are worked out afresh for every picture, from how old they are,
// and coloured from the same ramps as everything else.
(function (GT) {
  'use strict';

  const { TAU, outCubic } = GT.util;
  const { grain, BAYER, add } = GT.paint;

  // How far round the circle a point is, from 0 to 1023, without calling atan2 for every pixel.
  const ROUND = new Uint16Array(1025);
  for (let i = 0; i <= 1024; i++) { const p = (i / 1024) * 2 - 1; ROUND[i] = Math.round((Math.atan2(p, 1 - Math.abs(p)) / TAU) * 1024) + 256; } // -90 to 90 degrees
  function round(dx, dy) { const n = Math.abs(dx) + Math.abs(dy); if (n === 0) return 0; const a = ROUND[((dy / n + 1) * 512) | 0] - 256; return (dx >= 0 ? a : 512 - a) & 1023; }

  // A ring at radius r with a trail `tail` long behind it: inside, or outside if it is closing in.
  function ring(field, sheet, rays, x, y, r, tail, heat, kind, squash, rough, inward, ox, oy, seed) {
    const id = kind << 8, light = id >= field.light, to = light ? rays : sheet, { pixels, W, H } = to, { lut } = field;
    const out = inward ? r + tail : r + 2, inner = Math.max(0, inward ? r - 2 : r - tail), it = 1 / tail;
    let l = W, t = H, b = -1, e = -1;
    x = Math.round(x) - ox; y = Math.round(y) - oy;
    for (let py = Math.max(0, Math.ceil(y - out * squash)), end = Math.min(H - 1, Math.floor(y + out * squash)); py <= end; py++) {
      const v = (py - y) / squash, q = out * out - v * v;
      if (q <= 0) continue;
      const far = Math.sqrt(q), p = inner * inner - v * v, hole = p > 0 ? Math.sqrt(p) : 0, row = py * W, by = ((py + oy) & 3) << 2, g = ((py + seed) & 127) << 7;
      for (let side = 0; side < 2; side++) {
        const a = Math.max(0, side ? Math.ceil(x + hole) : Math.ceil(x - far)), z = Math.min(W - 1, side ? Math.floor(x + far) : Math.floor(x - hole) - (hole === 0 ? 1 : 0));
        if (a > z) continue;
        for (let px = a; px <= z; px++) {
          const dx = px - x, u = (inward ? Math.sqrt(dx * dx + v * v) - r : r - Math.sqrt(dx * dx + v * v)) * it;
          let h = u < 0 ? heat * (1 + (u * tail) / 2.2) : heat * (1 - u) * (1 - u);
          h = (h - grain[g | ((px + ox) & 127)] * rough * (0.25 + (u > 0 ? u : 0))) | 0;
          if (h <= 0) continue;
          const o = row + px, was = pixels[o], c = lut[id + h + BAYER[by | ((px + ox) & 3)]];
          if (was === 0) pixels[o] = c; else if (light) pixels[o] = add(was, c); else if (h >= 120) pixels[o] = c; // never punches a hole in something brighter
        }
        if (a < l) l = a; if (z > e) e = z; if (py < t) t = py; if (py > b) b = py;
      }
    }
    if (b >= t) to.touch(l, t, e, b);
  }

  // Shafts of light in every direction, no two of a width.
  function shafts(n) {
    const s = new Float32Array(1024), a0 = Math.random() * 1024;
    for (let i = 0; i < n; i++) {
      const at = a0 + ((i + (Math.random() - 0.5) * 0.7) / n) * 1024, half = (1024 / Math.max(n, 15)) * (0.12 + Math.random() * 0.3), tall = 0.5 + Math.random() * 0.5;
      for (let k = -Math.ceil(half); k <= half; k++) { const j = (Math.round(at + k) + 2048) & 1023; s[j] = Math.max(s[j], tall * Math.sqrt(1 - Math.min(1, Math.abs(k) / half))); }
    }
    return s;
  }

  function sun(field, rays, w, k, ox, oy) {
    const { pixels, W, H } = rays, { lut } = field, id = w.kind << 8, r = w.r * outCubic(Math.min(1, k * 2.2 + 0.18)), heat = w.heat * (1 - k * k) * (1 - k * 0.4), turn = (w.spin * k * 1024) | 0, i2 = 1 / (r * r), core = 20 / (r * r), s = w.shafts, thin = k * 0.72, blaze = 0.95 * Math.pow(1 - k, 2.6), x = Math.round(w.x) - ox, y = Math.round(w.y) - oy, near = k * 0.5, wide = 1 / (1 - thin * 0.6);
    const top = Math.max(0, Math.ceil(y - r * w.squash)), end = Math.min(H - 1, Math.floor(y + r * w.squash));
    let l = W, e = -1;
    for (let py = top; py <= end; py++) {
      const v = (py - y) / w.squash, half = Math.sqrt(Math.max(0, r * r - v * v)), a = Math.max(0, Math.ceil(x - half)), z = Math.min(W - 1, Math.floor(x + half)), row = py * W, by = ((py + oy) & 3) << 2;
      if (a > z) continue;
      if (a < l) l = a; if (z > e) e = z;
      for (let px = a; px <= z; px++) {
        const dx = px - x, d = (dx * dx + v * v), q = d * i2, ray = s[(round(dx, v) + turn) & 1023] - thin - q * q * 0.6; // each comes to a point, some sooner than others
        let h = ray > 0 ? ray * wide * (1 - q) * (1 - q * 0.5) : 0; // each shaft narrows as it fades
        if (near > 0 && q < near * near) h *= q / (near * near); // it leaves the middle first
        const c = 1 - d * core; // and the middle itself
        if (c > 0) h += c * blaze;
        h = (h * heat) | 0;
        if (h < 4) continue;
        const o = row + px, c0 = lut[id + (h > 239 ? 239 : h) + BAYER[by | ((px + ox) & 3)]], was = pixels[o];
        pixels[o] = was === 0 ? c0 : add(was, c0);
      }
    }
    if (end >= top && e >= l) rays.touch(l, top, e, end);
  }

  GT.waves = { ring, sun, shafts, round };
})(window.GT = window.GT || {});
