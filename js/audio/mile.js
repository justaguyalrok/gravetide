// The Unlit Mile, for the ear: gas, wet stone, and a season's worth of amusements that nobody has switched off.
//
// The score is a waltz for barrel organ, in G minor. Two of its pipes are out of tune, and as the night gets on they get
// no better. The Lamplighter turns it into a galop, and turns the handle faster the worse he takes it. If there is a
// morning a band plays the waltz as it was meant, and if there is not, a music box does, until it has run down.
(function (GT) {
  'use strict';

  const { tone, hiss, strike, voice, ticks, CHURCH, IRON, recipes: R } = GT.synth;
  const { INSTRUMENTS, PIECES, SUITES, BEDS, hz, bed } = GT.score;
  const { clamp, lerp } = GT.util;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ------------------------------------------------------------- what things are made of

  // Gas catching: the breath before it, and then the soft blow.
  const whoomp = (c, o, at, g, long = 0.3) => { hiss(c, o, { at, kind: 'lowpass', f: 420, to: 3000, a: 0.03, d: long, g: g * 0.8 }); tone(c, o, { at: at + 0.02, f: 168, to: 62, d: long * 0.8, g }); };
  const shards = (c, o, at, n, over, g) => { for (let i = 0; i < n; i++) strike(c, o, { at: at + Math.pow(Math.random(), 1.6) * over, f: rnd(1800, 5200), d: rnd(0.1, 0.24), g: g * rnd(0.5, 1) }); };
  const plank = (c, o, at, f, g) => { tone(c, o, { at, type: 'triangle', f, to: f * 0.62, d: 0.06, g: g * 0.7 }); tone(c, o, { at, f: f * 0.34, to: f * 0.17, d: 0.11, g }); hiss(c, o, { at, f: f * 3, q: 1, d: 0.03, g: g * 0.6 }); };
  const creaking = (c, o, at, n, f, up, gap, g) => { for (let i = 0; i < n; i++) hiss(c, o, { at: at + i * gap * (1 - i * 0.025) + Math.random() * 0.006, f: f + i * up, q: 9, d: 0.014, g: g * rnd(0.6, 1) }); };
  // Wood on stone, like half a coconut
  const clop = (c, o, at, f, g) => { tone(c, o, { at, type: 'triangle', f, to: f * 0.72, d: 0.035, g }); hiss(c, o, { at, f: f * 2.2, q: 2.4, d: 0.02, g: g * 0.8 }); };
  const ding = (c, o, at, f, d, g) => strike(c, o, { at, f, of: [[1, 1, 1], [2.42, 0.42, 0.6], [4.13, 0.22, 0.36]], d, g });
  // One of his stilts coming down on wet flags, from a good way up
  const tread = (c, o, at, g) => { tone(c, o, { at, f: 132, to: 40, d: 0.17, g }); tone(c, o, { at, type: 'triangle', f: 340, to: 205, d: 0.05, g: g * 0.5 }); hiss(c, o, { at, kind: 'lowpass', f: 1500, to: 300, d: 0.07, g: g * 0.6 }); hiss(c, o, { at: at + 0.02, f: 1900, to: 700, q: 0.7, a: 0.01, d: 0.14, g: g * 0.24 }); };
  // Organ pipes, for as long as there is wind in the bellows: from what share of their pitch, to what share of it
  const pipes = (c, o, notes, { at = 0, from = 1, to = 1, slide = 0.5, a = 0.06, hold = 0.6, d = 0.8, g = 0.2, lp = 1500 }) => { for (const f of notes) for (const cents of [-9, 7]) tone(c, o, { at, type: 'square', f: f * from, to: f * to, slide, cents, a, hold, d, g: g * 0.5, lp, vib: [6.3, 12, 0.2] }); };

  // The Lamplighter going down, all three storeys of him, and the chord that follows, each note with where it sinks to if there is no morning.
  const going = (c, o) => {
    for (let i = 0; i < 9; i++) plank(c, o, 0.04 + i * 0.1 + Math.random() * 0.05, 420 - i * 28, 0.5 - i * 0.03);
    tread(c, o, 0.95, 0.9); shards(c, o, 0.98, 14, 0.45, 0.2); whoomp(c, o, 1.02, 0.8, 0.9); tone(c, o, { at: 0.95, f: 78, to: 24, d: 1.3, g: 0.8 });
  };
  const MORNING_CHORD = [[196], [246.9, 233.1], [293.7], [392], [493.9, 466.2], [587.3]];

  Object.assign(R, {
    // ---- the street
    lamplit: [1.2, 0.3, (c, o) => { whoomp(c, o, 0, 0.8, 0.24); ding(c, o, 0.05, 1568, 0.8, 0.13); strike(c, o, { at: 0.05, f: 784, d: 0.7, g: 0.12 }); hiss(c, o, { at: 0.06, kind: 'highpass', f: 5200, a: 0.03, d: 0.4, g: 0.06 }); }, 0.06],
    lampsoft: [1.4, 0.11, (c, o) => { ding(c, o, 0, 1568, 1.1, 0.4); hiss(c, o, { kind: 'lowpass', f: 700, to: 1900, a: 0.03, d: 0.18, g: 0.2 }); }, 0.03],
    lampout: [0.5, 0.19, (c, o) => { hiss(c, o, { f: 1700, to: 300, q: 0.8, a: 0.008, d: 0.18, g: 0.9 }); tone(c, o, { f: 430, to: 140, d: 0.12, g: 0.4 }); hiss(c, o, { at: 0.1, kind: 'highpass', f: 4200, a: 0.03, d: 0.16, g: 0.1 }); }, 0.06],
    blaze: [2.6, 0.5, (c, o) => { whoomp(c, o, 0, 0.9, 0.9); whoomp(c, o, 0.09, 0.6, 0.7); [392, 493.9, 587.3, 784, 987.8].forEach((f, i) => { strike(c, o, { f, at: 0.04 + i * 0.045, d: 1.6, g: 0.13 }); tone(c, o, { type: 'triangle', f, at: 0.05, a: 0.1, d: 1.6, g: 0.08 }); }); }],
    gust: [3.6, 0.34, (c, o) => { hiss(c, o, { f: 340, to: 980, q: 2.4, a: 1.5, d: 1.7, g: 0.9 }); hiss(c, o, { f: 720, to: 1500, q: 9, a: 1.6, d: 1.4, g: 0.5 }); hiss(c, o, { kind: 'lowpass', f: 260, a: 1.2, d: 1.8, g: 0.5 }); ticks(c, o, 7, 0.09, { at: 1.3, f: 1300, q: 5, d: 0.02, g: 0.16 }); }, 0.5],
    sign: [2, 0.17, (c, o) => { tone(c, o, { type: 'sawtooth', f: 720, to: 1010, slide: 0.3, a: 0.06, hold: 0.08, d: 0.2, g: 0.4, bp: 1900, q: 5, vib: [31, 60] }); tone(c, o, { at: 0.72, type: 'sawtooth', f: 960, to: 690, slide: 0.34, a: 0.06, hold: 0.1, d: 0.2, g: 0.34, bp: 1700, q: 5, vib: [27, 60] }); plank(c, o, 1.26, 260, 0.34); plank(c, o, 1.42, 250, 0.16); }], // "Vacancies"

    // ---- those who came for the season
    'die.stroller': [0.4, 0.2, (c, o) => { voice(c, o, { f: 152, to: 96, a: 0.012, d: 0.17, g: 0.36 }); hiss(c, o, { kind: 'lowpass', f: 1300, to: 210, d: 0.16, g: 0.8 }); tone(c, o, { f: 205, to: 64, d: 0.12, g: 0.5 }); }, 0.045],
    'die.moth': [0.2, 0.13, (c, o) => { ticks(c, o, 6, 0.013, { kind: 'highpass', f: 3400, d: 0.012, g: 0.9 }); tone(c, o, { f: 980, to: 300, d: 0.05, g: 0.3 }); }, 0.05],
    'die.machine': [1.2, 0.38, (c, o) => { for (let i = 0; i < 7; i++) plank(c, o, i * 0.055 + Math.random() * 0.03, rnd(220, 420), 0.5 - i * 0.04); hiss(c, o, { kind: 'lowpass', f: 900, to: 130, d: 0.5, g: 0.7 }); tone(c, o, { f: 108, to: 34, d: 0.42, g: 0.9 }); strike(c, o, { at: 0.2, f: 164, of: IRON, d: 0.6, g: 0.08 }); }, 0.1],
    'die.photographer': [0.7, 0.26, (c, o) => { shards(c, o, 0, 7, 0.07, 0.3); hiss(c, o, { f: 760, to: 260, q: 0.9, a: 0.02, d: 0.3, g: 0.7 }); plank(c, o, 0.05, 520, 0.4); plank(c, o, 0.13, 470, 0.3); }, 0.08],
    'die.rider': [0.9, 0.26, (c, o) => { ding(c, o, 0.02, 2349, 0.6, 0.2); ticks(c, o, 8, 0.035, { f: 2100, q: 4, d: 0.016, g: 0.6 }); hiss(c, o, { f: 900, to: 300, q: 0.7, d: 0.24, g: 0.7 }); tone(c, o, { f: 170, to: 58, d: 0.14, g: 0.6 }); }, 0.08],
    'die.balloon': [0.24, 0.12, (c, o) => { tone(c, o, { type: 'sawtooth', f: 860, to: 1900, slide: 0.07, a: 0.004, d: 0.08, g: 0.3, bp: 2100, q: 3 }); }, 0.05],
    pop: [0.3, 0.32, (c, o) => { hiss(c, o, { kind: 'highpass', f: 1100, d: 0.016, g: 1 }); tone(c, o, { f: 640, to: 88, d: 0.055, g: 0.9 }); hiss(c, o, { at: 0.01, f: 900, to: 400, q: 0.7, d: 0.08, g: 0.4 }); }, 0.035],
    pose: [1.3, 0.27, (c, o) => { plank(c, o, 0, 620, 0.4); plank(c, o, 0.1, 700, 0.3); ding(c, o, 0.26, 1318.5, 0.5, 0.2); ding(c, o, 0.4, 1760, 0.6, 0.2); hiss(c, o, { at: 0.3, kind: 'highpass', f: 2600, to: 6000, a: 0.75, d: 0.1, g: 0.3 }); }, 0.08],
    snap: [1.2, 0.46, (c, o) => { hiss(c, o, { f: 3000, q: 2, d: 0.012, g: 0.9 }); hiss(c, o, { at: 0.02, kind: 'lowpass', f: 6000, to: 260, a: 0.004, d: 0.42, g: 1 }); tone(c, o, { at: 0.02, f: 142, to: 38, d: 0.24, g: 0.9 }); ticks(c, o, 14, 0.035, { at: 0.08, kind: 'highpass', f: 4300, d: 0.01, g: 0.4 }); }, 0.08],
    trill: [1, 0.19, (c, o) => { for (const at of [0, 0.32]) for (let i = 0; i < 9; i++) ding(c, o, at + i * 0.026, 2489, 0.3, 0.16 * (1 - i * 0.05)); }, 0.09],
    ride: [0.9, 0.28, (c, o) => { hiss(c, o, { f: 800, to: 2500, q: 0.9, a: 0.06, d: 0.5, g: 0.8 }); hiss(c, o, { kind: 'highpass', f: 3600, a: 0.05, d: 0.5, g: 0.24 }); ticks(c, o, 24, 0.024, { f: 3100, q: 4, d: 0.007, g: 0.5 }); }, 0.09],
    'sing@mile': [1.9, 0.2, (c, o) => { tone(c, o, { f: 349, to: 466.2, slide: 0.55, a: 0.16, hold: 0.5, d: 0.9, g: 0.6, vib: [5.7, 46, 0.3] }); tone(c, o, { f: 698, to: 932.3, slide: 0.55, a: 0.2, hold: 0.4, d: 0.8, g: 0.08, vib: [5.7, 46, 0.3] }); ticks(c, o, 5, 0.09, { at: 0.1, f: 3300, q: 1.4, d: 0.018, g: 0.3 }); }, 0.2],
    deal: [0.9, 0.32, (c, o) => { ticks(c, o, 18, 0.022, { f: 3300, q: 1.2, d: 0.013, g: 0.9 }); hiss(c, o, { f: 1100, to: 3300, q: 0.8, a: 0.06, d: 0.3, g: 0.6 }); }, 0.1],
    cardhit: [0.24, 0.26, (c, o) => { hiss(c, o, { f: 2900, d: 0.03, g: 0.9 }); tone(c, o, { type: 'triangle', f: 940, to: 280, d: 0.05, g: 0.5 }); tone(c, o, { f: 230, to: 90, d: 0.06, g: 0.6 }); }, 0.09],
    route: [1.8, 0.34, (c, o) => { ding(c, o, 0.02, 1760, 0.6, 0.16); ding(c, o, 0.2, 1760, 0.8, 0.16); for (let i = 0; i < 13; i++) clop(c, o, 0.1 + i * 0.105 + (i & 1) * 0.03, i & 1 ? 610 : 700, 0.1 + i * 0.035); hiss(c, o, { kind: 'lowpass', f: 160, to: 520, a: 1.1, d: 0.4, g: 0.9 }); }, 0.3],
    omnibus: [2.3, 0.42, (c, o) => { hiss(c, o, { kind: 'lowpass', f: 300, to: 900, a: 0.34, hold: 0.3, d: 1.2, g: 0.9, trem: [15, 0.35] }); tone(c, o, { f: 58, to: 38, a: 0.2, hold: 0.5, d: 1.1, g: 0.8, vib: [15, 90] }); ticks(c, o, 26, 0.055, { f: 1000, q: 1.6, d: 0.03, g: 0.4 }); for (let i = 0; i < 14; i++) clop(c, o, i * 0.095 + (i & 1) * 0.03, i & 1 ? 610 : 700, 0.42 * Math.exp(-Math.abs(i - 5) / 4)); for (const at of [0.1, 0.42, 0.7]) strike(c, o, { at, f: 2900, of: IRON, d: 0.12, g: 0.05 }); }],
    halt: [1.5, 0.34, (c, o) => { tone(c, o, { type: 'sawtooth', f: 1320, to: 940, slide: 0.6, a: 0.03, hold: 0.24, d: 0.34, g: 0.3, lp: 3000, vib: [33, 70] }); hiss(c, o, { f: 2700, to: 1500, q: 5, a: 0.02, hold: 0.2, d: 0.34, g: 0.5 }); ding(c, o, 0.62, 1760, 0.6, 0.2); ding(c, o, 0.8, 1760, 0.7, 0.2); }],
    hook: [0.5, 0.26, (c, o) => { strike(c, o, { f: 1480, of: IRON, d: 0.18, g: 0.2 }); hiss(c, o, { f: 2600, d: 0.02, g: 0.7 }); creaking(c, o, 0.1, 6, 1500, 130, 0.035, 0.6); strike(c, o, { at: 0.34, f: 1180, of: IRON, d: 0.12, g: 0.14 }); }, 0.08],
    vault: [0.6, 0.3, (c, o) => { hiss(c, o, { f: 340, to: 1900, q: 0.9, a: 0.05, d: 0.32, g: 0.9 }); creaking(c, o, 0, 5, 620, 90, 0.03, 0.7); }, 0.09],
    land: [0.5, 0.36, (c, o) => { tone(c, o, { f: 152, to: 44, d: 0.17, g: 0.9 }); hiss(c, o, { kind: 'lowpass', f: 1000, to: 240, d: 0.09, g: 0.7 }); plank(c, o, 0.03, 560, 0.4); }, 0.08],
    'land.galloper': [0.7, 0.4, (c, o) => { clop(c, o, 0, 470, 0.7); clop(c, o, 0.05, 410, 0.6); tone(c, o, { f: 138, to: 42, d: 0.2, g: 0.9 }); hiss(c, o, { at: 0.06, f: 700, to: 2100, q: 0.7, a: 0.04, d: 0.36, g: 0.4, trem: [23, 0.5] }); }, 0.08],
    'coil.apprentice': [0.5, 0.2, (c, o) => { creaking(c, o, 0, 9, 760, 70, 0.034, 0.9); tone(c, o, { type: 'triangle', f: 330, to: 520, a: 0.02, d: 0.26, g: 0.14 }); }, 0.1],
    'coil.galloper': [0.7, 0.28, (c, o) => { creaking(c, o, 0, 8, 520, 45, 0.045, 0.8); for (const at of [0.04, 0.12]) strike(c, o, { at, f: 2650, of: IRON, d: 0.14, g: 0.08 }); pipes(c, o, [311.1, 392], { to: 1.18, slide: 0.4, a: 0.05, hold: 0.15, d: 0.25, g: 0.12 }); }, 0.12],
    'knock@mile': [0.3, 0.17, (c, o) => { clop(c, o, 0, 780, 0.8); clop(c, o, 0.085, 640, 0.8); }, 0.06],
    rear: [1.4, 0.36, (c, o) => { for (const [f, to, at] of [[1046, 1480, 0], [1480, 830, 0.26]]) tone(c, o, { at, type: 'sawtooth', f, to, slide: 0.26, a: 0.03, hold: 0.06, d: 0.3, g: 0.3, bp: 1700, q: 1.6, vib: [13, 190] }); pipes(c, o, [233.1, 311.1, 392], { from: 0.86, slide: 0.3, a: 0.05, hold: 0.3, d: 0.5, g: 0.14 }); creaking(c, o, 0.05, 10, 480, 40, 0.05, 0.4); }],
    canter: [2.4, 0.42, (c, o) => { for (let i = 0; i < 8; i++) for (const [at, f, g] of [[0, 520, 0.4], [0.075, 610, 0.5], [0.15, 450, 0.7]]) clop(c, o, i * 0.25 + at, f, g); pipes(c, o, [196, 233.1, 293.7], { to: 1.06, slide: 1.8, a: 0.1, hold: 1.2, d: 0.6, g: 0.08 }); hiss(c, o, { f: 600, to: 1600, q: 0.6, a: 0.2, hold: 1, d: 0.8, g: 0.4, trem: [12, 0.5] }); }],
    bound: [0.5, 0.3, (c, o) => { hiss(c, o, { f: 380, to: 2000, a: 0.02, d: 0.24, g: 0.9 }); tone(c, o, { type: 'triangle', f: 236, to: 470, slide: 0.12, d: 0.16, g: 0.5 }); clop(c, o, 0, 430, 0.5); }, 0.09],
    'ring@mile': [2.4, 0.4, (c, o) => { for (const [f, at] of [[98, 0], [123, 0.1], [147, 0.05], [175, 0.18], [208, 0.24]]) voice(c, o, { at, f, to: f * rnd(0.86, 0.96), a: 0.5, hold: 0.5, d: 0.9, g: 0.22, vib: [rnd(3.2, 5.2), 90, 0.2] }); ticks(c, o, 30, 0.06, { at: 0.1, f: 640, q: 1.2, d: 0.035, g: 0.4 }); hiss(c, o, { f: 480, q: 0.7, a: 0.5, hold: 0.5, d: 0.9, g: 0.3, trem: [5.3, 0.5] }); }],
    'horn@mile': [3.4, 0.46, (c, o) => { for (const [f, g] of [[146.8, 0.5], [147.9, 0.4], [220, 0.3], [293.7, 0.16]]) tone(c, o, { type: 'sawtooth', f, a: 0.1, hold: 0.95, d: 0.16, g, lp: 780, q: 1 }); for (const [f, g] of [[98, 0.6], [98.8, 0.4], [146.8, 0.2]]) tone(c, o, { at: 1.24, type: 'sawtooth', f, to: f * 0.94, slide: 0.7, a: 0.03, hold: 0.34, d: 0.9, g, lp: 520, q: 1 }); hiss(c, o, { f: 340, a: 0.1, hold: 0.9, d: 1.2, g: 0.1 }); }], // out on the breakwater, in the fog

    // ---- the Lamplighter
    'toll@mile': [6.5, 0.58, (c, o) => { pipes(c, o, [98, 146.8, 196, 233.1, 311.1], { from: 0.62, slide: 1.7, a: 0.7, hold: 2, d: 2.4, g: 0.17, lp: 1100 }); for (const [at, g] of [[0, 0.6], [0.95, 0.75], [1.9, 1]]) { tread(c, o, at, g); creaking(c, o, at + 0.4, 7, 420, 50, 0.05, 0.3 * g); } whoomp(c, o, 2.4, 0.8, 0.9); shards(c, o, 2.44, 6, 0.3, 0.08); }],
    'swing.lamplighter': [1, 0.28, (c, o) => { creaking(c, o, 0, 11, 360, 34, 0.05, 0.8); hiss(c, o, { f: 170, to: 560, q: 0.9, a: 0.45, d: 0.26, g: 0.9 }); tone(c, o, { f: 62, to: 84, a: 0.3, d: 0.4, g: 0.4 }); strike(c, o, { at: 0.02, f: 1180, of: IRON, d: 0.3, g: 0.07 }); }, 0.12],
    'sweep@mile': [1, 0.46, (c, o) => { hiss(c, o, { f: 240, to: 2300, q: 0.9, a: 0.05, d: 0.28, g: 1 }); tone(c, o, { f: 122, to: 50, d: 0.26, g: 0.6 }); strike(c, o, { at: 0.07, f: 1660, of: IRON, d: 0.6, g: 0.07 }); hiss(c, o, { at: 0.1, f: 2600, to: 900, q: 0.7, a: 0.03, d: 0.3, g: 0.3 }); }, 0.1],
    stilt: [0.6, 0.38, (c, o) => tread(c, o, 0, 1), 0.05],
    gas: [1.2, 0.23, (c, o) => { hiss(c, o, { kind: 'highpass', f: 2200, to: 5600, a: 0.7, d: 0.2, g: 0.7 }); hiss(c, o, { f: 900, to: 1700, q: 3, a: 0.7, d: 0.2, g: 0.3, trem: [21, 0.5] }); }, 0.1],
    gasburst: [1.4, 0.5, (c, o) => { whoomp(c, o, 0, 1, 0.5); hiss(c, o, { kind: 'lowpass', f: 3800, to: 180, a: 0.012, d: 0.55, g: 0.9 }); tone(c, o, { f: 118, to: 28, d: 0.55, g: 1 }); hiss(c, o, { at: 0.12, f: 900, to: 280, q: 0.6, a: 0.05, d: 0.7, g: 0.5, trem: [19, 0.5] }); }, 0.08],
    mantles: [1.2, 0.34, (c, o) => { hiss(c, o, { f: 460, to: 2900, q: 0.9, a: 0.1, d: 0.34, g: 0.9 }); shards(c, o, 0.03, 12, 0.5, 0.16); }],
    mantle: [0.9, 0.33, (c, o) => { shards(c, o, 0, 8, 0.05, 0.26); whoomp(c, o, 0, 0.8, 0.16); hiss(c, o, { at: 0.06, f: 620, to: 1500, q: 0.7, a: 0.05, d: 0.5, g: 0.4, trem: [22, 0.5] }); }, 0.06],
    mains: [1.7, 0.34, (c, o) => { for (const [at, f, g] of [[0, 110, 0.2], [0.17, 98, 0.16], [0.41, 116, 0.12]]) strike(c, o, { at, f, of: IRON, d: 0.7, g }); tone(c, o, { f: 49, to: 40, a: 0.2, hold: 0.6, d: 0.6, g: 0.9 }); hiss(c, o, { kind: 'lowpass', f: 240, to: 700, a: 0.5, hold: 0.3, d: 0.5, g: 0.8, trem: [10, 0.4] }); }, 0.2],
    main: [1.3, 0.44, (c, o) => { whoomp(c, o, 0, 0.7, 0.2); hiss(c, o, { f: 480, to: 1500, q: 0.6, a: 0.03, hold: 0.34, d: 0.5, g: 0.9, trem: [27, 0.35] }); tone(c, o, { type: 'sawtooth', f: 98, to: 82, a: 0.02, hold: 0.3, d: 0.4, g: 0.5, lp: 560, vib: [23, 80] }); }, 0.12],
    lantern: [1.3, 0.34, (c, o) => { ticks(c, o, 9, 0.06, { f: 2300, q: 5, d: 0.012, g: 0.7 }); tone(c, o, { type: 'sawtooth', f: 1180, to: 1720, slide: 0.5, a: 0.04, hold: 0.2, d: 0.2, g: 0.16, bp: 2400, q: 4, vib: [29, 70] }); for (const f of [196, 293.7, 392]) tone(c, o, { type: 'sawtooth', f: f * 0.5, to: f, slide: 0.9, a: 0.7, d: 0.3, g: 0.16, lp: 500, lpTo: 3200 }); }],
    glare: [1.2, 0.3, (c, o) => { for (const [f, g] of [[587.3, 0.3], [784, 0.24], [1174.7, 0.14]]) tone(c, o, { type: 'sawtooth', f, a: 0.012, d: 0.7, g, lp: 4200, lpTo: 700 }); strike(c, o, { f: 1568, d: 0.8, g: 0.1 }); hiss(c, o, { f: 900, to: 3600, q: 0.8, a: 0.03, d: 0.4, g: 0.5 }); }, 0.2],
    dusk: [2.8, 0.36, (c, o) => { hiss(c, o, { kind: 'lowpass', f: 2600, to: 150, a: 1.3, d: 1.1, g: 0.8 }); hiss(c, o, { f: 1100, to: 240, q: 4, a: 1.2, d: 1.1, g: 0.6 }); tone(c, o, { f: 116, to: 39, a: 0.8, d: 1.7, g: 0.7 }); voice(c, o, { f: 78, to: 58, a: 0.9, hold: 0.2, d: 1.2, g: 0.2, vib: [4, 60, 0.3] }); }],
    blackout: [3.2, 0.48, (c, o) => { for (const f of [196, 233.1, 293.7, 392]) tone(c, o, { type: 'sawtooth', f, to: f * 0.16, slide: 1.9, a: 0.01, hold: 0.1, d: 1.9, g: 0.2, lp: 2200, lpTo: 180 }); hiss(c, o, { kind: 'lowpass', f: 3200, to: 80, d: 1.4, g: 0.7 }); ticks(c, o, 9, 0.05, { f: 2400, q: 3, d: 0.02, g: 0.4 }); tone(c, o, { at: 0.2, f: 62, to: 27, d: 2, g: 0.7 }); }],
    'mark@mile': [1, 0.4, (c, o) => { tone(c, o, { f: 1480, to: 300, slide: 0.78, a: 0.04, hold: 0.34, d: 0.36, g: 0.3 }); hiss(c, o, { f: 1700, to: 420, q: 5, a: 0.2, d: 0.6, g: 0.5 }); for (const at of [0, 0.26, 0.52]) tone(c, o, { at, f: 73, to: 50, a: 0.01, d: 0.2, g: 0.8 }); }],
    'erupt@mile': [2.8, 0.74, (c, o) => { tread(c, o, 0, 1); tone(c, o, { f: 96, to: 21, d: 1.3, g: 1 }); hiss(c, o, { kind: 'lowpass', f: 3900, to: 120, a: 0.01, d: 1.1, g: 1 }); shards(c, o, 0.02, 14, 0.4, 0.2); for (let i = 0; i < 6; i++) plank(c, o, 0.08 + i * 0.09, rnd(200, 380), 0.34); whoomp(c, o, 0.14, 0.7, 0.8); }],
    round: [1.6, 0.36, (c, o) => { for (const at of [0, 0.5]) { ticks(c, o, 17, 0.021, { at, f: 1650, q: 3.4, d: 0.013, g: 1 }); ticks(c, o, 17, 0.021, { at, f: 640, q: 2, d: 0.016, g: 0.5 }); } ticks(c, o, 14, 0.07, { at: 0.4, f: 560, q: 1.2, d: 0.03, g: 0.3 }); }], // a watchman's rattle, for whoever is behind him
    dazzled: [2.8, 0.52, (c, o) => { [392, 493.9, 587.3, 987.8].forEach((f, i) => strike(c, o, { f, at: i * 0.03, d: 1.8, g: 0.16 })); pipes(c, o, [196, 277.2, 392], { to: 0.7, slide: 1.4, a: 0.02, hold: 0.3, d: 1.4, g: 0.16 }); hiss(c, o, { f: 700, to: 3800, a: 0.02, d: 0.6, g: 0.5 }); creaking(c, o, 0.2, 14, 700, -26, 0.06, 0.4); }],
    'phase@mile': [3.8, 0.62, (c, o) => { shards(c, o, 0, 18, 0.5, 0.2); pipes(c, o, [98, 147, 196, 277.2], { to: 0.74, slide: 0.9, a: 0.02, hold: 0.5, d: 1.8, g: 0.2, lp: 1200 }); pipes(c, o, [207.7, 311.1, 415.3], { at: 1.1, from: 0.7, slide: 0.5, a: 0.3, hold: 0.5, d: 1.2, g: 0.14, lp: 1900 }); whoomp(c, o, 0.1, 0.9, 1); for (let i = 0; i < 6; i++) plank(c, o, 0.15 + i * 0.13, rnd(180, 360), 0.4); }],
    // The clock on the pier, which is an hour slow
    'ebb@mile': [4.8, 0.36, (c, o) => { [[587.3, 0], [440, 0.42], [466.2, 0.84], [392, 1.26]].forEach(([f, at]) => strike(c, o, { f, at, of: CHURCH, d: 2, g: 0.2 })); hiss(c, o, { f: 700, to: 220, q: 0.7, a: 1, d: 2.8, g: 0.6 }); }],
    'dawn@mile': [6, 0.6, (c, o) => { going(c, o); MORNING_CHORD.forEach(([f], i) => tone(c, o, { type: 'sawtooth', f, at: 1.7 + i * 0.07, a: 0.8, d: 3, g: 0.08, lp: 700, lpTo: 2600 })); }],
    'silence@mile': [6, 0.6, (c, o) => { going(c, o); MORNING_CHORD.forEach(([f, to], i) => tone(c, o, { type: 'sawtooth', f, to, slide: 2.6, at: 1.7 + i * 0.07, a: 0.8, d: 3, g: 0.08, lp: 2200, lpTo: 260 })); }],
  });

  // Which of the night's events make them. Whatever the lamps do is in tune with the organ, whichever lamp it is.
  const step = (semis) => Math.pow(2, semis / 12), FIFTHS = [0, 7, 5, 0, -5, 12], BELLS = [0, 2, 4, 7, 9, 12, 14, -3, -5];
  Object.assign(GT.synth.events, {
    lamplit: (e, at, play) => (e.b ? play('lampsoft', { pan: at.pan, wet: 0.5, rate: step(BELLS[e.a % BELLS.length]) }) : play('lamplit', { pan: at.pan, gain: at.gain, wet: 0.25, rate: step(FIFTHS[e.a % FIFTHS.length]) })),
    lampout: 'lampout', pose: 'pose', snap: 'snap', trill: 'trill', ride: 'ride', pop: 'pop', deal: 'deal', cardhit: 'cardhit', vault: 'vault', bound: 'bound', stilt: 'stilt', gas: 'gas', gasburst: 'gasburst', mantle: 'mantle', main: 'main',
    blaze: (e, at, play) => play('blaze', { pan: at.pan, wet: 0.5, rate: 1 }), gust: (e, at, play) => play('gust', { wet: 0.4, rate: rnd(0.9, 1.1) }),
    hook: (e, at, play) => play('hook', Object.assign(at, { rate: e.a.def.boss ? 0.74 : rnd(1, 1.1) })), land: (e, at, play) => play(e.a.def.id === 'galloper' ? 'land.galloper' : 'land', at),
    route: (e, at, play) => play('route', { wet: 0.4, rate: 1, pan: at.pan }), omnibus: (e, at, play) => play('omnibus', { wet: 0.2, rate: 1 }), halt: (e, at, play) => play('halt', { wet: 0.2, rate: 1, pan: at.pan }),
    rear: (e, at, play) => play('rear', { wet: 0.3, rate: 1, pan: at.pan }), canter: (e, at, play) => play('canter', { wet: 0.2, rate: 1 }),
    mantles: (e, at, play) => play('mantles', { wet: 0.3, pan: at.pan }), mains: (e, at, play) => play('mains', { wet: 0.2, rate: 1 }), lantern: (e, at, play) => play('lantern', { wet: 0.3, rate: 1, pan: at.pan }), glare: (e, at, play) => play('glare', { wet: 0.3, rate: rnd(0.98, 1.02) }),
    dusk: (e, at, play) => play('dusk', { wet: 0.4, rate: 1 }), blackout: (e, at, play) => play('blackout', { wet: 0.6, rate: 1 }), round: (e, at, play) => play('round', { wet: 0.4, rate: 1 }), dazzled: (e, at, play) => play('dazzled', { wet: 0.5, rate: 1 }),
  });

  // Water finding its way down off the roofs, and a long way out a buoy with a bell in it.
  BEDS.gutters = () => bed(13, 3, 1.5, (c, bus, ch, all) => {
    hiss(c, bus, { f: 540, q: 0.5, a: 0.01, hold: all - 0.02, d: 0.01, g: 0.12, long: 11 });
    hiss(c, bus, { f: 2300 + ch * 260, q: 2.4, a: 0.01, hold: all - 0.02, d: 0.01, g: 0.07, long: 11, trem: [0.41, 0.4] });
    for (let i = 0; i < 52; i++) { const f = rnd(620, 1900), near = Math.random(); tone(c, bus, { at: Math.random() * (all - 0.2), f, to: f * rnd(1.6, 2.2), a: 0.002, d: rnd(0.02, 0.05), g: 0.02 + near * near * near * 0.24 }); }
    for (const at of [2.2, 5.1, 9.3, 10.4]) strike(c, bus, { at: at + ch * 0.012, f: 293.7, of: CHURCH, d: 2.4, g: 0.022 });
  });

  // ------------------------------------------------------------- instruments

  Object.assign(INSTRUMENTS, {
    // Two ranks of pipes that do not quite agree, on wind that shakes a little
    barrel: [67, 2.3, (c, o) => {
      for (const [r, cents, g] of [[1, -7, 0.5], [1, 8, 0.5], [2, 4, 0.26], [3, -5, 0.2], [4, 9, 0.12]]) tone(c, o, { f: hz(67) * r, cents, a: 0.02, hold: 1.75, d: 0.3, g: g * 0.5, vib: [6.3, 9, 0.05] });
      tone(c, o, { type: 'square', f: hz(67), cents: -3, a: 0.014, hold: 1.75, d: 0.3, g: 0.13, lp: 2600, vib: [6.3, 9, 0.05] });
      hiss(c, o, { f: hz(67) * 3, q: 3, a: 0.004, d: 0.05, g: 0.2 });
    }],
    tines: [84, 2.4, (c, o) => { strike(c, o, { f: hz(84), of: [[1, 1, 1], [2.01, 0.12, 0.5], [6.27, 0.2, 0.16], [11.4, 0.05, 0.06]], d: 2.1, g: 0.6 }); hiss(c, o, { kind: 'highpass', f: 5200, d: 0.008, g: 0.24 }); tone(c, o, { type: 'triangle', f: hz(72), d: 0.12, g: 0.1 }); }],
    tuba: [43, 1.4, (c, o) => { tone(c, o, { type: 'sawtooth', f: hz(43), a: 0.026, hold: 0.36, d: 0.6, g: 0.6, lp: 640, lpTo: 230, q: 1.1 }); tone(c, o, { f: hz(43), a: 0.02, hold: 0.36, d: 0.6, g: 0.55 }); tone(c, o, { type: 'triangle', f: hz(55), a: 0.03, hold: 0.2, d: 0.4, g: 0.12 }); hiss(c, o, { f: 260, q: 1, a: 0.01, d: 0.06, g: 0.18 }); }],
    // Whistles worked by a boiler. They can be heard in the next town.
    steam: [79, 1.9, (c, o) => {
      for (const cents of [-9, 11]) tone(c, o, { f: hz(79) * 0.955, to: hz(79), slide: 0.05, cents, a: 0.016, hold: 1.25, d: 0.4, g: 0.42, vib: [7.1, 16, 0.04] });
      tone(c, o, { f: hz(91) * 0.965, to: hz(91), slide: 0.05, a: 0.02, hold: 1.2, d: 0.35, g: 0.13 }); tone(c, o, { f: hz(98), a: 0.02, hold: 1.1, d: 0.3, g: 0.05 });
      hiss(c, o, { f: hz(79), q: 5, a: 0.012, hold: 1.25, d: 0.35, g: 0.3 }); hiss(c, o, { kind: 'highpass', f: 4200, a: 0.01, hold: 1.1, d: 0.3, g: 0.045 });
    }],
    snare: [60, 0.34, (c, o) => { hiss(c, o, { kind: 'highpass', f: 1800, d: 0.15, g: 0.8 }); hiss(c, o, { f: 3800, q: 0.6, d: 0.1, g: 0.5 }); tone(c, o, { type: 'triangle', f: 215, to: 165, d: 0.07, g: 0.5 }); }],
    clash: [60, 2.2, (c, o) => { hiss(c, o, { kind: 'highpass', f: 3600, a: 0.002, d: 1.7, g: 0.6 }); strike(c, o, { f: 620, of: [[1, 1, 1], [1.34, 0.8, 0.9], [1.79, 0.7, 0.8], [2.41, 0.7, 0.9], [3.17, 0.6, 0.7], [4.6, 0.5, 0.6], [6.1, 0.4, 0.5]], d: 1.5, g: 0.06 }); hiss(c, o, { f: 900, d: 0.05, g: 0.4 }); }],
    saw: [69, 5.4, (c, o) => { for (const [r, g] of [[1, 0.6], [2, 0.05]]) tone(c, o, { f: hz(69) * r * 0.944, to: hz(69) * r, slide: 0.16, a: 0.16, hold: 3.5, d: 1.5, g, vib: [5.4, 34, 0.7] }); hiss(c, o, { f: hz(81), q: 14, a: 0.1, hold: 3.4, d: 1.2, g: 0.05 }); }],
  });
  const WITH = ['barrel', 'tines', 'tuba', 'steam', 'snare', 'clash', 'saw', 'concertina'];

  // ------------------------------------------------------------- harmony and tune

  // What the tuba plays on the first bar of two and on the second, and what the others make of it.
  const CHORDS = {
    Gm: [43, 38, 58, 62, 67], D7: [38, 45, 57, 60, 66], Cm: [36, 43, 60, 63, 67], Eb: [39, 46, 58, 63, 67], Ab: [44, 39, 60, 63, 68], Cs: [37, 43, 58, 64, 67], Fs: [42, 36, 57, 60, 63], G7: [43, 38, 59, 62, 65],
    G: [43, 38, 59, 62, 67], C: [36, 43, 60, 64, 67], A7: [45, 40, 57, 61, 67],
  };
  // [midi note, length in eighths], one line for each bar of three beats.
  const TUNE = [
    [[62, 3], [67, 1], [69, 2]], [[70, 4], [67, 2]], [[69, 3], [66, 1], [63, 2]], [[62, 6]],
    [[60, 3], [66, 1], [69, 2]], [[72, 4], [69, 2]], [[70, 2], [69, 2], [67, 2]], [[62, 4], [61, 1], [62, 1]],
    [[62, 3], [67, 1], [69, 2]], [[71, 4], [74, 2]], [[75, 3], [74, 1], [72, 2]], [[67, 6]],
    [[70, 2], [69, 2], [67, 2]], [[72, 3], [68, 1], [63, 2]], [[66, 2], [69, 2], [62, 2]], [[67, 6]],
  ];
  const TUNE_CHORDS = ['Gm', 'Gm', 'D7', 'D7', 'D7', 'D7', 'Gm', 'Gm', 'Gm', 'G7', 'Cm', 'Cm', 'Cs', 'Ab', 'D7', 'Gm'];
  // As it was written, before the weather turned
  const MORNING = [
    [[62, 3], [67, 1], [69, 2]], [[71, 4], [67, 2]], [[69, 3], [66, 1], [64, 2]], [[62, 6]],
    [[60, 3], [66, 1], [69, 2]], [[72, 4], [69, 2]], [[71, 2], [69, 2], [67, 2]], [[62, 4], [61, 1], [62, 1]],
    [[62, 3], [67, 1], [69, 2]], [[71, 4], [74, 2]], [[76, 3], [74, 1], [72, 2]], [[67, 6]],
    [[69, 2], [71, 2], [73, 2]], [[74, 3], [72, 1], [69, 2]], [[66, 2], [69, 2], [62, 2]], [[67, 6]],
  ];
  const MORNING_CHORDS = ['G', 'G', 'D7', 'D7', 'D7', 'D7', 'G', 'G', 'G', 'G7', 'C', 'C', 'A7', 'D7', 'D7', 'G'];
  // Eight bars for each of the five darks.
  const NIGHT = [
    ['Gm', 'Gm', 'Cm', 'D7', 'Gm', 'Eb', 'D7', 'Gm'],
    ['Gm', 'D7', 'Gm', 'Cm', 'Eb', 'Cs', 'D7', 'D7'],
    ['Gm', 'G7', 'Cm', 'Fs', 'Gm', 'Eb', 'Cs', 'D7'],
    ['Gm', 'Ab', 'Gm', 'Ab', 'Cm', 'Cs', 'D7', 'D7'],
    ['Gm', 'Ab', 'Fs', 'Gm', 'Eb', 'Ab', 'Cs', 'D7'],
  ];
  // The galop: two strains of eight bars, in two.
  const GALOP = [
    [['Gm', [62, 67, 69, 70, 69, 67, 66, 67]], ['Gm', [74, 0, 70, 0, 67, 0, 62, 0]], ['D7', [60, 62, 66, 69, 72, 69, 66, 62]], ['Gm', [70, 0, 69, 67, 62, 0, 0, 0]],
      ['G7', [65, 67, 71, 74, 77, 0, 74, 0]], ['Cm', [75, 0, 72, 0, 67, 0, 63, 0]], ['Ab', [68, 72, 75, 72, 69, 66, 63, 60]], ['Gm', [62, 0, 66, 0, 67, 0, 0, 0]]],
    [['Gm', [79, 0, 78, 79, 74, 0, 70, 0]], ['Cs', [79, 0, 76, 73, 70, 0, 67, 0]], ['D7', [78, 0, 74, 72, 69, 0, 66, 0]], ['Gm', [79, 0, 74, 0, 70, 0, 67, 0]],
      ['Eb', [75, 77, 79, 77, 75, 0, 70, 0]], ['Ab', [75, 77, 80, 77, 75, 0, 72, 0]], ['D7', [74, 72, 69, 66, 69, 66, 63, 60]], ['D7', [62, 61, 62, 64, 66, 67, 69, 66]]],
  ];

  // The two bad pipes: one is flat and the other sharp, and all the others are in between.
  const pipe = (m, sour) => m + (m % 12 === 3 ? -sour : m % 12 === 9 ? sour * 0.5 : 0);
  const PIPES = new Set(['barrel', 'steam']);
  const sing = (play, line, who, up, g, pan, over = 0.1, luck = 1) => { let at = 0; for (const [m, len] of line) { if (Math.random() < luck) play(who, m + up, at, len + over, g, pan); at += len; } };

  // The second half of the tune, by a spring that is running down. It does not get to the end.
  const RUNDOWN = [];
  { let at = 0, gone = 0; for (const [m, len] of TUNE.slice(8).flat().slice(0, -1)) { RUNDOWN.push([at, m]); at += len * (1 + 5 * Math.pow(gone / 48, 2)); gone += len; } }

  // ------------------------------------------------------------- the pieces

  Object.assign(PIECES, {
    mile: {
      eighth: 0.232, beats: 6, with: WITH,
      bar(n, playAt, mood) {
        const i = n % 8, round = Math.floor(n / 8), tide = Math.min(4, mood.tide), e = mood.heat, sour = 0.1 + tide * 0.06, near = lerp(1.75, 1.25, e);
        const play = (who, m, at, len, g, pan) => playAt(who, PIPES.has(who) ? pipe(m, sour) : m, at, len, g * near, pan);
        // Sixteen bars of the tune, and then sixteen of whatever the barrel has on it besides
        const sung = round % 4 < 2, k = i + (round & 1) * 8, [root, fifth, a, b, c] = CHORDS[sung ? TUNE_CHORDS[k] : NIGHT[tide][i]];
        if (n % 2 === 0) play('drone', 43, 0, 30, 0.13);
        // Oom, pah, pah. The second comes a little early, as it should.
        if (e > 0.1) play('tuba', i & 1 ? fifth : root, 0, 1.7, 0.24 + e * 0.24, -0.1);
        for (const at of [1.86, 4]) for (const m of [a, b, c]) play(e < 0.3 ? 'concertina' : 'barrel', m, at, 0.7, 0.045 + e * 0.06, 0.28);
        if (sung) {
          // First the music box in the arcade, which has teeth missing; then the organ, coming nearer
          if (e < 0.36) sing(play, TUNE[k], 'tines', 12, 0.17, -0.2, 3, 0.86);
          else { sing(play, TUNE[k], 'barrel', 0, 0.17 + e * 0.1, -0.12); if (e > 0.6) sing(play, TUNE[k], 'barrel', 12, 0.11, -0.12); }
          if (e > 0.45) play('strings', [c, b, a, b][i % 4], 0, 6.5, 0.12 + e * 0.1, 0.3);
        } else {
          [a, b, c, b + 12, c, b].forEach((m, j) => { if (Math.random() < 0.2 + e * 0.6) play('tines', m + 12, j, 3, 0.07 + (j % 2 ? 0 : 0.03) + e * 0.04, j & 1 ? 0.4 : -0.4); });
          if (i % 4 === 0) play('saw', (i ? b : c) + 12 + (tide > 2 && i ? 1 : 0), 0, 16, 0.09 + tide * 0.012, i ? 0.45 : -0.45); // somebody on the sands, with a saw
          if (e > 0.4) for (const m of [a, c]) play('strings', m, 0, 6.5, 0.09 + e * 0.11, m === a ? -0.3 : 0.3);
        }
        if (e > 0.3) for (const at of [2, 4]) play('snare', 64, at, 1, 0.035 + e * 0.06, 0.3);
        if (e > 0.42) { play('drum', 62, 0, 3, 0.34 + e * 0.2); play('knock', 67, 1, 1, 0.09, -0.4); play('knock', 72, 5, 1, 0.12, -0.4); }
        if (e > 0.55) [root + 12, root + 12, root + 19, root + 12, root + 24, root + 19].forEach((m, j) => play('cello', m, j, 0.9, 0.17 + (j ? 0 : 0.12), -0.15));
        if (e > 0.68) { play('drum', 65, 4, 2, 0.26); if (i === 0) play('clash', 60, 0, 9, 0.2, 0.2); if (i % 4 === 3) for (const j of [3, 3.5, 4, 4.5, 5, 5.5]) play('snare', 60, j, 1, 0.08 + j * 0.02, 0.3); }
        if (e > 0.74) for (const m of [a, c]) play('choir', m, 0, 6.6, 0.2, m === a ? -0.4 : 0.4);
      },
    },

    // The merry-go-round, with him at the handle: the faster he turns it, the sharper it gets.
    lamplighter: {
      eighth: (mood) => lerp(0.2, 0.156, clamp((mood.heat - 0.6) / 0.4, 0, 1)), beats: 8, with: WITH,
      bar(n, playAt, mood) {
        const i = n % 8, round = Math.floor(n / 8), wild = clamp((mood.heat - 0.6) / 0.4, 0, 1), second = round & 1;
        const play = (who, m, at, len, g, pan) => playAt(who, (PIPES.has(who) ? pipe(m, 0.3) : m) + wild, at, len, g * 1.2, pan);
        const [name, line] = GALOP[second][i], [root, fifth, a, b, c] = CHORDS[name], ends = i % 4 === 3, about = (j) => Math.sin((n + j / 8) * 0.8) * 0.5; // it goes round, too
        play('tuba', root, 0, 1.6, 0.5, -0.1); play('tuba', fifth, 4, 1.6, 0.44, -0.1); if (i & 1) play('tuba', root, 6, 1, 0.34, -0.1);
        for (const at of [2, 6]) for (const m of [a, b, c]) play('barrel', m, at, 0.8, 0.12, 0.28);
        for (const [j, g] of [[0, 0.12], [2, 0.24], [3, 0.1], [4, 0.12], [6, 0.24], [7, 0.12]]) play('snare', 60, j, 1, g, 0.25);
        play('drum', 60, 0, 3, 0.6); play('drum', 62, 4, 3, 0.5); if (second) play('drum', 66, 6, 1, 0.3);
        if (ends) for (const j of [4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5]) play('snare', 60 + j, j, 1, 0.06 + j * 0.022, 0.25);
        if (i % 4 === 0) play('clash', 60, 0, 12, 0.26, 0.2);
        line.forEach((m, j) => { if (!m) return; const len = line[j + 1] === 0 ? 1.7 : 0.9; play('barrel', m, j, len, 0.24, about(j)); play('steam', m + 12, j, len, second ? 0.17 : 0.13, -about(j)); });
        // Everything that is on the thing goes up and down
        for (let j = 0; j < 16; j++) play('tines', [a, b, c, b, a + 12, c, b, c][j % 8] + 12, j / 2, 1.5, 0.05 + (j % 4 ? 0 : 0.03), about(j / 2 + 4));
        [root + 12, root + 12, root + 19, root + 12, root + 24, root + 12, root + 19, root + 12].forEach((m, j) => play('cello', m, j, 0.9, 0.2 + (j % 4 ? 0 : 0.1), -0.2));
        for (const m of [a, c]) play('strings', m, 0, 8.4, 0.18, m === a ? -0.4 : 0.4);
        if (second && i % 2 === 0) play('saw', c + 12, 0, 14, 0.13, i % 4 ? 0.5 : -0.5);
        if (wild > 0.4) { for (const m of [a, b]) play('choir', m, 0, 8.4, 0.26, m === a ? -0.4 : 0.4); if (i % 4 === 0) play('bell', 55, 0, 16, 0.24); }
        if (wild > 0.8) for (const m of [b + 12, c + 12]) play('strings', m, 0, 8.4, 0.18, 0.3);
      },
    },

    'mile.morning': {
      eighth: 0.27, beats: 6, once: 17, with: WITH,
      bar(n, play) {
        if (n === 16) { for (const m of [43, 55, 59, 62, 67]) play('strings', m, 0, 14, 0.2); for (const [m, at] of [[79, 0], [83, 1], [86, 2], [91, 3]]) play('tines', m, at, 14, 0.24); for (const m of [59, 62, 67]) play('barrel', m, 0, 5, 0.12); play('tuba', 43, 0, 4, 0.4); return; }
        const [root, fifth, a, b, c] = CHORDS[MORNING_CHORDS[n]], twice = n > 7;
        for (const m of [a, b, c]) play('strings', m, 0, 6.6, 0.2, (m - 62) * 0.05);
        play('tuba', n & 1 ? fifth : root, 0, 1.8, 0.4, -0.1);
        for (const at of [1.86, 4]) for (const m of [a, b, c]) play('concertina', m, at, 0.8, 0.1, 0.28);
        sing(play, MORNING[n], 'barrel', 0, 0.26, -0.1, 0.1); sing(play, MORNING[n], 'tines', 24, twice ? 0.17 : 0.12, 0.2, 3);
        if (twice) { sing(play, MORNING[n], 'cello', 0, 0.24, 0.1, 0.3); for (const at of [2, 4]) play('snare', 64, at, 1, 0.05, 0.3); play('drum', 62, 0, 3, 0.26); }
      },
    },

    // Somebody has left the music box open
    'mile.silence': {
      eighth: 0.27, beats: 6, once: 18, with: WITH,
      bar(n, play) {
        if (n % 3 === 0 && n < 15) play('drone', 43, 0, 30, 0.34 - n * 0.012);
        for (const [at, m] of RUNDOWN) if (Math.floor(at / 6) === n) play('tines', m + 12, at - n * 6, 5, 0.66 - n * 0.012, 0.1);
        if (n === 6 || n === 12) play('saw', n === 6 ? 70 : 69, 1, 18, 0.18, n === 6 ? -0.5 : 0.5);
      },
    },
  });

  SUITES.mile = { night: 'mile', master: 'lamplighter', morning: 'mile.morning', silence: 'mile.silence', beds: { sea: [0.05, 0.12], gutters: [0.2, 0.14], wind: [0.03, 0.16] }, far: 'sign' };
})(window.GT = window.GT || {});
