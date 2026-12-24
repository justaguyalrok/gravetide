// Checks the four difficulties: what each one changes, and what is remembered of it.   node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSim } from './load.mjs';
import { play } from './bot.mjs';

const GT = loadSim();
const DT = 1 / 60, ORDER = ['easy', 'medium', 'hard', 'impossible'], places = Object.keys(GT.places);
const all = (fn) => ORDER.map((id) => fn(GT.difficulties[id], id));

// A quiet shore: nobody comes unless the test sends them.
function quiet(options) {
  const run = new GT.Run(Object.assign({ seed: 5 }, options));
  run.foes.length = 0;
  run.director.step = () => {};
  return run;
}
const rising = (list, what) => list.forEach((v, i) => assert.ok(!i || v > list[i - 1], `${what}: ${list.join(', ')}`));
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), `${what}: ${a}, not ${b}`);

test('there are four difficulties, and each asks more than the one before', () => {
  assert.equal(Object.keys(GT.difficulties).join(), ORDER.join());
  assert.equal(all((d) => d.name).join(), 'Easy,Medium,Hard,Impossible');
  for (const key of ['health', 'named', 'harm', 'pace', 'often', 'crowd']) rising(all((d) => d[key]), key);
  for (const key of ['mend', 'rest', 'redraws']) rising(all((d) => -d[key]), key);
  for (const id of ORDER) { const d = GT.difficulties[id]; assert.equal(d.id, id); assert.ok(d.line.length > 15 && d.line.length < 64, d.line); }
});

test('a night is of medium difficulty unless another is named, and medium changes nothing', () => {
  const { medium } = GT.difficulties;
  assert.equal(new GT.Run({ seed: 1 }).difficulty, medium);
  assert.equal(new GT.Run({ seed: 1, difficulty: 'toString' }).difficulty, medium);
  assert.equal(new GT.Run({ seed: 1, difficulty: 'hard' }).difficulty, GT.difficulties.hard);
  for (const key of ['health', 'named', 'harm', 'pace', 'often', 'crowd', 'mend', 'rest', 'worth', 'company']) assert.equal(medium[key], 1, key);
  assert.equal(medium.temper, 0);
  assert.equal(new GT.Run({ seed: 1 }).rerolls, 2);
});

test('the dead are as hardy, as quick and as fierce as the difficulty says', () => {
  const at = (id) => {
    const run = quiet({ difficulty: id }), k = run.keeper, one = (foe) => run.spawn(foe, k.x + 200, k.y).maxHp;
    const o = { drowned: one('drowned'), bosun: one('bosun'), belfry: one('belfry'), thief: one('thief'), creel: one('creel') };
    run.foes.length = 0;
    const e = run.spawn('drowned', k.x + 160, k.y); e.pace = 1; run.weapons.length = 0;
    for (let i = 0; i < 60; i++) run.step(DT, { x: 0, y: 0 });
    o.walked = k.x + 160 - e.x;
    run.foes.length = 0; k.safe = 0; k.hp = k.maxHp;
    run.wound(20, k.x + 5, k.y, GT.foes.drowned);
    o.hurt = k.maxHp - k.hp;
    return o;
  };
  const base = at('medium');
  all((d, id) => {
    const o = at(id);
    near(o.drowned, base.drowned * d.health, `${id}: health`);
    near(o.bosun, base.bosun * d.named, `${id}: health of the bosun`);
    near(o.belfry, base.belfry * d.named, `${id}: health of the master`);
    near(o.hurt, base.hurt * d.harm, `${id}: harm`);
    assert.ok(Math.abs(o.walked / base.walked - d.pace) < 0.02, `${id}: pace ${o.walked / base.walked}`);
    assert.deepEqual([o.thief, o.creel], [base.thief, base.creel], `${id}: a thief is a thief, and a basket a basket`);
  });
});

