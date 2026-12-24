// The clock that every place keeps: five tides of two minutes each. The fifth brings the bell.
//
// An endless night does not stop there. Three more tides follow every bell, each of them led by one kind
// of the dead, and then the bell comes back. Those stretches, from one bell to the next, are called rounds.
//
// Who comes, and how high the sea climbs, is for each place to say: see parish.js and its neighbours.
(function (GT) {
  'use strict';

  const { lerp, smooth, clamp } = GT.util;

  const TIDE = 120, FIRST = 5, LATER = 3;
  const BELL = 5; // the index of the time when the master of the place walks, whichever round it is

  // Slack water, then a long rise; the sea falls back quickly once it has crested.
  // `time` counts from the start of the round, and `from` is how high the sea stood then. sea: from the place.
  function tideAt(time, round, from, sea) {
    const s = sea || GT.places.parish.sea, low = round ? s.lower : s.low, high = round ? s.higher : s.high, n = low.length, i = Math.floor(time / TIDE), p = time / TIDE - i;
    if (i >= n) return { level: lerp(high[n - 1], s.ringing, smooth((time - TIDE * n) / 30)), swell: 0.5, index: BELL };
    if (p < 0.26) {
      const k = smooth(p / 0.26);
      return { level: lerp(i ? high[i - 1] : round ? from : low[0], low[i], k), swell: i ? 1 - k : round ? 0.5 - k * 0.5 : 0, index: i };
    }
    const rise = smooth((p - 0.4) / 0.6);
    return { level: lerp(low[i], high[i], rise), swell: rise, index: i };
  }

  // The timetable of a round. The first is the ordinary night; for the rest, whoever has a name comes back
  // in no particular order, alone to begin with and later on in company.
  function plan(round, rng, place) {
    const p = place || GT.places.parish;
    if (!round) return { arrivals: p.arrivals, moments: p.moments };
    const names = p.named.slice(), few = (i) => Math.min(4, 1 + ((round + i) >> 1));
    for (let i = 3; i > 0; i--) { const j = rng.int(0, i), t = names[i]; names[i] = names[j]; names[j] = t; }
    return { arrivals: p.crowd, moments: [
      { at: 24, foe: names[0], count: few(0) },
      { at: 66, foe: 'thief' },
      { at: 144, foe: names[1], count: few(1) },
      { at: 176, foe: p.ring, ring: 38 },
      { at: 226, foe: 'thief' },
      { at: 264, foe: names[2], count: few(2) },
      { at: 300, foe: p.ring, ring: 44 },
      { at: 360, foe: p.master },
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
    LEAD: 3, // whoever leads a tide comes this many times as often as usual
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
