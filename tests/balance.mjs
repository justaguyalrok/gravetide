// Lets the automated player keep a number of nights and reports how they went:
// how far it got, what killed it, and what each weapon was worth.
//
//   node tests/balance.mjs [nights=28] [skill 0..1 =1] [first seed=1] [endless] [parish, hulks or mile] [easy, medium, hard or impossible]
//
// Runs one process per core; on four, 28 nights take about half a minute, and a dozen endless ones a minute.
import { fork } from 'node:child_process';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { loadSim } from './load.mjs';
import { play } from './bot.mjs';

const [nights, skill, first] = [2, 3, 4].map((i, n) => (process.argv[i] === undefined ? [28, 1, 1][n] : +process.argv[i]));
const words = process.argv.slice(5), endless = words.includes('endless'), LEVELS = ['easy', 'medium', 'hard', 'impossible'];
const difficulty = words.find((w) => LEVELS.includes(w)) || 'medium', place = words.find((w) => w !== 'endless' && !LEVELS.includes(w)) || 'parish', AT = endless ? [600, 900, 1200, 1500, 1800, 2400] : [60, 120, 240, 360, 480, 600];

if (process.send) {
  const GT = loadSim();
  process.on('message', (seed) => {
    const seen = new Map();
    let fight = 0, crowd = 0, steps = 0;
    const r = play(GT, seed, {
      skill, endless, place, difficulty, until: endless ? 3600 : 900,
      each(run) {
        if (run.boss) fight += 1 / 60; else if (run.time > 480) { crowd += run.foes.length; steps++; }
        for (const w of run.weapons) {
          const key = w.id + ['', ' light', ' deep'][w.form];
          let o = seen.get(key);
          if (!o) seen.set(key, (o = { seconds: 0, damage: 0, last: w.dealt, boss: 0 }));
          const d = w.dealt - o.last;
          o.last = w.dealt; o.seconds += 1 / 60; o.damage += d;
          if (run.boss) o.boss += d;
        }
      },
    });
    const at = (t) => (r.log.find((o) => o.t >= t) || {}).lv || '';
    process.send({ seed, end: r.run.state, time: Math.round(r.run.time), by: r.run.fell || '', firstLevel: Math.round(r.firstLevel), levels: AT.map(at).join(' '), tides: r.run.tides, bells: r.run.bells, crowd: steps ? Math.round(crowd / steps) : '', taken: r.log.slice(1).map((o, i) => Math.round(o.taken - r.log[i].taken)), kills: r.run.stats.kills, most: r.peak, fight, bossLeft: r.bossLeft, from: r.run.stats.from, seen: [...seen] });
  });
} else {
  const seeds = Array.from({ length: nights }, (_, i) => first + i), out = [], me = fileURLToPath(import.meta.url);
  await Promise.all(Array.from({ length: Math.min(os.cpus().length, nights) }, () => new Promise((done) => {
    const child = fork(me, process.argv.slice(2));
    const next = () => { const s = seeds.shift(); if (s === undefined) { child.kill(); done(); } else child.send(s); };
    child.on('message', (m) => { out.push(m); next(); });
    next();
  })));
  out.sort((a, b) => a.seed - b.seed);

  if (endless) {
    console.log('seed   time  by           tide  bells  level at 10, 15, 20, 25, 30, 40 min  slain  abroad after 8 min  damage taken in each minute from the 11th');
    for (const o of out) console.log(String(o.seed).padEnd(5), `${Math.floor(o.time / 60)}:${String(o.time % 60).padStart(2, '0')}`.padStart(5), '', o.by.padEnd(12), String(o.tides).padStart(4), String(o.bells).padStart(6), ' ', o.levels.padEnd(35), String(o.kills).padStart(5), String(o.crowd).padStart(19), ' ', o.taken.slice(10).join(' '));
  } else console.log('seed  end   time  by           first level  level at 1, 2, 4, 6, 8, 10 min  slain  most at once');
  if (!endless) for (const o of out) console.log(String(o.seed).padEnd(5), o.end.padEnd(5), String(o.time).padStart(4), '', (o.by + (o.bossLeft !== null ? ` (${Math.round(o.bossLeft * 100)}%)` : '')).padEnd(13), String(o.firstLevel).padStart(10), ' ', o.levels.padEnd(31), String(o.kills).padStart(5), String(o.most).padStart(6));

  const won = out.filter((o) => o.end === 'won').length, met = out.filter((o) => o.fight).length, times = out.map((o) => o.time).sort((a, b) => a - b);
  console.log(endless ? `\nHalf ended before ${times[nights >> 1]} s, a quarter before ${times[nights >> 2]} s, a quarter after ${times[(nights * 3) >> 2]} s.` : `\n${won} of ${nights} nights won, ${met} reached the last bell. Half ended before ${times[nights >> 1]} s, a quarter before ${times[nights >> 2]} s.`);

  const by = {};
  for (const o of out) for (const k in o.from) by[k] = (by[k] || 0) + o.from[k] / nights;
  console.log('Damage taken in a night:', Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round(v)}`).join(', '));

  const all = {};
  for (const o of out) for (const [k, s] of o.seen) {
    const a = (all[k] = all[k] || { n: 0, seconds: 0, damage: 0, boss: 0, fight: 0, met: 0, won: 0 });
    a.n++; a.seconds += s.seconds; a.damage += s.damage; a.boss += s.boss;
    if (o.fight && s.boss) { a.fight += o.fight; a.met++; if (o.end === 'won') a.won++; }
  }
  console.log('\nweapon           nights  damage/s  damage/s at the boss' + (endless ? '' : '  won'));
  for (const k of Object.keys(all).sort()) { const a = all[k]; console.log(k.padEnd(16), String(a.n).padStart(6), String(Math.round(a.damage / a.seconds)).padStart(9), String(a.fight ? Math.round(a.boss / a.fight) : '').padStart(21), a.met && !endless ? `  ${a.won} of ${a.met}` : ''); }
}