test('broth and a new level give back less, the harder it gets; a card gives what it says', () => {
  all((d, id) => {
    const run = quiet({ difficulty: id }), k = run.keeper;
    k.hp = 10; run.collect({ kind: 'broth' });
    near(k.hp, 10 + 30 * d.mend, `${id}: broth`);
    k.hp = 10; run.owed = 1; run.state = 'level'; run.offers = [{ type: 'resolve' }]; run.choose(0);
    near(k.hp, 10 + 5 * d.mend, `${id}: a level`);
    k.hp = 10; GT.takeOffer(run, { type: 'broth' });
    near(k.hp, 50, `${id}: the card`);
  });
});

test('the glass they leave is worth what the difficulty says, and the cards can be drawn again as often', () => {
  all((d, id) => {
    const run = quiet({ difficulty: id }), e = run.spawn('drowned', run.keeper.x + 100, run.keeper.y);
    run.slay(e, null);
    near(run.drops[0].xp, GT.foes.drowned.xp * d.worth, `${id}: glass`);
    assert.equal(run.rerolls, d.redraws);
  });
});

test('they come as often as the difficulty says', () => {
  for (const place of places) {
    const came = ORDER.map((difficulty) => {
      let n = 0;
      for (const seed of [3, 4]) {
        const run = new GT.Run({ seed, place, difficulty }), spawn = run.spawn; run.weapons.length = 0;
        run.wound = () => false;
        run.spawn = function (...a) { const e = spawn.apply(this, a); if (e && !e.def.prop) n++; return e; };
        while (run.time < 80) { run.step(DT, { x: 0.7, y: 0.7 }); run.events.length = 0; if (run.foes.length > 40) run.foes.length = 0; } // there is always room for more
      }
      return n;
    });
    rising(came, place);
    ORDER.forEach((id, i) => assert.ok(Math.abs(came[i] / came[1] - GT.difficulties[id].often) < 0.1, `${place}, ${id}: ${came}`));
  }
});

test('everyone with a name comes twice on Impossible, and the master still comes alone', () => {
  for (const place of places) all((d, id) => {
    const run = new GT.Run({ seed: 7, place, difficulty: id }), p = run.place, arrived = [];
    run.weapons.length = 0; run.wound = () => false;
    const count = (foe) => run.foes.filter((e) => e.def.id === foe).length;
    for (const m of p.moments) {
      if (m.ring) continue;
      run.foes.length = 0; run.boss = null; run.events.length = 0;
      run.director.moment(m);
      arrived.push([m.foe, count(m.foe)]);
      const said = run.events.find((v) => v.type === 'arrive');
      assert.equal(said.b, count(m.foe), `${id}: ${m.foe} is announced as many`);
    }
    for (const [foe, n] of arrived) assert.equal(n, GT.foes[foe].elite ? (id === 'impossible' ? 2 : 1) : 1, `${id}: ${foe}`);
  });
});

test('the master arrives in the temper the difficulty gives it, and rests as long', () => {
  for (const place of places) {
    const rests = all((d, id) => {
      const run = quiet({ place, difficulty: id }), k = run.keeper; let long = 0, n = 0;
      run.wound = () => false; run.weapons.length = 0;
      const e = run.boss = run.spawn(run.place.master, k.x, k.y - 150);
      run.step(DT, { x: 0, y: 0 });
      assert.equal(e.phase, d.temper, `${place}, ${id}: its temper`);
      e.phase = 0; e.maxHp = e.hp = 1e9;
      let was = e.state;
      for (let i = 0; i < 60 * 90; i++) { k.x = e.x + 120; k.y = e.y; run.step(DT, { x: 0, y: 0 }); run.events.length = 0; run.foes.length = 1; if (e.state !== was && (e.state === 'walk' || e.state === 'sail')) { long += e.rest; n++; } was = e.state; }
      assert.ok(n > 6, `${place}, ${id}: it attacks`);
      return long / n;
    });
    rising(rests.map((v) => -v), `${place}: seconds between its attacks`);
  }
});

test('any place can be kept on any difficulty', () => {
  for (const place of places) all((d, difficulty) => {
    const { run } = play(GT, 21, { place, difficulty, until: 130 });
    assert.ok(run.time > 20 && Number.isFinite(run.keeper.hp) && Number.isFinite(run.xp), `${place}, ${difficulty}`);
    assert.equal(run.difficulty.id, difficulty);
  });
});

