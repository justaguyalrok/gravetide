// Checks the rules of the game without a browser.   node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { loadSim, SIM } from './load.mjs';
import { makeBot, pickCard, play } from './bot.mjs';

const GT = loadSim();
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DT = 1 / 60;

// A quiet shore: nobody comes unless the test sends them.
function quiet(options) {
  const run = new GT.Run(Object.assign({ seed: 5 }, options));
  run.foes.length = 0;
  run.director.step = () => {};
  return run;
}
function raise(run, w, levels) {
  for (let i = 0; i < levels; i++) {
    const open = w.def.upgrades.filter((u) => (w.taken[u.id] || 0) < u.max);
    GT.takeOffer(run, { type: 'upgrade', w, up: open[i % open.length] });
  }
}
function sound(run) {
  for (const list of [run.foes, run.shots, run.zones, run.hostile, run.drops, [run.keeper]]) {
    for (const o of list) for (const k of ['x', 'y', 'hp', 'vx', 'vy', 'r']) if (o[k] !== undefined && !Number.isFinite(o[k])) return `${o.kind || (o.def && o.def.id) || 'keeper'}.${k} is ${o[k]}`;
  }
  return '';
}

test('index.html loads every script there is, and nothing that is not', () => {
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const asked = [...html.matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
  const walk = (d) => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : `${d}/${e.name}`));
  assert.deepEqual(asked.filter((f) => f.startsWith('js/')).sort(), walk('js').sort());
  for (const f of asked) assert.ok(fs.existsSync(path.join(root, f)), f);
  const order = SIM.map((f) => asked.indexOf(f));
  assert.deepEqual(order, order.slice().sort((a, b) => a - b), 'the simulation loads in the same order in the tests as in the page');
});

test('a flare in the first instant of a night does no harm to the game', () => {
  for (const place of Object.keys(GT.places)) for (let seed = 1; seed <= 30; seed++) { // some of them begin close to the corner of the map
    const run = new GT.Run({ seed, place });
    run.step(DT, { x: 1, y: 0, flare: true });
    assert.equal(run.state, 'play');
    assert.ok(run.keeper.dash > 0, place);
  }
});

test('every weapon can reach its last level and has two evolutions', () => {
  for (const w of Object.values(GT.weapons)) {
    assert.ok(w.upgrades.reduce((n, u) => n + u.max, 0) >= GT.MAX_WEAPON_LEVEL - 1, w.id);
    for (const u of w.upgrades) for (const k of Object.keys(u.change)) assert.ok(k in w.base, `${w.id}: ${u.id} changes ${k}`);
    for (const e of [w.light, w.deep]) {
      assert.ok(e.name && e.blurb, w.id);
      for (const k of [...Object.keys(e.set), ...Object.keys(e.mul)]) assert.ok(k in w.base, `${w.id}: ${e.name} changes ${k}`);
    }
  }
});

for (const id of Object.keys(GT.weapons)) {
  test(`${id} fights in all three forms`, () => {
    let plain = 0;
    for (const form of [0, 1, 2]) {
      const run = quiet({ weapon: id }), w = run.weapons[0];
      if (form) { raise(run, w, GT.MAX_WEAPON_LEVEL - 1); GT.takeOffer(run, { type: 'evolve', w, form }); }
      for (let t = 0; t < 14; t += DT) {
        while (run.foes.length < 40) { const a = run.rng.range(0, 6.28), r = run.rng.range(40, 150); run.spawn('drowned', run.keeper.x + Math.cos(a) * r, run.keeper.y + Math.sin(a) * r); }
        run.keeper.hp = 100; run.owed = 0; run.xp = 0;
        run.step(DT, { x: 0, y: 0 });
        run.events.length = 0;
        assert.equal(sound(run), '');
      }
      assert.ok(run.stats.kills > 0, `form ${form} killed nothing`);
      if (!form) plain = w.dealt; else assert.ok(w.dealt > plain * 1.5, `form ${form} dealt ${Math.round(w.dealt)}, plain ${Math.round(plain)}`);
    }
  });
}

test('a level always offers three different things, however full your hands are', () => {
  for (let i = 0; i < 400; i++) {
    const run = quiet({ seed: i }), full = i % 5;
    for (let n = 0; n < full * 14; n++) {
      const offers = GT.levelOffers(run);
      GT.takeOffer(run, offers[run.rng.int(0, 2)]);
    }
    const offers = GT.levelOffers(run), names = offers.map((o) => o.name + o.note);
    assert.equal(offers.length, 3);
    assert.equal(new Set(names).size, 3, names.join(' | '));
    for (const w of run.weapons) assert.ok(offers.filter((o) => o.w === w).length < 3, names.join(' | '));
    for (const o of offers) for (const r of o.rows) assert.ok(r.label && r.to && !/NaN|undefined/.test(`${r.from === undefined ? '' : r.from}${r.to}`), JSON.stringify(r));
    assert.ok(run.weapons.length <= 4 && run.charms.length <= 4);
  }
});

