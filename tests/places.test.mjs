// Checks the places where the lamp can be kept: who comes there, how each is opened, and what is remembered of it.   node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSim } from './load.mjs';

const GT = loadSim();
const places = Object.values(GT.places);

test('a night is kept in the Drowned Parish unless another place is named', () => {
  assert.equal(new GT.Run({ seed: 1 }).place, GT.places.parish);
  assert.equal(new GT.Run({ seed: 1, place: 'nowhere' }).place, GT.places.parish);
  assert.equal(new GT.Run({ seed: 1, place: 'hulks' }).place, GT.places.hulks);
});

test('every place knows who comes, when, and who rules it', () => {
  assert.ok(places.length > 1);
  assert.equal(new Set(places.map((p) => p.master)).size, places.length, 'no two places share a master');
  for (const p of places) {
    assert.equal(GT.places[p.id], p);
    assert.ok(p.name && p.motto, `${p.id} has a name and a line about its rule`);
    assert.ok(GT.foes[p.master].boss, `${p.id}: ${p.master} is a boss`);
    assert.equal(p.kinds.length, 6);
    for (const a of [...p.arrivals, ...p.crowd]) assert.ok(GT.foes[a.foe], `${p.id}: ${a.foe}`);
    for (const id of [p.first, p.brood, p.ring, ...p.kinds, ...p.named]) assert.ok(GT.foes[id], `${p.id}: ${id}`);
    for (const id of p.kinds) assert.ok(p.crowd.some((a) => a.foe === id), `${p.id}: ${id} comes to the tides it leads`);
    for (const round of [0, 1, 2, 7]) {
      const { moments } = GT.night.plan(round, GT.util.makeRng(3), p), times = moments.map((m) => m.at);
      assert.deepEqual(times, times.slice().sort((a, b) => a - b), `${p.id}: in order`);
      assert.deepEqual([moments.at(-1).foe, times.at(-1)], [p.master, GT.night.bellAt(round)], `${p.id}: the master comes last`);
      for (const m of moments) assert.ok(GT.foes[m.foe], `${p.id}: ${m.foe}`);
      // A pearl for each weapon, whatever the place
      if (!round) assert.ok(moments.filter((m) => GT.foes[m.foe].elite).length >= 4, `${p.id}: enough with a name`);
    }
  }
});

test('every place has words for all of them', () => {
  for (const p of places) {
    const w = p.words, plain = (s) => typeof s === 'string' && s.length > 3 && s.length < 60;
    for (const id of [...p.named, p.master, 'thief', p.ring]) assert.ok(w.arrive[id] && w.arrive[id].every(plain), `${p.id}: ${id} is announced`);
    for (const id of p.named) assert.ok(w.company[id] && w.company[id].every(plain), `${p.id}: ${id} in company`);
    for (const id of p.kinds) assert.ok(plain(w.leads[id]), `${p.id}: ${id} leads a tide`);
    assert.ok(w.again.length > 1 && w.again.every(plain));
    for (const key of ['begin', 'forever', 'ebb', 'fallen', 'silent', 'stirs', 'dawn', 'last', 'next']) assert.ok(w[key].length === 2 && w[key].every(plain), `${p.id}: ${key}`);
    assert.ok(w.ebb[1].includes('%s') && /^[a-z]+$/.test(w.tide), `${p.id}: what its tides are called`);
    assert.ok(w.lessons.baskets.length < 90, `${p.id}: what the sea leaves behind`);
    for (const key of ['tally', 'still', 'leave']) assert.ok(plain(w[key]), `${p.id}: ${key}`);
    assert.ok(plain(w.won) || w.won.length < 90, `${p.id}: ${w.won}`);
  }
});

test('a place teaches its own rule once somebody runs into it', () => {
  // The parish has nothing of the kind to explain; the ice does, before it gives way for the first time.
  for (const p of places) {
    const run = new GT.Run({ seed: 5, place: p.id }), told = new Set();
    for (let i = 0; i < 60 * 20; i++) { run.keeper.hp = 100; run.tide.level = 0.6; run.step(1 / 60, { x: 0, y: 0 }); const id = run.land.lesson(); if (id) told.add(id); run.events.length = 0; }
    for (const id of told) assert.ok(p.words.lessons[id].length > 20 && p.words.lessons[id].length < 90, `${p.id}: ${id}`);
    if (p.id === 'parish') assert.equal(told.size, 0);
  }
  const run = new GT.Run({ seed: 5, place: 'hulks' });
  run.land.under = 0; run.land.strain[0] = 0.5; run.land.slack = () => 1;
  assert.equal(run.land.lesson(), 'ice');
  run.land.strain[0] = 0.1;
  assert.ok(!run.land.lesson());
});

test('the sea keeps its hours everywhere, and never jumps', () => {
  for (const p of places) {
    let last = 0;
    for (let i = 0; i < 5; i++) {
      const low = GT.night.tideAt(i * 120 + 40, 0, 0, p.sea).level, high = GT.night.tideAt(i * 120 + 119.9, 0, 0, p.sea).level;
      assert.ok(high > low && high > last, `${p.id}: the ${i + 1}. tide`);
      last = high;
    }
    for (let t = 0; t < 900; t += 0.1) assert.ok(Math.abs(GT.night.tideAt(t + 0.1, 0, 0, p.sea).level - GT.night.tideAt(t, 0, 0, p.sea).level) < 0.01, `${p.id}: a jump at ${t.toFixed(1)} s`);
  }
});

