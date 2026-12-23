// Small maths and formatting helpers shared by everything else.
(function (GT) {
  'use strict';

  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const outCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

  // Shortest signed turn from angle a to angle b.
  const turn = (a, b) => {
    let d = (b - a) % TAU;
    if (d > Math.PI) d -= TAU;
    if (d < -Math.PI) d += TAU;
    return d;
  };

  // Seeded generator, so a run can be replayed exactly in tests.
  function makeRng(seed) {
    let s = seed >>> 0;
    const next = () => {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    next.range = (a, b) => a + next() * (b - a);
    next.int = (a, b) => Math.floor(a + next() * (b - a + 1));
    next.pick = (list) => list[Math.floor(next() * list.length)];
    next.chance = (p) => next() < p;
    // Picks from [{ weight }] in proportion to weight.
    next.weighted = (list) => {
      let sum = 0;
      for (const o of list) sum += o.weight;
      let r = next() * sum;
      for (const o of list) if ((r -= o.weight) < 0) return o;
      return list[list.length - 1];
    };
    return next;
  }

  function hash(x, y, s) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1103515245);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  const time = (s) => {
    s = Math.max(0, Math.floor(s));
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  };
  const count = (n) => Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ',');

  // 1 is 'first' and 42 'forty-second'. Past the ninety-ninth it resorts to figures.
  const ONES = 'first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth seventeenth eighteenth nineteenth'.split(' ');
  const TENS = 'twent thirt fort fift sixt sevent eight ninet'.split(' ');
  function ordinal(n) {
    const one = n % 10;
    if (n > 99) return n + ((n % 100) - one === 10 ? 'th' : ['th', 'st', 'nd', 'rd'][one] || 'th');
    if (n < 20) return ONES[n - 1];
    const ten = TENS[Math.floor(n / 10) - 2];
    return one ? `${ten}y-${ONES[one - 1]}` : ten + 'ieth';
  }

  GT.util = { TAU, clamp, lerp, smooth, outCubic, turn, makeRng, hash, time, count, ordinal };
})(window.GT = window.GT || {});
