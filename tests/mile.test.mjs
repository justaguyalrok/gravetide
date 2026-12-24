// Checks how the dead of the Unlit Mile fight, and their master.   node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSim } from './load.mjs';
import { makeBot, pickCard } from './bot.mjs';

const GT = loadSim();
const DT = 1 / 60, STILL = { x: 0, y: 0, flare: false }, { street } = GT;

// A night on the Mile in which nobody comes unless the test sends them, and no wind blows. She has put her weapons down, in the dark between the lamps.
function quiet(level = 0.2, options) {
  const run = new GT.Run(Object.assign({ seed: 5, place: 'mile' }, options));
  run.foes.length = run.weapons.length = 0;
  run.director.step = () => {};
  run.land.gust = () => {};
  run.settle = () => {}; // no choices, either
  run.flow = () => { run.tide = { level, swell: 0.5, index: 1 }; };
  run.flow();
  const k = run.keeper, [a, b, c] = street.threes[30].map((i) => ({ x: street.unwrap(street.x[i], 512), y: street.unwrap(street.y[i], 512) }));
  k.x = k.px = (a.x + street.unwrap(b.x, a.x) + street.unwrap(c.x, a.x)) / 3; k.y = k.py = (a.y + street.unwrap(b.y, a.y) + street.unwrap(c.y, a.y)) / 3;
  return run;
}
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
const holds = (run) => { run.keeper.hp = run.keeper.maxHp; };
const aside = (e, turn = 1) => () => ({ x: -e.ay * turn, y: e.ax * turn, flare: false });
const lampBy = (run, dx, dy) => { const i = run.land.nearest(run.keeper.x + dx, run.keeper.y + dy, 999, false); return { i, x: street.unwrap(street.x[i], run.keeper.x), y: street.unwrap(street.y[i], run.keeper.y) }; };

test('moths go to a light rather than to the keeper, and drink it', () => {
  const run = quiet(), { i, x, y } = lampBy(run, 90, 0), k = run.keeper;
  run.land.light(i);
  const moths = Array.from({ length: 12 }, (_, n) => send(run, 'moth', x - k.x + 60 + n * 4, y - k.y + 20 - n * 4));
  const before = run.land.lit[i];
  until(run, 4, () => { holds(run); });
  const near = moths.filter((e) => Math.hypot(e.x - x, e.y - y) < 60).length;
  assert.ok(near >= 9, `${near} of 12 are at the lamp`);
  const left = run.land.lit[i], alone = quiet();
  alone.land.light(i);
  until(alone, 4, () => {});
  assert.ok(left < alone.land.lit[i] - 2.5, `${left} against ${alone.land.lit[i]}, from ${before}`);
});

test('a photographer gives fair warning, hits whoever holds still and misses whoever steps aside', () => {
  for (const dodge of [false, true]) {
    const run = quiet(), e = send(run, 'photographer', 120);
    assert.ok(until(run, 9, told('pose')) !== undefined, 'plants the tripod');
    let held;
    until(run, 2, () => { const was = held; held = e.plate.a; return e.t > 0.3 && was === held; });
    const warned = until(run, 3, told('snap'), dodge ? aside(e) : STILL);
    assert.ok(warned > 0.75, `only ${warned} s to step aside`);
    until(run, 0.1, () => false);
    assert.equal(unhurt(run), dodge);
  }
});

test('the flash of a photographer blinds the dead who stand in it, and lights a dead lamp', () => {
  const run = quiet(), { i, x, y } = lampBy(run, 90, 0), k = run.keeper, a = Math.atan2(y - k.y, x - k.x);
  // The keeper is in line with the lamp, as seen from the camera
  const e = send(run, 'photographer', -Math.cos(a) * 60, -Math.sin(a) * 60), f = send(run, 'stroller', Math.cos(a) * 40, Math.sin(a) * 40);
  f.stun = 0;
  run.hostile.push((e.plate = { kind: 'snap', x: e.x, y: e.y, a, half: 0.4, r: 230, wait: 0.3, damage: 10, t: 0, by: e.def, from: e }));
  e.state = 'cast'; e.t = 1;
  assert.ok(until(run, 1, told('snap')) !== undefined);
  assert.ok(f.stun > 0.5, 'he cannot see a thing');
  assert.ok(run.land.lit[i] > 0, 'and there is light');
});

