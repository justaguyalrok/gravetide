// Pixel sculpting.
//
// Sprites are described as a handful of shapes that carry a surface normal and
// a depth. One light shades all of them, tones are snapped to a short colour
// ramp, stray pixels are tidied up and a dark outline is added. The result is
// that every creature in the game looks drawn by the same hand, and an
// animation is just the same drawing with a few numbers moving.
import zlib from 'node:zlib';
import fs from 'node:fs';

const unit = (v) => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
export const LIGHT = unit([-0.5, -0.72, 0.52]);
export const OUTLINE = '#070d13';

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const TAU = Math.PI * 2;

export function rgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}
export function mix(a, b, t) {
  const p = rgb(a), q = rgb(b);
  return '#' + p.map((c, i) => Math.round(lerp(c, q[i], t)).toString(16).padStart(2, '0')).join('');
}

// Small deterministic noise, so regenerating the art never changes it.
export function hash(x, y, s = 0) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 2147483647);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
export function noise(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const f = (t) => t * t * (3 - 2 * t);
  const u = f(x - xi), v = f(y - yi);
  return lerp(
    lerp(hash(xi, yi, s), hash(xi + 1, yi, s), u),
    lerp(hash(xi, yi + 1, s), hash(xi + 1, yi + 1, s), u), v);
}
export const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

