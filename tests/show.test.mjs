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

test('everybody has a body, and something that comes off it', () => {
  const kept = Object.assign({}, GT.spriteTable.boss, GT.spriteTable.patience);
  for (const d of Object.values(GT.foes)) {
    const names = d.variants ? Array.from({ length: d.variants }, (_, i) => d.sprite + i) : [d.sprite || d.id];
    if (d.boss) { assert.ok(Object.keys(kept).some((name) => name.split('.')[0] === d.id || name in kept), d.id); continue; }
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