test('whoever sees to the photographer first is not in the picture', () => {
  const run = quiet(), e = send(run, 'photographer', 120);
  until(run, 9, told('pose'));
  run.slay(e, null);
  assert.equal(until(run, 3, told('snap')), undefined);
  assert.ok(unhurt(run));
});

test('a rider rings his bell before he rides, and goes straight through and out at the other side', () => {
  for (const dodge of [false, true]) {
    const run = quiet(), e = send(run, 'rider', 150);
    assert.ok(until(run, 9, () => { holds(run); return e.state === 'coil'; }) !== undefined);
    let held = '';
    const set = until(run, 2, () => { const was = held; held = `${e.ax} ${e.ay}`; return e.t > 0.2 && was === held; }), from = { x: e.x, y: e.y };
    const warned = until(run, 3, told('ride'), dodge ? aside(e) : STILL);
    assert.ok(set !== undefined && warned > 0.4, `only ${warned} s`);
    until(run, 1.2, () => false, dodge ? aside(e) : STILL);
    assert.equal(unhurt(run), dodge);
    assert.ok(Math.hypot(e.x - from.x, e.y - from.y) > 260, 'and he is a good way off');
  }
});

test('one balloon takes the next along, all down the line, and harms nobody at a distance', () => {
  const run = quiet(), all = Array.from({ length: 10 }, (_, i) => send(run, 'balloon', 90 + i * 24, 0)), by = send(run, 'stroller', 90 + 24 * 5, 14);
  for (const e of all) { e.stun = 99; e.hp = e.maxHp = 1e6; }
  by.stun = 99;
  run.step(DT, STILL);
  run.slay(all[0], null);
  let gone = 0;
  const took = until(run, 4, (events) => { gone += events.filter((e) => e.type === 'pop').length; return gone === 10; });
  assert.ok(took > 0.5 && took < 2.2, `they went off one after another: ${took} s`);
  assert.equal(run.foes.filter((e) => e.def.id === 'balloon').length, 0);
  assert.ok(by.hp < by.maxHp, 'and whoever stood among them has felt it');
  assert.ok(unhurt(run));
});

test('the apprentice puts out what is alight before he comes for the keeper', () => {
  const run = quiet(), { i, x, y } = lampBy(run, 90, 0), k = run.keeper;
  run.land.light(i);
  const e = send(run, 'apprentice', x - k.x + 90, y - k.y + 10);
  e.t = -99;
  const out = until(run, 6, () => { holds(run); return !(run.land.lit[i] > 0); });
  assert.ok(out > 0.6 && out < 5, `after ${out} s`);
  assert.ok(Math.hypot(e.x - x, e.y - y) < 40);
});

test('the apprentice shows where he will come down, and only hurts whoever is still there', () => {
  for (const leave of [false, true]) {
    const run = quiet(), e = send(run, 'apprentice', 130);
    e.t = 2;
    assert.ok(until(run, 4, told('mark')) !== undefined);
    const warned = until(run, 3, told('land'), leave ? { x: 0, y: 1, flare: false } : STILL);
    assert.ok(warned > 0.75, `${warned}`);
    assert.equal(unhurt(run), leave);
    assert.ok(!(e.high > 0));
  }
});

test('nobody is run into by somebody who is up in the air', () => {
  const run = quiet(), e = send(run, 'apprentice', 40);
  e.state = 'lunge'; e.t = 0; e.from = { x: e.x, y: e.y }; e.to = { x: e.x - 160, y: e.y }; e.dur = 0.46; e.top = 58;
  until(run, 0.42, () => false);
  assert.ok(unhurt(run));
});