export class Art {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    const n = w * h;
    this.z = new Float32Array(n).fill(-1e6);
    this.tone = new Float32Array(n);
    this.ramp = new Array(n).fill(null);
    this.flat = new Array(n).fill(null);
    this.glow = new Array(n).fill(null);
    this.part = new Int32Array(n).fill(-1);
    this.nextPart = 0;
    this.locked = false;
    this.ox = 0;
    this.oy = 0;
  }

  // Shapes drawn inside a group never get a seam between them.
  group(fn) {
    this.nextPart++;
    this.locked = true;
    fn(this);
    this.locked = false;
    return this;
  }
  begin() {
    if (!this.locked) this.nextPart++;
    return this.nextPart;
  }

  put(x, y, z, tone, ramp, part) {
    x += this.ox; y += this.oy;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    if (z < this.z[i]) return;
    this.z[i] = z;
    this.tone[i] = tone;
    this.ramp[i] = ramp;
    this.part[i] = part;
    this.flat[i] = null;
    this.glow[i] = null;
  }

  light(nx, ny, nz) {
    const l = Math.hypot(nx, ny, nz) || 1;
    const d = (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / l;
    return 0.42 + 0.56 * d;
  }

  // Ellipsoid. opt: z depth, rz bulge, tone bias, rot angle, tex(x, y) extra tone.
  ball(cx, cy, rx, ry, ramp, opt = {}) {
    const { z = 0, rz = Math.min(rx, ry), tone = 0, rot = 0, tex, cut } = opt;
    const part = this.begin();
    const R = Math.max(rx, ry) + 1;
    const c = Math.cos(rot), s = Math.sin(rot);
    for (let y = Math.floor(cy - R); y <= cy + R; y++) {
      for (let x = Math.floor(cx - R); x <= cx + R; x++) {
        const px = x + 0.5 - cx, py = y + 0.5 - cy;
        const u = (px * c + py * s) / rx, v = (-px * s + py * c) / ry;
        const d = u * u + v * v;
        if (d > 1 || (cut && cut(px, py))) continue;
        const k = Math.sqrt(1 - d);
        const nx0 = u / rx, ny0 = v / ry, nz = k / rz;
        const nx = nx0 * c - ny0 * s, ny = nx0 * s + ny0 * c;
        this.put(x, y, z + k * rz, this.light(nx, ny, nz) + tone + (tex ? tex(x, y) : 0), ramp, part);
      }
    }
    return this;
  }

  // Tapered capsule: arms, legs, tentacles, staves.
  limb(x0, y0, r0, x1, y1, r1, ramp, opt = {}) {
    const { z = 0, z1 = z, tone = 0, tex } = opt;
    const part = this.begin();
    const R = Math.max(r0, r1) + 1;
    const dx = x1 - x0, dy = y1 - y0, L2 = dx * dx + dy * dy || 1e-6;
    for (let y = Math.floor(Math.min(y0, y1) - R); y <= Math.max(y0, y1) + R; y++) {
      for (let x = Math.floor(Math.min(x0, x1) - R); x <= Math.max(x0, x1) + R; x++) {
        const px = x + 0.5, py = y + 0.5;
        const t = clamp(((px - x0) * dx + (py - y0) * dy) / L2, 0, 1);
        const r = lerp(r0, r1, t);
        const ex = px - (x0 + dx * t), ey = py - (y0 + dy * t);
        const d = (ex * ex + ey * ey) / (r * r);
        if (d > 1) continue;
        const k = Math.sqrt(1 - d);
        this.put(x, y, lerp(z, z1, t) + k * r, this.light(ex / r, ey / r, k) + tone + (tex ? tex(x, y, t) : 0), ramp, part);
      }
    }
    return this;
  }

  // A chain of limbs along points [x, y, r].
  chain(points, ramp, opt = {}) {
    const was = this.locked;
    if (!was) { this.nextPart++; this.locked = true; }
    for (let i = 1; i < points.length; i++) {
      const [x0, y0, r0] = points[i - 1], [x1, y1, r1] = points[i];
      this.limb(x0, y0, r0, x1, y1, r1, ramp, opt);
    }
    this.locked = was;
    return this;
  }

  // Filled polygon. shade: number, or function (x, y, u, v) -> tone with u, v in the bounding box.
  poly(pts, ramp, opt = {}) {
    const { z = 0, shade = 0.5, bulge = 0 } = opt;
    const part = this.begin();
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    for (let y = Math.floor(y0); y <= y1; y++) {
      for (let x = Math.floor(x0); x <= x1; x++) {
        const px = x + 0.5, py = y + 0.5;
        let inside = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [ax, ay] = pts[i], [bx, by] = pts[j];
          if (ay > py !== by > py && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) inside = !inside;
        }
        if (!inside) continue;
        const u = (px - x0) / (x1 - x0 || 1), v = (py - y0) / (y1 - y0 || 1);
        const t = typeof shade === 'function' ? shade(x, y, u, v) : shade;
        this.put(x, y, z + (bulge ? bulge * Math.sin(u * Math.PI) : 0), t, ramp, part);
      }
    }
    return this;
  }

  // A cloth or stone body defined by its left and right edge on every row, shaded as if round.
  body(y0, y1, edge, ramp, opt = {}) {
    const { z = 0, rz = 4, tone = 0, tex, lean = 0 } = opt;
    const part = this.begin();
    for (let y = Math.floor(y0); y < y1; y++) {
      const v = (y + 0.5 - y0) / (y1 - y0);
      const [a, b] = edge(v, y);
      const c = (a + b) / 2, r = (b - a) / 2 || 1;
      for (let x = Math.floor(a); x <= b; x++) {
        const u = (x + 0.5 - c) / r;
        if (u < -1 || u > 1) continue;
        const k = Math.sqrt(1 - u * u * 0.96);
        this.put(x, y, z + k * rz, this.light(u * 0.9, lean, k) + tone + (tex ? tex(x, y, u, v) : 0), ramp, part);
      }
    }
    return this;
  }

  line(x0, y0, x1, y1, ramp, opt = {}) {
    const { z = 50, tone = 0.6 } = opt;
    const part = this.begin();
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      this.put(Math.round(lerp(x0, x1, t)), Math.round(lerp(y0, y1, t)), z,
        typeof tone === 'function' ? tone(t) : tone, ramp, part);
    }
    return this;
  }

  // Final hand-placed pixels.
  px(x, y, colour, glow = false) {
    x = Math.round(x) + this.ox; y = Math.round(y) + this.oy;
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
    const i = y * this.w + x;
    this.flat[i] = colour;
    this.z[i] = Math.max(this.z[i], 0) + 100;
    if (glow) this.glow[i] = colour;
    return this;
  }
  map(x, y, rows, key, glow = '') {
    rows.forEach((row, j) => [...row].forEach((ch, i) => {
      if (key[ch]) this.px(x + i, y + j, key[ch], glow.includes(ch));
    }));
    return this;
  }
  // Marks what is already drawn inside a circle as light-emitting.
  emit(cx, cy, r) {
    this.emitters = this.emitters || [];
    this.emitters.push([cx + this.ox, cy + this.oy, r]);
    return this;
  }

  finish(opt = {}) {
    const { outline = OUTLINE, seams = true, contact = 0.16, tidy = true, dither = 0 } = opt;
    const { w, h, z, tone, ramp, part } = this;
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : y * w + x);

    // Nearer shapes cast a short shadow down and to the right.
    if (contact) {
      const add = new Float32Array(w * h);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!ramp[i]) continue;
        for (const [dx, dy, k] of [[-1, -1, 1], [0, -1, 1], [-1, 0, 0.7], [-1, -2, 0.6]]) {
          const j = at(x + dx, y + dy);
          if (j >= 0 && ramp[j] && part[j] !== part[i] && z[j] > z[i] + 1.2) add[i] = Math.max(add[i], contact * k);
        }
      }
      for (let i = 0; i < add.length; i++) tone[i] -= add[i];
    }

    const idx = new Int8Array(w * h).fill(-1);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!ramp[i]) continue;
      const n = ramp[i].length;
      const d = dither ? (BAYER[(y & 3) * 4 + (x & 3)] - 0.5) * dither : 0;
      idx[i] = clamp(Math.floor((tone[i] + d) * n), 0, n - 1);
    }

    // Lone pixels read as dirt, so they join their neighbours.
    if (tidy) {
      for (let pass = 0; pass < 2; pass++) {
        const src = idx.slice();
        for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
          const i = y * w + x;
          if (src[i] < 0) continue;
          let same = 0, sum = 0, n = 0;
          for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
            const j = at(x + dx, y + dy);
            if (j < 0 || ramp[j] !== ramp[i]) continue;
            n++;
            sum += src[j];
            if (src[j] === src[i]) same++;
          }
          if (n >= 3 && same === 0) idx[i] = Math.round(sum / n);
        }
      }
    }

    // A dark seam where one part passes behind another.
    const seam = new Uint8Array(w * h);
    if (seams) {
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!ramp[i]) continue;
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const j = at(x + dx, y + dy);
          if (j >= 0 && ramp[j] && part[j] !== part[i] && z[j] > z[i] + 1.6) seam[i] = 1;
        }
      }
    }

    const out = new Uint8ClampedArray(w * h * 4), lit = new Uint8ClampedArray(w * h * 4);
    const set = (buf, i, c) => { const [r, g, b] = rgb(c); buf[i * 4] = r; buf[i * 4 + 1] = g; buf[i * 4 + 2] = b; buf[i * 4 + 3] = 255; };
    let anyGlow = false;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (this.flat[i]) {
        set(out, i, this.flat[i]);
        if (this.glow[i]) { set(lit, i, this.glow[i]); anyGlow = true; }
      } else if (ramp[i]) {
        const c = seam[i] ? mix(ramp[i][0], OUTLINE, 0.35) : ramp[i][idx[i]];
        set(out, i, c);
        if (this.emitters && this.emitters.some(([ex, ey, r]) => Math.hypot(x + 0.5 - ex, y + 0.5 - ey) <= r)) { set(lit, i, c); anyGlow = true; }
      } else if (outline) {
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
          const j = at(x + dx, y + dy);
          if (j >= 0 && (ramp[j] || this.flat[j])) { set(out, i, outline); break; }
        }
      }
    }
    return { w, h, rgba: out, glow: anyGlow ? lit : null };
  }
}

