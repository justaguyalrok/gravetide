// Draws every sprite and packs them into assets/sprites.png with a frame table.
//   node tools/art/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { encodePNG, TAU } from './pixel.mjs';
import { keeper } from './hero.mjs';
import * as foes from './foes.mjs';
import { belfry, BOSS_W, BOSS_H } from './boss.mjs';
import * as T from './things.mjs';
import { icon, ICONS, CHANGING } from './icons.mjs';
import { logo } from './logo.mjs';
import { titleLayers } from './title.mjs';
import { numerals, ripple, flame, cloud, fang } from './effects.mjs';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'assets');
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i / n, i));

// name -> { frames, ax, ay }   ax, ay: the point that sits on the entity's position
const set = {};
const add = (name, frames, ax, ay) => { set[name] = { frames, ax: ax ?? frames[0].w / 2, ay: ay ?? frames[0].h / 2 }; };
const foot = (name, frames, ax, up = 3) => add(name, frames, ax ?? frames[0].w / 2, frames[0].h - up);

foot('hero.idle', range(6, (t) => keeper({ t })), 16);
foot('hero.run', range(8, (t) => keeper({ t, mode: 'run' })), 16);
foot('hero.dash', [keeper({ mode: 'dash' })], 16);

for (const v of [0, 1, 2]) foot(`drowned${v}`, range(8, (t) => foes.drowned({ t, variant: v })), 15);
foot('skitter', range(6, (t) => foes.skitter({ t })));
foot('brute', range(8, (t) => foes.brute({ t })), 26);
foot('chorister', range(8, (t) => foes.chorister({ t })), 17, 4);
foot('chorister.sing', range(5, (t) => foes.chorister({ t: 0.1 + t, mode: 'sing' })), 17, 4);
foot('eel', range(8, (t) => foes.eel({ t })), 35, 4);
foot('eel.coil', range(4, (t) => foes.eel({ t, mode: 'coil' })), 35, 4);
foot('eel.lunge', range(3, (t) => foes.eel({ t, mode: 'lunge' })), 35, 4);
foot('jelly', range(8, (t) => foes.jelly({ t })), undefined, 5);
foot('thief', range(6, (t) => foes.skitter({ t, gold: true, k: 1.15 })));
foot('bosun', range(8, (t) => foes.drowned({ t, elite: true, k: 1.5 })), 22);
foot('oldbrute', range(8, (t) => foes.brute({ t, elite: true, k: 1.3 })), 40);
foot('choirmaster', range(8, (t) => foes.chorister({ t, elite: true, k: 1.45 })), 25, 6);
foot('choirmaster.sing', range(5, (t) => foes.chorister({ t: 0.1 + t, mode: 'sing', elite: true, k: 1.45 })), 25, 6);
foot('matriarch', range(8, (t) => foes.eel({ t, elite: true, k: 1.4 })), 49, 5);
foot('matriarch.coil', range(4, (t) => foes.eel({ t, mode: 'coil', elite: true, k: 1.4 })), 49, 5);
foot('matriarch.lunge', range(3, (t) => foes.eel({ t, mode: 'lunge', elite: true, k: 1.4 })), 49, 5);

for (let i = 0; i < 4; i++) foot(`prop.grave${i}`, [T.grave(i)]);
for (let i = 0; i < 3; i++) foot(`prop.rock${i}`, [T.rock(i)], undefined, 4);
for (let i = 0; i < 2; i++) { foot(`prop.kelp${i}`, [T.kelp(i)], undefined, 4); foot(`prop.rib${i}`, [T.rib(i)], i ? 22 : 10); }
foot('prop.post', [T.post()]);
foot('prop.candles', range(5, (t) => T.candles(t)));
foot('prop.angel', [T.angel()]);
foot('prop.anchor', [T.anchorProp()], undefined, 4);
foot('prop.boat', [T.boat()], undefined, 6);
foot('prop.pew', [T.pew()]);
foot('prop.fence', [T.fence()]);
for (let i = 0; i < 6; i++) add(`litter${i}`, [T.litter(i)]);
foot('creel', [T.creel()]);

for (let i = 0; i < 4; i++) add(`glass${i}`, range(6, (t) => T.glass(i, t)));
add('pearl', range(8, (t) => T.pearl(t)));
add('broth', range(6, (t) => T.broth(t)));
add('magnet', [T.magnet()]);
add('flare', range(4, (t) => T.flare(t)));

add('shot.harpoon', range(32, (t) => T.harpoon(t * TAU)));
add('shot.anchor', range(32, (t) => T.anchorShot(t * TAU)));
add('shot.keg', range(16, (t) => T.keg(t * TAU)));
for (const dark of [false, true]) add(dark ? 'shot.crow' : 'shot.gull', range(16, (g) => range(4, (f) => T.gull(g * TAU, f, dark))).flat());
add('shot.albatross', range(16, (g) => range(4, (f) => T.albatross(g * TAU, f))).flat());
for (let i = 0; i < 3; i++) add(`shot.jelly${i}`, range(6, (t) => T.moonjelly(t, i)));
add('shot.hymn', range(4, (t) => T.hymn(t)));
foot('spike', range(7, (t, i) => T.spike((i + 0.6) / 7)));
add('blast', range(9, (t) => T.blast(t, 84)));
add('blast.cold', range(9, (t) => T.blast(t, 84, true)));
add('blast.small', range(7, (t) => T.blast(t, 44)));
add('splash', range(7, (t) => T.splash((t * 7 + 0.5) / 7)), 15, 21);
for (const w of [12, 18, 26, 40, 60, 110]) { add(`shadow${w}`, [T.shadow(w)]); add(`ripple${w}`, range(4, (t) => ripple(w + 4, t))); }
foot('flame', range(8, (t) => flame(t)), 7, 2);
add('cloud', range(4, (t) => cloud(t)));
add('fang.up', [fang(false)], 5, 19);
add('fang.down', [fang(true)], 5, 0);
for (const s of ['plain', 'crit', 'mend', 'hurt']) add(`num.${s}`, numerals(s), 0, 0);

