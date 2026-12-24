// Checks the rule of the Unlit Mile: the dead are slow in the light, and quick in the dark.   node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSim } from './load.mjs';

const GT = loadSim();
const DT = 1 / 60, STILL = { x: 0, y: 0, flare: false }, { street } = GT;

// A night on the Mile in which nobody comes unless the test sends them, no wind blows, and the dark stands at `level`.
function quiet(level = 0.4, options) {
  const run = new GT.Run(Object.assign({ seed: 5, place: 'mile' }, options));
  run.foes.length = run.weapons.length = 0;
  run.director.step = () => {};
  run.settle = () => {};
  run.land.gust = () => {};
  run.flow = () => { run.tide = { level, swell: 0.5, index: 1 }; };
  run.flow();
  return run;
}
function wait(run, seconds, input, each) {
  for (let t = 0; t < seconds; t += DT) { run.step(DT, input || STILL); if (each && each(run.events) === false) return t; run.events.length = 0; }
  return seconds;
}
// Where a lamp stands, in the part of the world that the keeper is in.
const spot = (run, i) => ({ x: street.unwrap(street.x[i], run.keeper.x), y: street.unwrap(street.y[i], run.keeper.y) });
function stand(run, x, y) { const k = run.keeper; k.x = k.px = x; k.y = k.py = y; return run; }
const by = (run, i, dx = 0, dy = 14) => { const p = spot(run, i); return stand(run, p.x + dx, p.y + dy); };
const send = (run, id, x, y) => { const e = run.spawn(id, x, y); e.rise = 0; return e; };
const lamps = Array.from({ length: street.LAMPS }, (_, i) => i);
// Far from every lamp there is
function dark() { let best = null, most = 0; for (let x = 4; x < 1024; x += 8) for (let y = 4; y < 1024; y += 8) { const d = Math.min(...lamps.map((i) => Math.hypot(street.unwrap(street.x[i], x) - x, street.unwrap(street.y[i], y) - y))); if (d > most) { most = d; best = { x, y }; } } return Object.assign(best, { far: most }); }

test('there is always a lamp within a few steps, and none of them is alight', () => {
  const at = dark();
  assert.ok(at.far > 80 && at.far < 135, `the darkest corner is ${at.far} from a lamp`);
  const run = quiet();
  assert.ok(lamps.every((i) => run.land.lit[i] === 0));
  assert.equal(run.land.alight(), 0);
  for (const i of lamps) { // every lamp belongs to six triangles, and they are all of much the same size
    const mine = street.threes.filter((t) => t.includes(i));
    assert.equal(mine.length, 6, `lamp ${i}`);
    for (const t of mine) for (const j of t) if (j !== i) { const d = Math.hypot(street.unwrap(street.x[j], street.x[i]) - street.x[i], street.unwrap(street.y[j], street.y[i]) - street.y[i]); assert.ok(d > 130 && d < 225, `${i} and ${j}: ${d}`); }
  }
});

test('whoever walks up to a dead lamp lights it without having to stop, and whoever passes at a distance does not', () => {
  const run = by(quiet(), 8);
  let lit = null;
  const took = wait(run, 3, STILL, (events) => !(lit = events.find((e) => e.type === 'lamplit')));
  assert.ok(took > 0.2 && took < 0.6, `after ${took} s`);
  assert.equal(lit.a, 8);
  assert.ok(run.land.lit[8] > 0 && run.land.alight() === 1);

  const pass = (off, move) => { const r = by(quiet(), 8, -70, off); r.mods.move = move; wait(r, 1.7 / move, { x: 1, y: 0, flare: false }); return r; };
  for (const move of [1, 1.3]) assert.equal(pass(18, move).land.alight(), 1, `at ${move} times her pace`);
  const past = pass(27, 1);
  assert.equal(past.land.alight(), 0);
  stand(past, spot(past, 8).x + 20, spot(past, 8).y + 10);
  wait(past, 0.15);
  assert.ok(past.land.warm[8] > 0, 'it begins to glow');
  stand(past, past.keeper.x + 300, past.keeper.y);
  wait(past, 2);
  assert.equal(past.land.warm[8], 0, 'and cools again');
});

