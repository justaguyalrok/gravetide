// Draws every sprite and packs them into assets/sprites.png with a frame table.
//   node tools/art/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { encodePNG, TAU } from './pixel.mjs';
import { keeper } from './hero.mjs';
import * as foes from './foes.mjs';
import { belfry, BOSS_W, BOSS_H } from './boss.mjs';
import * as H from './hulks.mjs';
import * as F from './frozen.mjs';
import { adrift, beached, ADRIFT, BEACHED } from './patience.mjs';
import * as M from './mile.mjs';
import * as P from './promenade.mjs';
import { frame as cut, turning, boot, whole, WHOLE, FRAMES } from './lamplighter.mjs';
import * as T from './things.mjs';
import { icon, ICONS, CHANGING } from './icons.mjs';
import { logo } from './logo.mjs';
import { postcards, VIEW } from './postcards.mjs';
import { titleLayers } from './title.mjs';
import { numerals, ripple, flame, cloud, fang, FANGS } from './effects.mjs';
import { PIECES, turned } from './pieces.mjs';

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

// The Winter Hulks: who walks there, and what stands about
for (const v of [0, 1, 2]) foot(`winterer${v}`, range(8, (t) => F.winterer({ t, variant: v })), 15);
foot('haniver', range(6, (t) => F.haniver({ t })));
foot('trypot', range(8, (t) => F.trypot({ t })), 31);
foot('harpooner', range(8, (t) => F.harpooner({ t })), 20);
foot('harpooner.cast', [F.harpooner({ pull: 0.35 }), F.harpooner({ pull: 0.7 }), F.harpooner({ pull: 1 }), F.harpooner({ thrown: 1 }), F.harpooner({ thrown: 0.5 })], 20);
foot('breath', range(8, (t) => F.breath({ t })), 21, 5);
for (const old of [false, true]) {
  const name = old ? 'unicorn' : 'narwhal', k = old ? 1.45 : 1;
  foot(name, range(6, (t) => F.narwhal({ t, k, old })), Math.round(20 * k));
  foot(`${name}.up`, [0.25, 0.55, 0.85].map((up) => F.narwhal({ up, k, old })), Math.round(20 * k));
}
foot('flenser', range(8, (t) => F.flenser({ t })), 40);
foot('flenser.coil', [F.flenser({ wind: 0.4 }), F.flenser({ wind: 0.75 }), F.flenser({ wind: 1 })], 40);
foot('flenser.cut', [F.flenser({ cut: 0.5 }), F.flenser({ cut: 0.85 }), F.flenser({ cut: 1 })], 40);
foot('whitebear', range(8, (t) => F.whitebear({ t })), 48);
foot('whitebear.coil', range(3, (t) => F.whitebear({ mode: 'coil', t: t * 1.5 })), 48);
foot('whitebear.lunge', range(6, (t) => F.whitebear({ mode: 'lunge', t })), 48);
foot('whitebear.rest', range(4, (t) => F.whitebear({ mode: 'rest', t })), 48);
foot('figurehead', range(8, (t) => F.figurehead({ t })), 28, 7);
foot('figurehead.sing', range(5, (t) => F.figurehead({ mode: 'sing', t: 0.1 + t })), 28, 7);
for (let i = 0; i < 3; i++) { foot(`prop.mast${i}`, [H.mast(i)], [36, 13, 18][i], 6); foot(`prop.ridge${i}`, [H.ridge(i)], undefined, 5); }
for (let i = 0; i < 2; i++) { foot(`prop.crates${i}`, [H.crates(i)], undefined, 5); foot(`prop.drift${i}`, [H.drift(i)], undefined, 2); }
foot('prop.jaws', [H.jaws()], undefined, 6);
foot('prop.skull', [H.skull()], undefined, 6);
foot('prop.tent', [H.tent()], undefined, 6);
foot('prop.sledge', [H.sledge()], undefined, 6);
foot('prop.lantern', range(5, (t) => H.lantern(t)), 9, 5);
foot('prop.cairn', [H.cairn()], undefined, 5);
foot('prop.irons', [H.irons()], undefined, 5);
foot('prop.capstan', [H.capstan()], undefined, 5);
for (let i = 0; i < 6; i++) add(`scrap${i}`, [H.scrap(i)]);
foot('cask', [H.cask()], undefined, 4);
add('shot.spear', range(32, (t) => H.spear(t * TAU)));
add('shot.shard', range(32, (t) => H.shard(t * TAU)));
foot('shot.stuck', [H.stuck()], 13);
for (let i = 0; i < 3; i++) foot(`shot.icicle${i}`, [H.icicle(i)], 11, [6, 10, 3][i]);
for (let i = 0; i < 2; i++) foot(`shot.stump${i}`, [H.stump(i)], 15);

