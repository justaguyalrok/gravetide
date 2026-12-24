// Checks the rule of the Winter Hulks: dark ice is thin.   node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSim } from './load.mjs';

const GT = loadSim();
GT.ice.init(11);
const DT = 1 / 60, STILL = { x: 0, y: 0, flare: false }, { ice } = GT;

// A night on the ice in which nobody comes unless the test sends them, and the swell stands at `level`.
function quiet(level = 0.4, options) {
  const run = new GT.Run(Object.assign({ seed: 5, place: 'hulks' }, options));
  run.foes.length = 0;
  run.director.step = () => {};
  run.land.fault = () => {};
  run.flow = () => { run.tide = { level, swell: 0.5, index: 1 }; };
  run.flow();
  return run;
}
// The middle of a plate that is this much thicker (or, below zero, thinner) than the swell allows, with others like it all round.
function plate(level, by, skip = 0) {
  for (let p = 0; p < ice.PLATES; p++) {
    const like = (q) => (by > 0 ? ice.thick[q] - level > by : ice.thick[q] - level < by);
    if (like(p) && ice.around[p].every(like) && --skip < 0) return p;
  }
  throw new Error('no such plate');
}
function put(run, p) { const k = run.keeper; k.x = k.px = ice.x[p]; k.y = k.py = ice.y[p]; return run; }
function wait(run, seconds, input, each) {
  for (let t = 0; t < seconds; t += DT) { run.step(DT, input || STILL); if (each && each() === false) return t; run.events.length = 0; }
  return seconds;
}
const send = (run, id, p, dx = 0, dy = 0) => { const e = run.spawn(id, ice.x[p] + dx, ice.y[p] + dy); e.rise = 0; return e; };

test('the sea is frozen in plates, and as many of them are thin as the swell is high', () => {
  const area = new Uint32Array(ice.PLATES);
  for (const p of ice.plate) area[p]++;
  assert.ok(Math.min(...area) > 150 && Math.max(...area) < 2200, `from ${Math.min(...area)} to ${Math.max(...area)} pixels`);
  for (const level of [0.1, 0.3, 0.5, 0.7]) {
    let thin = 0;
    for (let p = 0; p < ice.PLATES; p++) if (ice.thick[p] < level) thin += area[p];
    assert.ok(Math.abs(thin / ice.plate.length - level) < 0.03, `${level}: ${thin / ice.plate.length}`);
  }
  for (let p = 0; p < ice.PLATES; p += 7) {
    assert.equal(ice.at(ice.x[p], ice.y[p]), p, 'a plate lies about its own middle');
    assert.ok(ice.around[p].length >= 3 && ice.around[p].every((q) => ice.around[q].includes(p)), 'and neighbours know each other');
  }
});

test('firm ice bears whoever stands on it for as long as they like', () => {
  const run = put(quiet(), plate(0.4, 0.1));
  for (let i = 0; i < 6; i++) send(run, 'flenser', ice.at(run.keeper.x, run.keeper.y), i * 3 - 8, 0).stun = 99;
  wait(run, 6);
  assert.equal(run.keeper.hp, run.keeper.maxHp);
  assert.ok(run.land.open.every((t) => t === 0));
});

test('dark ice bears a brisk step, and breaks under whoever lingers', () => {
  const p = plate(0.4, -0.1), still = put(quiet(), p);
  const fell = wait(still, 5, STILL, () => still.keeper.hp === still.keeper.maxHp);
  assert.ok(fell > 0.9 && fell < 2.4, `through after ${fell.toFixed(2)} s`);
  assert.ok(still.land.open[p] > 0);
  assert.equal(still.stats.from.ice > 0, true, 'and it is the ice that did it');
  // At a walk she leaves each plate long before it can give way.
  const walk = put(quiet(), p);
  for (const input of [{ x: 1, y: 0 }, { x: 0, y: 1 }, { x: -0.7, y: 0.7 }]) wait(walk, 1.2, input);
  assert.equal(walk.keeper.hp, walk.keeper.maxHp);
});

test('whoever falls in is out again in a moment, on something that holds', () => {
  for (let i = 0; i < 30; i++) {
    const p = plate(0.4, -0.05, i * 6), run = put(quiet(0.4, { seed: i }), p), k = run.keeper;
    // The plate goes, and half of those about it
    run.land.smash(k.x, k.y, 6);
    ice.around[p].forEach((q, j) => { if (j & 1) run.land.smash(ice.x[q], ice.y[q], 4); });
    const before = k.hp;
    wait(run, 0.1);
    assert.ok(k.hp < before && k.dunk > 0, 'in she goes');
    wait(run, 1);
    assert.ok(!(k.dunk > 0) && run.land.depth(k.x, k.y) <= 0, `still in the water, ${i}`);
    assert.ok(k.safe > 0 || k.hp > before - 20, 'with a moment of grace');
  }
});

test('the ice takes the dead that crowd onto it, and leaves their glass', () => {
  const p = plate(0.4, -0.1), run = put(quiet(), plate(0.4, 0.1));
  for (let i = 0; i < 5; i++) send(run, 'winterer', p, i - 2, 0).stun = 99;
  let sunk = 0;
  wait(run, 3, STILL, () => { sunk += run.events.filter((e) => e.type === 'sunk').length; });
  assert.equal(run.foes.length, 0);
  assert.deepEqual([sunk, run.stats.kills, run.stats.sunk], [5, 5, 5]);
  assert.equal(run.drops.filter((d) => d.kind === 'glass').length, 5);
});

