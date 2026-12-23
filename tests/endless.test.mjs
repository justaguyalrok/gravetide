// Checks the rules of an endless night, the one no morning comes to.   node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSim } from './load.mjs';
import { makeBot, pickCard } from './bot.mjs';

const GT = loadSim();
const DT = 1 / 60, STILL = { x: 0, y: 0, flare: false };
const KINDS = ['drowned', 'skitter', 'eel', 'brute', 'chorister', 'jelly'];

const endless = (options) => new GT.Run(Object.assign({ seed: 5, endless: true }, options));
// One in which nobody comes unless the test sends them.
function quiet(options) {
  const run = endless(options);
  run.foes.length = 0;
  run.director.step = () => {};
  return run;
}
function step(run, input) {
  if (run.offers) run.choose(0);
  run.step(DT, input || STILL);
}
function wait(run, seconds, each) {
  for (let t = 0; t < seconds; t += DT) { step(run); if (each) each(run); run.events.length = 0; }
}
// As if so many seconds had gone by already.
function skip(run, t) {
  const d = run.director;
  run.time = t;
  d.timers = d.timers.map(() => t);
  while (d.next < d.moments.length && run.began + d.moments[d.next].at < t) d.next++;
}
// The same, but in the middle of whichever round has seen so many minutes of tide. (The time the bell rings does not count.)
function minutes(run, m) {
  const t = m * 60;
  run.round = t > 600 ? 1 + Math.floor((t - 600) / 360) : 0;
  run.began = 0;
  run.director.begin();
  skip(run, run.round ? (t - 600) % 360 : t);
  return run;
}
const slayBoss = (run) => run.hurt(run.boss, 1e12, run.weapons[0], 0, 0, 0);
// Keeps the night going until Old Belfry has come, however often it has come before.
function meet(run) {
  skip(run, Math.max(run.time, run.began + GT.night.bellAt(run.round) - 0.5));
  for (let i = 0; i < 120 && !run.boss; i++) { run.keeper.hp = run.keeper.maxHp; step(run); }
  assert.ok(run.boss, `no bell in round ${run.round}`);
  return run.boss;
}
function fall(run) {
  const { round } = run;
  slayBoss(run);
  for (let i = 0; i < 900 && run.round === round; i++) { run.keeper.hp = run.keeper.maxHp; step(run); }
  assert.equal(run.round, round + 1);
}
// Four weapons and four charms, all of them finished.
function master(run, weapons = ['harpoon', 'storm', 'keg'], charms = ['powder', 'glass', 'boots', 'oilskin']) {
  for (const id of weapons) run.addWeapon(id);
  for (const w of run.weapons) finish(run, w);
  for (const id of charms) run.charms.push({ id, level: GT.MAX_CHARM_LEVEL });
  run.refresh();
}
function finish(run, w) {
  while (w.level < GT.MAX_WEAPON_LEVEL) GT.takeOffer(run, { type: 'upgrade', w, up: w.def.upgrades.find((u) => (w.taken[u.id] || 0) < u.max) });
  if (!w.form) GT.takeOffer(run, { type: 'evolve', w, form: 1 });
}
const offered = (run, times = 60) => { const seen = new Set(); for (let i = 0; i < times; i++) for (const o of GT.levelOffers(run)) seen.add(o.type); return [...seen].sort(); };

test('an endless night goes on after Old Belfry falls', () => {
  const run = quiet();
  run.time = 600;
  run.boss = run.spawn('belfry', run.keeper.x + 200, run.keeper.y);
  slayBoss(run);
  assert.equal(run.boss, null);
  assert.equal(run.bells, 1);
  wait(run, 30);
  assert.notEqual(run.state, 'dawn');
  assert.notEqual(run.state, 'won');
});

test('when the bell falls the lesser dead fall with it, and the tides begin again', () => {
  const run = endless();
  meet(run);
  for (let i = 0; i < 40; i++) run.spawn('brute', run.keeper.x + 60 + i, run.keeper.y - 100);
  const before = run.stats.kills;
  assert.equal(run.tide.index, 5);
  slayBoss(run);
  let most = 0;
  wait(run, 3, () => { run.keeper.hp = run.keeper.maxHp; });
  most = run.foes.filter((e) => !e.def.prop && !e.def.elite).length;
  assert.ok(run.stats.kills - before > 40, `${run.stats.kills - before} fell`);
  assert.ok(most < 25, `${most} still about`);
  for (let i = 0; i < 600 && run.round === 0; i++) step(run);
  assert.equal(run.round, 1);
  assert.equal(run.tide.index, 0);
  assert.equal(run.tides, 6, 'the sixth tide');
});