// ------------------------------------------------------------- what is remembered

const night = (place, difficulty, o) => {
  const run = new GT.Run({ seed: 4, place, difficulty, endless: o.endless });
  Object.assign(run, { state: 'dead' }, o);
  run.stats.kills = o.kills || 10;
  return GT.save.record(run);
};

test('each difficulty has records of its own, in each place', () => {
  GT.save.reset();
  night('parish', 'easy', { time: 700, level: 30, kills: 4000, state: 'won' });
  const first = night('parish', 'hard', { time: 200, level: 9, kills: 300 });
  assert.equal(first.bestTime, false, 'nothing to beat on Hard yet');
  assert.equal(night('parish', 'hard', { time: 260, level: 8, kills: 200 }).bestTime, true);
  night('parish', 'impossible', { time: 900, bells: 1, endless: true });
  const { of } = GT.save, easy = of('parish', 'easy'), hard = of('parish', 'hard'), worst = of('parish', 'impossible'), medium = of('parish', 'medium');
  assert.deepEqual([easy.nights, easy.mornings, easy.bestTime, easy.fastestMorning], [1, 1, 700, 700]);
  assert.deepEqual([hard.nights, hard.mornings, hard.bestTime, hard.bestLevel, hard.bestKills], [2, 0, 260, 9, 300]);
  assert.deepEqual([worst.nights, worst.bestTime, worst.endless.bestTime, worst.endless.bells], [1, 0, 900, 1]);
  assert.deepEqual([medium.nights, medium.bestTime], [0, 0]);
  assert.equal(of('hulks', 'hard').nights, 0, 'and no other place knows of it');
  const whole = of('parish');
  assert.deepEqual([whole.nights, whole.mornings, whole.bestTime, whole.endless.bestTime], [4, 1, 700, 900], 'the place remembers them all');
  // It survives being written down
  const text = JSON.stringify(GT.save.data);
  GT.save.reset();
  GT.save.restore(text);
  assert.equal(GT.save.of('parish', 'hard').bestTime, 260);
  assert.equal(GT.save.of('parish', 'impossible').endless.bells, 1);
  GT.save.reset();
});

test('what was written before there were difficulties was kept on Medium', () => {
  const book = { nights: 7, mornings: 2, bestTime: 700, bestLevel: 35, bestKills: 8000, fastestMorning: 640, endless: { nights: 2, bestTime: 1500, bestLevel: 60, bestKills: 9000, bells: 2 } };
  const read = (records) => { GT.save.reset(); GT.save.restore(JSON.stringify({ version: 1, records })); return GT.save.of('parish', 'medium'); };
  for (const records of [book, Object.assign({}, book, { places: { parish: book } })]) {
    const m = read(records);
    assert.deepEqual([m.nights, m.mornings, m.bestTime, m.fastestMorning, m.endless.bestTime, m.endless.bells], [7, 2, 700, 640, 1500, 2]);
    assert.equal(GT.save.of('parish', 'easy').nights, 0);
  }
  // A damaged one is mended as far as it goes
  for (const on of [3, 'x', null, [], { hard: 5 }, { hard: { bestTime: 'long', nights: 2 } }, { nonsense: { nights: 4 } }]) {
    GT.save.reset();
    GT.save.restore(JSON.stringify({ records: { nights: 3, places: { parish: Object.assign({}, book, { on }) } } }));
    assert.equal(GT.save.of('parish').nights, 7, JSON.stringify(on));
    assert.equal(night('parish', 'hard', { time: 100 }).bestTime, false, JSON.stringify(on));
  }
  GT.save.reset();
});

test('a place opens whatever the difficulty, and the difficulty chosen last is remembered', () => {
  GT.save.reset();
  assert.equal(GT.save.data.difficulty, 'medium');
  night('parish', 'easy', { time: 250 });
  assert.ok(GT.isOpen(GT.places.hulks, GT.save.data.records));
  GT.save.data.difficulty = 'hard';
  const text = JSON.stringify(GT.save.data);
  GT.save.reset();
  assert.equal(GT.save.restore(text).difficulty, 'hard');
  GT.save.reset();
});