// ---------------------------------------------------------------- PNG output

const CRC = new Uint32Array(256).map((_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
function crc(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
export function encodePNG(w, h, rgba) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) Buffer.from(rgba.buffer, rgba.byteOffset + y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  const chunk = (type, data) => {
    const b = Buffer.alloc(12 + data.length);
    b.writeUInt32BE(data.length, 0);
    b.write(type, 4, 'latin1');
    data.copy(b, 8);
    b.writeUInt32BE(crc(b.subarray(4, 8 + data.length)), 8 + data.length);
    return b;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(w, 0); head.writeUInt32BE(h, 4);
  head.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0)),
  ]);
}

// Lays finished frames out in a magnified contact sheet for inspection.
export function sheet(rows, file, scale = 6, bg = '#16272c') {
  const pad = 2;
  const W = Math.max(...rows.map((r) => r.reduce((s, f) => s + f.w + pad, pad)));
  const H = rows.reduce((s, r) => s + Math.max(...r.map((f) => f.h)) + pad, pad);
  const img = new Uint8ClampedArray(W * scale * H * scale * 4);
  const [br, bgc, bb] = rgb(bg);
  for (let i = 0; i < img.length; i += 4) { img[i] = br; img[i + 1] = bgc; img[i + 2] = bb; img[i + 3] = 255; }
  let y0 = pad;
  for (const row of rows) {
    let x0 = pad;
    for (const f of row) {
      for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) {
        const i = (y * f.w + x) * 4;
        if (!f.rgba[i + 3]) continue;
        for (let sy = 0; sy < scale; sy++) for (let sx = 0; sx < scale; sx++) {
          const o = (((y0 + y) * scale + sy) * W * scale + (x0 + x) * scale + sx) * 4;
          img[o] = f.rgba[i]; img[o + 1] = f.rgba[i + 1]; img[o + 2] = f.rgba[i + 2]; img[o + 3] = 255;
        }
      }
      x0 += f.w + pad;
    }
    y0 += Math.max(...row.map((f) => f.h)) + pad;
  }
  fs.writeFileSync(file, encodePNG(W * scale, H * scale, img));
}