test('the sea never jumps, from one round to the next', () => {
  const run = quiet();
  let last = run.tide.level, high = 0;
  for (let t = 0; t < 1900; t += DT) {
    const due = run.began + GT.night.bellAt(run.round);
    if (!run.boss && run.time > due && run.time < due + 0.1) run.boss = run.spawn('belfry', run.keeper.x + 900, run.keeper.y);
    if (run.boss && run.time > due + 37) slayBoss(run);
    run.keeper.hp = run.keeper.maxHp;
    step(run);
    assert.ok(Math.abs(run.tide.level - last) < 0.002, `from ${last.toFixed(3)} to ${run.tide.level.toFixed(3)} at ${run.time.toFixed(1)} s`);
    last = run.tide.level;
    high = Math.max(high, last);
  }
  assert.ok(run.round >= 3, `only ${run.round} rounds`);
  assert.ok(high > 0.78 && high < 0.92, `the highest tide covers ${high.toFixed(2)} of the shore`);
});

test('Old Belfry comes back after three more tides, harder to bring down and already angry', () => {
  const run = endless();
  let last = meet(run).maxHp;
  assert.equal(last, GT.foes.belfry.hp, 'the first time it is as it always was');
  for (const round of [1, 2, 3]) {
    fall(run);
    const began = run.began, e = meet(run);
    assert.ok(Math.abs(run.time - began - 360) < 2, `after ${(run.time - began).toFixed(0)} s`);
    assert.ok(e.maxHp > last, `${e.maxHp} is not more than ${last}`);
    last = e.maxHp;
    step(run);
    assert.ok(e.phase >= Math.min(2, round), `in round ${round} it starts in temper ${e.phase}`);
  }
});

test('the tide does not wait for a duel that never ends', () => {
  const run = endless();
  const e = meet(run), stand = () => { run.keeper.hp = run.keeper.maxHp; e.hp = e.maxHp; };
  wait(run, 170, stand);
  assert.equal(run.round, 1);
  assert.equal(run.boss, e, 'and the bell goes on ringing');
  skip(run, run.began + 359);
  wait(run, 3, stand);
  assert.equal(run.tide.index, GT.night.BELL);
  assert.equal(run.foes.filter((f) => f.def.boss).length, 1, 'there is only one Old Belfry');
});

test('the dead grow stronger for as long as an endless night lasts', () => {
  const at = (mode, m) => {
    const run = minutes(quiet({ endless: mode }), m);
    const e = run.spawn('drowned', run.keeper.x + 100, run.keeper.y), hp = run.keeper.hp;
    run.wound(8, 0, 0, GT.foes.drowned);
    return { hp: e.maxHp, blow: hp - run.keeper.hp };
  };
  for (const [a, b] of [[1, 10], [10, 20], [20, 40], [40, 120]]) {
    assert.ok(at(true, b).hp > at(true, a).hp * 1.8, `health after ${b} minutes`);
    assert.ok(at(true, b).blow > at(true, a).blow, `blows after ${b} minutes`);
  }
  assert.deepEqual(at(true, 10), at(false, 10), 'up to the first bell both nights are the same');
  assert.ok(GT.night.pace(1e5) < 1.8, 'nobody outruns the eye');
});

test('while the bell rings nothing grows worse', () => {
  for (const mode of [true, false]) {
    const run = quiet({ endless: mode }), hp = () => { const e = run.spawn('drowned', 0, 0); run.foes.length = 0; return e.maxHp; };
    run.time = 600;
    const was = hp();
    wait(run, 120);
    assert.equal(hp(), was);
  }
});

test('whoever has a name comes back with the strength of the hour', () => {
  const run = quiet();
  for (const id of ['bosun', 'oldbrute', 'choirmaster', 'matriarch']) {
    assert.equal(minutes(run, 5).spawn(id, 0, 0).maxHp, GT.foes[id].hp);
    const early = minutes(run, 13).spawn(id, 0, 0).maxHp;
    assert.ok(early > 6000 && minutes(run, 27).spawn(id, 0, 0).maxHp > early * 2, `${id}: ${early}`);
  }
});

