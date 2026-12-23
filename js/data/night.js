// One night on the shore: five tides of two minutes each. The fifth brings the bell.
//
// An endless night does not stop there. Three more tides follow every bell, each of them led by one kind
// of the dead, and then the bell comes back. Those stretches, from one bell to the next, are called rounds.
(function (GT) {
  'use strict';

  const { lerp, smooth, clamp } = GT.util;

  const TIDE = 120, FIRST = 5, LATER = 3;
  const BELL = 5; // the index of the time when Old Belfry walks, whichever round it is
  // Share of the shore under water at each low and each high tide, and while the bell rings.
  const LOW = [0.08, 0.12, 0.17, 0.23, 0.3], HIGH = [0.36, 0.45, 0.54, 0.64, 0.76];
  const LOWER = [0.2, 0.27, 0.34], HIGHER = [0.66, 0.76, 0.86];
  const RINGING = 0.62;

  // Slack water, then a long rise; the sea falls back quickly once it has crested.
  // `time` counts from the start of the round, and `from` is how high the sea stood then.
  function tideAt(time, round, from) {
    const low = round ? LOWER : LOW, high = round ? HIGHER : HIGH, n = low.length, i = Math.floor(time / TIDE), p = time / TIDE - i;
    if (i >= n) return { level: lerp(high[n - 1], RINGING, smooth((time - TIDE * n) / 30)), swell: 0.5, index: BELL };
    if (p < 0.26) {
      const k = smooth(p / 0.26);
      return { level: lerp(i ? high[i - 1] : round ? from : low[0], low[i], k), swell: i ? 1 - k : round ? 0.5 - k * 0.5 : 0, index: i };
    }
    const rise = smooth((p - 0.4) / 0.6);
    return { level: lerp(low[i], high[i], rise), swell: rise, index: i };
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
  // The later rounds. Whoever leads the tide comes LEAD times as often as this, and everyone else a little less.
  const crowd = [
    { foe: 'drowned', from: 0, to: 360, every: [0.34, 0.26], size: [1, 3] },
    { foe: 'drowned', from: 4, to: 360, every: [9, 7], size: [24, 30], pack: true },
    { foe: 'skitter', from: 8, to: 360, every: [9, 7], size: [24, 34], pack: true },
    { foe: 'eel', from: 3, to: 360, every: [1.9, 1.3], size: [1, 2] },
    { foe: 'brute', from: 5, to: 360, every: [3.4, 2.6], size: [1, 2] },
    { foe: 'chorister', from: 4, to: 360, every: [3, 2.2], size: [1, 2] },
    { foe: 'jelly', from: 2, to: 360, every: [2, 1.5], size: [2, 4] },
    { foe: 'drowned', from: 372, to: 2160, every: [2.2, 1.2], size: [1, 2] },
    { foe: 'skitter', from: 385, to: 2160, every: [16, 10], size: [6, 10], pack: true },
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

  // The timetable of a round. The first is the ordinary night; for the rest, whoever has a name comes back
  // in no particular order, alone to begin with and later on in company.
  function plan(round, rng) {
    if (!round) return { arrivals, moments };
    const names = ['bosun', 'oldbrute', 'choirmaster', 'matriarch'], few = (i) => Math.min(4, 1 + ((round + i) >> 1));
    for (let i = 3; i > 0; i--) { const j = rng.int(0, i), t = names[i]; names[i] = names[j]; names[j] = t; }
    return { arrivals: crowd, moments: [
      { at: 24, foe: names[0], count: few(0) },
      { at: 66, foe: 'thief' },
      { at: 144, foe: names[1], count: few(1) },
      { at: 176, foe: 'jelly', ring: 38 },
      { at: 226, foe: 'thief' },
      { at: 264, foe: names[2], count: few(2) },
      { at: 300, foe: 'jelly', ring: 44 },
      { at: 360, foe: 'belfry' },
    ] };
  }

  // Seconds of tide the shore has seen; the time the bell rings is not among them.
  const hourAt = (round, time) => (round ? TIDE * (FIRST + (round - 1) * LATER) : 0) + Math.min(time, TIDE * (round ? LATER : FIRST));

  // Past the first bell everything compounds, because the keeper's strength does too, and someone has to win.
  const past = (hour, rate) => Math.pow(1 + rate, Math.max(0, hour / 60 - 10));
  const toughness = (hour) => { const m = hour / 60; return (1 + 0.55 * m + 0.155 * m * m) * past(hour, 0.05); };
  const RUNG = toughness(TIDE * FIRST);

  GT.night = {
    TIDE,
    BELL,
    BOSS_AT: TIDE * FIRST,
    LEAD: 3,
    KINDS: ['drowned', 'skitter', 'eel', 'brute', 'chorister', 'jelly'],
    PATIENCE: 150, // how long an endless night lets the bell ring before the tide turns regardless
    CALM: 8, // how long nobody comes ashore once it has fallen, and
    HUSH: 3.4, // how long not even a choice interrupts the sight of it
    tideAt,
    hourAt,
    plan,
    // How far into a round the bell comes.
    bellAt: (round) => TIDE * (round ? LATER : FIRST),
    // Which tide of the night it is, counted from one.
    count: (round, index) => (round ? FIRST + (round - 1) * LATER + Math.min(index, LATER - 1) : Math.min(index, FIRST - 1)) + 1,
    // Enemies grow hardier through the night...
    toughness,
    // ...and by the first bell they are this hardy, so that everything after it is measured from there.
    late: (hour) => Math.max(1, toughness(hour) / RUNG),
    // Their blows land softly at first, while the shore is still new to you, and hard by the end.
    menace: (hour) => (0.7 + (Math.min(hour, 600) / 600) * 0.7) * past(hour, 0.04),
    pace: (hour) => (hour < 600 ? 1 + (hour / 600) * 0.35 : 1.6 - 0.25 * Math.exp((600 - hour) / 900)),
    // Never more than this many abroad at once.
    crowd: (time) => Math.round(lerp(90, 380, clamp(time / 520, 0, 1))),
  };
})(window.GT = window.GT || {});