test('a lamp that catches startles the dead around it', () => {
  const run = quiet(0.4), p = spot(run, 20);
  stand(run, p.x + 20, p.y);
  const near = send(run, 'stroller', p.x + 40, p.y), far = send(run, 'stroller', p.x + street.REACH + 60, p.y), named = send(run, 'apprentice', p.x - 40, p.y), boss = send(run, 'lamplighter', p.x, p.y + 60);
  for (const e of [near, far, named]) e.hp = e.maxHp = 1e6;
  const at = { x: boss.x, y: boss.y, vx: boss.kx, state: boss.state };
  run.land.light(20);
  assert.ok(near.stun > 0.4 && near.stun < 1.2, `${near.stun}`);
  assert.ok(near.kx > 0 && named.kx < 0, 'and thrusts them away from it');
  assert.ok(named.stun < near.stun / 2, 'whoever has a name keeps his head');
  assert.equal(far.stun, 0);
  assert.ok(boss.stun === 0 && boss.kx === at.vx && boss.state === at.state, 'and the Lamplighter is not impressed at all');
  assert.equal(near.hp, 1e6, 'it hurts nobody');
});

test('a flare lights every lamp it reaches at once', () => {
  const run = by(quiet(), 15, 40, 0);
  wait(run, 0.05, { x: 1, y: 0, flare: true });
  assert.ok(run.land.lit[15] > 0);
  assert.equal(run.land.alight(), 1);
});

test('a lamp burns down, sooner in a deeper dark, and has to cool before it can be lit again', () => {
  const burned = (level) => { const run = quiet(level); run.land.light(3); return wait(stand(run, spot(run, 3).x + 300, spot(run, 3).y), 60, STILL, (events) => !events.some((e) => e.type === 'lampout')); };
  const early = burned(0.1), late = burned(0.8);
  assert.ok(early > 16 && early < 34, `${early}`);
  assert.ok(late < early * 0.75, `${late} against ${early}`);

  const run = by(quiet(0.4), 3);
  run.land.light(3);
  wait(run, 60, STILL, () => run.land.lit[3] > 0);
  const again = wait(run, 20, STILL, () => !(run.land.lit[3] > 0));
  assert.ok(again > 4 && again < 12, `it can be lit again after ${again} s`);
});

test('the harder the night, the sooner its lamps burn down, but there is always time to light three', () => {
  const burns = (difficulty) => { const run = quiet(0.8, { difficulty }); run.land.light(3); return wait(stand(run, spot(run, 3).x + 300, spot(run, 3).y), 60, STILL, () => run.land.lit[3] > 0); };
  const [easy, medium, hard, impossible] = Object.keys(GT.difficulties).map(burns);
  assert.ok(easy > medium * 1.15 && medium > hard * 1.05 && hard > impossible * 1.2, `${easy}, ${medium}, ${hard}, ${impossible}`);
  assert.ok(impossible > 9, `${impossible} s, in the deepest dark there is`);
});

test('in the light the dead are slow, and in the dark they are quick, the more so the deeper it is', () => {
  const pace = (lit, level) => {
    const run = quiet(level), p = spot(run, 20);
    if (lit) run.land.light(20);
    stand(run, p.x + 400, p.y);
    const e = send(run, 'stroller', p.x - 30, p.y + 4), from = e.x;
    wait(run, 1, STILL);
    return e.x - from;
  };
  const inLight = pace(true, 0.5), shallow = pace(false, 0.1), deep = pace(false, 0.8);
  assert.ok(inLight > 5 && inLight < shallow * 0.55, `${inLight} against ${shallow}`);
  assert.ok(deep > shallow * 1.35 && deep < shallow * 1.6, `${deep} against ${shallow}`);
  // However deep the dark and however late the night: whoever merely walks can still be outrun
  assert.ok(GT.foes.stroller.speed * GT.night.pace(599) * (deep / pace(false, 0)) < 84, 'she is quicker still');
});