test('the omnibus shows its way, goes through whoever is on it, dead or alive, and stops every third time', () => {
  const run = quiet(), k = run.keeper, e = send(run, 'omnibus', 400);
  const lies = send(run, 'stroller', 60);
  lies.stun = 99;
  let trips = 0;
  for (; trips < 3; trips++) {
    const t = until(run, 6, () => { holds(run); return run.hostile.some((h) => h.kind === 'route'); });
    assert.ok(t !== undefined, `trip ${trips}`);
    const h = run.hostile.find((o) => o.kind === 'route');
    const near = Math.abs((k.x - h.x) * -Math.sin(h.a) + (k.y - h.y) * Math.cos(h.a));
    assert.ok(near < 40 && h.wait > 0.9, `it means to pass within ${near}`);
    until(run, 4, told('omnibus'));
    if (trips < 2) assert.ok(until(run, 6, () => { holds(run); return e.hidden; }) !== undefined);
  }
  assert.ok(until(run, 4, (events) => { holds(run); return told('halt')(events); }) !== undefined);
  let out = 0;
  until(run, 3, () => { holds(run); out = Math.max(out, run.foes.filter((f) => f.def.id === 'stroller').length); return e.state !== 'rest'; });
  assert.ok(e.guard >= 1 && out >= 6, `${out} got out`);

  const hit = quiet(), bus = send(hit, 'omnibus', 400);
  assert.ok(until(hit, 6, () => !unhurt(hit)) !== undefined && !bus.hidden, 'and it does not stop for the living');
});

test('every card that the clairvoyant deals comes back to where she stood', () => {
  const run = quiet(), e = send(run, 'clairvoyant', 140);
  e.t = 1.9; e.verse = 2; e.cool = 99;
  assert.ok(until(run, 4, told('deal')) !== undefined);
  const cards = run.hostile.filter((h) => h.kind === 'card'), at = { x: cards[0].x0, y: cards[0].y0 };
  assert.ok(cards.length >= 7);
  run.keeper.x += 400; run.keeper.px = run.keeper.x;
  let far = 0;
  until(run, GT.card.BACK - 0.06, () => { for (const h of cards) far = Math.max(far, Math.hypot(h.x - at.x, h.y - at.y)); });
  assert.ok(far > 180, `${far}`);
  for (const h of cards) assert.ok(Math.hypot(h.x - at.x, h.y - at.y) < 30);
});

test('the cards that turn hang still before they fly, and miss whoever has moved on by then', () => {
  for (const leave of [false, true]) {
    const run = quiet(), e = send(run, 'clairvoyant', 120);
    e.t = 1.9; e.verse = 1; e.cool = 99;
    until(run, 4, told('deal'));
    const cards = run.hostile.filter((h) => h.kind === 'card' && h.way === 'turn');
    assert.ok(cards.length >= 8);
    e.gone = true;
    until(run, 3.4, () => false, () => (leave && cards[0].t > GT.card.HANG - 0.25 ? { x: 0, y: 1, flare: false } : STILL));
    assert.equal(unhurt(run), leave);
  }
});

test('the galloper comes down three times, and each place is shown well beforehand', () => {
  const run = quiet(), e = send(run, 'galloper', 150), marks = [], lands = [];
  let clock = 0;
  until(run, 9, (events) => { holds(run); clock += DT; for (const v of events) { if (v.type === 'mark') marks.push({ t: clock, x: v.x, y: v.y }); if (v.type === 'land') lands.push({ t: clock, x: v.x, y: v.y }); } return e.state === 'rest'; }, () => ({ x: Math.cos(run.time * 2), y: Math.sin(run.time * 2) }));
  assert.equal(marks.length, 3); assert.equal(lands.length, 3);
  lands.forEach((l, i) => { assert.ok(l.t - marks[i].t > 0.65, `${i}: ${l.t - marks[i].t} s`); assert.ok(Math.hypot(l.x - marks[i].x, l.y - marks[i].y) < 6); });
});