test('each later tide is led by one kind, never the same twice running', () => {
  const run = endless({ seed: 3 }), leads = [], counts = {};
  meet(run); fall(run);
  for (let n = 0; n < 9; n++) {
    if (run.tide.index === 5) { meet(run); fall(run); }
    const lead = run.lead, index = run.tide.index;
    assert.ok(KINDS.includes(lead), `${lead} leads the ${n + 6}th tide`);
    leads.push(lead);
    // Twenty seconds of the flood, with everyone put out of the way as soon as they are counted
    skip(run, run.began + index * 120 + 80);
    const seen = {};
    wait(run, 20, () => { for (const e of run.foes) { if (!e.counted && !e.def.prop) { e.counted = true; seen[e.def.id] = (seen[e.def.id] || 0) + 1; } if (!e.def.prop) e.gone = true; } run.keeper.hp = run.keeper.maxHp; run.hostile.length = 0; });
    for (const k of KINDS) (counts[k] = counts[k] || { led: [], not: [] })[k === lead ? 'led' : 'not'].push(seen[k] || 0);
    run.boss = null;
    skip(run, run.began + (index + 1) * 120 - DT);
    for (let i = 0; i < 4; i++) step(run);
  }
  assert.equal(new Set(leads.slice(0, 6)).size, 6, `every kind has its turn: ${leads}`);
  for (let i = 1; i < leads.length; i++) assert.notEqual(leads[i], leads[i - 1]);
  const mean = (l) => l.reduce((a, b) => a + b, 0) / l.length;
  for (const k of KINDS) assert.ok(mean(counts[k].led) > mean(counts[k].not) * 2, `${k}: ${mean(counts[k].led)} when leading, otherwise ${mean(counts[k].not)}`);
});

test('the first bell makes room for a fifth weapon and a fifth charm', () => {
  const run = quiet();
  master(run);
  assert.ok(!offered(run).includes('weapon') && !offered(run).includes('charm'));
  run.boss = run.spawn('belfry', run.keeper.x + 200, run.keeper.y);
  slayBoss(run);
  assert.ok(offered(run).includes('weapon') && offered(run).includes('charm'));
  run.addWeapon('gull');
  run.charms.push({ id: 'wick', level: GT.MAX_CHARM_LEVEL });
  assert.ok(!offered(run).includes('weapon') && !offered(run).includes('charm'), 'but not for a sixth');
});

test('a pearl nobody is waiting for opens at once', () => {
  const run = quiet();
  master(run);
  run.pearls = 1;
  assert.ok(GT.pearlOpens(run), 'four weapons, all of them changed');
  run.bells = 1;
  assert.ok(!GT.pearlOpens(run), 'one is kept for the fifth');
  run.pearls = 2;
  assert.ok(GT.pearlOpens(run), 'the second is to spare');
  assert.equal(GT.evolutionOffers(run)[0].type, 'spare');
});

test('there is always something left to learn', () => {
  const run = quiet();
  run.bells = 1;
  master(run, ['harpoon', 'storm', 'keg', 'gull'], ['powder', 'glass', 'boots', 'oilskin', 'wick']);
  const names = new Set();
  for (let i = 0; i < 40; i++) {
    const offers = GT.levelOffers(run), keys = offers.map((o) => o.type + (o.w ? o.w.id : ''));
    assert.equal(offers.length, 3);
    assert.equal(new Set(keys).size, 3, `twice the same: ${keys}`);
    for (const k of keys) names.add(k);
  }
  assert.equal(names.size, 8, [...names].join());
  // Practice makes one weapon stronger and leaves the others alone.
  const [lamp, harpoon] = run.weapons, blow = (w) => { let sum = 0; for (let i = 0; i < 400; i++) { const e = run.spawn('drowned', 0, 0); e.hp = 1e9; run.hurt(e, 100, w, 0, 0, 0); sum += 1e9 - e.hp; run.foes.length = 0; } return sum / 400; };
  const was = blow(lamp), other = blow(harpoon);
  for (let i = 0; i < 4; i++) GT.takeOffer(run, { type: 'practice', w: lamp });
  assert.ok(Math.abs(blow(lamp) / was - 1.6) < 0.08, `${(blow(lamp) / was).toFixed(2)} times as hard`);
  assert.ok(Math.abs(blow(harpoon) / other - 1) < 0.05);
});

test('an ordinary night still ends its lessons the way it always did', () => {
  const run = quiet({ endless: false });
  master(run);
  assert.deepEqual(offered(run), ['broth', 'pot', 'resolve']);
});

