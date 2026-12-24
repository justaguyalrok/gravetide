// The Winter Hulks, for the ear: ice, whalers, and the great dead whale herself.
//
// The score is a whalemen's forebitter in the Dorian mode, for concertina, fiddle and boots on a deck.
// It is in four, where the parish rocks in six. When The Patience comes up it turns into a hauling song.
(function (GT) {
  'use strict';

  const { tone, hiss, strike, voice, ticks, CHURCH, IRON, recipes: R } = GT.synth;
  const { INSTRUMENTS, PIECES, SUITES, BEDS, hz, bed } = GT.score;
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ------------------------------------------------------------- what things are made of

  // A thick sheet of ice carries high notes faster than low ones, so a crack far off arrives as a falling chirp.
  const chirp = (c, o, at, f, g) => { tone(c, o, { at, f, to: f * 0.05, slide: 0.24, a: 0.001, d: 0.42, g }); tone(c, o, { at: at + 0.012, f: f * 0.62, to: f * 0.04, slide: 0.3, a: 0.001, d: 0.5, g: g * 0.6 }); };
  const bubbles = (c, o, at, n, over, g) => { for (let i = 0; i < n; i++) { const f = rnd(180, 520); tone(c, o, { at: at + Math.random() * over, f, to: f * 2.1, a: 0.004, d: 0.06, g: g * rnd(0.5, 1) }); } };
  const snap = (c, o, at, g) => { hiss(c, o, { at, kind: 'highpass', f: 2500, d: 0.018, g }); hiss(c, o, { at, f: 1000, to: 420, q: 0.9, d: 0.1, g: g * 0.8 }); };
  const timber = (c, o, at, g) => { hiss(c, o, { at, f: 720, q: 1.1, d: 0.09, g }); tone(c, o, { at, type: 'square', f: 165, to: 70, d: 0.07, g: g * 0.4 }); ticks(c, o, 4, 0.03, { at: at + 0.03, f: 1500, q: 3, d: 0.02, g: g * 0.5 }); };
  // Wood or ice under strain: it slips and holds, slips and holds, and each time a little higher.
  const creaking = (c, o, at, n, f, up, gap, g) => { for (let i = 0; i < n; i++) hiss(c, o, { at: at + i * gap * (1 - i * 0.03) + Math.random() * 0.006, f: f + i * up, q: 8, d: 0.013, g: g * rnd(0.6, 1) }); };
  // Her voice: a long call which slides, with a breath in it.
  const call = (c, o, at, from, to, slide, hold, d, g) => {
    for (const [r, k, v] of [[1, 1, 26], [2, 0.34, 26], [3, 0.12, 20], [0.5, 0.4, 14]]) tone(c, o, { at, f: from * r, to: to * r, slide, a: 0.18, hold, d, g: g * k, vib: [4.4, v, slide] });
    hiss(c, o, { at, f: from * 2, to: to * 2, q: 9, a: 0.2, hold, d, g: g * 0.3 });
  };
  // The Patience going down for good, and the chord that follows, each note with where it sinks to if there is no morning.
  const going = (c, o) => { call(c, o, 0, 233, 98, 1.7, 0.6, 1.2, 0.3); tone(c, o, { f: 82, to: 22, d: 1.7, g: 0.9 }); hiss(c, o, { kind: 'lowpass', f: 3000, to: 140, a: 0.02, d: 1.8, g: 0.8 }); for (let i = 0; i < 7; i++) timber(c, o, 0.05 + i * 0.13 + Math.random() * 0.08, 0.4 - i * 0.03); };
  const MORNING_CHORD = [[220], [277.2, 261.6], [329.6], [440], [554.4, 523.3], [659.3]];

  Object.assign(R, {
    // ---- the ice
    broke: [0.75, 0.38, (c, o) => { snap(c, o, 0, 1); tone(c, o, { f: 125, to: 48, d: 0.14, g: 0.7 }); ticks(c, o, 5, 0.03, { at: 0.03, f: 2300, q: 2, d: 0.018, g: 0.5 }); hiss(c, o, { at: 0.05, kind: 'lowpass', f: 800, to: 240, a: 0.05, d: 0.42, g: 0.4 }); }, 0.055],
    fault: [3.6, 0.62, (c, o) => { for (const [at, f, g] of [[0, 3600, 0.5], [0.11, 3000, 0.34], [0.27, 3300, 0.4], [0.5, 2500, 0.24], [0.86, 2800, 0.18]]) chirp(c, o, at, f, g); tone(c, o, { f: 66, to: 27, a: 0.01, d: 1.8, g: 0.9 }); hiss(c, o, { kind: 'lowpass', f: 700, to: 110, a: 0.01, d: 1.3, g: 0.5 }); ticks(c, o, 20, 0.07, { at: 0.1, f: 2000, q: 2, d: 0.02, g: 0.3 }); }],
    groan: [3.2, 0.3, (c, o) => { tone(c, o, { f: 190, to: 88, slide: 1, a: 0.06, d: 1.8, g: 0.5, vib: [3.1, 40] }); tone(c, o, { f: 283, to: 124, slide: 1.2, a: 0.1, d: 1.5, g: 0.24, vib: [2.7, 50] }); chirp(c, o, 0.4, 2200, 0.16); hiss(c, o, { kind: 'lowpass', f: 300, to: 90, a: 0.05, d: 1.4, g: 0.4 }); }, 1],
    creak: [0.4, 0.3, (c, o) => { creaking(c, o, 0, 10, 1200, 150, 0.022, 0.9); tone(c, o, { type: 'triangle', f: 560, to: 820, a: 0.01, d: 0.18, g: 0.1 }); }, 0.09],
    plunge: [2, 0.62, (c, o) => { snap(c, o, 0, 0.7); hiss(c, o, { kind: 'lowpass', f: 2600, to: 300, a: 0.012, d: 0.55, g: 1 }); tone(c, o, { f: 165, to: 38, d: 0.4, g: 0.9 }); bubbles(c, o, 0.18, 14, 0.8, 0.2); hiss(c, o, { at: 0.15, kind: 'lowpass', f: 260, a: 0.2, d: 1.1, g: 0.6 }); }],
    sink: [0.6, 0.22, (c, o) => { hiss(c, o, { f: 950, to: 340, q: 0.7, a: 0.01, d: 0.3, g: 0.8 }); tone(c, o, { f: 155, to: 58, d: 0.15, g: 0.5 }); bubbles(c, o, 0.08, 5, 0.25, 0.2); }, 0.09],
    climb: [0.7, 0.24, (c, o) => { hiss(c, o, { f: 1500, to: 800, q: 0.7, a: 0.04, d: 0.42, g: 0.7, trem: [15, 0.5] }); for (let i = 0; i < 5; i++) tone(c, o, { at: 0.12 + i * 0.07, f: rnd(1100, 2000), to: 700, d: 0.03, g: 0.12 }); hiss(c, o, { at: 0.06, kind: 'highpass', f: 3200, d: 0.05, g: 0.2 }); }, 0.12],

    // ---- those who died on it
    'die.winterer': [0.4, 0.2, (c, o) => { hiss(c, o, { f: 1500, to: 460, q: 0.8, d: 0.13, g: 0.9 }); ticks(c, o, 4, 0.022, { f: 2900, q: 1.6, d: 0.015, g: 0.5 }); tone(c, o, { f: 195, to: 66, d: 0.12, g: 0.6 }); strike(c, o, { f: 1890, d: 0.1, g: 0.07 }); }, 0.045],
    'die.haniver': [0.16, 0.16, (c, o) => { ticks(c, o, 5, 0.014, { f: 2300, q: 4, d: 0.012, g: 0.9 }); tone(c, o, { type: 'square', f: 540, to: 150, d: 0.03, g: 0.2 }); }, 0.05],
    'die.narwhal': [0.8, 0.3, (c, o) => { tone(c, o, { f: 540, to: 125, a: 0.02, d: 0.45, g: 0.5, vib: [11, 60] }); hiss(c, o, { f: 900, to: 300, q: 0.6, d: 0.34, g: 0.7 }); bubbles(c, o, 0.1, 5, 0.3, 0.14); }, 0.1],
    'die.trypot': [1.2, 0.38, (c, o) => { strike(c, o, { f: 196, of: IRON, d: 0.9, g: 0.26 }); hiss(c, o, { kind: 'lowpass', f: 900, to: 140, d: 0.4, g: 0.8 }); tone(c, o, { f: 102, to: 36, d: 0.4, g: 0.8 }); }, 0.1],
    'die.harpooner': [0.5, 0.25, (c, o) => { voice(c, o, { f: 138, to: 84, a: 0.02, d: 0.3, g: 0.5 }); hiss(c, o, { f: 1300, to: 400, q: 0.8, d: 0.14, g: 0.7 }); ticks(c, o, 3, 0.03, { f: 2700, q: 1.6, d: 0.015, g: 0.4 }); }, 0.08],
    'die.breath': [0.5, 0.2, (c, o) => { for (let i = 0; i < 6; i++) strike(c, o, { at: i * 0.018, f: rnd(2000, 4600), d: 0.14, g: 0.14 }); hiss(c, o, { kind: 'highpass', f: 5200, a: 0.01, d: 0.18, g: 0.3 }); }, 0.07],
    aim: [0.45, 0.2, (c, o) => { creaking(c, o, 0, 7, 1500, 110, 0.03, 0.7); strike(c, o, { at: 0.2, f: 2093, of: IRON, d: 0.14, g: 0.12 }); }, 0.08],
    spear: [0.45, 0.3, (c, o) => { hiss(c, o, { f: 700, to: 2700, a: 0.01, d: 0.2, g: 0.8 }); tone(c, o, { type: 'triangle', f: 195, to: 118, d: 0.13, g: 0.5 }); tone(c, o, { type: 'sawtooth', f: 92, d: 0.24, g: 0.2, lp: 480, vib: [24, 90] }); }, 0.06],
    stick: [0.5, 0.26, (c, o) => { tone(c, o, { f: 250, to: 88, d: 0.055, g: 0.8 }); hiss(c, o, { f: 1500, d: 0.025, g: 0.7 }); tone(c, o, { type: 'triangle', at: 0.02, f: 142, d: 0.34, g: 0.3, vib: [31, 190] }); }, 0.07],
    shardhit: [0.3, 0.3, (c, o) => { tone(c, o, { f: 290, to: 84, d: 0.08, g: 0.8 }); strike(c, o, { f: 2349, d: 0.17, g: 0.24 }); hiss(c, o, { f: 3000, d: 0.03, g: 0.5 }); }, 0.09],
    knock: [0.9, 0.42, (c, o) => { for (const at of [0, 0.15, 0.3]) { tone(c, o, { at, f: 176, to: 104, d: 0.08, g: 0.8 }); hiss(c, o, { at, kind: 'lowpass', f: 700, d: 0.04, g: 0.4 }); } hiss(c, o, { at: 0.1, f: 2100, to: 2900, q: 9, a: 0.1, d: 0.5, g: 0.2, trem: [37, 0.6] }); }, 0.1],
    breach: [1, 0.44, (c, o) => { snap(c, o, 0, 0.9); hiss(c, o, { f: 480, to: 2800, q: 0.8, d: 0.18, g: 0.8 }); tone(c, o, { f: 116, to: 38, d: 0.32, g: 0.8 }); hiss(c, o, { at: 0.1, f: 1200, to: 380, q: 0.6, a: 0.04, d: 0.5, g: 0.5 }); ticks(c, o, 6, 0.045, { at: 0.12, f: 2500, q: 2, d: 0.016, g: 0.35 }); }, 0.08],
    under: [0.6, 0.18, (c, o) => { hiss(c, o, { kind: 'lowpass', f: 950, to: 180, a: 0.02, d: 0.34, g: 0.7 }); bubbles(c, o, 0.08, 6, 0.3, 0.2); }, 0.1],
    sweep: [0.8, 0.38, (c, o) => { hiss(c, o, { f: 420, to: 3300, q: 1, a: 0.05, d: 0.22, g: 0.9 }); strike(c, o, { at: 0.06, f: 1240, of: IRON, d: 0.6, g: 0.1 }); tone(c, o, { f: 142, to: 66, d: 0.17, g: 0.4 }); }, 0.1],
    'coil.flenser': [0.8, 0.24, (c, o) => { for (const at of [0, 0.3]) { hiss(c, o, { at, f: 3300, to: 5400, q: 5, a: 0.06, d: 0.14, g: 0.9 }); strike(c, o, { at: at + 0.14, f: 2560, of: IRON, d: 0.24, g: 0.06 }); } }, 0.15],
    'coil.whitebear': [1.2, 0.44, (c, o) => { tone(c, o, { type: 'sawtooth', f: 64, to: 47, a: 0.16, hold: 0.35, d: 0.5, g: 0.7, lp: 430, vib: [23, 320] }); hiss(c, o, { kind: 'lowpass', f: 520, a: 0.16, hold: 0.3, d: 0.45, g: 0.5, trem: [23, 0.6] }); }, 0.3],
    charge: [1.7, 0.58, (c, o) => { voice(c, o, { f: 101, to: 60, a: 0.05, hold: 0.4, d: 0.9, g: 0.6, spread: [-42, 0, 36], vib: [19, 130, 0.05], mouth: [[480, 3, 1], [900, 4, 0.7], [1900, 6, 0.3]] }); hiss(c, o, { f: 760, to: 420, q: 0.7, a: 0.05, hold: 0.3, d: 0.8, g: 0.5, trem: [27, 0.5] }); }, 0.3],
    broadside: [1.3, 0.48, (c, o) => { creaking(c, o, 0, 8, 420, 40, 0.034, 0.8); for (const at of [0.06, 0.12, 0.18]) hiss(c, o, { at, f: 700, to: 2500, a: 0.01, d: 0.2, g: 0.5 }); tone(c, o, { at: 0.04, f: 92, to: 32, d: 0.6, g: 0.9 }); hiss(c, o, { at: 0.04, kind: 'lowpass', f: 1500, to: 180, d: 0.4, g: 0.6 }); }, 0.12],
    'sing@hulks': [1.8, 0.28, (c, o) => { for (const f of [440, 523.3]) voice(c, o, { f, a: 0.24, hold: 0.4, d: 0.9, g: 0.3, mouth: [[800, 5, 1], [1200, 7, 0.8], [2900, 9, 0.3]] }); strike(c, o, { at: 0.2, f: 1760, d: 0.9, g: 0.05 }); }, 0.2],
    'ring@hulks': [2, 0.4, (c, o) => { hiss(c, o, { f: 1000, to: 3800, q: 0.9, a: 0.6, d: 1.1, g: 0.8 }); for (let i = 0; i < 14; i++) strike(c, o, { at: 0.1 + i * 0.075, f: rnd(2400, 5000), d: 0.3, g: 0.05 }); tone(c, o, { f: 110, to: 82, a: 0.5, d: 1.2, g: 0.4 }); }],
    spill: [1.3, 0.38, (c, o) => { strike(c, o, { f: 392, of: IRON, d: 0.34, g: 0.14 }); hiss(c, o, { kind: 'lowpass', f: 1200, to: 300, d: 0.24, g: 0.7 }); tone(c, o, { f: 132, to: 48, d: 0.26, g: 0.5 }); hiss(c, o, { at: 0.1, f: 520, to: 1700, q: 0.6, a: 0.12, d: 0.85, g: 0.6, trem: [21, 0.4] }); }, 0.12],

    // ---- The Patience
    'toll@hulks': [6.5, 0.56, (c, o) => { call(c, o, 0.1, 98, 147, 1.5, 1.2, 2.4, 0.4); call(c, o, 2.4, 220, 131, 1.6, 0.6, 1.8, 0.2); tone(c, o, { f: 55, to: 41, a: 0.4, hold: 0.8, d: 2.8, g: 0.7 }); chirp(c, o, 0, 3200, 0.3); chirp(c, o, 0.5, 2600, 0.18); hiss(c, o, { kind: 'lowpass', f: 600, to: 100, a: 0.02, d: 2, g: 0.5 }); creaking(c, o, 1, 22, 380, 14, 0.07, 0.3); }, 0.3],
    wave: [1.5, 0.42, (c, o) => { hiss(c, o, { kind: 'lowpass', f: 420, to: 2300, a: 0.09, d: 1, g: 0.9, trem: [7, 0.25] }); tone(c, o, { f: 74, to: 34, a: 0.02, d: 0.7, g: 0.8 }); ticks(c, o, 12, 0.06, { at: 0.1, f: 2100, q: 2, d: 0.018, g: 0.3 }); }, 0.3],
    gape: [1.5, 0.62, (c, o) => { hiss(c, o, { f: 280, to: 950, q: 0.8, a: 0.36, d: 0.2, g: 0.5 }); tone(c, o, { type: 'sawtooth', f: 66, to: 112, a: 0.25, d: 0.34, g: 0.4, lp: 480, vib: [13, 60] }); hiss(c, o, { at: 0.62, f: 1700, d: 0.035, g: 1 }); tone(c, o, { at: 0.62, f: 134, to: 30, d: 0.4, g: 1 }); hiss(c, o, { at: 0.62, kind: 'lowpass', f: 2000, to: 180, d: 0.3, g: 0.8 }); ticks(c, o, 7, 0.04, { at: 0.66, f: 2300, q: 2, d: 0.016, g: 0.4 }); }],
    lane: [1.4, 0.44, (c, o) => { for (const [f, g] of [[82.4, 0.5], [83, 0.4], [123.5, 0.3]]) tone(c, o, { type: 'sawtooth', f, to: f * 1.26, slide: 0.9, a: 0.14, hold: 0.5, d: 0.5, g, lp: 620 }); creaking(c, o, 0.1, 16, 520, 30, 0.05, 0.4); }],
    ram: [2.4, 0.5, (c, o) => { hiss(c, o, { kind: 'lowpass', f: 320, to: 2000, a: 0.12, hold: 0.7, d: 1.1, g: 0.9 }); tone(c, o, { f: 62, to: 36, a: 0.04, hold: 0.6, d: 1, g: 0.8 }); ticks(c, o, 24, 0.055, { at: 0.03, f: 1400, q: 1.4, d: 0.03, g: 0.5 }); snap(c, o, 0, 0.8); }],
    spout: [2.6, 0.56, (c, o) => { hiss(c, o, { kind: 'highpass', f: 700, to: 2600, a: 0.012, hold: 0.3, d: 1.1, g: 0.8 }); tone(c, o, { f: 86, to: 36, d: 0.45, g: 0.9 }); for (const f of [196, 247]) tone(c, o, { f, to: f * 0.8, a: 0.02, hold: 0.2, d: 0.6, g: 0.2, vib: [9, 60] }); hiss(c, o, { at: 0.4, kind: 'highpass', f: 5000, a: 0.3, d: 1.6, g: 0.24 }); }],
    song: [4.4, 0.52, (c, o) => { call(c, o, 0, 311, 196, 1.3, 0.7, 1.9, 0.34); tone(c, o, { f: 58, to: 44, a: 0.03, d: 1.6, g: 0.7 }); hiss(c, o, { kind: 'lowpass', f: 900, to: 120, a: 0.01, d: 0.8, g: 0.4 }); }, 0.3],
    'aim.patience': [1, 0.16, (c, o) => { tone(c, o, { f: 1568, to: 2349, slide: 0.12, a: 0.02, hold: 0.3, d: 0.08, g: 0.4, vib: [24, 60] }); tone(c, o, { at: 0.44, f: 2349, to: 1568, slide: 0.3, a: 0.01, hold: 0.24, d: 0.12, g: 0.4, vib: [24, 60] }); }],
    crew: [2, 0.42, (c, o) => { for (let i = 0; i < 7; i++) strike(c, o, { at: i * 0.105, f: 987.8, of: CHURCH, d: 0.5, g: 0.14 }); for (let i = 0; i < 10; i++) { const at = 0.25 + i * 0.12 * rnd(0.8, 1.2); tone(c, o, { at, f: 96, to: 48, d: 0.09, g: 0.6 }); hiss(c, o, { at, f: 520, d: 0.05, g: 0.4 }); } }],
    icicle: [0.6, 0.26, (c, o) => { hiss(c, o, { kind: 'highpass', f: 2500, d: 0.05, g: 0.9 }); for (let i = 0; i < 6; i++) strike(c, o, { at: i * 0.014, f: rnd(1700, 4200), d: 0.18, g: 0.14 }); tone(c, o, { f: 152, to: 56, d: 0.11, g: 0.7 }); }, 0.05],
    'dive@hulks': [2.2, 0.5, (c, o) => { hiss(c, o, { kind: 'lowpass', f: 1300, to: 110, a: 0.1, d: 1.6, g: 1, trem: [9, 0.3] }); tone(c, o, { f: 78, to: 27, a: 0.05, d: 1.3, g: 0.8 }); bubbles(c, o, 0.4, 16, 1.2, 0.14); }],
    'mark@hulks': [1.1, 0.46, (c, o) => { for (const at of [0, 0.23, 0.5]) tone(c, o, { at, f: 65, to: 46, a: 0.01, d: 0.26, g: 0.9 }); creaking(c, o, 0.05, 16, 700, 90, 0.04, 0.4); }],
    'erupt@hulks': [3.4, 0.76, (c, o) => { snap(c, o, 0, 1); tone(c, o, { f: 94, to: 20, d: 1.6, g: 1 }); hiss(c, o, { kind: 'lowpass', f: 4200, to: 130, a: 0.01, d: 1.7, g: 1 }); tone(c, o, { type: 'sawtooth', f: 73, to: 49, a: 0.05, hold: 0.5, d: 1.1, g: 0.5, lp: 520, vib: [9, 80] }); ticks(c, o, 26, 0.055, { at: 0.06, f: 2000, q: 2, d: 0.02, g: 0.4 }); hiss(c, o, { at: 0.5, f: 1100, to: 400, q: 0.5, a: 0.3, d: 1.5, g: 0.4 }); }],
    'phase@hulks': [3.8, 0.64, (c, o) => { for (let i = 0; i < 9; i++) timber(c, o, i * 0.1 + Math.random() * 0.09, 0.8 - i * 0.05); tone(c, o, { at: 0.75, f: 124, to: 28, d: 1.1, g: 0.9 }); hiss(c, o, { at: 0.75, kind: 'lowpass', f: 2000, to: 130, d: 1, g: 0.8 }); call(c, o, 0.2, 392, 220, 1.5, 0.5, 1.4, 0.24); }],
    'ebb@hulks': [4.4, 0.4, (c, o) => { hiss(c, o, { f: 800, to: 230, q: 0.7, a: 1, d: 2.7, g: 0.8 }); for (const at of [0, 0.19, 0.95, 1.14]) strike(c, o, { at, f: 880, of: CHURCH, d: 1.3, g: 0.2 }); }],
    'dawn@hulks': [5.2, 0.58, (c, o) => { going(c, o); MORNING_CHORD.forEach(([f], i) => tone(c, o, { type: 'sawtooth', f, at: 0.7 + i * 0.07, a: 0.7, d: 3, g: 0.08, lp: 700, lpTo: 2400 })); }],
    'silence@hulks': [5.2, 0.58, (c, o) => { going(c, o); MORNING_CHORD.forEach(([f, to], i) => tone(c, o, { type: 'sawtooth', f, to, slide: 2.4, at: 0.7 + i * 0.07, a: 0.7, d: 3, g: 0.08, lp: 2200, lpTo: 260 })); }],
  });

  // Which of the night's events make them. For what several kinds do, the mixer looks for a sound with the name of the kind.
  Object.assign(GT.synth.events, {
    broke: 'broke', climb: 'climb', stick: 'stick', shardhit: 'shardhit', spear: 'spear', breach: 'breach', under: 'under', sweep: 'sweep', charge: 'charge', broadside: 'broadside', spill: 'spill', icicle: 'icicle',
    fault: (e, at, play) => play('fault', { wet: 0.7, rate: rnd(0.9, 1.1), pan: at.pan }),
    plunge: (e, at, play) => (e.a ? play('sink', at) : play('plunge', { wet: 0.3 })),
    gape: (e, at, play) => play('gape', { wet: 0.25, rate: 1 }), wave: (e, at, play) => play('wave', { wet: 0.4, rate: rnd(0.9, 1.1) }), lane: (e, at, play) => play('lane', { wet: 0.4, rate: 1 }), ram: (e, at, play) => play('ram', { wet: 0.25 }), spout: (e, at, play) => play('spout', { wet: 0.4 }),
    song: (e, at, play) => play('song', { wet: 0.9, rate: [1, 0.891, 1.122, 0.749, 1][(e.a - 1) % 5] || 1 }), crew: (e, at, play) => play('crew', { wet: 0.4, rate: 1 }),
  });

  // Wind over the ice, and a loose block tapping somewhere up in the rigging.
  BEDS.wind = () => bed(17, 3, 1.5, (c, bus, ch, all) => {
    hiss(c, bus, { kind: 'lowpass', f: 420, a: 0.01, hold: all - 0.02, d: 0.01, g: 0.3, long: 13 });
    for (const [at, a, d, f, to, q, g] of [[0.2, 3, 4, 380, 700, 2.4, 0.6], [4.4, 3.4, 4, 620, 340, 3, 0.55], [9.2, 2.6, 4.4, 440, 860, 2.8, 0.6], [13.4, 2.6, 3.4, 560, 360, 3, 0.5]]) hiss(c, bus, { at: at + ch * 0.35, a, d, f: f * (1 + ch * 0.06), to, q, g });
    for (const [at, f, to] of [[1.6, 830, 990], [7.4, 1110, 880], [12.2, 940, 1180]]) hiss(c, bus, { at: at + ch * 0.2, f, to, q: 26, a: 1.4, d: 2, g: 0.34 }); // whistling in the shrouds
    for (const at of [2.1, 2.55, 6.9, 11.3, 11.62, 15.2]) tone(c, bus, { at, type: 'triangle', f: 610, to: 480, d: 0.05, g: ch ? 0.05 : 0.02 });
  });

  // ------------------------------------------------------------- instruments

  Object.assign(INSTRUMENTS, {
    concertina: [69, 4.4, (c, o) => { for (const [cents, g] of [[-4, 0.6], [5, 0.6]]) { tone(c, o, { type: 'sawtooth', f: hz(69), cents, a: 0.05, hold: 3.6, d: 0.5, g: g * 0.3, bp: 1300, q: 0.6 }); tone(c, o, { type: 'square', f: hz(69), cents, a: 0.05, hold: 3.6, d: 0.5, g: g * 0.12, lp: 2600 }); } hiss(c, o, { f: 2400, q: 0.8, a: 0.04, d: 0.12, g: 0.03 }); }],
    fiddle: [69, 3, (c, o) => { for (const [f, q, g] of [[520, 2, 1], [1150, 3, 0.8], [2700, 4, 0.4]]) tone(c, o, { type: 'sawtooth', f: hz(69), a: 0.05, hold: 2.2, d: 0.6, g: g * 0.4, bp: f, q, vib: [5.8, 16, 0.5] }); hiss(c, o, { f: 3200, q: 1, a: 0.01, d: 0.07, g: 0.1 }); }],
    whale: [57, 7, (c, o) => { for (const [r, g] of [[1, 0.8], [2, 0.24], [3, 0.08]]) tone(c, o, { f: hz(57) * r * 0.75, to: hz(57) * r, slide: 1.1, a: 0.3, hold: 3.8, d: 2.6, g: g * 0.6, vib: [4.3, 24, 1.8] }); hiss(c, o, { f: hz(57) * 1.6, to: hz(57) * 2, q: 12, a: 0.4, hold: 3.4, d: 2.4, g: 0.2 }); }],
    glass: [69, 6, (c, o) => { for (const [r, g, v] of [[1, 0.7, 7], [2.003, 0.16, 9], [3.01, 0.05, 9]]) tone(c, o, { f: hz(69) * r, a: 0.6, hold: 3.6, d: 1.6, g: g * 0.6, vib: [3.7, v, 0.8] }); hiss(c, o, { f: hz(69) * 2, q: 30, a: 0.5, hold: 3.4, d: 1.4, g: 0.06 }); }],
    drip: [81, 1.6, (c, o) => { strike(c, o, { f: hz(81), d: 1.4, g: 0.5 }); tone(c, o, { f: hz(81) * 1.6, to: hz(81), d: 0.03, g: 0.3 }); }],
    boots: [60, 0.7, (c, o) => { for (const [at, g] of [[0, 1], [0.012, 0.6], [0.027, 0.5]]) { tone(c, o, { at, f: 104, to: 47, slide: 0.08, d: 0.24, g: g * 0.7 }); hiss(c, o, { at, f: 380, q: 0.7, d: 0.09, g: g * 0.7 }); } ticks(c, o, 3, 0.02, { at: 0.04, f: 1300, q: 3, d: 0.02, g: 0.16 }); }],
    jingle: [60, 0.4, (c, o) => { for (const at of [0, 0.018, 0.04]) strike(c, o, { at, f: 3700 + at * 26000, of: [[1, 1, 1], [1.53, 0.7, 0.7]], d: 0.24, g: 0.24 }); hiss(c, o, { kind: 'highpass', f: 7000, d: 0.05, g: 0.2 }); }],
    crew: [45, 1.4, (c, o) => { voice(c, o, { f: hz(45), a: 0.03, hold: 0.2, d: 0.8, g: 0.6, spread: [-28, -11, 0, 14, 25], vib: [5, 30, 0.1], mouth: [[460, 4, 1], [880, 5, 0.8], [2500, 7, 0.25]] }); hiss(c, o, { f: 1000, q: 0.8, a: 0.01, d: 0.12, g: 0.12 }); }],
  });
  const WITH = ['concertina', 'fiddle', 'whale', 'glass', 'drip', 'boots', 'jingle', 'crew'];

  // ------------------------------------------------------------- harmony and tune

  const CHORDS = {
    Am: [33, 57, 60, 64], G: [31, 55, 59, 62], C: [36, 55, 60, 64], D: [38, 57, 62, 66], Em: [40, 55, 59, 64], F: [29, 57, 60, 65], Dm: [38, 57, 62, 65], E: [40, 56, 59, 64], Bb: [34, 58, 62, 65], A: [33, 57, 61, 64],
  };
  // [midi note, length in eighths], one line for each bar of eight.
  const TUNE = [
    [[64, 1], [69, 2], [71, 1], [72, 2], [71, 1], [69, 1]], [[71, 2], [67, 2], [62, 2], [67, 2]], [[69, 3], [71, 1], [72, 2], [74, 2]], [[76, 4], [71, 4]],
    [[76, 3], [74, 1], [72, 2], [71, 1], [69, 1]], [[67, 2], [64, 2], [67, 2], [72, 2]], [[74, 2], [72, 1], [71, 1], [69, 2], [66, 2]], [[64, 2], [67, 2], [69, 4]],
    [[72, 3], [74, 1], [76, 2], [72, 2]], [[74, 2], [71, 2], [67, 4]], [[69, 1], [71, 1], [72, 2], [71, 2], [69, 2]], [[67, 2], [64, 6]],
    [[66, 3], [69, 1], [74, 2], [72, 2]], [[72, 2], [71, 1], [69, 1], [76, 4]], [[74, 1], [72, 1], [71, 2], [67, 2], [71, 2]], [[69, 8]],
  ];
  const TUNE_CHORDS = ['Am', 'G', 'Am', 'Em', 'Am', 'C', 'D', 'Am', 'C', 'G', 'Am', 'Em', 'D', 'Am', 'G', 'Am'];
  const MORNING = [
    [[64, 1], [69, 2], [71, 1], [73, 2], [71, 1], [69, 1]], [[71, 2], [68, 2], [64, 2], [68, 2]], [[69, 3], [71, 1], [73, 2], [74, 2]], [[76, 4], [73, 4]],
    [[78, 3], [76, 1], [74, 2], [73, 1], [71, 1]], [[73, 2], [69, 2], [64, 2], [69, 2]], [[74, 2], [73, 1], [71, 1], [69, 2], [68, 2]], [[69, 8]],
  ];
  const MORNING_CHORDS = ['A', 'E', 'A', 'A', 'D', 'A', 'E', 'A'];
  // Eight bars for each tide, and for her.
  const NIGHT = [
    ['Am', 'Am', 'G', 'Am', 'Am', 'C', 'G', 'Am'],
    ['Am', 'G', 'Am', 'Em', 'C', 'G', 'D', 'Am'],
    ['Am', 'C', 'D', 'Am', 'F', 'C', 'G', 'Em'],
    ['Am', 'F', 'Dm', 'E', 'Am', 'F', 'Dm', 'E'],
    ['Am', 'Bb', 'Am', 'G', 'F', 'Dm', 'E', 'E'],
  ];
  const HAUL = ['Am', 'Am', 'F', 'G', 'Am', 'C', 'Bb', 'E'];

  const sing = (play, line, who, up, g, pan, over = 0.2) => { let at = 0; for (const [m, len] of line) { play(who, m + up, at, len + over, g, pan); at += len; } };

  // ------------------------------------------------------------- the pieces

  Object.assign(PIECES, {
    hulks: {
      eighth: 0.265, beats: 8, with: WITH,
      bar(n, play, mood) {
        const i = n % 8, round = Math.floor(n / 8), tide = Math.min(4, mood.tide), e = mood.heat;
        // The song surfaces every other round, over the chords it was written for
        const sung = round % 2 === 1 && tide < 4, k = i + ((round >> 1) & 1) * 8, [root, a, b, c] = CHORDS[sung ? TUNE_CHORDS[k] : NIGHT[tide][i]], low = root < 36 ? root + 12 : root;
        if (n % 2 === 0) play('drone', 33, 0, 30, 0.3);
        for (const m of [a, b, c]) play('glass', m + (e < 0.35 ? 0 : 12), 0, 8.4, 0.09 + e * 0.06, (m - 60) * 0.06);
        if (e > 0.3) for (const m of [a, c]) play('strings', m - 12, 0, 8.4, 0.1 + e * 0.13, m === a ? -0.3 : 0.3);
        // Water dripping off the ice, and freezing again
        for (let j = 0; j < 8; j++) if (Math.random() < 0.16 + e * 0.2) play('drip', [a, b, c][(Math.random() * 3) | 0] + 24, j + (Math.random() - 0.5) * 0.1, 4, 0.07 + Math.random() * 0.1, Math.random() * 1.2 - 0.6);
        // Something calling, a long way down, and something answering
        if (!sung && i === 1) play('whale', 57, 0, 18, 0.2 - e * 0.05, -0.5);
        if (!sung && i === 5) play('whale', tide > 2 ? 53 : 52, 0, 18, 0.16 - e * 0.04, 0.5);
        if (sung) { if (e < 0.5) sing(play, TUNE[k], 'concertina', 0, 0.17 + e * 0.12, 0.2); else { sing(play, TUNE[k], 'fiddle', 0, 0.24, 0.25); sing(play, TUNE[k], 'concertina', -12, 0.16, -0.2); } }
        // The pulse: three, three and two
        if (e > 0.18) for (const [at, len, g] of [[0, 3, 0.42], [3, 3, 0.32], [6, 2, 0.34]]) play('bass', low, at, len, g + e * 0.14);
        if (e > 0.32) for (let j = 0; j < 8; j++) play('jingle', j % 4 === 2 ? 60 : 65, j, 1, (j % 4 === 2 ? 0.13 : j & 1 ? 0.04 : 0.06) + e * 0.03, 0.35);
        if (e > 0.45) { play('boots', 60, 0, 2, 0.4 + e * 0.2); play('boots', 58, 4, 2, 0.32 + e * 0.2); play('knock', 62, 7, 1, 0.14, -0.4); }
        if (e > 0.55) [low + 12, low + 12, low + 19, low + 12, low + 24, low + 12, low + 19, low + 12].forEach((m, j) => play('cello', m, j, 0.9, 0.17 + (j % 3 === 0 && j < 7 ? 0.12 : 0), -0.15));
        if (e > 0.68) { play('drum', 60, 0, 3, 0.5); play('drum', 62, 3, 3, 0.36); play('drum', 62, 6, 2, 0.4); if (i % 4 === 3) for (const j of [4, 5, 6, 6.5, 7, 7.5]) play('drum', 60 + j, j, 1, 0.32); }
        if (e > 0.74) for (const m of [a, c]) play('choir', m, 0, 8.4, 0.22, m === a ? -0.4 : 0.4);
        if (e > 0.5 && !sung && round % 2 === 1) play('fiddle', [c, b, a, b][i % 4] + 12, 0, 8, 0.16, 0.25);
      },
    },

    // All hands, hauling. For the last of it the whole song goes up a tone.
    patience: {
      eighth: 0.205, beats: 8, with: WITH,
      bar(n, playAt, mood) {
        const i = n % 8, round = Math.floor(n / 8), last = mood.heat > 0.8, up = last ? 2 : 0, play = (who, m, ...rest) => playAt(who, m + up, ...rest);
        const sung = round % 2 === 1, k = i + ((round >> 1) & 1) * 8, [root, a, b, c] = CHORDS[sung ? TUNE_CHORDS[k] : HAUL[i]], low = root < 36 ? root + 12 : root;
        for (const [j, g] of [[0, 0.62], [2, 0.32], [4, 0.52], [6, 0.36]]) play('boots', 60, j, 2, g);
        play('drum', 58, 0, 3, 0.52); play('drum', 60, 3, 2, 0.36); play('drum', 60, 6, 2, 0.46);
        for (let j = 0; j < 8; j++) play('jingle', j & 1 ? 66 : 60, j, 1, j & 1 ? 0.05 : 0.09, 0.4);
        [low, low + 12, low, low + 7, low, low + 12, low + 7, low + 12].forEach((m, j) => play('bass', m, j, 1, j % 4 === 0 ? 0.55 : 0.34));
        [low + 12, low + 12, low + 19, low + 12, low + 24, low + 12, low + 19, low + 12].forEach((m, j) => play('cello', m, j, 0.9, 0.22 + (j % 4 === 0 ? 0.12 : 0), -0.2));
        for (const j of [2, 6]) for (const m of [a, b, c]) play('concertina', m, j, 1.1, 0.17, -0.25);
        if (sung) { sing(play, TUNE[k], 'fiddle', 12, 0.24, 0.25); sing(play, TUNE[k], 'choir', 0, 0.4, 0, 0.9); sing(play, TUNE[k], 'concertina', 0, 0.2, -0.1); } else {
          [c, b, a, b, c, b, a, b].forEach((m, j) => play('fiddle', m + 12, j, 0.95, 0.15 + (j % 4 === 0 ? 0.06 : 0), 0.25));
          for (const m of [a, c]) play('strings', m, 0, 8.4, 0.22, m === a ? -0.4 : 0.4);
        }
        if (i % 4 === 0) play('whale', i ? 65 : 69, 0, 26, 0.26, i ? 0.4 : -0.4);
        if (i % 2 === 1) { play('crew', 45, 4, 2, 0.4); play('crew', 52, 4, 2, 0.3); } // heave!
        if (i % 4 === 3) for (const j of [4, 4.5, 5, 6, 6.5, 7, 7.5]) play('drum', 58 + j * 1.5, j, 1, 0.34);
        if (n % 8 === 0) for (const j of [0, 0.9]) play('bell', 81, j, 14, 0.16, 0.3); // the ship's own bell
        if (last) for (const m of [b + 12, c + 12]) play('strings', m, 0, 8.4, 0.2, 0.3);
      },
    },

    'hulks.morning': {
      eighth: 0.34, once: 9, beats: 8, with: WITH,
      bar(n, play) {
        if (n === 8) { for (const m of [45, 57, 61, 64]) play('strings', m, 0, 16, 0.24); for (const [m, at] of [[69, 0], [76, 1], [81, 2]]) play('dulcimer', m, at, 16, 0.24); play('concertina', 69, 0, 6, 0.16); return; }
        const [root, a, b, c] = CHORDS[MORNING_CHORDS[n]];
        for (const m of [a, b, c]) play('strings', m, 0, 8.6, 0.28, (m - 60) * 0.05);
        play('bass', root < 36 ? root + 12 : root, 0, 4, 0.38); play('bass', root < 36 ? root + 12 : root, 4, 4, 0.3);
        [a, b, c, b + 12, c, b, a + 12, b].forEach((m, j) => play('dulcimer', m, j, 3, j % 4 === 0 ? 0.36 : 0.26, -0.25));
        sing(play, MORNING[n], 'concertina', 0, 0.36, 0.1); if (n > 3) sing(play, MORNING[n], 'fiddle', 12, 0.16, 0.3);
      },
    },

    // One fiddle, and out on the ice something listening
    'hulks.silence': {
      eighth: 0.37, once: 9, beats: 8, with: WITH,
      bar(n, play) {
        if (n === 0) { play('drone', 33, 0, 30, 0.46); return; }
        if (n === 5) play('drone', 33, 0, 30, 0.4);
        sing(play, TUNE[n - 1], 'fiddle', 0, 0.26, 0.1, 0.4);
        if (n > 2) play('glass', CHORDS[TUNE_CHORDS[n - 1]][1], 0, 8.4, 0.12, -0.2);
        if (n === 4 || n === 8) play('whale', n === 4 ? 52 : 57, 2, 20, 0.2, -0.5);
      },
    },
  });

  // What is played there, and what is always to be heard: how loud, for a swell of 0 and of 1.
  SUITES.hulks = { night: 'hulks', master: 'patience', morning: 'hulks.morning', silence: 'hulks.silence', beds: { sea: [0.05, 0.12], wind: [0.16, 0.34] }, far: 'groan' };
})(window.GT = window.GT || {});