test('the galloper goes round the keeper and leaves a ring of fire, open at first and closed at the end', () => {
  for (const leave of [false, true]) {
    const run = quiet(), k = run.keeper, e = send(run, 'galloper', 130);
    assert.ok(until(run, 14, (events) => { holds(run); return told('rear')(events); }) !== undefined, 'it rears first');
    const mid = { x: k.x, y: k.y }, out = { r: 0 }, hoofs = () => run.hostile.filter((h) => h.kind === 'hoof');
    let open = 0;
    const warned = until(run, 3, told('canter'));
    assert.ok(warned > 0.5, `${warned}`);
    const a = Math.atan2(e.y - mid.y, e.x - mid.x), way = e.way, go = { x: Math.cos(a - way * 1.5), y: Math.sin(a - way * 1.5), flare: false }; // out behind it
    holds(run); k.safe = 0;
    const took = until(run, 5, () => { if (!hoofs().length) open++; return e.state !== 'lunge' || e.plan !== 'round'; }, leave ? go : STILL);
    assert.ok(took > 1.4 && took < 3, `once round in ${took} s`);
    assert.ok(unhurt(run), 'nobody is hurt by the ring who keeps away from it');
    out.r = Math.hypot(k.x - mid.x, k.y - mid.y);
    if (leave) { assert.ok(out.r > 115, `she has got out: ${out.r}`); continue; }
    for (let q = 0; q < 24; q++) { const b = (q / 24) * Math.PI * 2; assert.ok(hoofs().some((h) => Math.abs(Math.atan2(Math.sin(Math.atan2((h.y - mid.y) / 0.84, h.x - mid.x) - b), Math.cos(Math.atan2((h.y - mid.y) / 0.84, h.x - mid.x) - b))) < 0.16), `the ring has a hole at ${b.toFixed(1)}`); }
    // Whoever tries to go through it now is burnt; whoever waits sees it burn down
    const before = k.hp;
    until(run, 1.2, () => k.hp < before, { x: 1, y: 0, flare: false });
    assert.ok(k.hp < before);
    assert.ok(until(run, 6, () => { holds(run); return !hoofs().length; }, STILL) !== undefined);
  }
});

// ----------------------------------------------------------- the Lamplighter

function meet(run, dx = 120, state) {
  const e = run.spawn('lamplighter', run.keeper.x + dx, run.keeper.y);
  run.boss = e;
  run.step(DT, STILL);
  if (state) { e.state = state; e.t = 0; e.done = 0; }
  return e;
}
const about = (run) => () => ({ x: Math.cos(run.time * 1.4), y: Math.sin(run.time * 1.4), flare: false }); // walks in circles

test('lamplight makes the Lamplighter soft, and the dark makes him hard', () => {
  const run = quiet(), e = meet(run), { i, x, y } = lampBy(run, 90, 0);
  e.rest = 1e9;
  until(run, 0.3, () => { holds(run); e.x = x; e.y = y + 20; });
  const dark = e.guard;
  run.land.light(i);
  until(run, 0.3, () => { holds(run); e.x = x; e.y = y + 20; });
  assert.ok(dark < 0.75 && e.guard > 1.1, `${dark} in the dark, ${e.guard} in the light`);
});

test('he goes to a lamp that is alight and puts it out, and what is left of the gas goes up', () => {
  for (const near of [true, false]) {
    const run = quiet(), { i, x, y } = lampBy(run, 90, 0), k = run.keeper;
    run.land.light(i);
    const e = meet(run, x - k.x + 60, 'douse');
    let gas = null;
    assert.ok(until(run, 6, (events) => { holds(run); return (gas = told('gas')(events)); }) !== undefined);
    assert.ok(!(run.land.lit[i] > 0));
    if (near) { k.x = k.px = x; k.y = k.py = y + 20; } else { k.x = k.px = x - 130; }
    k.safe = 0; e.gone = true;
    const warned = until(run, 3, told('gasburst'));
    assert.ok(warned > 0.6, `${warned}`);
    assert.equal(unhurt(run), !near);
  }
});