test('not even a choice interrupts the fall of the tower', () => {
  const run = quiet();
  run.boss = run.spawn('belfry', run.keeper.x + 40, run.keeper.y);
  slayBoss(run);
  for (let i = 0; i < 180; i++) { run.step(DT, STILL); assert.equal(run.state, 'play', `after ${(i / 60).toFixed(1)} s`); }
  assert.ok(run.owed > 0, 'though what it hoarded is worth a level at the least');
  for (let i = 0; i < 60 && run.state === 'play'; i++) run.step(DT, STILL);
  assert.notEqual(run.state, 'play');
});

test('each bell gives two more redraws', () => {
  const run = quiet();
  run.rerolls = 0;
  run.boss = run.spawn('belfry', run.keeper.x + 200, run.keeper.y);
  slayBoss(run);
  assert.equal(run.rerolls, 2);
});

test('endless nights have records of their own', () => {
  GT.save.reset();
  const record = (options, o) => { const run = quiet(options); Object.assign(run, o); run.stats.kills = o.kills; run.state = 'dead'; return GT.save.record(run); };
  record({ endless: false }, { time: 500, level: 20, kills: 900 });
  record({}, { time: 1500, level: 50, kills: 9000, bells: 2 });
  const r = GT.save.data.records;
  assert.deepEqual([r.bestTime, r.bestLevel, r.bestKills], [500, 20, 900], 'the ordinary ones are left alone');
  assert.deepEqual([r.endless.bestTime, r.endless.bestLevel, r.endless.bestKills, r.endless.bells], [1500, 50, 9000, 2]);
  assert.deepEqual([r.nights, r.kills, r.time], [2, 9900, 2000], 'but both count towards the totals');
  const bests = record({}, { time: 1600, level: 40, kills: 9500, bells: 2 });
  assert.equal(JSON.stringify(bests), JSON.stringify({ bestTime: true, bestKills: true }));
  GT.save.reset();
});

test('nobody stands for ever', () => {
  const run = endless({ seed: 8 }), think = makeBot(GT, run, 1);
  run.bells = 1;
  master(run, ['harpoon', 'storm', 'keg', 'gull'], ['powder', 'glass', 'boots', 'oilskin', 'kettle']);
  run.resolve = 40; run.pots = 10; run.refresh(); run.keeper.hp = run.keeper.maxHp;
  minutes(run, 60);
  for (let i = 0; i < 150 * 60 && run.state !== 'dead'; i++) { if (run.offers) run.choose(pickCard(run)); run.step(DT, think(DT)); run.events.length = 0; }
  assert.equal(run.state, 'dead', `after an hour, still standing with ${Math.round(run.keeper.hp)} health`);
});

test('an endless night stays within its limits', () => {
  const run = endless({ seed: 9 }), think = makeBot(GT, run, 1);
  run.bells = 1;
  master(run, ['jelly', 'storm', 'keg', 'gull'], ['powder', 'glass', 'spyglass', 'oilskin', 'kettle']);
  minutes(run, 40);
  let most = 0, spent = 0, frames = 0;
  for (; frames < 60 * 60; frames++) {
    if (run.offers) run.choose(pickCard(run));
    run.keeper.hp = run.keeper.maxHp;
    const t = performance.now();
    run.step(DT, think(DT));
    spent += performance.now() - t;
    run.events.length = 0;
    most = Math.max(most, run.foes.length);
    assert.ok(run.drops.length <= 520 && run.shots.length < 500 && run.zones.length < 320 && run.hostile.length < 400, `${run.drops.length} drops, ${run.shots.length} shots, ${run.zones.length} zones, ${run.hostile.length} hostile`);
  }
  assert.ok(most > 150 && most <= 430, `${most} at once`);
  assert.ok(spent / frames < 5, `${(spent / frames).toFixed(2)} ms a step`);
});

test('tides are counted in words', () => {
  const { ordinal } = GT.util;
  assert.deepEqual([1, 2, 3, 5, 8, 9, 12, 13, 20, 21, 30, 42, 99].map(ordinal), ['first', 'second', 'third', 'fifth', 'eighth', 'ninth', 'twelfth', 'thirteenth', 'twentieth', 'twenty-first', 'thirtieth', 'forty-second', 'ninety-ninth']);
  assert.equal(ordinal(121), '121st');
  assert.equal(ordinal(112), '112th');
});
