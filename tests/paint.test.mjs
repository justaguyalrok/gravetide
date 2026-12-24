// Whether what is painted tells the truth about the rules.  node --test tests/paint.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { loadSim, PAINT } from './load.mjs';

const GT = loadSim(PAINT);
GT.ice.init(11);
for (const painter of Object.values(GT.grounds)) painter.build(11);
const { ice } = GT, floe = GT.grounds.ice, W = 400, H = 260;
const light = (p) => ((p & 255) * 0.3 + ((p >> 8) & 255) * 0.59 + ((p >> 16) & 255) * 0.11);

// A night on the ice with the swell at a given height, and its picture. The keeper is in the middle of it.
function scene(level) {
  const run = new GT.Run({ seed: 5, place: 'hulks' }), traces = new GT.Traces();
  run.tide.level = level;
  const x = Math.floor(run.keeper.x) - W / 2, y = Math.floor(run.keeper.y) - H / 2;
  traces.cover(x, y, W, H);
  return {
    run, land: run.land, traces, x, y,
    paint(time = 5, spare = false, out = new Uint32Array(W * H)) { floe.paint(out, W, H, x, y, run, time, traces, 0, null, spare); return out; },
    // The mean light of every plate that lies wholly in the picture, taking only its middle
    plates(out) {
      const sum = new Map(), cut = new Set();
      for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
        const at = (((y + j) & 1023) << 10) | ((x + i) & 1023), p = ice.plate[at];
        if (i === 0 || j === 0 || i === W - 1 || j === H - 1) cut.add(p);
        if (ice.edge[at] < 5 * ice.FINE || floe.aboard(x + i, y + j)) continue; // planks are planks: see below
        const s = sum.get(p) || sum.set(p, { n: 0, sum: 0 }).get(p);
        s.n++; s.sum += light(out[j * W + i]);
      }
      return [...sum].filter(([p, s]) => !cut.has(p) && s.n > 60).map(([p, s]) => ({ p, light: s.sum / s.n }));
    },
  };
}
const mean = (list) => list.reduce((a, b) => a + b.light, 0) / list.length;

test('every place has a painter for its ground', () => {
  for (const place of Object.values(GT.places)) assert.ok(GT.grounds[place.land] && GT.grounds[place.land].paint, place.id);
});

test('one can tell by the shade alone what will bear, what may not, and what is water', () => {
  for (const level of [0.2, 0.4, 0.62]) {
    const s = scene(level), near = s.plates(s.paint()).map((q) => q.p);
    for (const p of near.filter((p, i) => i % 5 === 0)) { s.land.break(p, 6); s.land.long[p] = 8; } // broken two seconds ago
    const all = s.plates(s.paint()), open = all.filter((q) => s.land.open[q.p] > 0), firm = all.filter((q) => !(s.land.open[q.p] > 0));
    const thin = firm.filter((q) => s.land.slack(q.p) > 0), safe = firm.filter((q) => s.land.slack(q.p) < -0.07);
    assert.ok(open.length > 4 && thin.length > 4 && safe.length > 4, `${open.length} ${thin.length} ${safe.length}`);
    assert.ok(mean(safe) > 2.2 * mean(thin), `safe ${mean(safe)}, thin ${mean(thin)}`);
    assert.ok(mean(thin) > 1.5 * mean(open), `thin ${mean(thin)}, water ${mean(open)}`);
    assert.ok(Math.min(...safe.map((q) => q.light)) > 1.4 * Math.max(...thin.map((q) => q.light)), 'not one plate of it leaves room for doubt');
  }
});

test('there are planks only where the ice bears all night, however high the swell', () => {
  let most = 0, planks = 0;
  for (const round of [0, 1, 4]) for (let t = 0; t < 620; t += 5) most = Math.max(most, GT.night.tideAt(t, round, 0.5, GT.places.hulks.sea).level);
  for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) if (floe.aboard(x, y)) { planks++; const thick = ice.thick[ice.at(x, y)]; if (!(thick > most)) assert.fail(`planks at ${x}, ${y} over ice ${thick} thick, with a swell of ${most}`); }
  assert.ok(planks > 6 * 3000, `${planks} pixels of deck`);
  for (const f of floe.fittings) assert.ok(ice.thick[ice.at(f.x, f.y)] > most || /ridge/.test(f.name), `${f.name} stands on thin ice`);
});

test('a hole is painted in the very shape the rules give it, while it opens and while it closes', () => {
  const s = scene(0.3), p = s.plates(s.paint()).find((q) => ice.span[q.p] > 12).p;
  s.land.break(p, 9);
  for (const left of [6, 2.4, 1.2]) {
    s.land.open[p] = left;
    const out = s.paint();
    let wrong = 0, wet = 0;
    for (let j = 8; j < H; j++) for (let i = 0; i < W; i++) {
      const at = (((s.y + j) & 1023) << 10) | ((s.x + i) & 1023);
      if (ice.plate[at] !== p) continue;
      const water = s.land.depth(s.x + i, s.y + j) > 0;
      if (water) { wet++; if (light(out[j * W + i]) > 60) wrong++; }
    }
    assert.ok(wet > 100, `${left}: ${wet}`);
    assert.ok(wrong < wet * 0.2, `${left}: ${wrong} of ${wet} pixels of water look like ice`); // the cut edge, and bits afloat
  }
});

