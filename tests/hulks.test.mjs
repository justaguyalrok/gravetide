// Checks how the dead of the Winter Hulks fight, and their master.   node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSim } from './load.mjs';

const GT = loadSim();
GT.ice.init(11);
const DT = 1 / 60, STILL = { x: 0, y: 0, flare: false }, { ice } = GT;

// A night on the ice in which nobody comes unless the test sends them. She has put her weapons down, and stands on firm ice.
function quiet(level = 0.2, options) {
  const run = new GT.Run(Object.assign({ seed: 5, place: 'hulks' }, options));
  run.foes.length = run.weapons.length = 0;
  run.director.step = () => {};
  run.land.fault = () => {};
  run.settle = () => {}; // no choices, either
  run.flow = () => { run.tide = { level, swell: 0.5, index: 1 }; };
  run.flow();
  const k = run.keeper, p = plate(level, 0.12);
  k.x = k.px = ice.x[p]; k.y = k.py = ice.y[p];
  return run;
}
function plate(level, by, from = 0) {
  for (let p = from; p < ice.PLATES; p++) {
    const like = (q) => (by > 0 ? ice.thick[q] - level > by : ice.thick[q] - level < by);
    if (like(p) && ice.around[p].every(like) && ice.around[p].every((q) => ice.around[q].every(like))) return p;
  }
  throw new Error('no such plate');
}
// Until `each` says that it has seen enough. Returns how long that took, or nothing if it never did.
function until(run, seconds, each, input) {
  for (let t = 0; t < seconds; t += DT) {
    run.step(DT, typeof input === 'function' ? input() : input || STILL);
    const seen = each(run.events);
    run.events.length = 0;
    if (seen) return t;
  }
}
const send = (run, id, dx, dy = 0) => { const e = run.spawn(id, run.keeper.x + dx, run.keeper.y + dy); e.rise = 0; e.maxHp = e.hp = 1e6; return e; };
const told = (type) => (events) => events.find((e) => e.type === type);
const unhurt = (run) => run.keeper.hp === run.keeper.maxHp;
// Steps out of the way of whatever is aimed, at a walk.
const aside = (e, turn = 1) => () => ({ x: -e.ay * turn, y: e.ax * turn, flare: false });

test('a harpooner gives fair warning, hits whoever stays and misses whoever steps aside', () => {
  for (const dodge of [false, true]) {
    const run = quiet(), e = send(run, 'harpooner', 130);
    assert.ok(until(run, 8, told('aim')) !== undefined, 'takes aim');
    let line = '';
    const held = until(run, 3, (events) => { const was = line; line = `${e.ax} ${e.ay}`; return e.t > 0.2 && was === line; });
    const warned = until(run, 3, told('spear'), dodge ? aside(e) : STILL);
    assert.ok(held !== undefined && warned > 0.45, `only ${warned} s to step aside`);
    until(run, 1.5, () => false, dodge ? aside(e) : STILL);
    assert.equal(unhurt(run), dodge);
  }
});

test('a harpoon cracks the dark ice it lands in', () => {
  const run = quiet(0.4), k = run.keeper, p = plate(0.4, -0.05);
  k.x = ice.x[p] - 60; k.y = ice.y[p];
  GT.spear(run, { x: k.x + 20, y: k.y, def: GT.foes.harpooner }, 1, 0, 40);
  let at = null;
  until(run, 2, (events) => (at = told('stick')(events)), { x: -1, y: 0 });
  assert.ok(at && Math.abs(at.x - (k.x + 60)) < 200);
  assert.ok(run.land.strain[ice.at(at.x, at.y)] > 0.4 || run.land.open[ice.at(at.x, at.y)] > 0);
});

test('a try-pot spills when its bearer is struck down, and burns the living and the dead', () => {
  const run = quiet(), e = send(run, 'trypot', 14), w = send(run, 'winterer', 26);
  e.stun = w.stun = 99;
  run.step(DT, STILL);
  run.slay(e, null);
  assert.ok(until(run, 1, told('spill')) !== undefined || run.hostile.some((h) => h.kind === 'oil'));
  until(run, 1.2, () => false);
  assert.ok(!unhurt(run), 'she stood in it');
  assert.ok(w.burnT > 0 || w.hp < w.maxHp, 'and so did somebody else');
  until(run, 6, () => false);
  assert.ok(!run.hostile.some((h) => h.kind === 'oil'), 'it burns out');
  // Under water it does nobody any harm
  const wet = quiet(), f = wet.spawn('trypot', wet.keeper.x + 20, wet.keeper.y);
  f.rise = 0;
  wet.land.smash(f.x, f.y, 3);
  until(wet, 0.5, () => false);
  assert.ok(f.hp <= 0 && !wet.hostile.length);
});

