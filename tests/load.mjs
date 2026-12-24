// Loads the simulation (no page, no canvas) so that it can be played from Node.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const SIM = [
  'js/core/util.js', 'js/core/save.js', 'js/core/pace.js',
  'js/data/weapons.js', 'js/data/charms.js', 'js/data/foes.js', 'js/data/night.js', 'js/data/difficulties.js',
  'js/data/places.js', 'js/data/parish.js', 'js/data/hulks.js', 'js/data/mile.js', 'js/data/news.js',
  'js/sim/terrain.js', 'js/sim/ice.js', 'js/sim/street.js', 'js/sim/grid.js', 'js/sim/keeper.js',
  'js/sim/foes.js', 'js/sim/frozen.js', 'js/sim/promenade.js', 'js/sim/boss.js', 'js/sim/patience.js', 'js/sim/lamplighter.js',
  'js/sim/arsenal.js', 'js/sim/upgrades.js', 'js/sim/director.js', 'js/sim/run.js',
];

// What paints the ground, for whoever wants to look at that as well. It needs no page either.
export const PAINT = ['js/render/field.js', 'js/render/traces.js', 'js/render/easel.js', 'js/render/ground.js', 'js/render/floe.js', 'js/render/cobbles.js'];

// What is heard. Only playing it needs a page.
export const SOUND = ['js/audio/synth.js', 'js/audio/music.js', 'js/audio/hulks.js', 'js/audio/mile.js', 'js/audio/mixer.js'];

export function loadSim(more = []) {
  const store = new Map();
  const window = {};
  const localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  const context = vm.createContext({ window, localStorage, console, Math, performance });
  for (const file of [...SIM, ...more]) vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
  window.GT.terrain.init(11);
  return window.GT;
}