// The Unlit Mile: the same
for (const v of [0, 1, 2]) { foot(`stroller${v}`, range(8, (t) => P.stroller({ t, variant: v })), v === 1 ? 20 : 15); foot(`balloon${v}`, range(8, (t) => P.balloon({ t, variant: v })), 14, 2); }
foot('moth', range(6, (t) => P.moth({ t })), 18, 6);
foot('machine', range(8, (t) => P.machine({ t })), 34);
foot('photographer', range(8, (t) => P.photographer({ t })), 18);
foot('photographer.cast', [P.photographer({ pose: 0.3 }), P.photographer({ pose: 0.7 }), P.photographer({ pose: 1 }), P.photographer({ flash: 1 }), P.photographer({ flash: 0.4 })], 18);
foot('rider', range(8, (t) => P.rider({ t })), 32);
foot('rider.coil', range(3, (t) => P.rider({ t, mode: 'ring' })), 32);
foot('rider.lunge', range(4, (t) => P.rider({ t, mode: 'rush' })), 32);
foot('apprentice', range(8, (t) => P.apprentice({ t })), 44);
foot('apprentice.hook', [0.2, 0.6, 1].map((t) => P.apprentice({ mode: 'hook', t })), 44);
foot('apprentice.coil', [0.3, 0.7, 1].map((t) => P.apprentice({ mode: 'coil', t })), 44);
foot('apprentice.vault', [0.1, 0.4, 0.7, 1].map((t) => P.apprentice({ mode: 'vault', t })), 44);
foot('apprentice.rest', range(4, (t) => P.apprentice({ mode: 'rest', t })), 44);
foot('omnibus', range(8, (t) => P.omnibus({ t })), 96);
foot('omnibus.halt', [P.omnibus({ halt: true })], 96);
foot('clairvoyant', range(8, (t) => P.clairvoyant({ t })), 38, 7);
foot('clairvoyant.deal', range(5, (t) => P.clairvoyant({ mode: 'deal', t: 0.1 + t })), 38, 7);
foot('galloper', range(8, (t) => P.galloper({ t })), 54);
foot('galloper.coil', [0.2, 0.6, 1].map((t) => P.galloper({ mode: 'rear', t })), 54);
foot('galloper.lunge', range(4, (t) => P.galloper({ mode: 'leap', t })), 54);
foot('galloper.rest', range(4, (t) => P.galloper({ mode: 'rest', t })), 54);
for (let i = 0; i < 3; i++) { foot(`prop.lamp${i}`, [M.lamp(i)], 22, 5); foot(`prop.lit${i}`, range(4, (t) => M.lamp(i, t)), 22, 5); foot(`prop.deckchair${i}`, [M.deckchair(i)], undefined, 4); foot(`prop.rail${i}`, [M.rail(i)], undefined, 4); }
for (let i = 0; i < 2; i++) { foot(`prop.bench${i}`, [M.bench(i)], undefined, 5); foot(`prop.planter${i}`, [M.planter(i)], undefined, 5); }
foot('prop.bollard', [M.bollard()], undefined, 4);
foot('prop.telescope', [M.telescope()], 15, 4);
foot('prop.postbox', [M.postbox()], undefined, 4);
foot('prop.kiosk', [M.kiosk()], undefined, 6);
foot('prop.booth', [M.booth()], undefined, 5);
foot('prop.bandstand', [M.bandstand()], 70, 8);
foot('prop.automaton', range(5, (t) => M.automaton(t)), undefined, 4);
foot('prop.luggage', [M.luggage()], undefined, 5);
foot('prop.swan', [M.swan()], undefined, 5);
foot('prop.milestone', [M.milestone()], undefined, 4);
for (let i = 0; i < 6; i++) add(`sweeping${i}`, [M.sweeping(i)]);
foot('hamper', [M.hamper()], undefined, 4);
for (const face of [0, 1]) add(`shot.card${face}`, range(16, (t) => M.card(t * TAU, face)));
add('shot.mantle', range(4, (t) => M.mantle(t)), 10, 20);

