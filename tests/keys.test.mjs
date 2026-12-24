// Where the arrow keys lead, among things that lie as they do on the screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const document = {
  activeElement: null,
  createElement: () => ({ heard: {}, addEventListener(type, f) { this.heard[type] = f; }, append(child) { child.row = this; }, contains(e) { return e.row === this; } }),
};
const window = {};
vm.runInContext(fs.readFileSync(path.join(root, 'js/ui/dom.js'), 'utf8'), vm.createContext({ window, document }), { filename: 'js/ui/dom.js' });
const { move, cards } = window.GT.dom;

const thing = (name, left, top, right, bottom, more) => ({
  name, offsetParent: {}, row: null,
  getBoundingClientRect: () => ({ left, top, right, bottom, width: right - left, height: bottom - top }),
  closest() { return this.row; },
  focus() { document.activeElement = this; if (this.row) this.row.heard.focusin({ target: this }); },
  ...more,
});
const WAY = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
// Presses one key after another, starting from one of these things, and says where that led.
function walk(things, from, ...keys) {
  const screen = { querySelectorAll: () => things };
  things.find((e) => e.name === from).focus();
  return keys.map((key) => { move(screen, ...WAY[key]); return document.activeElement.name; }).join(' ');
}

// The choice of place in a window of 1280 by 720, with the places that are open.
const LEVELS = { easy: 391, medium: 516, hard: 640, impossible: 765 }, SHORES = { parish: 28, hulks: 444, mile: 860 };
function choice(level, ...open) {
  const places = open.map((id) => thing(id, SHORES[id], 186, SHORES[id] + 392, 610));
  cards(places);
  return [thing(level, LEVELS[level], 90, LEVELS[level] + 125, 132, { type: 'radio', checked: true }), ...places, thing('back', 601, 628, 679, 682)];
}

test('below the difficulties come the places, whichever difficulty it is and however few places are open', () => {
  for (const level in LEVELS) {
    assert.equal(walk(choice(level, 'parish'), level, 'down', 'down', 'up', 'up'), `parish back parish ${level}`, `${level}, with the parish alone`);
    assert.equal(walk(choice(level, 'parish', 'hulks'), 'parish', 'up', 'down', 'down', 'up'), `${level} parish back parish`, `${level}, with two places`);
  }
});

test('a row of cards is come back to at the card that was last in hand', () => {
  for (const level in LEVELS) for (const place in SHORES) {
    assert.equal(walk(choice(level, 'parish', 'hulks', 'mile'), place, 'up', 'down', 'down', 'up'), `${level} ${place} back ${place}`, `${level} and ${place}`);
  }
  assert.equal(walk(choice('hard', 'parish', 'hulks', 'mile'), 'mile', 'left', 'down', 'up'), 'hulks back hulks', 'the last of all, not the first');
});

test('up from the first row leads round to the last, and down from the last to the first', () => {
  for (const level in LEVELS) assert.equal(walk(choice(level, 'parish', 'hulks', 'mile'), level, 'up', 'down'), `back ${level}`, level);
});

test('left and right stay in the row, and go round in it', () => {
  assert.equal(walk(choice('easy', 'parish', 'hulks', 'mile'), 'parish', 'right', 'right', 'right', 'left'), 'hulks mile parish mile');
  assert.equal(walk(choice('easy', 'parish', 'hulks', 'mile'), 'back', 'right', 'left'), 'back back');
});

test('a list is gone through in order, however long or short its lines are', () => {
  const menu = [thing('play', 112, 240, 186, 294), thing('endless', 112, 298, 318, 352), thing('logbook', 112, 356, 246, 410), thing('settings', 112, 414, 242, 468)];
  assert.equal(walk(menu, 'play', 'down', 'down', 'down', 'down', 'up', 'up'), 'endless logbook settings play settings logbook');
  const settings = [thing('music', 600, 229, 792, 261), thing('shake', 748, 327, 792, 347), thing('back', 458, 519, 536, 565)];
  assert.equal(walk(settings, 'music', 'down', 'down', 'down', 'up', 'up'), 'shake back music back shake');
});

test('cards that lie one below the other are gone through in order as well', () => {
  const places = [thing('parish', 40, 150, 360, 260), thing('hulks', 40, 270, 360, 380), thing('mile', 40, 390, 360, 500)];
  cards(places);
  const all = [thing('hard', 200, 90, 280, 130, { type: 'radio', checked: true }), ...places, thing('back', 160, 520, 240, 570)];
  assert.equal(walk(all, 'hard', 'down', 'down', 'down', 'down', 'up'), 'parish hulks mile back mile');
});