test('a blaze between three lamps brings him down for a while, but not again straight after', () => {
  const run = quiet(), e = meet(run), three = street.threes[30], k = run.keeper;
  e.rest = 1e9;
  const pts = three.map((i) => ({ x: street.unwrap(street.x[i], k.x), y: street.unwrap(street.y[i], k.y) }));
  const mid = () => { e.x = (pts[0].x + pts[1].x + pts[2].x) / 3; e.y = (pts[0].y + pts[1].y + pts[2].y) / 3; };
  mid();
  for (const i of three) run.land.light(i);
  assert.equal(e.state, 'reel');
  until(run, 0.1, () => { holds(run); });
  assert.ok(e.guard > 1.3);
  assert.ok(until(run, 5, () => { holds(run); return e.state === 'walk'; }) > 1.5);
  mid(); e.rest = 1e9;
  for (const i of three) run.land.douse(i, 'hook');
  run.land.hot.fill(0);
  for (const i of three) run.land.light(i);
  assert.equal(e.state, 'walk');
});

test('he puts every light out and comes down where the keeper stood', () => {
  for (const leave of [false, true]) {
    const run = quiet(), e = meet(run, 120, 'blackout');
    run.land.light(lampBy(run, 90, 0).i);
    assert.ok(until(run, 3, told('blackout')) !== undefined && e.hidden);
    assert.equal(run.land.alight(), 0);
    assert.ok(until(run, 5, told('mark')) !== undefined);
    const warned = until(run, 3, told('erupt'), leave ? { x: 0, y: 1, flare: false } : STILL);
    assert.ok(warned > 0.7, `${warned}`);
    until(run, 0.05, () => false, leave ? { x: 0, y: 1, flare: false } : STILL);
    assert.equal(unhurt(run), leave);
    assert.ok(!e.hidden);
  }
});

test('everything he does can be seen coming', () => {
  for (const [state, kinds, many] of [['sweep', ['arc'], 1], ['stilts', ['stilt'], 5], ['mantles', ['mantle'], 8], ['mains', ['main'], 3], ['star', ['main'], 18]]) {
    const run = quiet(), e = meet(run, 100, state), seen = new Set();
    until(run, 7, () => { holds(run); for (const h of run.hostile) if (kinds.includes(h.kind)) { if (!seen.has(h)) assert.ok(h.wait > 0.6, `${h.kind}: ${h.wait}`); seen.add(h); } return e.state === 'walk'; }, about(run));
    assert.ok(seen.size >= many, `${state}: ${seen.size}`);
  }
});

test('the gas comes up in a star around him, and turns: whoever goes round with it is not touched', () => {
  for (const walk of [false, true]) {
    const run = quiet(), k = run.keeper, e = meet(run, 100, 'star'), lines = [], from = Math.atan2(k.y - e.y, k.x - e.x);
    holds(run); k.safe = 0;
    until(run, 6, () => { for (const h of run.hostile) if (h.kind === 'main' && !lines.includes(h)) { lines.push(h); assert.ok(h.wait > 0.6); assert.ok(Math.hypot(h.x - e.x, h.y - e.y) < 60, 'from where he stands'); } return e.state === 'walk'; }, () => {
      if (!walk || !lines.length) return STILL;
      // Midway between two lines of those that burn next
      const next = lines.filter((h) => !h.up).map((h) => h.a), here = Math.atan2(k.y - e.y, k.x - e.x), all = next.length ? next : lines.slice(-8).map((h) => h.a);
      const off = all.map((a) => Math.atan2(Math.sin(a - here), Math.cos(a - here))), right = Math.min(...off.filter((x) => x >= 0)), left = Math.max(...off.filter((x) => x < 0)), to = (right + left) / 2;
      return Math.abs(to) < 0.03 ? STILL : { x: -Math.sin(here) * Math.sign(to), y: Math.cos(here) * Math.sign(to), flare: false };
    });
    assert.ok(lines.length >= 18, `${lines.length} lines`);
    assert.ok(new Set(lines.map((h) => h.a.toFixed(2))).size > 12, 'they do not come up in the same places again');
    assert.ok(Math.abs(Math.sin(lines[0].a - from)) < 0.12, 'the first of them runs straight to her');
    assert.equal(unhurt(run), walk);
  }
});