for (let i = 0; i < 4; i++) add(`glass${i}`, range(6, (t) => T.glass(i, t)));
add('pearl', range(8, (t) => T.pearl(t)));
add('broth', range(6, (t) => T.broth(t)));
add('magnet', [T.magnet()]);
add('flare', range(4, (t) => T.flare(t)));

for (const deep of [false, true]) add(deep ? 'shot.hook' : 'shot.harpoon', range(32, (t) => T.harpoon(t * TAU, deep)));
for (let i = 0; i < 3; i++) add(`shot.anchor${i}`, range(32, (t) => T.anchorShot(t * TAU, i)));
add('shot.keg', range(16, (t) => T.keg(t * TAU)));
for (const dark of [false, true]) add(dark ? 'shot.crow' : 'shot.gull', range(16, (g) => range(4, (f) => T.gull(g * TAU, f, dark))).flat());
add('shot.albatross', range(16, (g) => range(4, (f) => T.albatross(g * TAU, f))).flat());
for (let i = 0; i < 3; i++) add(`shot.jelly${i}`, range(6, (t) => T.moonjelly(t, i)));
add('shot.hymn', range(4, (t) => T.hymn(t)));
foot('spike', range(7, (t, i) => T.spike((i + 0.6) / 7)));
for (const w of [12, 18, 60]) add(`shadow${w}`, [T.shadow(w)]); // under whatever flies; for those who stand on the ground see js/render/floor.js
add('ripple18', range(4, (t) => ripple(22, t)));
add('cloud', range(4, (t) => cloud(t)));
FANGS.forEach(([w, h], i) => { add(`fang.up${i}`, [fang(false, i)], w >> 1, h - 1); add(`fang.down${i}`, [fang(true, i)], w >> 1, 0); });
for (const s of ['plain', 'crit', 'mend', 'hurt']) add(`num.${s}`, numerals(s), 0, 0);

for (const name of ICONS) {
  const forms = CHANGING.includes(name) ? [0, 1, 2] : [0];
  add(`icon.${name}`, forms.map((f) => icon(name, 40, f)), 0, 0);
  add(`mini.${name}`, forms.map((f) => icon(name, 18, f)), 0, 0);
}
for (const s of ['dry', 'lit', 'wet']) add(`logo.${s}`, [logo(s)], 0, 0);
for (const name of Object.keys(PIECES)) add(`bit.${name}`, turned(name));

// ------------------------------------------------------------------ packing

