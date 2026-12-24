// Checks the log of what is new: that it is well kept, that whoever has played before is told of an update once, and that all of it can be read.   node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { loadSim } from './load.mjs';
import { loadPage } from './page.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const text = (file) => fs.readFileSync(path.join(root, file), 'utf8');

test('every update says when it came and what is new in it, and the newest is first', () => {
  const GT = loadSim(), letters = new Set([' ', ...text('tools/art/font.txt').split('\n').filter((l) => l && !l.startsWith('# ')).map((l) => [...(l[0] === '!' && l[3] === ' ' ? l.slice(1) : l)][0])]);
  assert.ok(GT.news.length);
  let before = Infinity;
  for (const u of GT.news) {
    const day = Date.parse(u.date + ' UTC');
    assert.ok(/^[1-9]\d? [A-Z][a-z]+ 20\d\d$/.test(u.date) && Number.isFinite(day), `${u.title}: ${u.date} is a day`);
    assert.ok(day <= before, `${u.title} is no newer than the one above it`);
    before = day;
    assert.ok(u.title.length > 3 && u.title.length <= 36, `${u.title}: fits on a line`);
    assert.ok(u.lines.length >= 1 && u.lines.length <= 5, `${u.title}: is short`);
    for (const line of u.lines) assert.ok(/^[A-Z].*\.$/.test(line) && line.length <= 130, `${u.title}: ${line}`);
    for (const id of u.places || []) assert.ok(GT.places[id], `${u.title}: there is a place called ${id}`);
    for (const c of [u.date, u.title, ...u.lines].join('')) assert.ok(letters.has(c), `${u.title}: the lettering has no ${c}`);
  }
  assert.equal(new Set(GT.news.map((u) => u.title)).size, GT.news.length, 'no two have the same title');
});

// The save as it is when the game is opened with this in the browser's storage.
function visit(was) {
  const window = {}, box = { text: was }, shut = () => { throw new Error('denied'); };
  const localStorage = was === 'blocked' ? { getItem: shut, setItem: shut } : { getItem: () => box.text, setItem: (k, v) => { box.text = v; } };
  vm.runInContext(text('js/core/save.js'), vm.createContext({ window, localStorage }));
  window.GT.save.load();
  return [window.GT.save, box];
}

test('somebody new is told of no update that was there before them', () => {
  const [save, box] = visit(null);
  assert.equal(save.missed(3), false);
  assert.equal(box.text, null, 'nothing is kept of somebody who only looks in');
  save.write();
  assert.equal(visit(box.text)[0].missed(3), false);
  assert.equal(visit(box.text)[0].missed(4), true, 'but of the next one');
});

test('somebody who has played before is told of an update once, and loses nothing by it', () => {
  const [save, box] = visit('{"version":1,"settings":{"music":0.3},"records":{"nights":7,"kills":300}}'); // from before there was a log
  assert.equal(save.missed(3), true);
  assert.equal(save.missed(3), false, 'not again when the title comes back');
  const [again] = visit(box.text);
  assert.equal(again.missed(3), false, 'nor on the next visit');
  assert.deepEqual([again.data.settings.music, again.data.records.nights, again.data.records.kills], [0.3, 7, 300]);
  assert.equal(visit(box.text)[0].missed(4), true);
  for (const odd of ['"many"', 'null', '{}', '-4']) assert.equal(visit(`{"version":1,"news":${odd}}`)[0].missed(3), true, odd);
});

test('an older edition of the page, still in the browser, does not bring old news back', () => {
  const [save, box] = visit('{"version":1,"news":4}');
  assert.equal(save.missed(3), false);
  save.write();
  assert.equal(visit(box.text)[0].missed(4), false);
});

test('clearing the logbook does not bring old news back', () => {
  const [save, box] = visit('{"version":1,"settings":{"music":0.3},"records":{"nights":7},"news":3}');
  save.reset();
  assert.equal(save.data.records.nights, 0);
  assert.equal(visit(box.text)[0].missed(3), false);
});

test('where nothing can be kept, nobody is told the same thing at every visit', () => {
  assert.equal(visit('blocked')[0].missed(3), false);
});

test('whether somebody has been here before is known from the save', () => {
  assert.deepEqual([null, '', 'blocked', '{"version":1}'].map((was) => visit(was)[0].known), [false, false, false, true]);
});

test('the title screen leads to the log, which tells of every update in its order', async () => {
  const GT = await loadPage(), words = (e) => (typeof e === 'string' ? [e] : e.children.flatMap(words));
  assert.deepEqual([...words(GT.screens.menu({}))], ['Play', 'Endless night', 'Logbook', 'Settings', 'What’s new']);
  const el = GT.screens.news({}), all = words(el);
  assert.deepEqual([all[0], all.at(-1)], ['What’s new', 'Back']);
  let from = 0;
  for (const u of GT.news) for (const said of [u.title, u.date, ...(u.places || []).flatMap((id) => [GT.places[id].name, GT.places[id].motto]), ...u.lines]) {
    const at = all.indexOf(said, from);
    assert.ok(at > 0, `${u.title}: ${said}`);
    from = at + 1;
  }
  for (const still of [false, true]) for (let i = 0; i < 90; i++) el.tick(1 / 60, still); // the pictures of the places complain if they cannot be drawn
});
