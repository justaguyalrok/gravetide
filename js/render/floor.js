// Things painted straight onto the ground, before anyone stands on it: the long
// shadows thrown by the lamp, lights lying on the water, and whirlpools.
//
// The ground is already a list of pixels at that point, so this costs very little
// and every edge falls on the same grid as the rest of the picture.
(function (GT) {
  'use strict';

  const SIZE = 1024, MASK = SIZE - 1;
  const { pack, grain, polar, BAYER } = GT.paint;
  const dusk = (p) => p - ((p >>> 2) & 0x3f3f3f) - ((p >>> 3) & 0x1f1f1f); // five eighths as bright

  const raise = (p) => { const f = (v) => Math.min(255, v + (v >> 2) + 14); return (0xff000000 | (f((p >> 16) & 255) << 16) | (f((p >> 8) & 255) << 8) | f(p & 255)) >>> 0; };

  // Colours of a whirlpool, from the gullet out to the foam.
  const POOLS = {
    deep: ['#07060f', '#120c22', '#20143c', '#33205c', '#4a3079', '#7350b0', '#c9b2f4'],
    maw: ['#050409', '#0d0814', '#1a0d22', '#2c1232', '#47183a', '#8c2f4a', '#f2a0a0'],
    sink: ['#060a14', '#0c1628', '#122440', '#1d3a5e', '#33205c', '#7350b0', '#dcc8ff'],
  };
  for (const k of Object.keys(POOLS)) POOLS[k] = Uint32Array.from(POOLS[k], (h) => pack(h));

  const MENACE = ['#5a2030', '#a33a40', '#f08068'].map((h) => pack(h));
  const RIFT = ['#02060a', '#e2f2ef', '#4f7e89'].map((h) => pack(h)); // the dark of it, and its two lips
  const SEAL = ['#c27f25', '#efb63f', '#ffe58a', '#fffbe0'].map((h) => pack(h));
  const WAVE = Float32Array.from({ length: 256 }, (_, i) => Math.sin((i / 256) * Math.PI * 2));
  // How broad such a body is, from its flukes at 0 to its snout at 128.
  const WHALE = Float32Array.from({ length: 129 }, (_, i) => {
    const t = i / 128, q = (t - 0.13) / 0.51;
    return t < 0.13 ? 0.16 + 0.72 * (1 - t / 0.13) : t < 0.64 ? 0.16 + 0.84 * q * q * (3 - 2 * q) : Math.sqrt(1 - Math.pow((t - 0.64) / 0.36, 2.4));
  });
  // Leans a colour towards gold, by k in 256.
  const wash = (p, k) => { const r = p & 255, g = (p >> 8) & 255, b = (p >> 16) & 255; return (0xff000000 | ((b + (((70 - b) * k) >> 8)) << 16) | ((g + (((184 - g) * k) >> 8)) << 8) | (r + (((244 - r) * k) >> 8))) >>> 0; };

  // What lies about anybody's feet, as a list of x, y and what becomes of the pixel there:
  // 0 deep shade, 1 its rim, 2 foam, 3 water in shadow. w: how wide the body stands; turn: -1 on land, else 0 to 3 in the sea.
  const feet = new Map();
  function footing(w, turn) {
    const key = w * 8 + turn, known = feet.get(key);
    if (known) return known;
    const list = [];
    if (turn < 0) {
      const h = Math.max(3, Math.round(w * 0.36));
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const d = Math.hypot((x + 0.5 - w / 2) / (w / 2), (y + 0.5 - h / 2) / (h / 2)); if (d <= 1) list.push(x - Math.round(w / 2), y - Math.round(h / 2), d > 0.76 ? 1 : 0); }
    } else {
      const W = w + 4, h = Math.max(5, Math.round(W * 0.4)), thick = 2.1 / W + 0.012;
      for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) {
        const u = (x + 0.5 - W / 2) / (W / 2), v = (y + 0.5 - h / 2) / (h / 2), d = Math.hypot(u, v), g = Math.atan2(v, u), edge = 0.86 + Math.sin(g * 3 + turn * Math.PI / 2) * 0.06;
        if (Math.abs(d - edge) < thick && GT.util.hash(Math.floor((g + 3.2) * 5 + turn), 3, W) > 0.22) list.push(x - Math.round(W / 2), y - Math.round(h / 2), 2);
        else if (d < edge && v < 0.2) list.push(x - Math.round(W / 2), y - Math.round(h / 2), 3);
      }
    }
    const made = Int16Array.from(list);
    feet.set(key, made);
    return made;
  }
  const FOAM = pack('#bee8d6');

  class Floor {
    constructor() { this.id = 0; }
    fit(W, H) { this.W = W; this.H = H; this.seen = new Uint8Array(W * H); }
    // mirror(i): how well a light shows in a spot of the map, from 0 to 1. ripple: what breaks it up. See easel.js.
    begin(pixels, ox, oy, mirror, ripple, time) {
      this.pixels = pixels; this.ox = ox; this.oy = oy; this.mirror = mirror; this.ripple = ripple; this.time = time;
      if (++this.id > 255) { this.id = 1; this.seen.fill(0); }
    }

    // A shadow from the feet at (x, y), away from the light. dx, dy: which way, one unit long.
    // dark runs from 0 to 1. Where shadows cross they do not add up.
    cast(x, y, half, dx, dy, len, dark) {
      const { pixels, W, H, seen, id, ox, oy } = this, ax = Math.abs(dx), ay = Math.abs(dy), flat = ax > ay, n = Math.round(len * (flat ? ax : ay));
      if (n < 2 || dark <= 0) return;
      const sx = flat ? Math.sign(dx) : dx / ay, sy = flat ? dy / ax : Math.sign(dy), base = half * (0.42 + 0.58 * ay);
      for (let k = 0; k <= n; k++) {
        const t = k / n, cx = x + sx * k, cy = y + sy * k, w = base * (1 + t * 0.4) * (t > 0.86 ? 1 - (t - 0.86) * 4 : 1), many = dark * (1.15 - t * t * 1.1) * 16;
        if (flat) {
          const px = Math.round(cx);
          if (px < 0 || px >= W) continue;
          for (let py = Math.max(0, Math.round(cy - w)), e = Math.min(H - 1, Math.round(cy + w)); py <= e; py++) {
            const o = py * W + px;
            if (seen[o] !== id && BAYER[(((py + oy) & 3) << 2) | ((px + ox) & 3)] < many) { seen[o] = id; pixels[o] = dusk(pixels[o]); }
          }
        } else {
          const py = Math.round(cy);
          if (py < 0 || py >= H) continue;
          for (let px = Math.max(0, Math.round(cx - w)), e = Math.min(W - 1, Math.round(cx + w)), o = py * W + px; px <= e; px++, o++) {
            if (seen[o] !== id && BAYER[(((py + oy) & 3) << 2) | ((px + ox) & 3)] < many) { seen[o] = id; pixels[o] = dusk(pixels[o]); }
          }
        }
      }
    }

    // The shade under somebody standing at (x, y), or the ring of foam if they are wading. time: moves the foam.
    foot(x, y, w, wading, time) {
      const { pixels, W, H } = this, list = footing(w, wading ? (time | 0) & 3 : -1);
      for (let i = 0; i < list.length; i += 3) {
        const px = x + list[i], py = y + list[i + 1];
        if (px < 0 || py < 0 || px >= W || py >= H) continue;
        const o = py * W + px, p = pixels[o], k = list[i + 2];
        pixels[o] = k === 0 ? (((p >>> 1) & 0x7f7f7f) | 0xff000000) + 0x070402 : k === 1 ? p - ((p >>> 2) & 0x3f3f3f) + 0x040201 : k === 2 ? FOAM : dusk(p) + 0x0b0803;
      }
    }

    // A light lying on the water below (x, y), broken into level streaks by the swell.
    reflect(x, y, half, len, near, far) {
      const { pixels, W, H, ox, oy, mirror, ripple, time } = this, slide1 = (time * 9) | 0, slide2 = (time * 2) | 0;
      x = Math.round(x); y = Math.round(y);
      for (let j = 1; j < len; j++) {
        const py = y + j, wy = py + oy, t = j / len, wide = half * (1 - t * 0.45);
        if (py < 0 || py >= H) continue;
        for (let px = Math.max(0, Math.ceil(x - wide)), e = Math.min(W - 1, Math.floor(x + wide)); px <= e; px++) {
          const wx = px + ox;
          const m = mirror(((wy & MASK) << 10) | (wx & MASK));
          if (m === 0) continue;
          const r = ripple[(((wy * 2 + slide2) & 255) << 8) | ((wx + slide1) & 255)];
          if (r > 92 + t * 100 + (Math.abs(px - x) / wide) * 74 + (1 - m) * 90) pixels[py * W + px] = t < 0.42 ? near : far;
        }
      }
    }

    // A patch of shade, dithered at the rim.
    shade(x, y, rx, ry, dark) {
      const { pixels, W, H, ox, oy } = this;
      x = Math.round(x); y = Math.round(y);
      for (let py = Math.max(0, Math.ceil(y - ry)), b = Math.min(H - 1, Math.floor(y + ry)); py <= b; py++) {
        const v = (py - y) / ry, half = rx * Math.sqrt(1 - v * v), by = ((py + oy) & 3) << 2;
        for (let px = Math.max(0, Math.ceil(x - half)), e = Math.min(W - 1, Math.floor(x + half)); px <= e; px++) {
          const u = (px - x) / rx, q = (1 - u * u - v * v) * 2.6 * dark * 16;
          if (BAYER[by | ((px + ox) & 3)] < q) { const o = py * W + px; pixels[o] = dusk(pixels[o]); }
        }
      }
    }

    // Ground that is about to give way. It reddens from the middle outwards, k being how far that has got, from 0 to 1.
    menace(x, y, r, k) {
      const { pixels, W, H, ox, oy, time } = this, ry = r * 0.86, reach = r * k;
      x = Math.round(x); y = Math.round(y);
      for (let py = Math.max(0, Math.ceil(y - ry)), b = Math.min(H - 1, Math.floor(y + ry)); py <= b; py++) {
        const v = (py - y) / 0.86, half = Math.sqrt(Math.max(0, r * r - v * v)), wy = py + oy;
        for (let px = Math.max(0, Math.ceil(x - half)), e = Math.min(W - 1, Math.floor(x + half)); px <= e; px++) {
          const d = Math.sqrt((px - x) * (px - x) + v * v), wx = px + ox, n = grain[((wy & 127) << 7) | (wx & 127)] / 255, u = reach - d - n * 5;
          if (u < 0) continue;
          const by = BAYER[((wy & 3) << 2) | (wx & 3)], beat = Math.sin(d * 0.34 - time * 13) * 3; // it throbs outwards
          pixels[py * W + px] = MENACE[u < 2.4 || by + beat < 4 ? 2 : by + n * 5 < 11 ? 1 : 0];
        }
      }
    }

    // Something large and dark, seen through the ice it is swimming under. a: which way it is heading; it is `len` long and `wide` to each side.
    // shown: 0 not at all to 1 as clear as it gets. tusk: how far that sticks out in front.
    beneath(x, y, a, len, wide, shown, tusk = 0) {
      const { pixels, W, H, ox, oy } = this, c = Math.cos(a), s = Math.sin(a), far = Math.ceil(len / 2 + tusk) + 2, thick = Math.max(2.4, wide * 0.3), back = -len / 2, front = len / 2 + tusk;
      x = Math.round(x); y = Math.round(y);
      if (x + far < 0 || y + far < 0 || x - far >= W || y - far >= H) return;
      for (let py = Math.max(0, y - far), b = Math.min(H - 1, y + far); py <= b; py++) {
        // Only where this row crosses the strip that the body fills
        const dy = (py - y) / 0.86, row = ((py + oy) & 3) << 2;
        let from = -far, to = far;
        if (Math.abs(c) > 1e-3) { const p = (back - dy * s) / c, q = (front - dy * s) / c; from = Math.max(from, Math.min(p, q)); to = Math.min(to, Math.max(p, q)); }
        if (Math.abs(s) > 1e-3) { const p = (dy * c - wide) / s, q = (dy * c + wide) / s; from = Math.max(from, Math.min(p, q)); to = Math.min(to, Math.max(p, q)); }
        for (let px = Math.max(0, x + Math.ceil(from)), e = Math.min(W - 1, x + Math.floor(to)); px <= e; px++) {
          const dx = px - x, u = dx * c + dy * s, v = Math.abs(dy * c - dx * s), t = u / len + 0.5; // t: 0 at the flukes, 1 at the snout
          if (t < 0 || u >= front) continue;
          const half = t <= 1 ? wide * WHALE[(t * 128) | 0] : 1.2 * (1 - (u - len / 2) / tusk) + 0.3;
          if (v >= half) continue;
          const q = shown * 25 * Math.min(1, (half - v) / thick), dither = BAYER[row | ((px + ox) & 3)];
          if (dither >= q) continue;
          const o = py * W + px, p = dusk(pixels[o]);
          pixels[o] = dither < q - 11 ? dusk(p) : p; // darkest where it is thickest
        }
      }
    }

    // A crack running through the ice along a list of x, y in the world, from one part of its length to another.
    rift(path, from, to) {
      const { pixels, W, H, ox, oy } = this, last = path.length / 2 - 1, dot = (x, y, c) => { if (x >= 0 && y >= 0 && x < W && y < H) pixels[y * W + x] = c; };
      for (let i = Math.floor(from * last), e = to * last; i < e; i++) {
        const xa = path[i * 2] - ox, ya = path[i * 2 + 1] - oy, xb = path[i * 2 + 2] - ox, yb = path[i * 2 + 3] - oy, part = Math.min(1, e - i), n = Math.ceil(Math.max(Math.abs(xb - xa), Math.abs(yb - ya)));
        if (xa < -12 || ya < -12 || xa > W + 12 || ya > H + 12) continue;
        for (let k = 0; k <= n * part; k++) {
          const x = Math.round(xa + ((xb - xa) * k) / n), y = Math.round(ya + ((yb - ya) * k) / n);
          dot(x, y - 1, RIFT[1]); dot(x, y, RIFT[0]); dot(x + 1, y, RIFT[0]); dot(x + 1, y + 1, RIFT[2]);
        }
      }
    }

    // The ground humped up over something moving beneath it: every pixel is taken from a little lower down, and the near side lit.
    mound(x, y, rx, ry, high) {
      const { pixels, W, H, ox, oy } = this;
      x = Math.round(x); y = Math.round(y);
      for (let py = Math.max(0, y - ry - high); py <= Math.min(H - 1, y + ry); py++) for (let px = Math.max(0, x - rx), e = Math.min(W - 1, x + rx); px <= e; px++) {
        const u = (px - x) / rx, base = 1 - u * u;
        if (base <= 0) continue;
        // Which point of the dome is seen here: walk down from the top
        const v = (py - y) / ry, up = high * Math.sqrt(Math.max(0, base - Math.min(1, v * v) * base)), sy = py + Math.round(up), w = (sy - y) / ry;
        if (u * u + w * w > 1 || sy < 0 || sy >= H) continue;
        const c = pixels[sy * W + px], side = u * 0.8 + w * 0.5 + (BAYER[(((py + oy) & 3) << 2) | ((px + ox) & 3)] - 8) * 0.03;
        pixels[py * W + px] = side > 0.42 ? dusk(dusk(c)) : side > 0.12 ? dusk(c) : side < -0.5 ? raise(c) : c;
      }
    }

    // The moonwell: rings of light drawn on the ground, turning against each other, brightest where the grain runs through.
    seal(x, y, r, spin, time) {
      const { pixels, W, H, ox, oy } = this, ry = r * 0.86, step = 128 / r, t1 = (spin * 65536) | 0, drift = (time * 26) | 0;
      x = Math.round(x); y = Math.round(y);
      for (let j = -Math.floor(ry); j <= ry; j++) {
        const py = y + j;
        if (py < 0 || py >= H) continue;
        const pv = (((j / 0.86) * step + 127.5) | 0) << 8, wy = py + oy, by = (wy & 3) << 2;
        for (let i = -Math.floor(r); i <= r; i++) {
          const px = x + i;
          if (px < 0 || px >= W) continue;
          const at = pv | ((i * step + 127.5) | 0), far = polar.far[at];
          if (far >= 32500) continue;
          const q = far / 32768, d = q * r, a = polar.angle[at], wx = px + ox;
          let k = 0;
          if (d > r - 2.6) k = 5; // the rim
          else if (d > r - 5.4) k = 1;
          else if (d > r - 11) k = ((a + t1) & 2730) > 1900 ? 4 : 1; // marks around it, as on a tide clock
          else if (d > r - 13) k = 3;
          else {
            const wave = 0.56 + 0.075 * WAVE[((a * 6 - t1 * 5) & 65535) >> 8], gap = Math.abs(q - wave) * r, ray = (a * 12 + t1 * 24) & 65535;
            if (gap < 1.3) k = 5; else if (gap < 3) k = 2;
            else if (q < wave && ray < 9000 && q > 0.24) k = 2;
            else if (Math.abs(q - 0.24) * r < 1) k = 3;
            const n = grain[((wy + drift) & 127) << 7 | ((wx + (drift >> 1)) & 127)];
            if (k < 2) k = n > 206 ? 2 : n > 120 ? 1 : 0;
          }
          k += BAYER[by | (wx & 3)] > 10 ? 1 : 0;
          const o = py * W + px;
          pixels[o] = k > 4 ? SEAL[k > 5 ? 3 : 2] : k > 2 ? SEAL[k - 3] : wash(pixels[o], k === 2 ? 120 : k === 1 ? 72 : 34);
        }
      }
    }

    // A whirlpool r pixels wide. spin: how far it has turned, in turns; open: 0 shut to 1 wide.
    whirl(x, y, r, name, spin, open) {
      const { pixels, W, H, ox, oy } = this, colours = POOLS[name], R = r * open, ry = R * 0.84;
      if (R < 3) return;
      x = Math.round(x); y = Math.round(y);
      const step = 127.5 / R, turn = (spin * 65536) | 0;
      for (let j = -Math.floor(ry); j <= ry; j++) {
        const py = y + j;
        if (py < 0 || py >= H) continue;
        const pv = (((j / 0.84) * step + 128) | 0) << 8, wy = py + oy, by = (wy & 3) << 2, g = (wy & 127) << 7;
        for (let i = -Math.floor(R); i <= R; i++) {
          const px = x + i;
          if (px < 0 || px >= W) continue;
          const at = pv | ((i * step + 128) | 0), far = polar.far[at];
          if (far >= 32000) continue;
          const wx = px + ox, n = grain[g | ((wx + (far >> 6)) & 127)];
          // Three arms wound in towards the middle, frayed by the grain
          const arm = (polar.angle[at] * 3 - far * 3 - turn * 3 + n * 70) & 65535, lift = arm < 32768 ? arm : 65535 - arm; // 0..32767
          let k = (lift * 5) >> 15;
          k += BAYER[by | (wx & 3)] > 9 ? 1 : 0;
          if (far < 7600) k -= 4; else if (far < 13500) k -= 2; else if (far > 28600 - n * 12) k += lift > 21000 ? 2 : -1; else if (far > 24000) k += 1;
          pixels[py * W + px] = colours[k < 0 ? 0 : k > 6 ? 6 : k];
        }
      }
    }
  }

  GT.Floor = Floor;
})(window.GT = window.GT || {});