test('a narwhal comes up where she stood, and only then can it be struck', () => {
  for (const leave of [false, true]) {
    const run = quiet(), k = run.keeper, e = send(run, 'narwhal', 120);
    until(run, 0.2, () => false);
    assert.ok(e.hidden && !run.grid.near(e.x, e.y, 10).includes(e), 'out of reach below');
    assert.ok(until(run, 8, told('mark')) !== undefined);
    const spot = { x: e.x, y: e.y }, warned = until(run, 3, told('breach'), leave ? { x: 0, y: 1 } : STILL);
    assert.ok(warned > 0.6, `${warned}`);
    until(run, 0.1, () => false, leave ? { x: 0, y: 1 } : STILL);
    assert.equal(unhurt(run), leave);
    assert.ok(!e.hidden && run.grid.near(e.x, e.y, 10).includes(e), 'within reach above');
    assert.ok(run.land.depth(spot.x, spot.y) > 0, 'through thick ice, too');
    k.hp = k.maxHp;
    assert.ok(until(run, 4, () => e.hidden, { x: 0, y: 1 }) > 0.8, 'long enough to do something about it');
  }
});

test('whatever comes up through the ice names beforehand exactly the plates that it will take', () => {
  for (const [id, sign] of [['narwhal', 'breach'], ['unicorn', 'breach'], ['patience', 'erupt']]) {
    const run = quiet(), e = send(run, id, 60);
    if (id === 'patience') { e.hp = e.maxHp; until(run, 0.1, () => false); e.state = 'dive'; e.t = e.done = 0; }
    let mark;
    assert.ok(until(run, 14, () => (mark = run.hostile.find((h) => h.kind === 'mark'))) !== undefined, `${id} gives warning`);
    const open = () => Array.from(run.land.open.keys()).filter((p) => run.land.open[p] > 0), before = open(), fresh = (list) => [...list].filter((p) => !before.includes(p)).sort((a, b) => a - b).join();
    assert.ok(until(run, 2, told(sign)) !== undefined, `${id} comes up`);
    assert.equal(fresh(open()), fresh(run.land.within(mark.x, mark.y, mark.cut)), id);
  }
});

test('the old unicorn strikes three times before it rests', () => {
  const run = quiet(), e = send(run, 'unicorn', 120);
  const times = [];
  until(run, 14, (events) => { run.keeper.hp = run.keeper.maxHp; if (told('breach')(events)) times.push(run.time); return times.length === 4; }, () => ({ x: Math.cos(run.time * 0.7), y: Math.sin(run.time * 0.7) }));
  assert.equal(times.length, 4);
  const gaps = times.slice(1).map((t, i) => t - times[i]);
  assert.ok(gaps[0] > 0.7 && gaps[1] > 0.7, `${gaps}`);
  assert.ok(gaps[2] > gaps[0] + 1 && gaps[2] > gaps[1] + 1, `${gaps}`);
});

test('a last breath chills whoever it touches, for a moment', () => {
  const run = quiet(), k = run.keeper;
  send(run, 'breath', 4);
  until(run, 0.3, () => false);
  assert.ok(k.cold > 0 && !unhurt(run));
  run.foes.length = 0;
  const walk = () => { const x = k.x; run.step(DT, { x: 1, y: 0 }); return k.x - x; };
  const slow = walk();
  until(run, 2, () => k.cold <= 0);
  assert.ok(slow < walk() * 0.9);
});

test('the flenser sweeps what is in front of him, and nothing behind', () => {
  for (const behind of [false, true]) {
    const run = quiet(), k = run.keeper, e = send(run, 'flenser', 60);
    until(run, 6, told('coil'));
    const warned = until(run, 3, (events) => {
      const arc = run.hostile.find((h) => h.kind === 'arc');
      if (arc && behind) { k.x = e.x - Math.cos(arc.a) * 30; k.y = e.y - Math.sin(arc.a) * 30; }
      return told('sweep')(events);
    });
    assert.ok(warned > 0.6, `${warned}`);
    until(run, 0.1, () => false);
    assert.equal(unhurt(run), behind);
  }
});