test('his lantern burns whoever it shines on, but its bars cast shadows, and they turn: whoever walks round in one is not touched', () => {
  for (const walk of [false, true]) {
    const run = quiet(), k = run.keeper, e = meet(run, 100, 'glare'), rings = [];
    holds(run); k.safe = 0;
    const opened = until(run, 3, told('lantern'));
    assert.ok(opened !== undefined && Number.isFinite(e.bars), 'he opens it, and one can see where the bars are');
    const first = until(run, 3, () => run.hostile.some((h) => h.kind === 'ring'));
    assert.ok(first > 0.6, `${first}`);
    until(run, 7, () => {
      for (const h of run.hostile) if (h.kind === 'ring' && !rings.includes(h)) { rings.push(h); h.at = run.time; assert.equal(h.gaps.length, 4); assert.ok(h.gaps.some((g) => Math.abs(GT.util.turn(g, e.bars)) < 0.7), 'the gaps are where the shadows are'); }
      return e.state === 'walk' && run.hostile.every((h) => h.r > 125);
    }, () => {
      if (!walk) return STILL;
      const here = Math.atan2(k.y - e.y, k.x - e.x), d = Math.hypot(k.x - e.x, k.y - e.y), next = run.hostile.find((h) => h.kind === 'ring' && h.r < d + 12) || { gaps: [0, 1, 2, 3].map((q) => e.bars + q * Math.PI / 2) };
      const off = next.gaps.map((g) => GT.util.turn(here, g)), to = off.reduce((a, b) => (Math.abs(b) < Math.abs(a) ? b : a));
      return Math.abs(to) < 0.04 ? STILL : { x: -Math.sin(here) * Math.sign(to), y: Math.cos(here) * Math.sign(to), flare: false };
    });
    assert.ok(rings.length >= 3, `${rings.length}`);
    rings.slice(1).forEach((h, i) => assert.ok(h.at - rings[i].at > 0.6 && Math.abs(GT.util.turn(rings[i].gaps[0], h.gaps[0])) > 0.35, 'the shadows turn'));
    assert.equal(unhurt(run), walk);
  }
});

test('the worse his temper, the more often one of his stilts comes down as well', () => {
  const count = (phase) => { const run = quiet(), e = meet(run); let n = 0; e.phase = phase; e.rest = 1e9; until(run, 12, () => { holds(run); e.hp = e.maxHp; for (const h of run.hostile) if (h.kind === 'stilt' && !h.seen) { h.seen = true; n++; assert.ok(h.wait >= 0.7); } }, about(run)); return n; };
  const [calm, cross, wild] = [0, 1, 2].map(count);
  assert.equal(calm, 0);
  assert.ok(cross > 2 && wild > cross, `${cross} ${wild}`);
});

test('he draws in the dark, and it passes over whoever stands in lamplight or finds the gap', () => {
  for (const [where, hurt] of [['dark', true], ['light', false], ['gap', false]]) {
    const run = quiet(), k = run.keeper, e = meet(run, 150, 'dusk'), { i, x, y } = lampBy(run, 60, 0);
    let ring = null;
    const at = until(run, 4, () => { holds(run); return (ring = run.hostile.find((h) => h.kind === 'dusk')); });
    assert.ok(at !== undefined);
    assert.ok(ring.r > 200, 'it comes from beyond the edge of sight');
    e.state = 'walk'; e.t = 0; e.rest = 1e9; e.gone = true; // one is enough
    const between = ring.gaps.reduce((best, g) => { let least = 9; for (let q = 0; q < 63; q++) { const a = q / 10, off = Math.min(...ring.gaps.map((b) => Math.abs(GT.util.turn(a, b)))); if (off > 0.9 && Math.abs(off - 1.2) < least) { least = Math.abs(off - 1.2); best = a; } } return best; }, 0);
    if (where === 'light') run.land.light(i); else run.land.hot.fill(99); // no lamp will catch
    const p = where === 'light' ? { x: x - 26, y: y + 14 } : { x: ring.x + Math.cos(where === 'gap' ? ring.gaps[0] : between) * 60, y: ring.y + Math.sin(where === 'gap' ? ring.gaps[0] : between) * 60 };
    k.x = k.px = p.x; k.y = k.py = p.y; k.safe = 0; holds(run);
    const over = until(run, 6, () => !run.hostile.includes(ring));
    assert.ok(over > 1.5, `she has ${over} s`);
    assert.equal(unhurt(run), !hurt, where);
  }
  // There is always a lamp near enough to reach, wherever she is and however late the hour
  const run = quiet(), k = run.keeper; meet(run, 150, 'dusk');
  let ring = null;
  until(run, 4, () => { holds(run); return (ring = run.hostile.find((h) => h.kind === 'dusk')); });
  const far = Math.max(...Array.from({ length: 1024 }, (_, q) => { const x = (q % 32) * 32, y = (q >> 5) * 32; return Math.min(...Array.from(street.x, (lx, i) => Math.hypot(street.unwrap(lx, x) - x, street.unwrap(street.y[i], y) - y))); })) - street.NEAR;
  assert.ok(ring.r - far > (far / 84) * -ring.speed, `the furthest lamp is ${far.toFixed(0)} away, and the ring starts at ${ring.r}`);
});

