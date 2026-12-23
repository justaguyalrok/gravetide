// What becomes of the dead. Everything that falls comes apart in its own pixels,
// in a manner that suits whatever felled it.
//
//   ash      burns down from the top, flaking away as embers
//   motes    is unpicked by the light and carried off along the beam
//   dust     flickers black and white, then drops in a heap
//   halves   is cut in two
//   rubble   is knocked to pieces, which fly, bounce and lie still
//   ice      the same, but pale and brittle
//   brine    turns to water where it stands, and falls
//   ink      is pulled under
//
// Where each pixel has got to is worked out from the time alone, so there is
// nothing to keep but the time.
(function (GT) {
  'use strict';

  const { clamp, hash, smooth } = GT.util;
  const { pack, grain } = GT.paint;

  // ------------------------------------------------------------- reading the bodies

  const LUCK = Uint8Array.from({ length: 1024 }, (_, i) => hash(i, 3, 17) * 256);
  const read = new Map();

  // One frame, as a list of the pixels that are there: where, and which colour of the body's own few.
  function body(name, frame) {
    let list = read.get(name);
    if (!list) read.set(name, (list = []));
    const b = GT.bodies[name], i = ((frame | 0) % b.f.length + b.f.length) % b.f.length;
    let f = list[i];
    if (f) return f;
    const s = b.f[i], cells = new Int16Array(b.w * b.h).fill(-1), value = (c) => { const n = s.charCodeAt(c) - 35; return n > 56 ? n - 1 : n; };
    let at = 0, n = 0;
    for (let c = 0; c < s.length; c++) {
      if (s[c] === ' ') at += value(++c);
      else if (s[c] === '!') { const run = value(c + 1), v = value(c + 2); for (let j = 0; j < run; j++) cells[at++] = v; n += run; c += 2; }
      else { cells[at++] = value(c); n++; }
    }
    f = { n, w: b.w, h: b.h, X: new Int16Array(n), Y: new Int16Array(n), C: new Uint8Array(n), E: new Uint8Array(n), top: 0 };
    let k = 0, top = 0;
    for (let y = 0, o = 0; y < b.h; y++) for (let x = 0; x < b.w; x++, o++) {
      if (cells[o] < 0) continue;
      f.X[k] = x - b.ax; f.Y[k] = y - b.ay; f.C[k] = cells[o];
      f.E[k] = x === 0 || x === b.w - 1 || y === 0 || cells[o - 1] < 0 || cells[o + 1] < 0 || cells[o - b.w] < 0 ? 1 : 0; // on the outline
      if (f.Y[k] < top) top = f.Y[k];
      k++;
    }
    f.top = -top; // how tall it stands
    list[i] = f;
    return f;
  }

  // A body's colours, all changed in the same way. Made once and kept.
  const dyed = new Map();
  function dye(name, how) {
    const key = name + '/' + how;
    let p = dyed.get(key);
    if (p) return p;
    const s = GT.bodies[name].c, n = s.length / 6, change = DYES[how];
    p = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
      const v = parseInt(s.slice(i * 6, i * 6 + 6), 16), r = v >> 16, g = (v >> 8) & 255, b = v & 255, [R, G, B] = change(r, g, b, (r * 0.3 + g * 0.59 + b * 0.11) / 255);
      p[i] = ((255 << 24) | (clamp(B, 0, 255) << 16) | (clamp(G, 0, 255) << 8) | clamp(R, 0, 255)) >>> 0;
    }
    dyed.set(key, p);
    return p;
  }
  const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const over = (h, k) => { const c = hex(h); return (r, g, b) => [r + (c[0] - r) * k, g + (c[1] - g) * k, b + (c[2] - b) * k]; };
  // Picks from a ramp, darkest first, by how light the pixel was.
  const ramp = (...list) => { const c = list.map(hex); return (r, g, b, l) => c[Math.min(c.length - 1, (Math.pow(l, 0.8) * 1.25 * c.length) | 0)]; };
  const DYES = {
    own: (r, g, b) => [r, g, b],
    singed: (r, g, b) => [r * 0.62 + 18, g * 0.46 + 6, b * 0.4],
    char: (r, g, b, l) => [14 + l * 40, 11 + l * 26, 14 + l * 24],
    ash: (r, g, b, l) => [58 + l * 70, 54 + l * 66, 56 + l * 60],
    gilt: over('#ffe58a', 0.55),
    blaze: ramp('#c27f25', '#efb63f', '#fbdb74', '#fff4bf', '#ffffff'),
    frost: ramp('#1c5a62', '#3c8f8c', '#7ac7b4', '#b9eed8', '#f2fff8'),
    water: ramp('#123f46', '#1f6a68', '#3f9b8c', '#83d2b8', '#e4fff0'),
    dusk: (r, g, b, l) => [r * 0.45 + 22, g * 0.32 + 8, b * 0.5 + 38],
    ink: ramp('#0c0818', '#160f2a', '#2b1c4c', '#4a3079', '#7350b0'),
    bolt: ramp('#0a0d18', '#0a0d18', '#101626', '#1a2338', '#26324c'),
    arc: ramp('#1f4a86', '#3f8fc4', '#8fd0f0', '#d6f3ff', '#ffffff'),
  };
  const EMBER = ['#fffbe0', '#fbd05c', '#f79c3c', '#e4662b', '#a8391f', '#5a1f1e'].map((h) => pack(h));
  const MOTE = ['#ffffff', '#fff4bf', '#fbdb74', '#efb63f', '#c27f25', '#8a4c1c'].map((h) => pack(h));
  const SPARK = ['#ffffff', '#d6f3ff', '#8fd0f0', '#3f8fc4'].map((h) => pack(h));
  const DROP = ['#dcffe0', '#83e6b8', '#3cb592', '#1c7a6c'].map((h) => pack(h));
  const WHITE = pack('#fffbe8');

  // Turns a picture without tearing holes in it: three slides one after another, each by whole pixels.
  const AT = { x: 0, y: 0 };
  let tan = 0, sin = 0;
  const turn = (a) => { tan = -Math.tan(a / 2); sin = Math.sin(a); };
  const at = (x, y) => { x = Math.round(x + y * tan); y = Math.round(y + x * sin); AT.x = Math.round(x + y * tan); AT.y = y; };

  // The pieces of whatever is being drawn just now: which throw they belong to, where each has got to, and how many quarters it has turned.
  const PART = { of: new Uint32Array(4096), x: new Float32Array(4096), y: new Float32Array(4096), q: new Uint8Array(4096) };
  let throws = 0;

  // ------------------------------------------------------------- the manners of going

  const HOW = {
    ash(r, f, k, put) {
      const own = dye(r.name, 'singed'), char = dye(r.name, 'char'), ash = dye(r.name, 'ash'), front = k * 330 - 30, tall = 150 / f.top;
      for (let i = 0; i < f.n; i++) {
        const x = f.X[i], y = f.Y[i], q = LUCK[(i * 7 + r.seed) & 1023], o = (f.top + y) * tall + grain[((y + r.seed) & 127) << 7 | ((x + r.seed) & 127)] * 0.42, d = front - o;
        if (d < -84) put(x, y, own[f.C[i]], false);
        else if (d < -13) put(x, y, d > -34 && q > 150 ? EMBER[4] : char[f.C[i]], d > -34 && q > 150);
        else if (d < 0) put(x, y, EMBER[Math.min(5, (-d * 0.42) | 0)], true);
        else if (d < 74 && q > 116) { // flaked off, and going up
          const t = d / 74;
          put(x + Math.sin(i + t * 5) * 3 * t + r.dx * t * 9, y - t * (10 + q * 0.1), t < 0.55 ? EMBER[(1 + t * 7) | 0] : ash[f.C[i]], t < 0.55);
        }
      }
    },

    motes(r, f, k, put) {
      const own = dye(r.name, 'gilt'), hot = dye(r.name, 'blaze'), wide = f.w * 0.5, front = k * 380 - 60;
      for (let i = 0; i < f.n; i++) {
        const x = f.X[i], y = f.Y[i], q = LUCK[(i * 11 + r.seed) & 1023], o = 90 + ((x * r.dx * r.side + (y + f.top * 0.5) * r.dy) / wide) * 74 + grain[((y + r.seed) & 127) << 7 | ((x + r.seed) & 127)] * 0.4, d = front - o;
        if (d < -40) put(x, y, own[f.C[i]], false);
        else if (d < 0) put(x, y, hot[f.C[i]], true);
        else if (d < 100 && q > 96) { const t = d / 100, v = 12 + q * 0.13; put(x + r.dx * r.side * v * t, y + r.dy * v * t - t * t * 16, MOTE[(t * 6) | 0], true); }
      }
    },

    dust(r, f, k, put, t) {
      if (t < 0.15) { // lit from within, and every other moment not at all
        const off = steady ? 0 : ((t * 26) | 0) & 1, c = dye(r.name, off ? 'bolt' : 'arc'), edge = SPARK[off ? 1 : 0];
        for (let i = 0; i < f.n; i++) put(f.X[i], f.Y[i], f.E[i] ? edge : c[f.C[i]], true);
        return;
      }
      const ash = dye(r.name, 'ash'), char = dye(r.name, 'char'), s = t - 0.15;
      for (let i = 0; i < f.n; i++) {
        const x = f.X[i], y = f.Y[i], q = LUCK[(i * 13 + r.seed) & 1023], wait = ((f.top + y) / f.top) * 0.05 + q * 0.0005, u = Math.max(0, s - wait), fall = 420 * u * u, land = -(q % 5) * (1 - Math.abs(x) / f.w) - (q > 200 ? 1 : 0);
        if (k > 0.74 && q < ((k - 0.74) / 0.26) * 256) continue;
        const down = y + fall >= land;
        put(down ? x * (1.12 + q * 0.0016) : x, down ? land : y + fall, q > 128 ? ash[f.C[i]] : char[f.C[i]], false);
      }
    },

    halves(r, f, k, put, t) {
      const own = dye(r.name, 'own'), c = r.dx * r.side || 0.01, way = Math.sign(c), lean = r.dy * 0.6 + 0.24, mid = -f.top * 0.52, high = -f.top * 0.74;
      const far = c * 105 * t, up = Math.min(high - 120 * t + 330 * t * t, -f.top * 0.16 - 1);
      for (let part = 0; part < 2; part++) {
        const half = part === 0; // the upper one goes with the blow, end over end; the other topples back
        turn(half ? way * t * 3.1 : -way * smooth(Math.min(1, t / 0.42)) * 1.15);
        for (let i = 0; i < f.n; i++) {
          const x = f.X[i], y = f.Y[i], side = (y - mid) * Math.abs(c) - x * lean * way;
          if (side < 0 !== half) continue;
          if (k > 0.42 && grain[((y + r.seed) & 127) << 7 | ((x + r.seed) & 127)] < ((k - 0.42) / 0.58) * 270) continue;
          const cut = Math.abs(side) < 1.6 && k < 0.3;
          if (half) { at(x, y - high); put(AT.x + far, AT.y + up, cut ? WHITE : own[f.C[i]], cut); } else { at(x, y); if (AT.y <= 2) put(AT.x - c * 8 * t, AT.y, cut ? WHITE : own[f.C[i]], cut); }
        }
      }
    },

    rubble(r, f, k, put, t) { this.chunks(r, f, k, put, t, dye(r.name, 'own'), 5, 1); },
    ice(r, f, k, put, t) { this.chunks(r, f, k, put, t, dye(r.name, 'frost'), 4, 1.1); },
    // Each piece keeps its shape: it flies, turns over a quarter at a time, bounces once and lies where it fell.
    chunks(r, f, k, put, t, own, size, force) {
      const spent = k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1, whole = size * 1.5 * spent;
      throws++;
      for (let i = 0; i < f.n; i++) {
        const x = f.X[i], y = f.Y[i], n = grain[((y * 3 + r.seed) & 127) << 7 | ((x * 3 + r.seed) & 127)]; // the grain makes the breaks ragged
        const cy = Math.floor((y + ((n >> 4) & 1)) / size), cx = Math.floor((x + (cy & 1) * (size >> 1) + (n >> 7)) / size), o = ((cy & 63) << 6) | (cx & 63);
        const mx = (cx + 0.5) * size - (cy & 1) * (size >> 1), my = (cy + 0.5) * size;
        if (PART.of[o] !== throws) {
          PART.of[o] = throws;
          const id = (cx * 37 + cy * 91 + r.seed) & 1023, a = LUCK[id] / 255, b = LUCK[(id * 5 + 77) & 1023] / 255, h0 = Math.max(0, -my - size * 0.5), vz = (54 + 150 * a) * force, g = 460;
          const tl = (vz + Math.sqrt(vz * vz + 2 * g * h0)) / g, u = Math.min(t, tl), late = Math.max(0, t - tl), vx = ((mx / f.w) * 130 + r.dx * r.side * (50 + 120 * b) * r.push + (a - 0.5) * 40) * force;
          PART.x[o] = Math.round(mx + vx * (u + Math.min(late, 0.2) * 0.4));
          PART.y[o] = Math.round(r.dy * 40 * u * r.push - size * 0.5 - (h0 + vz * u - 0.5 * g * u * u) - (late > 0 && late < 0.22 ? Math.sin((late / 0.22) * Math.PI) * 5 : 0));
          PART.q[o] = (Math.floor((u + Math.min(late, 0.1)) * (5 + 11 * b)) * (vx < 0 ? 3 : 1)) & 3;
        }
        const u = x - mx, v = y - my, q = PART.q[o];
        if (Math.abs(u) + Math.abs(v) > whole) continue; // worn away from the corners in
        put(PART.x[o] + (q === 0 ? u : q === 1 ? -v : q === 2 ? -u : v), PART.y[o] + (q === 0 ? v : q === 1 ? u : q === 2 ? -v : -u), own[f.C[i]], false);
      }
    },

    brine(r, f, k, put, t) {
      const own = dye(r.name, 'water'), pale = dye(r.name, 'frost');
      for (let i = 0; i < f.n; i++) {
        const x = f.X[i], y = f.Y[i], q = LUCK[((x >> 1) * 29 + r.seed) & 1023], p = LUCK[(i * 17 + r.seed) & 1023];
        if (t < 0.1) { put(x, y, f.E[i] ? DROP[0] : pale[f.C[i]], f.E[i] === 1); continue; }
        const u = Math.max(0, t - 0.1 - ((f.top + y) / f.top) * 0.03 - q * 0.0003), fall = 520 * u * u, yy = y + fall;
        if (yy < 0) { put(x + Math.sin(y * 0.6 + t * 22) * Math.min(1.6, u * 12), yy, f.E[i] ? DROP[1] : own[f.C[i]], f.E[i] === 1); continue; }
        // Spent on the ground: it runs outwards and is gone
        const run = Math.min(1, (yy / 60) + 0.1), far = 1 + run * 0.9;
        if (p > run * 270) put(x * far + (p - 128) * 0.02 * run, (p % 5) - 2 + (p & 1), own[f.C[i]], false);
      }
    },

    ink(r, f, k, put, t) {
      const own = dye(r.name, 'own'), dusk = dye(r.name, 'dusk'), ink = dye(r.name, 'ink'), stage = k < 0.12 ? own : k < 0.34 ? dusk : ink, pull = k * k * (f.top + 14);
      for (let i = 0; i < f.n; i++) {
        const x = f.X[i], y = f.Y[i], q = LUCK[((x >> 1) * 53 + r.seed) & 1023], yy = y + pull * (0.72 + q * 0.0024), near = clamp(1 + y / f.top, 0, 1);
        if (yy > 1) continue;
        // Drawn in at the waist as it goes
        put(x * (1 - k * 0.5 * near) + Math.sin(yy * 0.35 + t * 15) * k * 2.2, yy, f.E[i] && k > 0.2 && q > 150 ? MURK : stage[f.C[i]], f.E[i] === 1 && k > 0.2 && q > 150);
      }
    },
  };
  const MURK = pack('#a585e0');
  const LAST = { ash: 0.8, motes: 0.55, dust: 0.72, halves: 0.5, rubble: 0.72, ice: 0.62, brine: 0.5, ink: 0.62 };
  const MOST = 90; // coming apart at once
  let steady = false; // for those whom flickering troubles

  // ------------------------------------------------------------- all of them together

  class Remains {
    constructor() { this.list = []; }
    clear() { this.list.length = 0; }
    set steady(on) { steady = on; }

    // dx, dy: the way the blow was going. slow: how many times longer than usual it takes.
    add(how, name, frame, x, y, flip, dx, dy, slow, push) {
      if (this.list.length >= MOST) this.list.shift();
      const r = { how, name, f: body(name, frame), x, y, side: flip ? -1 : 1, dx: dx || 0, dy: dy || 0, push: push === undefined ? 1 : push, t: 0, dur: LAST[how] * (slow || 1), seed: (Math.random() * 1024) | 0 };
      this.list.push(r);
      return r;
    }
    step(dt) { const l = this.list; for (let i = l.length - 1; i >= 0; i--) if ((l[i].t += dt) >= l[i].dur) l.splice(i, 1); }

    // Some of it catches the light (haze), some of it gives light (glow).
    paint(haze, glow, ox, oy) {
      const { W, H } = haze;
      for (const r of this.list) {
        const X = Math.round(r.x - ox), Y = Math.round(r.y - oy), reach = r.f.w + 40, side = r.side;
        if (X < -reach || X > W + reach || Y < -30 || Y > H + r.f.top + 40) continue;
        let ax = W, ay = H, bx = -1, by = -1, gx = W, gy = H, hx = -1, hy = -1;
        const put = (x, y, colour, lit) => {
          const px = Math.round(X + x * side), py = Math.round(Y + y);
          if (px < 0 || py < 0 || px >= W || py >= H) return;
          if (lit) {
            glow.pixels[py * W + px] = colour;
            if (px < gx) gx = px; if (px > hx) hx = px; if (py < gy) gy = py; if (py > hy) hy = py;
          } else {
            haze.pixels[py * W + px] = colour;
            if (px < ax) ax = px; if (px > bx) bx = px; if (py < ay) ay = py; if (py > by) by = py;
          }
        };
        HOW[r.how](r, r.f, r.t / r.dur, put, r.t);
        if (bx >= 0) haze.touch(ax, ay, bx, by);
        if (hx >= 0) glow.touch(gx, gy, hx, hy);
      }
    }
  }

  GT.Remains = Remains;
  GT.pixelsOf = body;
})(window.GT = window.GT || {});