test('the light does not hold anybody who is already in the air', () => {
  const run = quiet(0.4), p = spot(run, 20);
  run.land.light(20);
  stand(run, p.x + 60, p.y);
  const e = send(run, 'rider', p.x - 60, p.y);
  e.state = 'lunge'; e.t = 0; e.ax = 1; e.ay = 0;
  const from = e.x;
  wait(run, 0.2);
  const lit = e.x - from, other = quiet(0.4);
  stand(other, p.x + 60, p.y);
  const f = send(other, 'rider', p.x - 60, p.y);
  f.state = 'lunge'; f.t = 0; f.ax = 1; f.ay = 0;
  wait(other, 0.2);
  assert.ok(Math.abs(lit - (f.x - from)) < 0.5, `${lit} against ${f.x - from}`);
});

test('blows land harder on whoever stands in the light', () => {
  const hit = (lit) => {
    const run = quiet(0.4), p = spot(run, 20);
    if (lit) run.land.light(20);
    stand(run, p.x + 300, p.y);
    const e = send(run, 'machine', p.x + 20, p.y);
    e.hp = e.maxHp = 1e6;
    wait(run, 0.2);
    run.mods.crit = 0;
    let sum = 0;
    for (let i = 0; i < 200; i++) { const was = e.hp; run.hurt(e, 100, null, 0, 0, 0); sum += was - e.hp; }
    return sum / 200;
  };
  const more = hit(true) / hit(false);
  assert.ok(more > 1.3 && more < 1.55, `${more} times as hard`);
});

test('three lamps that stand together burn whatever is between them, and two do not', () => {
  const [a, b, c] = street.threes[30], run = quiet(0.3);
  const p = [a, b, c].map((i) => spot(run, a) && { x: street.unwrap(street.x[i], spot(run, a).x), y: street.unwrap(street.y[i], spot(run, a).y) });
  const mid = { x: (p[0].x + p[1].x + p[2].x) / 3, y: (p[0].y + p[1].y + p[2].y) / 3 };
  stand(run, mid.x + 300, mid.y + 40);
  const beside = (off) => { const x = (p[1].x + p[2].x) / 2, y = (p[1].y + p[2].y) / 2, d = Math.hypot(x - p[0].x, y - p[0].y); return send(run, 'stroller', x + (x - p[0].x) / d * off, y + (y - p[0].y) / d * off); };
  const inside = send(run, 'machine', mid.x, mid.y), edge = beside(20), outside = beside(60);
  for (const e of [inside, edge, outside]) { e.hp = e.maxHp = 1e5; e.stun = 9; }
  run.land.light(a); run.land.light(b);
  assert.ok(!run.events.some((e) => e.type === 'blaze'));
  assert.equal(inside.hp, 1e5);
  run.land.light(c);
  const blaze = run.events.filter((e) => e.type === 'blaze');
  assert.equal(blaze.length, 1);
  assert.equal(blaze[0].a.length, 6, 'it tells of its three corners');
  assert.ok(inside.hp < 1e5 - 60 && edge.hp < 1e5 - 60 && outside.hp === 1e5, `${inside.hp} ${edge.hp} ${outside.hp}`);
});

test('whoever lights a whole ring of lamps, and then the one in the middle, sets the street ablaze', () => {
  const run = quiet(0.1), mid = 14, ring = [...new Set(street.threes.filter((t) => t.includes(mid)).flat())].filter((i) => i !== mid);
  assert.equal(ring.length, 6);
  const m = spot(run, mid);
  stand(run, m.x + 260, m.y);
  for (const i of ring) run.land.light(i);
  run.events.length = 0;
  const e = Array.from({ length: 12 }, (_, i) => { const f = send(run, 'stroller', m.x + Math.cos(i / 12 * 6.283) * 90, m.y + Math.sin(i / 12 * 6.283) * 90); f.hp = f.maxHp = 60; return f; });
  run.land.light(mid);
  assert.equal(run.events.filter((x) => x.type === 'blaze').length, 6);
  assert.ok(e.every((f) => f.hp <= 0), 'nobody inside it is left');
});