// The part of a sprite that gives off light in any of its frames, as x, y, w, h. For most of them it is a pair of eyes.
function lit(frames) {
  let l = Infinity, t = Infinity, r = -1, b = -1;
  for (const f of frames) if (f.glow) for (let i = 0; i < f.w * f.h; i++) if (f.glow[i * 4 + 3]) { const x = i % f.w, y = (i / f.w) | 0; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
  return r < 0 ? null : [l, t, r - l + 1, b - t + 1];
}
function pack(entries, width) {
  const rects = [], glows = {};
  for (const [name, s] of entries) {
    const g = (glows[name] = lit(s.frames));
    s.frames.forEach((f, i) => {
      rects.push({ name, i, f, layer: 'f' });
      if (!g) return;
      const [l, t, w, h] = g, rgba = new Uint8ClampedArray(w * h * 4);
      if (f.glow) for (let y = 0; y < h; y++) rgba.set(f.glow.subarray(((t + y) * f.w + l) * 4, ((t + y) * f.w + l + w) * 4), y * w * 4);
      rects.push({ name, i, f: { w, h, rgba }, layer: 'g' });
    });
  }
  rects.sort((a, b) => b.f.h - a.f.h || b.f.w - a.f.w);
  let x = 0, y = 0, row = 0;
  for (const r of rects) {
    if (x + r.f.w + 1 > width) { x = 0; y += row + 1; row = 0; }
    r.x = x; r.y = y;
    x += r.f.w + 1;
    row = Math.max(row, r.f.h);
  }
  const H = y + row, img = new Uint8ClampedArray(width * H * 4);
  for (const { f, x: X, y: Y } of rects) {
    for (let j = 0; j < f.h; j++) img.set(f.rgba.subarray(j * f.w * 4, (j + 1) * f.w * 4), ((Y + j) * width + X) * 4);
  }
  const table = {};
  for (const [name, s] of entries) table[name] = { w: s.frames[0].w, h: s.frames[0].h, ax: Math.round(s.ax), ay: Math.round(s.ay), f: [], g: null };
  for (const r of rects) {
    const t = table[r.name];
    if (r.layer === 'g') { t.g = t.g || { w: r.f.w, h: r.f.h, ax: t.ax - glows[r.name][0], ay: t.ay - glows[r.name][1], f: [] }; t.g.f[r.i] = [r.x, r.y]; } else t.f[r.i] = [r.x, r.y];
  }
  return { w: width, h: H, png: encodePNG(width, H, img), table };
}

// Whatever walks has a sheet of its own, because the game makes tinted copies of the whole of it:
// for bodies that are struck, burning, chilled or charred. One sheet for each place.
const PARISH = /^(hero|drowned|skitter|brute|chorister|eel|jelly|thief|bosun|oldbrute|choirmaster|matriarch)/;
const HULKS = /^(winterer|haniver|trypot|harpooner|breath|narwhal|unicorn|flenser|whitebear|figurehead)/;
const MILE = /^(stroller|moth|machine|photographer|rider|balloon|apprentice|omnibus|clairvoyant|galloper)/;
const walks = (name) => PARISH.test(name) || HULKS.test(name) || MILE.test(name);
const main = pack(Object.entries(set).filter(([name]) => !walks(name)), 1536);
const walkers = pack(Object.entries(set).filter(([name]) => PARISH.test(name)), 1024);
const frozen = pack(Object.entries(set).filter(([name]) => HULKS.test(name)), 1024);
const promenade = pack(Object.entries(set).filter(([name]) => MILE.test(name)), 1536);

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

const whale = {};
for (const hurt of [false, true]) {
  const p = hurt ? 'hurt.' : '', on = (name, frames, ax, ay) => { whale[p + name] = { frames, ax, ay }; };
  const sea = (name, frames) => on(name, frames, 96, ADRIFT[1] - 3), ice = (name, frames) => on(name, frames, 118, BEACHED[1] - 6);
  sea('adrift', range(6, (t) => adrift({ t, hurt })));
  sea('aim', range(3, (t) => adrift({ t, hurt, raise: 1 })));
  sea('ram', range(4, (t) => adrift({ t, hurt, fill: 1, brow: 1 })));
  ice('beached', range(5, (t) => beached({ t, hurt })));
  ice('gape', [0.35, 0.75, 1, 0.5].map((gape) => beached({ gape, hurt })));
}
const patience = pack(Object.entries(whale), BEACHED[0] * 7 + 7);

// He comes in pieces: see lamplighter.mjs
const man = {};
{
  const on = (name, frames, ax, ay) => { man[name] = { frames, ax, ay }; }, whole = (name, what, frames) => on(name, frames, FRAMES[what].x, FRAMES[what].y);
  for (const hurt of [false, true]) {
    const p = hurt ? 'hurt.' : '';
    whole(p + 'coat', 'coat', range(6, (t) => cut('coat', { t, hurt }))); whole(p + 'open', 'coat', [0.35, 0.7, 1].map((open) => cut('coat', { open, hurt, t: open }))); whole(p + 'cape', 'cape', range(6, (t) => cut('cape', { t, hurt })));
    whole(p + 'head', 'head', range(6, (t) => cut('head', { t, hurt }))); whole(p + 'out', 'head', [cut('head', { mode: 'out', hurt })]); whole(p + 'glare', 'head', range(3, (t) => cut('head', { mode: 'glare', t, hurt })));
    for (const part of [0, 1]) on(`${p}arm${part}`, range(32, (t) => turning('arm', t * TAU, part, hurt)), part ? 36 : 33, part ? 36 : 33);
  }
  on('hook', range(32, (t) => turning('hook', t * TAU)), 22, 22); on('boot', [boot()], 8, 8);
}
const lamplighter = pack(Object.entries(man), 1024);

// The same bodies once more, as rows of letters. A page opened straight from the disk may show a
// picture but not read it, and the game has to know every pixel of a body to take it apart.
//   space, then a letter: that many empty pixels; ! then two letters: so many of one colour; else one pixel
const letter = (n) => String.fromCharCode(n < 57 ? 35 + n : 36 + n); // everything from # to ~ but the backslash
function spell(frame, colours) {
  const n = frame.w * frame.h, d = frame.rgba, at = (i) => (d[i * 4 + 3] ? (d[i * 4] << 16) | (d[i * 4 + 1] << 8) | d[i * 4 + 2] : -1);
  let out = '';
  for (let i = 0; i < n;) {
    const c = at(i);
    let run = 1;
    while (run < 90 && i + run < n && at(i + run) === c) run++;
    if (c < 0) { if (i + run < n) out += ' ' + letter(run); } else {
      if (!colours.includes(c)) colours.push(c);
      const l = letter(colours.indexOf(c));
      out += run > 3 ? '!' + letter(run) + l : l.repeat(run);
    }
    i += run;
  }
  if (colours.length > 91) throw new Error('too many colours to spell out');
  return out;
}
// The same pictures in the n commonest of their colours; left alone if they have no more than that.
function fewer(frames, n) {
  const count = new Map(), at = (d, i) => (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
  for (const { rgba: d } of frames) for (let i = 0; i < d.length; i += 4) if (d[i + 3]) count.set(at(d, i), (count.get(at(d, i)) || 0) + 1);
  if (count.size <= n) return frames;
  const kept = [...count].sort((a, b) => b[1] - a[1]).slice(0, n).map(([c]) => c), far = (a, b) => ((a >> 16) - (b >> 16)) ** 2 + ((a >> 8 & 255) - (b >> 8 & 255)) ** 2 + ((a & 255) - (b & 255)) ** 2;
  const to = new Map([...count.keys()].map((c) => [c, kept.includes(c) ? c : kept.reduce((a, b) => (far(b, c) < far(a, c) ? b : a))]));
  return frames.map((f) => {
    const d = f.rgba, rgba = d.slice();
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]) { const c = to.get(at(d, i)); rgba[i] = c >> 16; rgba[i + 1] = (c >> 8) & 255; rgba[i + 2] = c & 255; }
    return { ...f, rgba };
  });
}
const bodies = {};
const take = (name, s) => { const colours = [], f = fewer(s.frames, 90).map((a) => spell(a, colours)); bodies[name] = { w: s.frames[0].w, h: s.frames[0].h, ax: Math.round(s.ax), ay: Math.round(s.ay), c: colours.map((c) => c.toString(16).padStart(6, '0')).join(''), f }; };
for (const [name, s] of Object.entries(set)) if (walks(name) && !/^hero\.(run|dash)/.test(name)) take(name, s);
take('belfry', { ...bossSet['hurt.tuck'], frames: bossSet['hurt.tuck'].frames.slice(-1) });
take('patience', { ...whale['hurt.beached'], frames: whale['hurt.beached'].frames.slice(0, 1) });
take('lamplighter', { frames: [whole({ hurt: true })], ax: 74, ay: WHOLE[1] - 4 });
const bodiesJs = `// Written by tools/art/build.mjs. Do not edit by hand.
// Every pixel of whatever can die, so that it can come apart: see js/render/remains.js.
(window.GT = window.GT || {}).bodies = ${JSON.stringify(bodies).replace(/"(w|h|ax|ay|c|f)":/g, '$1:').replace(/\]\},/g, ']},\n  ')};
`;
fs.writeFileSync(path.join(OUT, 'bodies.js'), bodiesJs);

