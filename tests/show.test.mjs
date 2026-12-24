// Whether everything there is can be shown: whatever has no looks yet is named here, rather than by a night that stops.
// How any of it looks, only an eye can say.  node --test tests/show.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadPage, stage, element } from './page.mjs';
import { makeBot, pickCard } from './bot.mjs';

const GT = await loadPage();
GT.terrain.init(11); GT.ice.init(11);
for (const painter of Object.values(GT.grounds)) painter.build(11);
const places = Object.values(GT.places), W = 640, H = 360;
const colour = (c) => Array.isArray(c) && c.length === 3 && c.every((v) => v >= 0 && v <= 255);

test('every place has a scene, with a colour and a weather for whoever leads its tides', () => {
  for (const { id, kinds } of places) {
    const s = GT.scenes[id];
    assert.ok(s, id);
    assert.ok(s.hours.length > 3 && s.hours.every(([at, c], i) => colour(c) && (!i || at > s.hours[i - 1][0])), `${id}: hours`);
    assert.ok(s.hours[0][0] === 0 && s.hours.at(-1)[0] >= 900, `${id}: from the first moment to the last`);
    assert.equal(s.tides.length, 6, `${id}: five tides and the bell`);
    for (const kind of kinds) { assert.ok(colour(s.led[kind]), `${id}: the sky of ${kind}`); assert.ok(s.tides[s.brings[kind]], `${id}: the weather of ${kind}`); }
    assert.ok(colour(s.bell) && colour(s.morning.sky) && colour(s.morning.lift) && colour(s.morning.shafts) && colour(s.morning.wash), `${id}: bell and morning`);
    assert.ok(s.glare > 0 && s.glare <= 1 && typeof s.stand === 'function' && s.grit, id);
  }
});

test('every master has its looks, a sign for the display, and every place a postcard', () => {
  for (const { id, master } of places) {
    const m = GT.masters[master];
    assert.ok(m, master);
    for (const does of ['draw', 'beams', 'light', 'mirrored', 'under', 'tick', 'drawFallen', 'burst', 'stands']) assert.equal(typeof m[does], 'function', `${master}: ${does}`);
    for (const size of ['FALL', 'SETTLED', 'half', 'tall']) assert.ok(m[size] > 0, `${master}: ${size}`);
    new GT.Hud(element('div'), {}).begin(new GT.Run({ seed: 1, place: id })); // draws the sign
    const view = GT.postcards.view(id, true);
    for (const here of [false, true, true]) view.step(0.2, here);
  }
});

test('nobody is taught anything in the middle of the last fight', () => {
  const run = new GT.Run({ seed: 1, place: 'mile' }), hud = new GT.Hud(element('div'), {}), { seen } = GT.save.data;
  hud.begin(run);
  run.land.lesson = () => 'blaze';
  run.boss = run.spawn('lamplighter', run.keeper.x + 100, run.keeper.y);
  delete seen.blaze;
  for (const other of ['walk', 'glass', 'flare', 'room']) seen[other] = true;
  hud.update(run, 1 / 60);
  assert.ok(!seen.blaze);
  run.boss = null;
  hud.update(run, 1 / 60);
  assert.ok(seen.blaze, 'before it there is time for that');
});

test('everybody has a body, and something that comes off it', () => {
  for (const d of Object.values(GT.foes)) {
    const names = d.variants ? Array.from({ length: d.variants }, (_, i) => d.sprite + i) : [d.sprite || d.id];
    if (d.boss) { assert.ok(Object.keys(GT.spriteTable[d.id === 'belfry' ? 'boss' : d.id] || {}).length > 4, d.id); continue; } // each has a sheet to itself
    for (const name of names) {
      assert.ok(GT.sprites.get(name), `${d.id}: ${name}`);
      if (!d.prop) assert.ok(GT.blows.LEAVES[name], `what is left of ${name}`);
    }
  }
  for (const bits of Object.values(GT.blows.LEAVES)) for (const bit of bits) assert.ok(GT.sprites.get('bit.' + bit), `bit.${bit}`);
});