test('experience brings a choice, and choosing changes something', () => {
  const run = quiet();
  run.dropGlass(run.keeper.x, run.keeper.y, run.need);
  for (let i = 0; i < 90 && run.state === 'play'; i++) run.step(DT, { x: 0, y: 0 });
  assert.equal(run.state, 'level');
  const before = run.weapons.length + run.charms.length + run.weapons[0].level, time = run.time;
  run.step(DT, { x: 1, y: 0 });
  assert.equal(run.time, time, 'the night waits');
  assert.ok(run.choose(0));
  assert.equal(run.state, 'play');
  assert.equal(run.weapons.length + run.charms.length + run.weapons[0].level, before + 1);
});

test('redrawing gives other cards, twice', () => {
  const run = quiet();
  run.owed = 1; run.settle();
  const first = run.offers.map((o) => o.name);
  assert.ok(run.reroll());
  assert.ok(!run.offers.some((o) => first.includes(o.name)), `${first} then ${run.offers.map((o) => o.name)}`);
  assert.ok(run.reroll());
  assert.ok(!run.reroll(), 'a third time');
});

test('a finished weapon and a pearl make an evolution', () => {
  const run = quiet(), w = run.weapons[0];
  run.pearls = 1; run.settle();
  assert.equal(run.state, 'play', 'not before the weapon is ready');
  raise(run, w, GT.MAX_WEAPON_LEVEL - 1); run.settle();
  assert.equal(run.state, 'evolve');
  assert.equal(run.offers.length, 2);
  run.choose(1);
  assert.equal(w.form, 2);
  assert.equal(run.pearls, 0);
  assert.equal(GT.weaponName(w), 'Drowned lamp');
});

test('a pearl with no weapon left to change is spent on the keeper', () => {
  for (const pick of [0, 1]) {
    const run = quiet();
    for (const id of ['keg', 'storm', 'gull']) GT.takeOffer(run, { type: 'evolve', w: run.addWeapon(id), form: 1 });
    run.pearls = 1; run.settle();
    assert.equal(run.state, 'play', 'it waits while the lamp can still change');
    GT.takeOffer(run, { type: 'evolve', w: run.weapons[0], form: 2 }); run.settle();
    assert.equal(run.state, 'evolve');
    assert.equal(run.offers.length, 2);
    run.keeper.hp = 10;
    const { might } = run.mods, most = run.keeper.maxHp, { evolutions } = run.stats;
    run.choose(pick);
    assert.equal(run.state, 'play');
    assert.equal(run.pearls, 0);
    assert.equal(run.stats.evolutions, evolutions, 'no weapon changed');
    if (pick === 0) assert.ok(run.mods.might > might); else { assert.ok(run.keeper.maxHp > most); assert.equal(run.keeper.hp, run.keeper.maxHp); }
  }
});

test('a pearl thief gives up its pearl', () => {
  const run = quiet();
  run.slay(run.spawn('thief', run.keeper.x + 60, run.keeper.y), null);
  assert.equal(run.drops.filter((d) => d.kind === 'pearl').length, 1);
});

test('a night holds at least as many pearls as weapons', () => {
  const pearls = GT.night.plan(0).moments.filter((m) => GT.foes[m.foe].elite).length;
  assert.ok(pearls >= 4, `${pearls}`);
});

test('every charm does what it says', () => {
  for (const c of Object.values(GT.charms)) {
    const run = quiet(), before = run.mods[c.stat];
    GT.takeOffer(run, { type: 'charm', id: c.id });
    assert.ok(Math.abs(run.mods[c.stat] - before - c.per) < 1e-9, c.id);
  }
  const run = quiet();
  GT.takeOffer(run, { type: 'charm', id: 'kettle' });
  assert.equal(run.keeper.maxHp, 112);
  assert.equal(run.keeper.hp, 112);
});

test('a weapon can be drawn before its first tick', () => {
  for (const id of Object.keys(GT.weapons)) {
    const w = quiet().addWeapon(id);
    for (const k of ['reach', 'angle', 't']) assert.ok(Number.isFinite(w[k]), `${id}.${k} is ${w[k]}`);
  }
});