test('a gust puts out the lamps it passes, after a warning, but not the one that the keeper stands by', () => {
  const run = by(quiet(0.7), 14), { land } = run;
  delete land.gust;
  for (const i of lamps) land.light(i);
  run.events.length = 0;
  land.gust();
  const told = run.events.find((e) => e.type === 'gust');
  assert.ok(told, 'it can be heard coming');
  const first = wait(run, 6, STILL, (events) => !events.some((e) => e.type === 'lampout'));
  assert.ok(first > 1 && first < 4, `the first goes out after ${first} s`);
  wait(run, 5);
  const m = spot(run, 14), near = lamps.filter((i) => { const p = { x: street.unwrap(street.x[i], m.x), y: street.unwrap(street.y[i], m.y) }; return Math.abs(p.x - m.x) < 330 && Math.abs(p.y - m.y) < 190; });
  assert.ok(near.filter((i) => land.lit[i] > 0).length < near.length - 1, 'some of those in sight are out');
  assert.ok(land.lit[14] > 0, 'she has kept hers alight');
});

test('gusts blow of themselves when the dark is at its deepest, and only then', () => {
  for (const [swell, some] of [[0.95, true], [0.4, false]]) {
    const run = quiet(0.6);
    delete run.land.gust;
    run.flow = () => { run.tide = { level: 0.6, swell, index: 3 }; };
    let n = 0;
    wait(run, 40, STILL, (events) => { n += events.filter((e) => e.type === 'gust').length; });
    assert.equal(n > 1, some, `${n} at a swell of ${swell}`);
  }
});

test('the street teaches its rule: first how to light a lamp, then what three of them do', () => {
  const run = quiet(0.2), d = dark();
  stand(run, d.x, d.y);
  assert.equal(run.land.lesson(), null, 'not while there is so much else to look at');
  by(run, 14, 60, 0);
  wait(run, 9);
  assert.equal(run.land.lesson(), 'lamp');
  run.land.light(14);
  wait(run, 0.1);
  assert.equal(run.land.lesson(), null);
  const [other, third] = street.threes.find((t) => t.includes(14)).filter((i) => i !== 14);
  run.land.light(other);
  wait(run, 0.1);
  by(run, third, 60, 0);
  assert.equal(run.land.lesson(), 'blaze', 'with the third one close by');
  by(run, third, 0, 420);
  assert.equal(run.land.lesson(), null, 'but not from where there is nothing to be done about it');
  by(run, third, 60, 0);
  for (const i of lamps) if (!(run.land.lit[i] > 0)) run.land.hot[i] = 3;
  assert.equal(run.land.lesson(), null, 'nor while there is no third that could be lit');
  for (const id of ['lamp', 'blaze']) { const said = GT.places.mile.words.lessons[id]; assert.ok(said.length > 20 && said.length < 90, `${said.length}: ${said}`); }
});

test('what the street does by chance does not disturb the chances of the night', () => {
  const run = quiet(0.4), was = run.rng();
  const same = quiet(0.4);
  assert.equal(same.rng(), was);
  for (const i of lamps) run.land.light(i);
  assert.equal(run.rng(), same.rng());
});

test('the road floods before the pavement does, and the whole of the street is never dry nor drowned', () => {
  const run = quiet(0.4), wet = (level) => { run.tide = { level, swell: 0, index: 0 }; let n = 0, all = 0; for (let y = 0; y < 1024; y += 8) for (let x = 0; x < 1024; x += 8) { all++; if (run.land.depth(x, y) > 0) n++; } return n / all; };
  const shares = [0.08, 0.3, 0.5, 0.76].map(wet);
  for (let i = 1; i < shares.length; i++) assert.ok(shares[i] > shares[i - 1], shares.join(' '));
  assert.ok(shares[0] > 0.005 && shares[3] < 0.62, shares.join(' '));
});
