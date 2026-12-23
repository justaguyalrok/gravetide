// One night on the shore: five tides of two minutes each. The fifth brings the bell.
(function (GT) {
  'use strict';

  const { lerp, smooth, clamp } = GT.util;

  const TIDE = 120;
  // Share of the shore under water at each low and each high tide.
  const LOW = [0.08, 0.12, 0.17, 0.23, 0.3, 0.46];
  const HIGH = [0.36, 0.45, 0.54, 0.64, 0.76, 0.76];

  // Slack water, then a long rise; the sea falls back quickly once it has crested.
  function tideAt(time) {
    const i = Math.min(5, Math.floor(time / TIDE)), p = time / TIDE - i;
    if (time >= TIDE * 5) return { level: lerp(HIGH[4], LOW[5] + 0.16, smooth((time - TIDE * 5) / 30)), swell: 0.5, index: 5 };
    if (p < 0.26) return { level: lerp(i ? HIGH[i - 1] : LOW[0], LOW[i], smooth(p / 0.26)), swell: i ? 1 - smooth(p / 0.26) : 0, index: i };
    const rise = smooth((p - 0.4) / 0.6);
    return { level: lerp(LOW[i], HIGH[i], rise), swell: rise, index: i };
  }

  // Who comes, from when until when, how often (seconds between arrivals, start to end), and how many at once.
  // `pack` arrives together from one side; the rest are scattered around the edge of sight.
  const arrivals = [
    { foe: 'drowned', from: 0, to: 600, every: [0.8, 0.26], size: [1, 3] },
    { foe: 'drowned', from: 16, to: 600, every: [13, 7], size: [10, 30], pack: true },
    { foe: 'skitter', from: 42, to: 600, every: [12, 7], size: [12, 34], pack: true },
    { foe: 'eel', from: 132, to: 600, every: [4.8, 1.3], size: [1, 2] },
    { foe: 'brute', from: 190, to: 600, every: [11, 2.6], size: [1, 2] },
    { foe: 'chorister', from: 250, to: 600, every: [6, 2.2], size: [1, 2] },
    { foe: 'jelly', from: 330, to: 600, every: [4, 1.5], size: [2, 4] },
    { foe: 'drowned', from: 612, to: 2400, every: [2.2, 1.2], size: [1, 2] },
    { foe: 'skitter', from: 625, to: 2400, every: [16, 10], size: [6, 10], pack: true },
  ];

  // Things that happen once.
  const moments = [
    { at: 96, foe: 'thief' },
    { at: 120, foe: 'bosun' },
    { at: 236, foe: 'thief' },
    { at: 240, foe: 'oldbrute' },
    { at: 300, foe: 'jelly', ring: 26 },
    { at: 360, foe: 'choirmaster' },
    { at: 420, foe: 'jelly', ring: 32 },
    { at: 436, foe: 'thief' },
    { at: 480, foe: 'matriarch' },
    { at: 508, foe: 'matriarch' },
    { at: 535, foe: 'jelly', ring: 38 },
    { at: 600, foe: 'belfry' },
  ];

  GT.night = {
    TIDE,
    BOSS_AT: TIDE * 5,
    tideAt,
    arrivals,
    moments,
    // Enemies grow hardier through the night.
    toughness: (time) => { const m = Math.min(time, 600) / 60; return 1 + 0.55 * m + 0.155 * m * m; },
    // Their blows land softly at first, while the shore is still new to you, and hard by the end.
    menace: (time) => 0.7 + (Math.min(time, 600) / 600) * 0.7,
    pace: (time) => 1 + (Math.min(time, 600) / 600) * 0.35,
    // Never more than this many abroad at once.
    crowd: (time) => Math.round(lerp(90, 380, clamp(time / 520, 0, 1))),
  };
})(window.GT = window.GT || {});