test('the white bear charges in a line, and goes through dark ice at the end of it', () => {
  for (const dodge of [false, true]) {
    const run = quiet(), e = send(run, 'whitebear', 150);
    assert.ok(until(run, 8, told('coil')) !== undefined);
    until(run, 3, () => e.t > 0.56);
    const from = e.x;
    until(run, 3, () => e.state === 'rest', dodge ? aside(e) : STILL);
    assert.ok(Math.abs(e.x - from) > 170, 'past where she stood');
    assert.equal(unhurt(run), dodge);
  }
  const p = plate(0.45, -0.1), run = quiet(0.45), k = run.keeper, e = run.spawn('whitebear', ice.x[p], ice.y[p]);
  e.rise = 0; e.state = 'lunge'; e.t = 1.3; e.ax = 1; e.ay = 0; k.x = ice.x[p] + 220; k.y = ice.y[p];
  assert.ok(until(run, 3, told('plunge')) !== undefined, 'it is far too heavy');
  assert.ok(e.hp < e.maxHp && e.stun > 1.5);
});

test('the figurehead fires a broadside with a gap in it', () => {
  const run = quiet(), k = run.keeper, e = send(run, 'figurehead', 120);
  until(run, 8, () => run.hostile.length > 6);
  const row = run.hostile.filter((h) => h.kind === 'shard'), a = Math.atan2(row[0].vy, row[0].vx);
  assert.ok(row.every((h) => Math.abs(Math.atan2(h.vy, h.vx) - a) < 0.01), 'side by side');
  const across = row.map((h) => (h.x - e.x) * -Math.sin(a) + (h.y - e.y) * Math.cos(a)).sort((x, y) => x - y);
  const gaps = across.slice(1).map((x, i) => x - across[i]), widest = Math.max(...gaps);
  assert.ok(widest > 44 && gaps.filter((g) => g > 30).length === 1, `${gaps.map(Math.round)}`);
  // Standing in the gap
  const mid = across[gaps.indexOf(widest)] + widest / 2, off = (k.x - e.x) * -Math.sin(a) + (k.y - e.y) * Math.cos(a);
  k.x += -Math.sin(a) * (mid - off); k.y += Math.cos(a) * (mid - off);
  run.foes.length = 0;
  until(run, 3, () => false);
  assert.ok(unhurt(run));
});

// Several figureheads about her for a while, on ice that holds: who fired when, and how often one did while a shot of another's was still on its way to her
function broadsides(places, seconds) {
  const run = quiet(-1), k = run.keeper, all = places.map(([x, y]) => send(run, 'figurehead', x, y)), fired = all.map(() => []), shots = new Map();
  let crossed = 0;
  until(run, seconds, (events) => {
    k.hp = k.maxHp;
    for (const { a } of events.filter(({ type }) => type === 'broadside')) {
      fired[all.indexOf(a)].push(run.time);
      for (const [h, by] of shots) if (by !== a && run.hostile.includes(h) && (k.x - h.x) * h.vx + (k.y - h.y) * h.vy > 0) { crossed++; break; }
      for (const h of run.hostile) if (h.kind === 'shard' && !shots.has(h)) shots.set(h, a);
    }
  });
  return { fired, crossed };
}

test('one figurehead alone never waits longer than it takes her to load', () => {
  const [times] = broadsides([[120, 0]], 40).fired, starts = times.filter((t, i) => !i || t - times[i - 1] > 1);
  assert.ok(starts.length >= 11 && starts.every((t, i) => !i || t - starts[i - 1] < 3.3), `${starts.map((t) => t.toFixed(1))}`);
});

test('two figureheads fire in turn, so that there is always a way through', () => {
  const { fired, crossed } = broadsides([[120, 0], [-120, 20]], 60);
  assert.equal(crossed, 0, 'one of them fired while the other’s broadside was still on its way');
  assert.ok(fired.every((times) => times.length >= 8), `and each has her turn: ${fired.map((times) => times.length)}`);
});

test('the more figureheads there are, the sooner the next one fires, and nobody is left out', () => {
  const { fired } = broadsides([[120, 0], [-120, 20], [10, 110], [0, -110]], 40), all = fired.flat().sort((a, b) => a - b);
  assert.ok(fired.every((times) => times.length >= 5), `${fired.map((times) => times.length)}`);
  assert.ok(all.length > broadsides([[120, 0], [-120, 20]], 40).fired.flat().length * 1.5, 'four are worse than two');
  assert.ok(all.every((t, i) => !i || t - all[i - 1] > 0.5), 'but never two of them at once');
});