for (const name of ICONS) {
  const forms = CHANGING.includes(name) ? [0, 1, 2] : [0];
  add(`icon.${name}`, forms.map((f) => icon(name, 40, f)), 0, 0);
  add(`mini.${name}`, forms.map((f) => icon(name, 18, f)), 0, 0);
}
for (const s of ['dry', 'lit', 'wet']) add(`logo.${s}`, [logo(s)], 0, 0);

// ------------------------------------------------------------------ packing

function pack(entries, width) {
  const rects = [];
  for (const [name, s] of entries) s.frames.forEach((f, i) => {
    rects.push({ name, i, f, layer: 'f' });
    if (f.glow) rects.push({ name, i, f, layer: 'g' });
  });
  rects.sort((a, b) => b.f.h - a.f.h || b.f.w - a.f.w);
  let x = 0, y = 0, row = 0;
  for (const r of rects) {
    if (x + r.f.w + 1 > width) { x = 0; y += row + 1; row = 0; }
    r.x = x; r.y = y;
    x += r.f.w + 1;
    row = Math.max(row, r.f.h);
  }
  const H = y + row, img = new Uint8ClampedArray(width * H * 4);
  for (const { f, x: X, y: Y, layer } of rects) {
    const src = layer === 'f' ? f.rgba : f.glow;
    for (let j = 0; j < f.h; j++) img.set(src.subarray(j * f.w * 4, (j + 1) * f.w * 4), ((Y + j) * width + X) * 4);
  }
  const table = {};
  for (const [name, s] of entries) table[name] = { w: s.frames[0].w, h: s.frames[0].h, ax: Math.round(s.ax), ay: Math.round(s.ay), f: [], g: null };
  for (const r of rects) {
    const t = table[r.name];
    if (r.layer === 'g') { t.g = t.g || []; t.g[r.i] = [r.x, r.y]; } else t.f[r.i] = [r.x, r.y];
  }
  return { w: width, h: H, png: encodePNG(width, H, img), table };
}

const main = pack(Object.entries(set), 1536);

const bossSet = {};
for (const hurt of [false, true]) {
  const p = hurt ? 'hurt.' : '';
  const b = (name, frames) => { bossSet[p + name] = { frames, ax: 84, ay: BOSS_H - 5 }; };
  b('walk', range(8, (t) => belfry({ t, hurt, bell: Math.sin(t * TAU) * 0.16 })));
  b('slam', [[0.4, 0], [0.85, 0], [1, 0], [0.4, 0.5], [0, 1], [0, 0.7], [0, 0.3]].map(([raise, slam]) => belfry({ raise, slam, walk: 0, hurt })));
  b('toll', range(8, (t) => belfry({ walk: 0, raise: 0.25, bell: Math.sin(t * TAU) * 0.55, glow: 0.8, hurt })));
  b('tuck', [0.35, 0.7, 1].map((tuck) => belfry({ tuck, walk: 0, glow: 0.4 + tuck * 0.5, hurt })));
  b('vigil', range(4, (t) => belfry({ tuck: 1, walk: 0, glow: 1, bell: Math.sin(t * TAU) * 0.5, hurt })));
}
const boss = pack(Object.entries(bossSet), BOSS_W * 10 + 10);

const js = (o) => JSON.stringify(o).replace(/"([a-z]+)":/g, '$1:').replace(/\},/g, '},\n  ');
fs.writeFileSync(path.join(OUT, 'sprites.png'), main.png);
fs.writeFileSync(path.join(OUT, 'boss.png'), boss.png);
const layers = titleLayers();
for (const [name, l] of Object.entries(layers.images)) fs.writeFileSync(path.join(OUT, `title-${name}.png`), encodePNG(l.w, l.h, l.rgba));
// The flame on its own, side by side, for the stylesheet to animate.
{
  const f = set.flame.frames, w = f[0].w, h = f[0].h, strip = new Uint8ClampedArray(w * f.length * h * 4);
  f.forEach((a, i) => { for (let y = 0; y < h; y++) strip.set(a.rgba.subarray(y * w * 4, (y + 1) * w * 4), (y * w * f.length + i * w) * 4); });
  fs.writeFileSync(path.join(OUT, 'flame.png'), encodePNG(w * f.length, h, strip));
}
// For the browser tab
{ const tab = icon('lamp', 32, 0); fs.writeFileSync(path.join(OUT, 'icon.png'), encodePNG(tab.w, tab.h, tab.rgba)); }
fs.writeFileSync(path.join(OUT, 'sprites.js'), `// Written by tools/art/build.mjs. Do not edit by hand.
// f: [x, y] of each frame; g: matching light-emitting pixels; ax, ay: anchor.
(window.GT = window.GT || {}).spriteTable = {
  main: ${js(main.table)},
  boss: ${js(boss.table)},
  title: ${JSON.stringify(layers.meta)},
};
`);
console.log(`sprites ${main.w}x${main.h} ${(main.png.length / 1024) | 0}KB, boss ${boss.w}x${boss.h} ${(boss.png.length / 1024) | 0}KB, ${Object.keys(main.table).length} sprites`);