test('the sea rises and falls five times, higher each time', () => {
  let last = 0;
  for (let i = 0; i < 5; i++) {
    const low = GT.night.tideAt(i * 120 + 40).level, high = GT.night.tideAt(i * 120 + 119.9).level;
    assert.ok(high > low + 0.2 && high > last, `tide ${i + 1}: ${low} to ${high}`);
    last = high;
  }
  for (let t = 0; t < 900; t += 0.1) assert.ok(Math.abs(GT.night.tideAt(t + 0.1).level - GT.night.tideAt(t).level) < 0.01, `a jump at ${t.toFixed(1)} s`);
});

test('the flare carries the keeper through a crowd unharmed', () => {
  const run = quiet(), k = run.keeper;
  for (let i = 0; i < 12; i++) run.spawn('brute', k.x + 24 + i * 3, k.y + (i % 3) * 6 - 6).rise = 0;
  run.step(DT, { x: 1, y: 0, flare: true });
  const x = k.x;
  for (let i = 0; i < 12; i++) run.step(DT, { x: 1, y: 0, flare: false });
  assert.ok(k.x - x > 55, `moved ${(k.x - x).toFixed(0)}`);
  assert.equal(k.hp, k.maxHp);
  assert.ok(k.flareT > 3, 'and then has to wait');
});

test('killing Old Belfry brings the morning', () => {
  const run = quiet();
  run.time = 600;
  run.boss = run.spawn('belfry', run.keeper.x + 200, run.keeper.y);
  for (let i = 0; i < 6; i++) run.spawn('drowned', run.keeper.x - 90, run.keeper.y + i * 12);
  run.hurt(run.boss, 1e9, run.weapons[0], 0, 0, 0);
  assert.equal(run.state, 'dawn');
  for (let t = 0; t < 6 && run.state !== 'won'; t += DT) run.step(DT, { x: 0, y: 0 });
  assert.equal(run.state, 'won');
  assert.equal(run.foes.length, 0, 'the drowned go with it');
  assert.equal(run.keeper.hp, run.keeper.maxHp);
});

test('running out of health ends the night', () => {
  const run = quiet();
  run.wound(30, 0, 0, GT.foes.brute);
  assert.equal(run.state, 'play');
  assert.ok(!run.wound(30, 0, 0, GT.foes.brute), 'a moment of grace after each blow');
  run.keeper.safe = 0;
  run.wound(500, 0, 0, GT.foes.brute);
  assert.equal(run.state, 'dying');
  assert.equal(run.fell, 'brute');
  assert.equal(run.stats.taken, 100, 'only counts health she had');
  for (let t = 0; t < 4 && run.state !== 'dead'; t += DT) run.step(DT, { x: 0, y: 0 });
  assert.equal(run.state, 'dead');
});

test('the same seed and the same steps give the same night', () => {
  const night = () => { const { run } = play(GT, 42, { until: 100 }); return [run.keeper.x, run.keeper.y, run.stats.kills, run.level, run.foes.length, run.weapons.map((w) => w.id + w.level).join()]; };
  assert.deepEqual(night(), night());
});

test('a long night stays within its limits', () => {
  const run = new GT.Run({ seed: 9 }), think = makeBot(GT, run, 1);
  let most = 0, frames = 0, worst = 0;
  for (let chosen = 0; run.time < 660 && run.state !== 'won'; frames++) {
    if (run.offers) { run.choose(pickCard(run)); assert.ok(++chosen < 200, 'too many choices'); continue; }
    run.keeper.hp = Math.max(run.keeper.hp, 70);
    const t = performance.now();
    run.step(DT, think(DT));
    worst += performance.now() - t;
    run.events.length = 0;
    most = Math.max(most, run.foes.length);
    if (frames % 40 === 0) assert.equal(sound(run), '');
    assert.ok(run.drops.length <= 520 && run.shots.length < 400 && run.zones.length < 260, `${run.drops.length} drops, ${run.shots.length} shots, ${run.zones.length} zones`);
  }
  assert.ok(most <= 428, `${most} at once`);
  assert.ok(worst / frames < 4, `${(worst / frames).toFixed(2)} ms a step`);
});