// ------------------------------------------------------------- The Patience

const { makeBot, pickCard } = await import('./bot.mjs');
function meet(run, dx = 120, state) {
  const e = run.spawn('patience', run.keeper.x + dx, run.keeper.y);
  run.boss = e;
  run.step(DT, STILL);
  if (state) { e.state = state; e.t = 0; e.done = 0; }
  return e;
}
const holds = (run) => { run.keeper.hp = run.keeper.maxHp; };

test('she cuts a lead through thick ice wherever she sails, and keeps close', () => {
  const run = quiet(), e = meet(run);
  e.rest = 1e9;
  let far = 0, was = { x: e.x, y: e.y }, gone = 0;
  until(run, 9, () => { holds(run); if (run.time > 3) far = Math.max(far, Math.hypot(e.x - run.keeper.x, e.y - run.keeper.y)); gone += Math.hypot(e.x - was.x, e.y - was.y); was = { x: e.x, y: e.y }; assert.ok(e.hp > 0 && !e.hidden); });
  assert.ok(gone > 300 && far < 170, `${gone} ${far}`);
  assert.ok(run.land.open.filter((t) => t > 0).length > 8);
});

test('she comes up beneath whoever stays, and lies there open to attack', () => {
  for (const leave of [false, true]) {
    const run = quiet(), k = run.keeper, e = meet(run, 120, 'dive');
    const flat = e.guard;
    assert.ok(until(run, 3, told('dive')) !== undefined && e.hidden);
    assert.ok(until(run, 5, told('mark')) !== undefined);
    const go = { x: 0, y: 1, flare: false }, warned = until(run, 3, told('erupt'), leave ? go : STILL);
    assert.ok(warned > 0.7, `${warned}`);
    until(run, 0.05, () => false, leave ? go : STILL);
    assert.equal(unhurt(run), leave);
    assert.ok(!e.hidden && e.state === 'beached' && e.guard > flat);
    assert.ok(until(run, 8, () => { holds(run); return e.state === 'sail'; }, go) > 2.5);
  }
});

test('her song breaks the dark ice it passes over, and leaves the pale ice alone', () => {
  const run = quiet(0.45), k = run.keeper;
  meet(run, 60).state = 'none';
  const all = Array.from({ length: ice.PLATES }, (_, p) => p).filter((p) => Math.hypot(ice.unwrap(ice.x[p], k.x) - k.x, ice.unwrap(ice.y[p], k.y) - k.y) < 180);
  const whole = all.filter((p) => !(run.land.open[p] > 0)), dark = whole.filter((p) => run.land.slack(p) > 0.01), pale = whole.filter((p) => run.land.slack(p) < -0.01), gone = new Set();
  GT.sing(run, run.boss, 0);
  until(run, 3, () => { for (const p of all) if (run.land.open[p] > 0) gone.add(p); });
  assert.ok(dark.length > 20 && pale.length > 20);
  assert.ok(dark.every((p) => gone.has(p)), 'all of it');
  assert.ok(pale.filter((p) => gone.has(p)).length === 0, 'and nothing else');
  assert.ok(unhurt(run), 'on firm ice it is only a song');
});

test('everything she does can be seen coming', () => {
  for (const state of ['spout', 'volley', 'ram']) {
    const run = quiet(), e = meet(run, 140, state), told = [];
    until(run, 6, () => {
      holds(run);
      for (const h of run.hostile) if (!h.known) { h.known = true; if (h.kind === 'icicle' || h.kind === 'line' || h.kind === 'lane') told.push(h.wait); }
      return e.state === 'sail';
    }, () => ({ x: Math.cos(run.time), y: Math.sin(run.time) }));
    assert.ok(told.length >= (state === 'ram' ? 1 : 5), `${state}: ${told.length}`);
    assert.ok(Math.min(...told) > 0.6, `${state}: ${Math.min(...told)}`);
  }
});

