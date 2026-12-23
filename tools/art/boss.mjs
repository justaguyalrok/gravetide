import { Art, TAU, lerp, clamp, hash, noise } from './pixel.mjs';
import { R } from './palette.mjs';

// Old Belfry: a hermit crab that outgrew every shell on the shore and moved
// into the parish church. All poses come from the same drawing.
//   t      walk cycle            raise  claws lifted, 0..1
//   slam   claws driven down     bell   swing of the bell, -1..1
//   glow   light in the windows  tuck   crab withdrawn into the tower, 0..1
//   hurt   cracks and missing masonry (final phase)
export const BOSS_W = 188, BOSS_H = 198;

export function belfry({ t = 0, raise = 0, slam = 0, bell = 0, glow = 0.35, tuck = 0, walk = 1, hurt = false } = {}) {
  const a = new Art(BOSS_W, BOSS_H);
  const ph = t * TAU, gy = BOSS_H - 5;
  const bob = Math.sin(ph * 2) * 1.1 * walk + tuck * 12 - raise * 3 + slam * 3;
  const tilt = -0.11 + Math.sin(ph) * 0.018 * walk + raise * -0.05 + slam * 0.07 + bell * 0.03;
  const bx = 74, by = gy - 26 + bob; // where the tower sits
  const c = Math.cos(tilt), s = Math.sin(tilt);
  const rot = (x, y) => [bx + x * c - y * s, by + x * s + y * c];
  const inv = (x, y) => { const dx = x + 0.5 - bx, dy = y + 0.5 - by; return [dx * c + dy * s, -dx * s + dy * c]; };
  const shape = (pts) => pts.map(([x, y]) => rot(x, y));

  // ---- legs, far side first. Joints are pale, shins are banded.
  const banded = (x, y, t) => ((t * 5) % 1 < 0.32 ? -0.17 : 0);
  const leg = (i, near) => {
    const p = ph + i * 2.2 + (near ? 0 : Math.PI);
    const lift = Math.max(0, Math.sin(p)) * 7 * walk, step = Math.cos(p) * 5 * walk;
    const dir = i < 1 ? -1 : 1;
    const hx = [58, 90, 104][i] - tuck * [0, 16, 26][i], spread = [44, 26, 42][i] * (1 - tuck * 0.6);
    const kx = hx + dir * spread * 0.55 + step * 0.4, ky = gy - [33, 34, 37][i] * (1 - tuck * 0.5) - lift * 0.6 + (near ? 3 : -4);
    const fx = hx + dir * spread + step, fy = gy - lift - (near ? 0 : 6);
    const z = near ? (i ? 27 + i * 2 : 6) : -30 - i, tone = near ? 0 : -0.22;
    a.limb(hx, gy - 17 + bob, 4.6, kx, ky, 3.9, R.crab, { z, tone });
    a.group(() => {
      a.limb(kx, ky, 3.8, lerp(kx, fx, 0.6) + dir * 2, lerp(ky, fy, 0.48), 2.9, R.crab, { z: z + 0.5, tone: tone - 0.02, tex: banded });
      a.limb(lerp(kx, fx, 0.6) + dir * 2, lerp(ky, fy, 0.48), 2.9, fx, fy - 0.5, 0.8, R.crabTip, { z: z + 0.5, tone: tone + 0.04 });
    });
    a.ball(kx, ky, 4.5, 4.3, R.crab, { z: z + 1, tone: tone + 0.12 });
  };
  [0, 1, 2].forEach((i) => leg(i, false));

  // ---- claws: a round palm, a hooked thumb above, a fixed finger below
  const armUp = raise * 34 - slam * 4;
  const claw = (ox, oy, k, z, tone, open) => {
    const dir = -0.1 - raise * 0.95 + slam * 0.42;
    const C = Math.cos(dir), S = Math.sin(dir);
    const at = (x, y, turn = 0) => { // local point, optionally swung about the hinge
      const dx = x - 6, dy = y + 5, ct = Math.cos(turn), st = Math.sin(turn);
      const u = 6 + dx * ct - dy * st, v = -5 + dx * st + dy * ct;
      return [ox + (u * C - v * S) * k, oy + (u * S + v * C) * k];
    };
    const up = -0.16 - open * 0.5, dn = 0.06 + open * 0.16;
    a.group(() => {
      a.chain([[...at(6, 6, dn), 5.6 * k], [...at(15, 8.4, dn), 4.8 * k], [...at(22, 6, dn), 3.4 * k]], R.crab, { z: z + 1, tone: tone - 0.06 });
      a.chain([[...at(22, 6, dn), 3.4 * k], [...at(27.5, 1.4, dn), 1.1 * k]], R.crabTip, { z: z + 1.2, tone });
    });
    a.ball(ox, oy, 14 * k, 11.5 * k, R.crab, {
      z: z + 2, rz: 11 * k, tone, rot: dir,
      tex: (x, y) => (hash(Math.floor(x / 2), Math.floor(y / 2), 31) > 0.86 ? 0.17 : 0) + (noise(x * 0.2, y * 0.2, 7) - 0.5) * 0.16,
    });
    a.group(() => {
      a.chain([[...at(5, -6, up), 5.8 * k], [...at(14, -11.5, up), 5.4 * k], [...at(22, -10, up), 4 * k]], R.crab, { z: z + 5, tone: tone + 0.05 });
      a.chain([[...at(22, -10, up), 4 * k], [...at(28.6, -3.4, up), 1.2 * k]], R.crabTip, { z: z + 5.2, tone: tone + 0.08 });
    });
    for (let i = 0; i < 4; i++) {
      a.px(...at(13 + i * 3.1, -5.8 + i * 0.7, up), '#fbf3d6');
      a.px(...at(12 + i * 3.1, 3.4 - i * 0.5, dn), '#e0d2ac');
    }
  };
  const tk = 1 - tuck;
  if (tuck < 0.95) {
    a.chain([[98, gy - 24 + bob, 4.8], [lerp(112, 90, tuck), gy - 42 + bob - armUp * 0.6, 4.4], [lerp(126, 92, tuck), gy - 48 - armUp + slam * 24, 4.2]], R.crab, { z: -14, tone: -0.2 });
    claw(lerp(135, 92, tuck), gy - 50 - armUp + slam * 26, 0.66 * (1 - tuck * 0.5), -12, -0.18, 0.3 + raise * 0.6);
  }

  // ---- the tower
  const front = 9; // the corner between the lit face and the shaded one
  const brick = (x, y, dark = 0) => {
    const [u, v] = inv(x, y);
    const row = Math.floor(v / 5), off = (row & 1) * 5;
    const col = Math.floor((u + off + 200) / 10);
    const mu = (((u + off + 200) % 10) + 10) % 10, mv = ((v % 5) + 5) % 5;
    const mortar = mu < 1 || mv < 1;
    const face = u > front ? -0.26 : 0;
    const big = (noise(u * 0.07 + 9, v * 0.05, 2) - 0.5) * 0.3;
    const stain = v > -34 ? (v + 34) * -0.006 : 0;
    return 0.6 + face + big + stain - dark + (hash(col, row, 5) - 0.5) * 0.2 - (mortar ? 0.16 : 0) - (u < -22 ? -0.06 : 0);
  };
  const wall = (pts, z, dark) => a.poly(shape(pts), R.church, { z, shade: (x, y) => brick(x, y, dark) });

  a.group(() => {
    wall([[-27, 4], [-25, -60], [23, -60], [25, 4]], 10);
    wall([[-31, 6], [-30, -14], [-25, -20], [23, -20], [28, -14], [30, 6]], 11);
  });
  // Buttresses
  for (const x of [-29, 22]) wall([[x - 2, 6], [x - 1, -40], [x + 3, -47], [x + 7, -40], [x + 8, 6]], 13, x > 0 ? 0.04 : -0.05);
  // Cornices
  const ledge = (y, w, z) => a.poly(shape([[-w, y], [-w - 1.5, y - 4], [w + 1.5, y - 4], [w, y]]), R.church, { z, shade: (x, y2) => (inv(x, y2)[0] > front ? 0.5 : 0.86) - (inv(x, y2)[1] > y - 1.4 ? 0.36 : 0) });
  // Bell stage: dark interior first, then the bell, then the walls with their openings
  a.poly(shape([[-23, -64], [-23, -98], [22, -98], [22, -64]]), R.ink, { z: 2, shade: (x, y) => 0.2 + (inv(x, y)[1] + 98) * 0.004 });
  {
    const ang = bell * 0.62, px = -7, py = -96;
    const B = (x, y) => rot(px + x * Math.cos(ang) - y * Math.sin(ang), py + x * Math.sin(ang) + y * Math.cos(ang));
    const pts = [[-3, 4], [-6, 9], [-7, 17], [-10.4, 23], [10.4, 23], [7, 17], [6, 9], [3, 4]].map(([x, y]) => B(x, y));
    a.poly(pts, R.brass, { z: 6, shade: (x, y, u, v) => 0.92 - Math.abs(u - 0.3) * 0.9 - (v > 0.84 ? -0.12 : 0) - (v > 0.7 && v < 0.78 ? 0.2 : 0) });
    a.limb(...B(0, 0), 1.6, ...B(0, 5), 1.9, R.wood, { z: 5 });
    a.ball(...B(-ang * 6, 25), 2.4, 2.4, R.brass, { z: 5, tone: -0.2 });
  }
  const arch = (cx, w, y0, y1) => (u, v) => {
    if (v > y0 || v < y1) return false;
    const h = w * 1.05, k = v < y1 + h ? Math.sqrt(Math.max(0, 1 - Math.pow((y1 + h - v) / h, 1.7))) : 1;
    return Math.abs(u - cx) < w * k;
  };
  const openA = arch(-7, 10.5, -66, -95), openB = arch(16, 3.6, -66, -93), rose = [-8, -41, 11.5];
  {
    const pts = shape([[-25, -62], [-25, -99], [23, -99], [23, -62]]);
    const part = a.begin();
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) {
      const [u, v] = inv(x, y);
      if (u < -25 || u > 23 || v > -62 || v < -99) continue;
      if (openA(u, v) || openB(u, v)) continue;
      const rim = openA(u - 1.6, v) || openA(u + 1.6, v) || openA(u, v + 1.6) || openB(u + 1.3, v) || openB(u - 1.3, v);
      a.put(x, y, 14, brick(x, y) + (rim ? 0.2 : 0), R.church, part);
    }
  }
  ledge(-60, 28, 17);
  ledge(-97, 27, 17);
  // Broken spire
  const slate = (x, y) => {
    const [u, v] = inv(x, y);
    const row = Math.floor(v / 4), o = (row & 1) * 3;
    const m = (((u + o + 90) % 6) + 6) % 6, n = ((v % 4) + 4) % 4;
    return 0.62 + (u > 4 + (v + 100) * 0.05 ? -0.3 : 0) + (hash(Math.floor((u + o + 90) / 6), row, 8) - 0.5) * 0.24 - (n < 1 ? 0.18 : 0) - (m < 1 ? 0.08 : 0);
  };
  const spire = hurt
    ? [[-27, -100], [-19, -118], [-14, -114], [-11, -124], [-5, -117], [-1, -122], [4, -113], [9, -118], [14, -112], [25, -100]]
    : [[-27, -100], [-15, -128], [-9, -146], [-5, -141], [-3, -152], [1, -144], [4, -149], [8, -134], [12, -129], [25, -100]];
  a.poly(shape(spire), R.spire, { z: 12, shade: slate });
  if (!hurt) {
    a.poly(shape([[-14, -119], [-9, -128], [-6, -117], [-10, -113]]), R.ink, { z: 13, shade: 0.3 });
    a.chain([[...rot(-3, -148), 1], [...rot(-6, -160), 0.9], [...rot(-9, -170), 0.8]], R.steel, { z: 11, tone: 0 });
    a.limb(...rot(-12, -160), 0.8, ...rot(-1.5, -163.5), 0.8, R.steel, { z: 11.5, tone: 0.08 });
  }
  // Rose window
  {
    const [rx, ry, r] = rose;
    const [wx, wy] = rot(rx, ry);
    a.ball(wx, wy, r + 2.6, r + 2.6, R.church, { z: 15, rz: 2, tone: 0.14 });
    const glass = ['#dd6655', '#fbdb74', '#3cb592', '#a585e0'], dim = ['#66202f', '#8f5f22', '#0f4a4a', '#2b1c4c'], hot = ['#ffc9a3', '#fff4bf', '#dcffe0', '#dcc8ff'];
    for (let y = -r - 1; y <= r + 1; y++) for (let x = -r - 1; x <= r + 1; x++) {
      const d = Math.hypot(x, y);
      if (d > r) continue;
      const ang = ((Math.atan2(y, x) / TAU) * 8 + 8.5) % 8, seg = Math.floor(ang), f = ang - seg;
      const lead = d > r - 1.1 || Math.abs(d - 4.4) < 0.7 || (d > 4.4 && (f < 0.12 || f > 0.88));
      if (lead) { a.px(wx + x - 0.5, wy + y - 0.5, '#0a1118'); continue; }
      const i = d < 4.4 ? 1 : seg % 4;
      const m = glow > 0.75 ? hot[i] : glow > 0.25 ? glass[i] : dim[i];
      a.px(wx + x - 0.5, wy + y - 0.5, m, glow > 0.25);
    }
  }
  // Light inside the bell stage when the tower is awake
  if (glow > 0.6) for (let i = 0; i < 26; i++) {
    const u = -7 + (hash(i, 1) - 0.5) * 17, v = -67 - hash(i, 2) * 3;
    const [x, y] = rot(u, v);
    a.px(x, y, i % 3 ? '#fbdb74' : '#ffffff', true);
  }
  if (hurt) {
    const crack = (pts) => { for (let i = 1; i < pts.length; i++) { const [x0, y0] = rot(...pts[i - 1]), [x1, y1] = rot(...pts[i]); const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let j = 0; j <= n; j++) { a.px(lerp(x0, x1, j / n), lerp(y0, y1, j / n), '#ffb27a', true); a.px(lerp(x0, x1, j / n) + 1, lerp(y0, y1, j / n), '#0a1118'); } } };
    crack([[-24, -58], [-18, -50], [-21, -42], [-15, -30], [-19, -18]]);
    crack([[14, -60], [10, -48], [15, -38], [9, -26], [13, -12]]);
    crack([[4, -96], [7, -86], [4, -78], [8, -66]]);
  }
  // Weed and barnacles creep up from the base
  for (let i = 0; i < 11; i++) {
    const u = -30 + i * 5.6, v0 = -16 - hash(i, 21) * 26, l = 12 + hash(i, 22) * 16;
    const [x0, y0] = rot(u, v0), sway = Math.sin(ph + i) * 1.4;
    a.chain([[x0, y0, 1.7], [x0 + sway * 0.4, y0 + l * 0.5, 1.5], [x0 + sway, y0 + l, 0.8]], R.kelp, { z: 20, tone: (i % 3) * 0.05 - 0.04 });
  }
  for (const [u, v, r] of [[-26, -8, 3.4], [-19, -3, 2.7], [-29, -20, 2.4], [22, -6, 3], [15, -12, 2.3], [-22, -28, 2], [26, -22, 2.4], [-12, -7, 2.4], [2, -4, 3], [8, -14, 2]]) {
    const [x, y] = rot(u, v);
    a.ball(x, y, r, r * 0.92, R.bone, { z: 22, rz: r, tone: u > front ? -0.16 : -0.02 });
    a.px(x, y - 0.5, '#2b2a33'); if (r > 2.5) a.px(x + 1, y - 0.5, '#2b2a33');
  }

  // ---- the crab
  if (tuck < 0.6) {
    const cx = 104 - tuck * 34, cy = gy - 20 + bob;
    a.ball(cx - 6, cy + 2, 21, 12.5, R.crab, { z: 18, rz: 13, tone: -0.1, tex: (x, y) => (noise(x * 0.22, y * 0.22, 4) - 0.5) * 0.24 });
    a.ball(cx + 4, cy, 16, 12, R.crab, {
      z: 21, rz: 12, tone: 0.02,
      tex: (x, y) => (hash(Math.floor(x / 2), Math.floor(y / 2), 13) > 0.84 ? 0.18 : 0) + (noise(x * 0.3, y * 0.3, 6) - 0.5) * 0.2,
    });
    for (let i = 0; i < 5; i++) a.ball(cx + 6 + i * 2.6 - Math.abs(i - 2), cy - 10.4 + Math.abs(i - 2) * 0.9, 1.5, 1.7, R.crab, { z: 33, rz: 1, tone: 0.14 });
    for (let i = 0; i < 5; i++) { // mouthparts never stop
      const w = Math.sin(ph * 2 + i * 1.3) * 1.2;
      a.chain([[cx + 7 + i * 2.4, cy + 4, 1.7], [cx + 8 + i * 2.3 + w, cy + 11 - (i % 2) * 2, 0.9]], R.crabTip, { z: 35, tone: 0.02 + (i & 1) * 0.12 });
    }
    for (const [dx, dy, w] of [[40, -26, 0], [34, -42, 1.4]]) a.chain([[cx + 12, cy - 8, 0.9], [cx + dx * 0.62, cy + dy + Math.sin(ph + w) * 2, 0.62], [cx + dx, cy + dy * 0.6 + Math.cos(ph + w) * 3, 0.5]], R.crab, { z: 24, tone: 0.16 });
    for (const [ex, len, z, tn] of [[5, 21, 32, -0.08], [15, 18, 38, 0.08]]) {
      const tx = Math.round(cx + ex + Math.sin(ph + ex) * 1.2), ty = Math.round(cy - 4 - len);
      a.chain([[cx + ex - 1, cy - 7, 2.6], [tx, ty + 3, 2]], R.crab, { z, tone: tn, tex: banded });
      a.ball(tx + 0.5, ty - 0.5, 4.7, 4.9, R.ink, { z: z + 4, tone: 0.34 });
      a.map(tx - 1, ty - 3, ['.oo.', 'owwo', 'owwo', '.oo.'], { o: '#e8604c', w: '#ffe0b8' }, 'ow');
    }
  }
  [0, 1, 2].forEach((i) => leg(i, true));

  // ---- the great claw
  if (tuck < 0.95) {
    const sx = lerp(108, 84, tuck), sy = gy - 15 + bob;
    const ex = lerp(125, 90, tuck), ey = gy - 24 + bob - armUp * 0.7 + slam * 8;
    const wx = lerp(138, 94, tuck), wy = gy - 23 - armUp * 1.2 + slam * 8;
    a.limb(sx, sy, 5.6, ex, ey, 5.2, R.crab, { z: 40, tone: -0.04 });
    a.limb(ex, ey, 5.2, wx, wy, 4.8, R.crab, { z: 41, tone: 0.02, tex: banded });
    a.ball(ex, ey, 6, 5.8, R.crab, { z: 42, tone: 0.1 });
    claw(wx + 12 * tk, wy - 1 + slam * 2, 1.12 * (1 - tuck * 0.4), 44, 0.03, 0.18 + raise * 0.82);
  }
  return a.finish({ contact: 0.14 });
}
