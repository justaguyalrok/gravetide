// Loads the simulation (no page, no canvas) so that it can be played from Node.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

export const SIM = [
  'js/core/util.js', 'js/core/save.js', 'js/core/pace.js',
  'js/data/weapons.js', 'js/data/charms.js', 'js/data/foes.js', 'js/data/night.js',
  'js/sim/terrain.js', 'js/sim/grid.js', 'js/sim/keeper.js', 'js/sim/foes.js', 'js/sim/boss.js',
  'js/sim/arsenal.js', 'js/sim/upgrades.js', 'js/sim/director.js', 'js/sim/run.js',
];

export function loadSim() {
  const store = new Map();
  const window = {};
  const localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  const context = vm.createContext({ window, localStorage, console, Math, performance });
  for (const file of SIM) vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
  window.GT.terrain.init(11);
  return window.GT;
}
