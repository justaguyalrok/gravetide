import { clamp, hash, noise, mix, OUTLINE } from './pixel.mjs';
import { LOGO } from './logo-mask.mjs';

// The name in three states: dry stone, caught by the beam, and under water.
// The game stacks them so that the tide runs through the middle of the word.
const PAD = 5;
const on = (x, y) => x >= 0 && y >= 0 && x < LOGO.w && y < LOGO.h && ((parseInt(LOGO.rows[y][x >> 2], 16) >> (3 - (x & 3))) & 1) === 1;

const STATES = {
  dry: ['#2b2a33', '#54504f', '#857a6b', '#b8a88a', '#e0d2ac', '#fbf3d6'],
  lit: ['#6e3a1f', '#c98f2e', '#f6cd58', '#fbe08a', '#fff4bf', '#ffffff'],
  wet: ['#081820', '#0f2d36', '#17474e', '#22666a', '#38908a', '#6fc4b0'],
};

export function logo(state) {
  const ramp = STATES[state], w = LOGO.w + PAD * 2, h = LOGO.h + PAD * 2;
  const rgba = new Uint8ClampedArray(w * h * 4);
  const set = (x, y, c) => { if (x < 0 || y < 0 || x >= w || y >= h) return; const v = parseInt(c.slice(1), 16); rgba.set([v >> 16, (v >> 8) & 255, v & 255, 255], (y * w + x) * 4); };
  const depth = (x, y) => { for (let r = 1; r < 5; r++) for (const [dx, dy] of [[r, 0], [-r, 0], [0, r], [0, -r]]) if (!on(x + dx, y + dy)) return r; return 5; };
  for (let y = -PAD; y < LOGO.h + PAD; y++) for (let x = -PAD; x < LOGO.w + PAD; x++) {
    if (on(x, y)) {
      // Chiselled: lit on the upper left bevel, dark on the lower right
      const tl = !on(x - 1, y) || !on(x, y - 1), br = !on(x + 1, y) || !on(x, y + 1);
      const tl2 = !on(x - 2, y) || !on(x, y - 2), br2 = !on(x + 2, y) || !on(x, y + 2);
      const v = y / LOGO.h;
      let t = 0.7 - v * 0.26 + (noise(x * 0.12, y * 0.2, 3) - 0.5) * 0.26 + (noise(x * 0.5, y * 0.5, 8) - 0.5) * 0.12;
      if (tl) t += 0.3; else if (tl2) t += 0.12;
      if (br) t -= 0.34; else if (br2) t -= 0.15;
      if (state === 'dry' && noise(x * 0.2, y * 0.2, 21) > 0.8 && depth(x, y) > 1) t -= 0.24; // pitted by salt
      set(x + PAD, y + PAD, ramp[clamp(Math.floor(t * 6), 0, 5)]);
    } else {
      let near = false, drop = false;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (on(x + dx, y + dy)) near = true;
      for (const [dx, dy] of [[-1, -2], [-2, -2], [-1, -3], [-2, -3], [0, -2]]) if (on(x + dx, y + dy)) drop = true;
      if (near) set(x + PAD, y + PAD, state === 'lit' ? '#3a1d1c' : OUTLINE);
      else if (drop) set(x + PAD, y + PAD, state === 'lit' ? '#241014' : '#050a0f');
    }
  }
  return { w, h, rgba, glow: null };
}