test('ornament is given up only when the machine falls behind, and comes back when it keeps up', () => {
  const watch = (pace, seconds, gap, work) => { for (let t = 0; t < seconds; t += gap) pace.step(gap, work); return pace.level; };
  assert.equal(watch(new GT.Pace(), 120, 1 / 60, 0.012), 0, 'sixty pictures a second are enough');
  assert.equal(watch(new GT.Pace(), 120, 1 / 30, 0.004), 0, 'a display that only shows thirty is not the fault of the game');
  assert.equal(watch(new GT.Pace(), 120, 1 / 50, 0.012), 0, 'nor is one that shows fifty');
  const stutter = (every, seconds) => { const pace = new GT.Pace(); for (let i = 0; i < seconds * 60; i++) pace.step(i % every ? 1 / 60 : 1 / 30, 0.012); return pace.level; };
  assert.equal(stutter(5, 20), 1, 'one late picture in five is a stutter');
  assert.equal(stutter(12, 120), 0, 'one in twelve can be borne');
  const pace = new GT.Pace();
  assert.equal(watch(pace, 0.6, 0.1, 0.09), 0, 'a stumble is forgiven');
  assert.equal(watch(pace, 60, 1 / 60, 0.012), 0);
  assert.equal(watch(pace, 3, 1 / 30, 0.02), 1);
  assert.equal(watch(pace, 30, 1 / 30, 0.02), 2, 'and there is nothing left to give up after that');
  assert.equal(watch(pace, 24, 1 / 60, 0.012), 1);
  assert.equal(watch(pace, 24, 1 / 60, 0.012), 1, 'the second return takes longer than the first');
  assert.equal(watch(pace, 30, 1 / 60, 0.012), 0);
  let changes = 0;
  for (let i = 0, was = 0; i < 400; i++) { watch(pace, 3, pace.level ? 1 / 60 : 1 / 30, 0.012); if (pace.level !== was) { was = pace.level; changes++; } }
  assert.ok(changes < 12, `it wavers: ${changes} changes in twenty minutes`);
});

test('records and settings survive, whatever state the save is in', () => {
  const load = (text) => {
    const window = {}, box = { text };
    const localStorage = { getItem: () => { if (text === 'blocked') throw new Error('denied'); return box.text; }, setItem: (k, v) => { if (text === 'blocked') throw new Error('denied'); box.text = v; } };
    vm.runInContext(fs.readFileSync(path.join(root, 'js/core/save.js'), 'utf8'), vm.createContext({ window, localStorage }));
    window.GT.save.load();
    return [window.GT.save, box];
  };
  for (const text of [null, '', 'null', '[]', '{"records":7}', '{"settings":null,"records":{"kills":"many"}}', 'blocked']) {
    const [save] = load(text);
    assert.equal(save.data.settings.music, 0.6, String(text));
    assert.equal(save.data.records.kills, 0, String(text));
    assert.equal(save.persistent, text !== 'blocked');
  }
  // One written before there were settings for everything keeps what it says, and the rest is as for a newcomer
  const [old] = load('{"settings":{"shake":false}}');
  assert.deepEqual([old.data.settings.shake, old.data.settings.flashes, old.data.settings.numbers], [false, true, true]);
  // One written before there were endless nights keeps every record, and has a blank page for them
  const [first] = load('{"version":1,"settings":{"music":0.3},"records":{"nights":7,"mornings":2,"bestTime":700,"bestLevel":35,"bestKills":8000,"kills":30000,"elites":20,"evolutions":9,"time":3000,"fastestMorning":640,"damage":{"lamp":5000}},"seen":{"walk":true}}');
  assert.equal(first.data.records.endless.nights, 0);
  assert.equal(JSON.stringify(first.record({ endless: true, state: 'dead', time: 900, level: 40, bells: 1, stats: { kills: 9000, elites: 5, evolutions: 4 }, weapons: [{ id: 'lamp', dealt: 100 }] })), JSON.stringify({ bestTime: false, bestLevel: false, bestKills: false, bells: false }));
  const book = first.data.records;
  assert.deepEqual([book.nights, book.bestTime, book.bestLevel, book.bestKills, book.damage.lamp, book.endless.nights, book.endless.bestTime, book.endless.bells], [8, 700, 35, 8000, 5100, 1, 900, 1]);
  const [save, box] = load(null);
  const run = { state: 'won', time: 640, level: 30, stats: { kills: 900, elites: 5, evolutions: 4 }, weapons: [{ id: 'lamp', dealt: 1234.5 }] };
  save.record(run);
  assert.equal(save.record(Object.assign({}, run, { time: 630 })).fastestMorning, true);
  const [again] = load(box.text);
  assert.deepEqual([again.data.records.nights, again.data.records.mornings, again.data.records.kills, again.data.records.fastestMorning, again.data.records.damage.lamp], [2, 2, 1800, 630, 2470]);
});