test('those who followed him still do', () => {
  const run = quiet();
  meet(run, 120, 'round');
  until(run, 2, () => { holds(run); });
  assert.ok(run.foes.filter((e) => e.def.id === 'stroller').length > 7);
});

test('wounds change his temper twice, and when he goes out it is morning', () => {
  const run = quiet(), e = meet(run), seen = [];
  for (const share of [0.6, 0.25]) {
    e.state = 'walk'; e.t = 0; e.rest = 9; e.hp = e.maxHp * share;
    assert.ok(until(run, 4, (events) => { holds(run); const p = told('phase')(events); if (p) seen.push(p.a); return p; }) !== undefined);
  }
  assert.deepEqual(seen, [1, 2]);
  run.hurt(e, 1e12, null, 0, 0, 0);
  assert.equal(run.state, 'dawn');
  until(run, 6, () => run.state === 'won');
  assert.equal(run.state, 'won');
});

test('when he goes out, every lamp on the Mile comes on again, from where he stood to the other end', () => {
  for (const endless of [false, true]) {
    const run = quiet(0.2, { endless }), e = meet(run), { land } = run, far = (i) => Math.hypot(street.unwrap(street.x[i], e.x) - e.x, street.unwrap(street.y[i], e.y) - e.y), when = [];
    run.slay(e, null);
    until(run, endless ? 4.6 : 4.1, (events) => { for (const o of events) if (o.type === 'lamplit') when[o.a] = run.time; return false; });
    assert.equal(land.alight(), street.LAMPS, endless ? 'endless' : 'ordinary');
    const order = when.map((at, i) => ({ at, d: far(i) })).sort((a, b) => a.d - b.d);
    assert.equal(order.length, street.LAMPS);
    assert.ok(order[0].at > 1.9, 'not before he has gone');
    order.forEach((o, i) => assert.ok(!i || o.at >= order[i - 1].at - 1e-9, 'the nearest first'));
    assert.equal(run.stats.blazes || 0, 0, 'and nothing burns that should not');
  }
});

test('a whole fight with him makes sense from beginning to end', () => {
  for (const seed of [1, 2, 3]) {
    const run = new GT.Run({ seed, place: 'mile' });
    run.foes.length = 0; run.time = 600; run.flow();
    run.director.next = run.director.moments.length;
    const e = meet(run), think = makeBot(GT, run, 1), states = new Set();
    for (let t = 0; t < 80; t += DT) {
      if (run.offers) run.choose(pickCard(run));
      holds(run);
      if (t > 40 && e.phase === 0) e.hp = e.maxHp * 0.6;
      run.step(DT, think(DT));
      states.add(e.state);
      run.events.length = 0;
      for (const o of [...run.foes, ...run.hostile, run.keeper]) for (const key of ['x', 'y', 'hp', 'r']) if (o[key] !== undefined) assert.ok(Number.isFinite(o[key]), `${o.kind || (o.def && o.def.id) || 'keeper'}.${key}`);
      assert.ok(run.hostile.length < 160, `${run.hostile.length}`);
      assert.ok(Math.hypot(e.x - run.keeper.x, e.y - run.keeper.y) < 900, `${e.state}: lost him`);
    }
    assert.ok(states.size >= 7, [...states].join(' '));
  }
});