const js = (o) => JSON.stringify(o).replace(/"([a-z]+)":/g, '$1:').replace(/\},/g, '},\n  ');
fs.writeFileSync(path.join(OUT, 'sprites.png'), main.png);
fs.writeFileSync(path.join(OUT, 'walkers.png'), walkers.png);
fs.writeFileSync(path.join(OUT, 'frozen.png'), frozen.png);
fs.writeFileSync(path.join(OUT, 'promenade.png'), promenade.png);
fs.writeFileSync(path.join(OUT, 'boss.png'), boss.png);
fs.writeFileSync(path.join(OUT, 'patience.png'), patience.png);
fs.writeFileSync(path.join(OUT, 'lamplighter.png'), lamplighter.png);
const layers = titleLayers();
for (const [name, l] of Object.entries(layers.images)) fs.writeFileSync(path.join(OUT, `title-${name}.png`), encodePNG(l.w, l.h, l.rgba));
// The views for the screen that asks where to go, one under another: what lies behind to the left, what stands before to the right.
const cards = Object.entries(postcards()), album = new Uint8ClampedArray(VIEW.w * 2 * VIEW.h * cards.length * 4);
cards.forEach(([, c], i) => [c.back, c.front].forEach((s, side) => { for (let y = 0; y < VIEW.h; y++) album.set(s.rgba.subarray(y * VIEW.w * 4, (y + 1) * VIEW.w * 4), ((i * VIEW.h + y) * 2 + side) * VIEW.w * 4); }));
fs.writeFileSync(path.join(OUT, 'postcards.png'), encodePNG(VIEW.w * 2, VIEW.h * cards.length, album));
const views = Object.fromEntries(cards.map(([id, { back, front, ...rest }], i) => [id, { top: i * VIEW.h, ...rest }]));
// The flame on its own, side by side, for the stylesheet to animate.
{
  const f = range(8, (t) => flame(t)), w = f[0].w, h = f[0].h, strip = new Uint8ClampedArray(w * f.length * h * 4);
  f.forEach((a, i) => { for (let y = 0; y < h; y++) strip.set(a.rgba.subarray(y * w * 4, (y + 1) * w * 4), (y * w * f.length + i * w) * 4); });
  fs.writeFileSync(path.join(OUT, 'flame.png'), encodePNG(w * f.length, h, strip));
}
// For the browser tab
{ const tab = icon('lamp', 32, 0); fs.writeFileSync(path.join(OUT, 'icon.png'), encodePNG(tab.w, tab.h, tab.rgba)); }
fs.writeFileSync(path.join(OUT, 'sprites.js'), `// Written by tools/art/build.mjs. Do not edit by hand.
// f: [x, y] of each frame; ax, ay: anchor; g: the part that gives off light, cropped, with an anchor of its own.
(window.GT = window.GT || {}).spriteTable = {
  main: ${js(main.table)},
  walkers: ${js(walkers.table)},
  frozen: ${js(frozen.table)},
  promenade: ${js(promenade.table)},
  boss: ${js(boss.table)},
  patience: ${js(patience.table)},
  lamplighter: ${js(lamplighter.table)},
  title: ${JSON.stringify(layers.meta)},
  postcards: ${JSON.stringify({ ...VIEW, views })},
};
`);
console.log(`sprites ${main.w}x${main.h} ${(main.png.length / 1024) | 0}KB, walkers ${walkers.w}x${walkers.h} ${(walkers.png.length / 1024) | 0}KB, frozen ${frozen.w}x${frozen.h} ${(frozen.png.length / 1024) | 0}KB, promenade ${promenade.w}x${promenade.h} ${(promenade.png.length / 1024) | 0}KB, patience ${patience.w}x${patience.h} ${(patience.png.length / 1024) | 0}KB, lamplighter ${lamplighter.w}x${lamplighter.h} ${(lamplighter.png.length / 1024) | 0}KB, boss ${boss.w}x${boss.h} ${(boss.png.length / 1024) | 0}KB, bodies ${(bodiesJs.length / 1024) | 0}KB, ${Object.keys(main.table).length} sprites`);