test('whatever is on its way to the keeper can be seen', () => {
  assert.deepEqual(Object.keys(GT.hostiles).filter((kind) => !GT.threats[kind]), []);
});

// Heard, or only for the display, or drawn from the rules themselves: nothing to show at the moment that it happens.
const UNSEEN = [];
test('whatever the rules announce is shown, or is left alone on purpose', () => {
  const said = new Set(), sights = Object.assign({}, GT.sights, ...Object.values(GT.masters).map((m) => m.sights));
  for (const file of fs.readdirSync(new URL('../js/sim', import.meta.url))) for (const m of fs.readFileSync(new URL('../js/sim/' + file, import.meta.url), 'utf8').matchAll(/emit\('(\w+)'/g)) said.add(m[1]);
  assert.deepEqual([...said].filter((type) => !sights[type] && !UNSEEN.includes(type)), []);
});

test('the light of a lamp ends where the rule says that it does', () => {
  const run = new GT.Run({ seed: 3, place: 'mile', w: W, h: H }), view = new GT.View(stage(W, H)), { land } = run, S = GT.street, k = run.keeper;
  view.resize(); view.reset(run);
  const i = land.nearest(k.x, k.y, 900, false);
  k.x = k.px = S.unwrap(S.x[i], k.x) + 40; k.y = k.py = S.unwrap(S.y[i], k.y) + 20;
  const pools = () => { const seen = [], L = new Proxy({}, { get: (_, key) => (...a) => { if (key === 'pool') seen.push(a); } }); view.draw(run, 1, 1 / 60); GT.scenes.mile.light(view, L, run, 0); return seen; };
  assert.equal(pools().length, 0, 'no light from a dead lamp');
  land.light(i);
  for (const age of [0.05, 0.2, 5]) {
    land.age[i] = age;
    const [[x, y, r, squash]] = pools();
    assert.equal(x + view.ox, S.unwrap(S.x[i], k.x)); assert.equal(y + view.oy, S.unwrap(S.y[i], k.y));
    assert.equal(squash, S.SQUASH); assert.ok(Math.abs(r - land.reach(i)) < 1, `${r} for ${land.reach(i)}`);
  }
});

test('she can be seen through whatever she walks behind', () => {
  const run = new GT.Run({ seed: 3, place: 'mile', w: W, h: H }), view = new GT.View(stage(W, H)), k = run.keeper;
  view.resize(); view.reset(run);
  for (const name of Object.keys(GT.hides)) {
    assert.ok(GT.sprites.get(name), name);
    const [half, high] = GT.hides[name], at = (x, y) => view.veil(name, x, y, k);
    assert.equal(at(k.x, k.y - 5), 1, 'she stands in front of it');
    assert.equal(at(k.x + half + 30, k.y + 10), 1, 'beside it');
    assert.ok(at(k.x, k.y + high / 2) < 0.5, 'behind it');
  }
});

test('whoever is in the air is drawn there', () => {
  const run = new GT.Run({ seed: 3, place: 'mile', w: W, h: H }), view = new GT.View(stage(W, H)), k = run.keeper;
  view.resize(); view.reset(run);
  const e = run.spawn('apprentice', k.x + 40, k.y);
  e.px = e.x; e.py = e.y; e.rise = 0; e.state = 'move';
  view.draw(run, 1, 1 / 60);
  const low = e.dy;
  e.high = 30;
  view.draw(run, 1, 1 / 60);
  assert.equal(low - e.dy, 30);
});

test('the dark that closes in is painted exactly where it hurts', () => {
  const run = new GT.Run({ seed: 3, place: 'mile', w: W, h: H }), { land, keeper: k } = run, S = GT.street, i = land.nearest(k.x, k.y, 900, false), x = S.unwrap(S.x[i], k.x) + 70, y = S.unwrap(S.y[i], k.y) + 60, ox = Math.round(x) - W / 2, oy = Math.round(y) - H / 2;
  land.light(i); land.age[i] = 9;
  const sheet = new GT.Sheet(), h = { kind: 'dusk', x, y, r: 110, speed: -76, width: 14, gaps: [0.4, 3.3], gapW: 0.36, t: 1 };
  sheet.fit(W, H); sheet.begin();
  GT.walls.closing(sheet, h.x, h.y, h.r, h.width / 2 + 4, h.gaps, h.gapW, (px, py) => land.lamp(px, py) >= 0, 0, ox, oy);
  let harm = 0, safe = 0;
  for (let n = 0; n < 720; n++) for (const off of [-8, -3, 3, 8]) {
    const a = (n / 720) * Math.PI * 2, d = h.r + off, px = Math.round(h.x + Math.cos(a) * d), py = Math.round(h.y + Math.sin(a) * d), at = (g) => { k.x = h.x + Math.cos(g) * d; k.y = h.y + Math.sin(g) * d; let hit = false; run.wound = () => (hit = true); GT.hostiles.dusk(run, Object.assign({}, h, { hit: false }), 0); return hit; };
    const hurts = [-0.06, 0, 0.06].map((o) => at(a + o));
    if (hurts[0] !== hurts[1] || hurts[2] !== hurts[1]) continue; // at the very end of it a pixel more or less is no matter
    const painted = sheet.pixels[(py - oy) * W + px - ox] !== 0;
    assert.equal(painted, hurts[1], `at ${(a * 57.3) | 0} degrees, ${off} from the middle of it`);
    if (hurts[1]) harm++; else safe++;
  }
  assert.ok(harm > 400 && safe > 400, `${harm} places that hurt and ${safe} that do not`);
});

test('the Lamplighter keeps his feet under him, however fast he goes', () => {
  const run = new GT.Run({ seed: 3, place: 'mile', w: W, h: H }), view = new GT.View(stage(W, H)), k = run.keeper;
  view.resize(); view.reset(run);
  const e = run.boss = run.spawn('lamplighter', k.x + 60, k.y);
  e.state = 'walk';
  for (let n = 0; n < 60 * 24; n++) {
    const speed = [0, 40, 90, 150][(n / 360) | 0], a = n / 90;
    e.px = e.x; e.py = e.y; e.x += (Math.cos(a) * speed) / 60; e.y += (Math.sin(a) * speed) / 60; e.face = Math.cos(a) < 0 ? -1 : 1;
    view.ticks++;
    GT.masters.lamplighter.tick(view, run, 1);
    const { feet } = e.show;
    assert.ok(feet.some((f) => f.t >= 1), 'one of them on the ground');
    for (const f of feet) assert.ok(Math.hypot(f.x - e.x, f.y - e.y) < 78, `${Math.hypot(f.x - e.x, f.y - e.y) | 0} pixels off, at ${speed} a second`);
  }
});

for (const place of places) test(`a whole night can be shown: ${place.name}`, () => {
  const run = new GT.Run({ seed: 6, place: place.id, w: W, h: H }), think = makeBot(GT, run, 1), view = new GT.View(stage(W, H)), DT = 1 / 60;
  view.resize(); view.reset(run);
  let n = 0;
  for (; n < 60 * 840 && run.state !== 'won'; n++) {
    if (run.state === 'play' && run.keeper.hp < 40) run.keeper.hp = run.keeper.maxHp; // nothing is to end it early
    if (run.offers) run.choose(pickCard(run)); else run.step(DT, think(DT));
    view.hear(run); run.events.length = 0;
    if (n % 3 === 0) view.step(DT * 3, run);
    if (n % 60 === 0) view.draw(run, 0.5, DT);
  }
  assert.equal(run.state, 'won');
});