test('heavy feet break it sooner than light ones, and what floats does not break it at all', () => {
  const p = plate(0.4, -0.1), last = (id) => { const run = put(quiet(), plate(0.4, 0.1)); send(run, id, p).stun = 99; return wait(run, 8, STILL, () => !(run.land.open[p] > 0)); };
  assert.ok(last('trypot') < last('winterer') && last('winterer') < 8);
  assert.equal(last('breath'), 8);
});

test('whoever has a name is only hurt by it, and climbs out', () => {
  const p = plate(0.4, -0.05), run = put(quiet(), plate(0.4, 0.1)), e = send(run, 'flenser', p);
  run.land.smash(e.x, e.y, 4);
  wait(run, 0.3);
  assert.ok(e.hp < e.maxHp && e.hp > e.maxHp * 0.8 && e.stun > 0);
  wait(run, 0.5);
  assert.ok(run.land.depth(e.x, e.y) <= 0, 'out of the water');
});

test('the dead walk round open water, but can be knocked into it', () => {
  const p = plate(0.4, 0.12), run = put(quiet(), p), k = run.keeper;
  const e = send(run, 'winterer', p, 150, 0);
  // A wide hole between the two of them
  run.land.smash(k.x + 75, k.y, 34);
  const freeze = () => { for (let q = 0; q < ice.PLATES; q++) if (run.land.open[q] > 0) run.land.open[q] = 7; k.hp = k.maxHp; run.weapons.length = 0; };
  const t = wait(run, 14, STILL, () => { freeze(); return Math.hypot(e.x - k.x, e.y - k.y) > 24 && e.hp > 0; });
  assert.ok(e.hp > 0, 'it did not walk in');
  assert.ok(t < 14, 'and it found the way round');
  const f = send(run, 'winterer', p, 26, 0);
  f.kx = 420;
  wait(run, 0.7, STILL, freeze);
  assert.ok(f.hp <= 0, 'a shove is another matter');
});

test('a hole freezes over again', () => {
  const p = plate(0.4, -0.05), run = put(quiet(), plate(0.4, 0.1));
  run.land.smash(ice.x[p], ice.y[p], 4);
  assert.ok(run.land.depth(ice.x[p], ice.y[p]) > 0);
  const t = wait(run, 30, STILL, () => run.land.open[p] > 0);
  assert.ok(t > 5 && t < 14, `after ${t.toFixed(1)} s`);
  assert.equal(run.land.depth(ice.x[p], ice.y[p]) <= 0, true);
});

test('a flare breaks the dark ice she leaves behind her, and only that', () => {
  const flare = { x: 1, y: 0, flare: true };
  for (const [by, broken] of [[-0.08, true], [0.08, false]]) {
    const p = plate(0.4, by), run = put(quiet(), p), k = run.keeper;
    const e = send(run, 'winterer', p, -4, 0);
    e.maxHp = e.hp = 1e6;
    run.step(DT, flare);
    wait(run, 0.5, { x: 1, y: 0 });
    assert.equal(run.land.open[p] > 0, broken);
    assert.equal(e.hp <= 0, broken, 'and with it whoever was at her heels');
    assert.equal(k.hp, k.maxHp, 'she is clear of it');
  }
});

test('a heavy blow cracks dark ice, and a light one does not', () => {
  const p = plate(0.4, -0.05), run = put(quiet(), plate(0.4, 0.1)), at = (knock) => { run.land.strain.fill(0); run.blast(ice.x[p], ice.y[p], 40, 1, null, knock); return run.land.strain[p]; };
  assert.ok(at(200) > 0.5);
  assert.ok(at(20) < 0.1);
});

test('a try-pot thaws the ice it is carried over', () => {
  const level = 0.4, run = put(quiet(level), plate(level, 0.3)), p = Array.from(ice.thick).findIndex((t) => t > level + 0.02 && t < level + 0.12), e = send(run, 'trypot', p);
  e.stun = 99;
  assert.ok(run.land.thin(ice.x[p], ice.y[p]) < 0, 'firm to begin with');
  const t = wait(run, 12, STILL, () => e.hp > 0);
  assert.ok(t < 12, 'it goes through at last');
});

test('at each high swell the ice opens from one side of the view to the other', () => {
  const run = new GT.Run({ seed: 6, place: 'hulks' });
  run.director.step = () => {};
  run.foes.length = 0; run.weapons.length = 0;
  let faults = 0, most = 0;
  for (let t = 0; t < 598; t += DT) {
    run.keeper.hp = run.keeper.maxHp;
    // Never twice in the same place, so that nothing breaks but by the swell
    run.step(DT, { x: 1, y: 0.2 });
    for (const e of run.events) if (e.type === 'fault') faults++;
    run.events.length = 0;
    most = Math.max(most, run.land.open.reduce((n, o) => n + (o > 0 ? 1 : 0), 0));
  }
  assert.ok(faults >= 5 && faults < 16, `${faults} in a night`);
  assert.ok(most > 8, `${most} plates at once`);
});
