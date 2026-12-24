// Checks what is to be heard: that nothing which happens in a night goes by in silence unless it is meant to, and that
// the score asks only for what there is. How any of it sounds, only an ear can say.   node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadSim, SOUND } from './load.mjs';
import { makeBot, pickCard } from './bot.mjs';

const GT = loadSim(SOUND);
GT.ice.init(11);
const places = Object.values(GT.places), { recipes } = GT.synth, { PIECES, SUITES, INSTRUMENTS, BEDS } = GT.score;

// What each event of the night has played: names, as the mixer asks for them.
function heard(event) {
  const names = [], does = GT.sound.hearing[event.type], play = (name, o) => { names.push([name, o || {}]); };
  if (typeof does === 'string') play(does, {}); else if (does) does(event, { pan: 0, gain: 1 }, play);
  return names;
}
// Seen, but not heard, and on purpose.
const QUIET = ['stick', 'sunk', 'pierce', 'dodge'];

test('whatever the rules can announce has a sound, or is quiet on purpose', () => {
  const said = new Set();
  for (const file of fs.readdirSync(new URL('../js/sim', import.meta.url))) for (const m of fs.readFileSync(new URL('../js/sim/' + file, import.meta.url), 'utf8').matchAll(/emit\('(\w+)'/g)) said.add(m[1]);
  assert.ok(said.size > 60);
  const silent = [...said].filter((type) => !GT.sound.hearing[type] && !QUIET.includes(type));
  assert.deepEqual(silent, []);
});

test('a whole night asks only for sounds that there are, wherever it is kept', () => {
  for (const place of places) {
    const run = new GT.Run({ seed: 4, place: place.id }), think = makeBot(GT, run, 1), types = new Set();
    for (let t = 0; t < 900 && run.state !== 'won'; t += 1 / 60) {
      if (run.state === 'play') run.keeper.hp = run.keeper.maxHp; // nothing is to end it early
      if (run.offers) run.choose(pickCard(run)); else run.step(1 / 60, think(1 / 60));
      for (const e of run.events) {
        if (e.type === 'glass') continue; // climbs its own scale, by the clock
        types.add(e.type);
        for (const [name, o] of heard(e)) {
          const own = GT.sound.named(name, place.id);
          assert.ok(recipes[own], `${place.id}: ${e.type} asks for ${name}`);
          assert.ok(!(o.rate <= 0) && !(o.gain < 0), `${name} at ${o.rate}, ${o.gain}`);
        }
      }
      run.events.length = 0;
    }
    assert.equal(run.state, 'won', place.id);
    for (const type of ['slain', 'arrive', 'ebb', 'phase', 'dawn', 'ring']) assert.ok(types.has(type), `${place.id}: ${type} came up`);
  }
});

test('each of the dead goes in a way of its own, wherever there is a sound for it', () => {
  const ways = (place) => new Set(place.kinds.map((id) => heard({ type: 'slain', a: { def: GT.foes[id] } })[0][0]));
  for (const place of places) assert.ok(ways(place).size >= place.kinds.length, `${place.id}: ${[...ways(place)]}`);
  assert.equal(heard({ type: 'coil', a: { def: GT.foes.whitebear } })[0][0], 'coil.whitebear');
  assert.equal(heard({ type: 'coil', a: { def: GT.foes.eel } })[0][0], 'coil');
});

test('every place has a score: one piece for the night, one for its master, one for each way that it can end', () => {
  for (const place of places) {
    const suite = SUITES[place.id];
    assert.ok(suite, place.id);
    for (const part of ['night', 'master', 'morning', 'silence']) assert.ok(PIECES[suite[part]], `${place.id}: ${part}`);
    for (const [bed, range] of Object.entries(suite.beds)) { assert.ok(BEDS[bed], `${place.id}: ${bed}`); assert.ok(range.every((g) => g >= 0 && g < 1)); }
    if (suite.far) assert.ok(recipes[suite.far], suite.far);
    assert.ok(PIECES[suite.morning].once && PIECES[suite.silence].once, 'an ending is played once');
  }
});

test('a piece plays only instruments that are ready for it, in time, in tune and never too loud', () => {
  const extra = new Set(Object.values(PIECES).flatMap((p) => p.with || []));
  for (const [name, piece] of Object.entries(PIECES)) {
    const beats = piece.beats || 6;
    for (const tide of [0, 1, 2, 3, 4]) for (const heat of [0, 0.25, 0.4, 0.5, 0.6, 0.7, 0.79, 0.9, 1]) for (let bar = 0; bar < (piece.once || 40); bar++) {
      let sum = 0;
      piece.bar(bar, (who, note, at, len, g, pan) => {
        const where = `${name}, bar ${bar}, ${who} ${note} at ${at}`;
        assert.ok(INSTRUMENTS[who], where);
        assert.ok(!extra.has(who) || piece.with.includes(who), `${where}: not among what it says it needs`);
        assert.ok(note >= 24 && note <= 104, where);
        assert.ok(at > -0.2 && at < beats, where); // a hand may be a little early
        assert.ok(len > 0 && len <= 40, where);
        assert.ok(g > 0 && g <= 0.8, `${where}: ${g}`);
        assert.ok(pan === undefined || Math.abs(pan) <= 1, where);
        sum += g;
      }, { tide, heat });
      assert.ok(sum < 16, `${name}, bar ${bar}: ${sum}`);
    }
  }
});

test('the organ is cranked faster, the worse the Lamplighter takes it', () => {
  const pace = [0.6, 0.8, 1].map((heat) => GT.score.pace(PIECES[SUITES.mile.master], { tide: 4, heat }));
  assert.ok(pace[0] > pace[1] && pace[1] > pace[2] && pace[2] > pace[0] * 0.6, `${pace}`);
  for (const piece of Object.values(PIECES)) for (const heat of [0, 0.5, 1]) { const s = GT.score.pace(piece, { tide: 0, heat }); assert.ok(s > 0.1 && s < 0.6, `${s} seconds`); }
});

test('the music box runs down, and never comes to its last note', () => {
  const piece = PIECES[SUITES.mile.silence], times = [], notes = [];
  for (let n = 0; n < piece.once; n++) piece.bar(n, (who, m, at) => { if (who === 'tines') { times.push(n * (piece.beats || 6) + at); notes.push(m); } }, { tide: 4, heat: 0 });
  const gaps = times.slice(1).map((t, i) => t - times[i]), mean = (list) => list.reduce((s, v) => s + v, 0) / list.length;
  assert.ok(notes.length > 12 && gaps.every((g) => g >= 0), `${notes.length} notes`);
  assert.ok(mean(gaps.slice(-4)) > mean(gaps.slice(0, 4)) * 2.2, `${gaps.map((g) => g.toFixed(1))}`);
  assert.notEqual(Math.round(notes.at(-1)) % 12, 7, 'it would have been a G');
});

test('when every lamp comes on again it is a run of small bells, and not three dozen explosions', () => {
  const one = heard({ type: 'lamplit', a: 3 }), many = [0, 1, 2, 3, 4, 5].map((a) => heard({ type: 'lamplit', a, b: true })[0]);
  assert.notEqual(one[0][0], many[0][0]);
  assert.ok(recipes[many[0][0]][1] < recipes[one[0][0]][1] * 0.6, 'and a good deal softer');
  assert.ok(new Set(many.map(([, o]) => o.rate)).size > 3, 'not all of them on one note');
});

test('what the Lamplighter swings is not what the keeper swings', () => {
  const [[his]] = heard({ type: 'swing', a: { def: GT.foes.lamplighter } }), hers = [1, 0, 2].map((form) => heard({ type: 'swing', a: form })[0][0]);
  assert.ok(recipes[his] && !hers.includes(his), `${his}, ${hers}`);
  assert.deepEqual(hers, ['swing', 'swing', 'swing']);
});

test('the ice tells how near it is to giving way', () => {
  const run = new GT.Run({ seed: 5, place: 'hulks' }), k = run.keeper, { ice } = GT;
  run.director.step = () => {}; run.foes.length = 0;
  run.flow = () => { run.tide = { level: 0.4, swell: 0.5, index: 1 }; }; run.flow();
  const stand = (by) => { let p = 0; while (!(by > 0 ? ice.thick[p] - 0.4 > by : ice.thick[p] - 0.4 < by)) p++; k.x = k.px = ice.x[p]; k.y = k.py = ice.y[p]; };
  const wait = (n) => { for (let i = 0; i < n; i++) run.step(1 / 60, { x: 0, y: 0 }); };
  stand(0.1); wait(60);
  assert.equal(run.land.peril(), 0, 'pale ice has nothing to say');
  stand(-0.1); wait(12);
  const soon = run.land.peril(); wait(24);
  assert.ok(soon > 0 && run.land.peril() > soon + 0.1, `${soon}, then ${run.land.peril()}`);
  assert.ok(run.land.peril() <= 1);
  assert.equal(new GT.Run({ seed: 5 }).land.peril(), 0, 'and sand never gives way');
});
