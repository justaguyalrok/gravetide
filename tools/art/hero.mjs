import { Art, TAU, lerp } from './pixel.mjs';
import { R } from './palette.mjs';

// The keeper: oilskin coat, sou'wester, coral scarf and a lamp on a crook.
// Feet stand at (16, 37) in a 40 x 40 frame.
export function keeper({ t = 0, mode = 'idle' } = {}) {
  const a = new Art(40, 40);
  const ph = t * TAU;
  const run = mode === 'run', dash = mode === 'dash', fall = mode === 'fall';
  const bob = run ? -Math.abs(Math.sin(ph)) * 1.7 : dash ? 1 : Math.sin(ph) * 0.45 + 0.2;
  const lean = run ? 1 : dash ? 3 : 0;
  const gx = 16, gy = 37;
  const top = gy - 21 + bob;      // shoulder line
  const sway = run ? Math.sin(ph * 2 + 0.6) * 0.8 : Math.sin(ph) * 0.3;

  // Legs
  const leg = (p, side, z) => {
    let fx, fy;
    if (run) { fx = gx + Math.cos(p) * 4.2; fy = gy - 1.4 - Math.max(0, Math.sin(p)) * 3.6; }
    else if (dash) { fx = gx + (side > 0 ? 5 : -5); fy = gy - (side > 0 ? 1.4 : 3); }
    else { fx = gx + side * 2.4; fy = gy - 1.4; }
    a.group(() => {
      a.limb(gx + side * 1.6, gy - 8 + bob * 0.5, 1.7, fx, fy, 1.5, R.leather, { z });
      a.limb(fx - 0.4, fy + 0.3, 1.3, fx + 1.8, fy + 0.6, 1.05, R.leather, { z: z + 0.2, tone: 0.06 });
    });
  };
  leg(ph + Math.PI, -1, -6);
  leg(ph, 1, -4);

  // Scarf tail, always a beat behind the body
  const w1 = Math.sin(ph * (run ? 2 : 1) - 1), w2 = Math.sin(ph * (run ? 2 : 1) - 2.2);
  const back = run ? 1 : dash ? 1.5 : 0.35;
  a.chain([
    [gx - 2 + lean, top + 0.6, 1.5],
    [gx - 6 - back * 2 + lean, top + 1.6 + w1 * 0.9 * back + (1 - back) * 2.4, 1.35],
    [gx - 8 - back * 5 + lean, top + 2.4 + w2 * 1.6 * back + (1 - back) * 5.4, 0.9],
  ], R.coral, { z: -2, tone: -0.14 });

  // Coat
  const hem = gy - 4.6 + bob * 0.4;
  a.body(top, hem, (v) => {
    const flare = lerp(4.4, 7.1, Math.pow(v, 0.8));
    const drift = (1 - v) * lean + (run || dash ? -v * v * (dash ? 3.4 : 1.8) : 0) + sway * v * v;
    return [gx - flare + drift - (run ? v * 0.8 : 0), gx + flare * 0.92 + drift];
  }, R.oilskin, {
    z: 0, rz: 5, tone: -0.02, lean: -0.18,
    tex: (x, y, u, v) => (v > 0.4 && Math.abs(u - 0.38 - sway * 0.05) < 0.09 ? -0.3 : 0) + (v > 0.55 && Math.abs(u + 0.42) < 0.09 ? -0.16 : 0) + (v > 0.9 ? -0.1 : 0),
  });
  a.px(gx + 2.6 + lean * 0.7, top + 5, '#fff0a6');
  a.px(gx + 2.8 + lean * 0.5, top + 8, '#dd9d2c');

  // Head
  const hx = Math.round(gx + 0.8 + lean * 1.25), hy = Math.round(top - 5.6 + (run ? Math.sin(ph * 2) * 0.35 : 0));
  a.ball(hx + 1.2, hy + 1.4, 4.4, 4.8, R.skin, { z: 5, rz: 4, tone: 0.1 });
  a.limb(hx - 3.2, hy + 6, 1.6, hx + 3.4, hy + 6.3, 1.6, R.coral, { z: 7, tone: -0.12 });
  // Sou'wester: short in front, long down the back
  a.ball(hx - 0.7, hy - 3, 5, 4.3, R.oilskin, { z: 10, rz: 5, tone: 0, cut: (x, y) => y > 2.2 });
  a.poly([[hx - 8, hy + 3.2], [hx - 5.6, hy - 1.7], [hx + 5.2, hy - 2.4], [hx + 7.6, hy - 1], [hx + 7.4, hy + 0.1], [hx - 2.6, hy + 0.1], [hx - 4.2, hy + 1.6], [hx - 6.6, hy + 4.4]], R.oilskin,
    { z: 12, shade: (x, y) => (y + 0.5 > hy - 0.9 + (x < hx - 3 ? (hx - 3 - x) * 0.75 : 0) ? 0.3 : 0.74) });
  if (!fall) {
    for (const ex of [2, 5]) { a.px(hx + ex, hy + 2, '#2a1018'); a.px(hx + ex, hy + 3, '#2a1018'); }
    a.px(hx + 3, hy + 4, '#dd6655');
  }

  // Crook and lamp
  const sx = gx + 9 + lean * 1.4, sy = top + 5 + (run ? Math.sin(ph * 2 + 1) * 0.6 : 0);
  const tilt = dash ? 4 : run ? 1.4 : 0.6;
  const tx = sx + tilt, ty = sy - 16.5;
  a.limb(sx - tilt * 0.75, sy + 13.4, 0.72, tx, ty, 0.72, R.wood, { z: 6, tone: 0.08 });
  a.chain([[tx, ty, 0.72], [tx + 1.4, ty - 1.6, 0.72], [tx + 3.4, ty - 1.4, 0.72], [tx + 4.4, ty + 0.2, 0.72]], R.wood, { z: 6, tone: 0.12 });
  const sw = run ? Math.sin(ph * 2 - 0.8) * 1.1 : dash ? -2 : Math.sin(ph - 0.6) * 0.5;
  const lx = Math.round(tx + 4.4 + sw), ly = Math.round(ty + 1.6);
  a.map(lx - 2, ly, [
    '..b..',
    '.bBb.',
    'bgggb',
    'bgwgb',
    'bgwgb',
    '.bBb.',
  ], { b: '#8b5e28', B: '#ecce73', g: '#fbdb74', w: '#ffffff' }, 'gw');

  // Sleeve and glove in front of the staff
  a.group(() => {
    a.limb(gx + 2.4 + lean, top + 2.4, 2.4, gx + 5.6 + lean, top + 6.2, 2.2, R.oilskin, { z: 8, tone: 0.06 });
    a.limb(gx + 5.6 + lean, top + 6.2, 2.2, sx - 1.4, sy + 1, 1.9, R.oilskin, { z: 9, tone: 0.04 });
  });
  a.ball(sx + 0.1, sy + 0.8, 1.7, 1.7, R.leather, { z: 13, tone: 0.22 });

  return a.finish();
}