test('the sea runs out over the ice when she comes up, in waves with gaps to stand in', () => {
  for (const [phase, many] of [[0, 3], [2, 5]]) {
    const run = quiet(), e = meet(run, 120, 'dive'), waves = new Set();
    e.phase = phase;
    until(run, 5, told('erupt'));
    until(run, 4.4, () => { holds(run); for (const h of run.hostile) if (h.kind === 'ring') { waves.add(h); assert.equal(h.gaps.length, 3); } return e.state !== 'beached'; });
    assert.equal(waves.size, many);
  }
  for (const inGap of [true, false]) {
    const run = quiet(), e = meet(run, 120, 'dive'), k = run.keeper;
    until(run, 5, told('erupt'));
    until(run, 1, () => { holds(run); return run.hostile.some((h) => h.kind === 'ring'); });
    const h = run.hostile.find((o) => o.kind === 'ring'), a = h.gaps[0] + (inGap ? 0 : Math.PI / 3);
    run.foes.length = 0; run.boss = null; run.hostile = [h]; run.land.step = () => {}; // nothing but the wave, and the ice bears her whatever it is like there
    k.dunk = 0;
    k.x = k.px = h.x + Math.cos(a) * 130; k.y = k.py = h.y + Math.sin(a) * 130; k.hp = k.maxHp; k.safe = 0;
    until(run, 2, () => { run.hostile = run.hostile.filter((o) => o === h); return false; });
    assert.equal(unhurt(run), inGap);
  }
});

test('somebody at her rail always has a harpoon ready, and gives fair warning of it', () => {
  const thrown = (phase) => {
    const run = quiet(), e = meet(run, 140), lines = new Set();
    e.phase = phase; e.rest = 99;
    until(run, 12, () => { holds(run); e.t = 1; for (const h of run.hostile) if (h.kind === 'line') { lines.add(h); assert.ok(h.wait > 0.6); } });
    return lines.size;
  };
  const calm = thrown(0), angry = thrown(2);
  assert.ok(calm >= 3 && calm <= 6, `${calm}`);
  assert.ok(angry >= calm * 1.6, `${angry} against ${calm}`);
});

test('the worse her temper, the more often she rams before she is done', () => {
  for (const phase of [0, 1, 2]) {
    const run = quiet(), e = meet(run, 140, 'ram'), lanes = new Set();
    e.phase = phase;
    until(run, 9, () => { holds(run); for (const h of run.hostile) if (h.kind === 'lane') { lanes.add(h); assert.ok(h.wait > 0.65, `${h.wait}`); } return e.state === 'sail'; }, () => ({ x: Math.cos(run.time), y: Math.sin(run.time) }));
    assert.equal(lanes.size, phase + 1);
  }
});

test('the crew comes over the side', () => {
  const run = quiet();
  meet(run, 120, 'crew');
  until(run, 2.5, holds.bind(null, run));
  assert.ok(run.foes.filter((e) => e.def.id === 'winterer').length > 5);
});

test('wounds change her temper twice, and when she goes down it is morning', () => {
  const run = quiet(), e = meet(run), seen = [];
  for (const share of [0.6, 0.25]) {
    e.state = 'sail'; e.t = 0; e.rest = 9; e.hp = e.maxHp * share;
    assert.ok(until(run, 4, (events) => { holds(run); const p = told('phase')(events); if (p) seen.push(p.a); return p; }) !== undefined);
  }
  assert.deepEqual(seen, [1, 2]);
  run.hurt(e, 1e12, null, 0, 0, 0);
  assert.equal(run.state, 'dawn');
  until(run, 6, () => run.state === 'won');
  assert.equal(run.state, 'won');
});

test('a whole fight with her makes sense from beginning to end', () => {
  for (const seed of [1, 2, 3]) {
    const run = new GT.Run({ seed, place: 'hulks' });
    run.foes.length = 0; run.time = 600; run.flow();
    run.director.next = run.director.moments.length;
    const e = meet(run), think = makeBot(GT, run, 1), states = new Set();
    for (let t = 0; t < 70; t += DT) {
      if (run.offers) run.choose(pickCard(run));
      holds(run);
      run.step(DT, think(DT));
      states.add(e.state);
      run.events.length = 0;
      for (const o of [...run.foes, ...run.hostile, run.keeper]) for (const key of ['x', 'y', 'hp', 'r']) if (o[key] !== undefined) assert.ok(Number.isFinite(o[key]), `${o.kind || (o.def && o.def.id) || 'keeper'}.${key}`);
      assert.ok(run.hostile.length < 120, `${run.hostile.length}`);
      assert.ok(Math.hypot(e.x - run.keeper.x, e.y - run.keeper.y) < 900, `${e.state}: lost her`);
    }
    for (const s of ['sail', 'dive', 'beached']) assert.ok(states.has(s), `${s}, seed ${seed}: ${[...states]}`);
    assert.ok(states.size >= 6, [...states].join(' '));
  }
});