test('cracks spread as the strain rises', () => {
  const s = scene(0.62), { p } = s.plates(s.paint()).filter((q) => s.land.slack(q.p) > 0.1).sort((a, b) => ice.span[b.p] - ice.span[a.p])[0];
  const lit = [0, 0.3, 0.6, 0.95].map((strain) => { s.land.strain[p] = strain; return s.plates(s.paint()).find((q) => q.p === p).light; });
  assert.ok(lit[1] > lit[0] && lit[2] > lit[1] && lit[3] > lit[2], lit.join(' '));
});

test('ice that is about to be broken from below turns red, and only that', () => {
  const s = scene(0.3), before = s.paint(), [{ p }] = s.plates(before);
  floe.warn([p], 1);
  const after = s.paint(), again = s.paint();
  let red = 0, other = 0;
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const o = j * W + i;
    if (after[o] === before[o]) continue;
    if (ice.at(s.x + i, s.y + j) !== p) { other++; continue; }
    if ((after[o] & 255) > ((after[o] >> 8) & 255) * 1.3) red++;
  }
  assert.ok(red > 60, String(red));
  assert.equal(other, 0);
  assert.deepEqual(again, before, 'and it has to be said again for every picture');
});

test('a slow machine gets the same picture, a half at a time', () => {
  const s = scene(0.5);
  for (const q of s.plates(s.paint()).slice(0, 6)) { s.land.break(q.p, 6); s.land.long[q.p] = 8; }
  const whole = s.paint(9), out = new Uint32Array(W * H);
  s.paint(9, true, out); s.paint(9, true, out); s.paint(9, true, out);
  let off = 0;
  for (let i = W * 8; i < out.length; i++) if (out[i] !== whole[i]) off++;
  assert.ok(off < out.length * 0.01, `${off} pixels differ`); // the thickness of a cut edge is judged by the rows that are painted
});

test('footprints go with the ice they are on', () => {
  const s = scene(0.3), [{ p }] = s.plates(s.paint()), under = floe.under(s.run), at = ((ice.y[p] | 0) << 10) | (ice.x[p] | 0);
  assert.equal(under(at), false);
  s.land.break(p, 9);
  assert.equal(floe.under(s.run)(at), true);
  assert.ok(floe.mirror(s.run)(at) > 0.9);
});

// ------------------------------------------------------------- the street of the Unlit Mile

const street = GT.grounds.street;
function mile(level) {
  const run = new GT.Run({ seed: 5, place: 'mile' }), traces = new GT.Traces();
  run.tide.level = level;
  const x = Math.floor(run.keeper.x) - W / 2, y = Math.floor(run.keeper.y) - H / 2;
  traces.cover(x, y, W, H);
  return { run, traces, x, y, paint(time = 5, spare = false, out = new Uint32Array(W * H)) { street.paint(out, W, H, x, y, run, time, traces, 0, null, spare); return out; } };
}

test('the street is under water exactly where the rules say so', () => {
  const dry = mile(0).paint();
  for (const level of [0.2, 0.45, 0.78]) {
    const s = mile(level), out = s.paint(), under = street.under(s.run);
    let wet = 0, changed = 0, firm = 0, touched = 0;
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const o = j * W + i, d = s.run.land.depth(s.x + i, s.y + j);
      assert.equal(under((((s.y + j) & 1023) << 10) | ((s.x + i) & 1023)), d > 0);
      if (d > 0.012) { wet++; if (out[o] !== dry[o]) changed++; }
      if (d < -0.05) { firm++; if (out[o] !== dry[o]) touched++; }
    }
    assert.ok(wet > 300 && firm > 300, `${level}: ${wet} under water, ${firm} not`);
    assert.equal(touched, 0, `${level}: ${touched} of ${firm} pixels of dry street have changed`);
    assert.ok(changed > wet * 0.995, `${level}: only ${changed} of ${wet} pixels of water look any different`);
  }
});

test('the road goes under before the pavement does', () => {
  const s = mile(0.4), under = street.under(s.run), [from, to] = GT.street.ROAD, n = { road: 0, path: 0 }, wet = { road: 0, path: 0 };
  for (let y = 0; y < 1024; y += 2) for (let x = 0; x < 1024; x += 2) { const v = y & 511, on = v >= from && v < to ? 'road' : 'path'; n[on]++; if (under((y << 10) | x)) wet[on]++; }
  assert.ok(wet.road / n.road > 0.6 && wet.path / n.path < 0.25, `${wet.road / n.road} of the road, ${wet.path / n.path} of the pavement`);
});

test('black water is darker than any stone, so that one can tell where one is wading', () => {
  const s = mile(0.5), out = s.paint(), at = (deep) => { let sum = 0, n = 0; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const d = s.run.land.depth(s.x + i, s.y + j); if (deep ? d > 0.06 : d < -0.05) { sum += light(out[j * W + i]); n++; } } return sum / n; };
  assert.ok(at(false) > 1.8 * at(true), `stone ${at(false)}, water ${at(true)}`);
});

test('a slow machine gets the same street, a half at a time', () => {
  const s = mile(0.4), whole = s.paint(9), out = new Uint32Array(W * H);
  s.paint(9, true, out); s.paint(9, true, out); s.paint(9, true, out);
  let off = 0;
  for (let i = 0; i < out.length; i++) if (out[i] !== whole[i]) off++;
  assert.equal(off, 0);
});