// ------------------------------------------------------------- what is remembered

const night = (place, o) => {
  const run = new GT.Run({ seed: 4, place, endless: o.endless });
  Object.assign(run, { state: 'dead' }, o);
  run.stats.kills = o.kills || 10;
  return GT.save.record(run);
};
const open = (id) => GT.isOpen(GT.places[id], GT.save.data.records);

test('a place opens for whoever has lasted long enough elsewhere', () => {
  GT.save.reset();
  assert.ok(open('parish'), 'there is always the parish');
  assert.ok(!open('hulks'));
  night('parish', { time: 239 });
  assert.ok(!open('hulks'), 'not quite');
  night('parish', { time: 241 });
  assert.ok(open('hulks'));
  GT.save.reset();
  night('parish', { time: 300, endless: true });
  assert.ok(open('hulks'), 'an endless night counts just as well');
  GT.save.reset();
  for (const p of places) if (p.opens) assert.ok(p.opens.say.length > 10 && p.opens.say.length < 70, `${p.id} says what opens it`);
});

test('somebody who only wants to look around may open every place', () => {
  GT.save.reset();
  GT.places.hulks.opens.time = 1e9;
  try {
    assert.ok(!open('hulks'));
    GT.everywhere = true;
    assert.ok(open('hulks'));
  } finally { GT.everywhere = false; GT.places.hulks.opens.time = 240; }
});

test('a night can say which places it has opened', () => {
  GT.save.reset();
  const newly = (o) => { const shut = GT.shut(GT.save.data.records); night('parish', o); return shut.filter((p) => open(p.id)).map((p) => p.id); };
  assert.equal(String(newly({ time: 200 })), '');
  assert.ok(newly({ time: 250 }).includes('hulks'));
  assert.equal(String(newly({ time: 260 }).filter((id) => id === 'hulks')), '', 'only once');
  GT.save.reset();
});

test('each place has records of its own', () => {
  GT.save.reset();
  night('parish', { time: 500, level: 20, kills: 900 });
  const first = night('hulks', { time: 300, level: 12, kills: 400 });
  assert.equal(first.bestTime, false, 'nothing to beat there yet');
  const better = night('hulks', { time: 320, level: 11, kills: 500 });
  assert.equal(JSON.stringify(better), JSON.stringify({ bestTime: true, bestKills: true }));
  night('hulks', { time: 1000, level: 40, kills: 5000, bells: 1, endless: true });
  night('hulks', { time: 650, level: 30, kills: 2000, state: 'won' });
  const { parish, hulks } = GT.save.data.records.places, all = GT.save.data.records;
  assert.deepEqual([parish.nights, parish.bestTime, parish.bestLevel, parish.mornings], [1, 500, 20, 0]);
  assert.deepEqual([hulks.nights, hulks.bestTime, hulks.bestKills, hulks.mornings, hulks.fastestMorning], [4, 650, 2000, 1, 650]);
  assert.deepEqual([hulks.endless.nights, hulks.endless.bestTime, hulks.endless.bells], [1, 1000, 1]);
  assert.deepEqual([all.nights, all.bestTime, all.mornings, all.endless.bestTime, all.kills], [5, 650, 1, 1000, 8800], 'and all of them together');
  GT.save.reset();
});

test('what was written before there were other places belongs to the parish', () => {
  const old = { version: 1, settings: { music: 0.3 }, records: { nights: 7, mornings: 2, bestTime: 700, bestLevel: 35, bestKills: 8000, kills: 30000, elites: 20, evolutions: 9, time: 3000, fastestMorning: 640, damage: { lamp: 5000 }, endless: { nights: 2, bestTime: 1500, bestLevel: 60, bestKills: 9000, bells: 2 } }, seen: { walk: true } };
  const read = (text) => { GT.save.reset(); GT.save.restore(text); return GT.save.data; };
  const { records: r, seen } = read(JSON.stringify(old)), p = r.places.parish;
  assert.deepEqual([r.nights, r.kills, r.damage.lamp, seen.walk], [7, 30000, 5000, true]);
  assert.deepEqual([p.nights, p.mornings, p.bestTime, p.bestLevel, p.bestKills, p.fastestMorning, p.endless.nights, p.endless.bestTime, p.endless.bells], [7, 2, 700, 35, 8000, 640, 2, 1500, 2]);
  assert.ok(open('hulks'), 'and it opens what it has earned');
  // Whatever a damaged one says about places is left out, and the rest stands
  for (const places of [7, null, [], { hulks: 'yes' }, { hulks: { bestTime: 'long' } }]) {
    const d = read(JSON.stringify({ records: { nights: 3, places } }));
    assert.equal(d.records.nights, 3);
    assert.equal(night('hulks', { time: 100 }).bestTime, false, JSON.stringify(places));
  }
  GT.save.reset();
});
