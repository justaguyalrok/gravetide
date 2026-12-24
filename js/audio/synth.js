// Every sound in the game, described as short recipes.
//
// There are no recordings. Each recipe is rendered once into a buffer when the
// game starts, so that playing it later costs next to nothing. A recipe gets an
// audio context and somewhere to send its output, and starts at time zero.
(function (GT) {
  'use strict';

  const noises = new WeakMap();
  function noise(c, seconds) {
    let b = noises.get(c);
    if (!b) {
      b = c.createBuffer(1, c.sampleRate * (seconds || 2), c.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      noises.set(c, b);
    }
    return b;
  }

  // Rise, hold, fall.
  function shape(p, t, a, hold, d, g) {
    p.setValueAtTime(0.0001, t);
    p.linearRampToValueAtTime(g, t + a);
    if (hold) p.setValueAtTime(g, t + a + hold);
    p.exponentialRampToValueAtTime(0.0001, t + a + hold + d);
  }
  function filter(c, kind, f, to, q, t, len) {
    const b = c.createBiquadFilter();
    b.type = kind; b.Q.value = q || 0.7;
    b.frequency.setValueAtTime(f, t);
    if (to) b.frequency.exponentialRampToValueAtTime(to, t + len);
    return b;
  }

  // A pitched sound. f: hertz, to: where it slides, at/a/hold/d: timing, g: loudness, lp: optional low-pass.
  function tone(c, out, o) {
    const t = o.at || 0, a = o.a || 0.002, hold = o.hold || 0, d = o.d || 0.2, len = a + hold + d, n = c.createOscillator(), g = c.createGain();
    n.type = o.type || 'sine';
    n.frequency.setValueAtTime(o.f, t);
    if (o.to) n.frequency.exponentialRampToValueAtTime(o.to, t + (o.slide || len));
    if (o.cents) n.detune.value = o.cents;
    if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vib[0]; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(o.vib[1], t + (o.vib[2] || 0.01)); l.connect(lg).connect(n.detune); l.start(t); l.stop(t + len + 0.05); }
    shape(g.gain, t, a, hold, d, o.g === undefined ? 0.5 : o.g);
    let last = n;
    if (o.lp) last = last.connect(filter(c, 'lowpass', o.lp, o.lpTo, o.q, t, len));
    if (o.bp) last = last.connect(filter(c, 'bandpass', o.bp, o.bpTo, o.q || 3, t, len));
    last.connect(g).connect(out);
    n.start(t); n.stop(t + len + 0.05);
  }

  // Filtered noise: wind, water, wood, blows.
  function hiss(c, out, o) {
    const t = o.at || 0, a = o.a || 0.002, hold = o.hold || 0, d = o.d || 0.2, len = a + hold + d, n = c.createBufferSource(), g = c.createGain();
    n.buffer = noise(c, o.long); n.loop = true;
    shape(g.gain, t, a, hold, d, o.g === undefined ? 0.5 : o.g);
    let last = n.connect(filter(c, o.kind || 'bandpass', o.f, o.to, o.q, t, len));
    if (o.trem) { const l = c.createOscillator(), lg = c.createGain(), m = c.createGain(); l.frequency.value = o.trem[0]; lg.gain.value = o.trem[1]; m.gain.value = 1 - o.trem[1]; l.connect(lg).connect(m.gain); l.start(t); l.stop(t + len + 0.05); last = last.connect(m); }
    last.connect(g).connect(out);
    n.start(t, Math.random() * 1.5); n.stop(t + len + 0.05);
  }

  // Struck metal and glass. Church bells carry a minor third in them, which suits the place.
  const CHURCH = [[0.5, 0.5, 1], [1, 1, 0.8], [1.19, 0.75, 0.62], [1.5, 0.32, 0.5], [2, 0.7, 0.42], [2.52, 0.28, 0.26], [2.67, 0.26, 0.24], [3.01, 0.22, 0.2], [4.17, 0.16, 0.13], [5.43, 0.1, 0.08]];
  const GLASS = [[1, 1, 1], [2.76, 0.42, 0.5], [5.4, 0.2, 0.26], [8.93, 0.08, 0.14]];
  const IRON = [[1, 1, 1], [1.47, 0.7, 0.8], [2.09, 0.62, 0.6], [2.56, 0.5, 0.5], [3.39, 0.36, 0.36], [4.08, 0.3, 0.26]];
  function strike(c, out, o) {
    for (const [r, g, d] of o.of || GLASS) if (o.f * r < c.sampleRate * 0.45) tone(c, out, { f: o.f * r, at: o.at, a: o.a || 0.001, d: o.d * d, g: (o.g || 0.4) * g });
  }
  const ticks = (c, out, n, gap, o) => { for (let i = 0; i < n; i++) hiss(c, out, Object.assign({}, o, { at: (o.at || 0) + i * gap * (0.7 + Math.random() * 0.6), g: o.g * (0.6 + Math.random() * 0.4) })); };

  // A throat: a buzz pushed through the resonances of a mouth.
  function voice(c, out, o) {
    const mix = c.createGain();
    mix.gain.value = 1;
    for (const [f, q, g] of o.mouth || [[430, 5, 1], [820, 7, 0.5], [2500, 9, 0.12]]) { const b = filter(c, 'bandpass', f, 0, q, 0, 0), bg = c.createGain(); bg.gain.value = g; mix.connect(b).connect(bg).connect(out); }
    for (const cents of o.spread || [-9, 0, 8]) tone(c, mix, Object.assign({}, o, { type: 'sawtooth', cents, g: (o.g || 0.5), vib: o.vib || [5.2, 14, 0.4] }));
  }

  // Old Belfry coming down, and the chord of the morning, each note with where it sinks to if there is no morning.
  const collapse = (c, o) => { strike(c, o, { f: 146.8, of: CHURCH, d: 2, g: 0.3 }); tone(c, o, { f: 80, to: 24, d: 1.6, g: 0.9 }); hiss(c, o, { kind: 'lowpass', f: 3000, to: 120, d: 1.5, g: 0.8 }); };
  const MORNING = [[293.7], [370, 349.2], [440], [587.3], [740, 698.5], [880]];

  // name: [seconds, loudness when played, recipe, shortest gap between two in seconds]
  // 'die.eel' is how an eel dies, and 'phase@hulks' what `phase` sounds like at the Hulks: the mixer looks for those first.
  const R = {
    // ---- menus
    move: [0.08, 0.16, (c, o) => { tone(c, o, { type: 'triangle', f: 920, to: 560, d: 0.035, g: 0.5 }); hiss(c, o, { f: 2600, d: 0.016, g: 0.35 }); }, 0.03],
    press: [0.4, 0.34, (c, o) => { tone(c, o, { type: 'triangle', f: 330, to: 170, d: 0.08, g: 0.7 }); hiss(c, o, { f: 1700, d: 0.03, g: 0.5 }); strike(c, o, { f: 1174.7, at: 0.02, d: 0.3, g: 0.14 }); }, 0.05],
    take: [1, 0.4, (c, o) => { strike(c, o, { f: 880, d: 0.6, g: 0.4 }); strike(c, o, { f: 1174.7, at: 0.07, d: 0.8, g: 0.45 }); hiss(c, o, { kind: 'highpass', f: 6000, a: 0.02, d: 0.2, g: 0.08 }); }],
    redraw: [0.35, 0.3, (c, o) => { for (let i = 0; i < 6; i++) hiss(c, o, { at: i * 0.032, f: 2600 + i * 380, q: 1.4, d: 0.03, g: 0.5 }); }],
    change: [2.2, 0.5, (c, o) => { tone(c, o, { f: 130, to: 46, d: 1.2, g: 0.7 }); hiss(c, o, { f: 300, to: 3600, a: 0.5, d: 0.5, g: 0.2 }); strike(c, o, { f: 293.7, at: 0.45, of: CHURCH, d: 1.6, g: 0.25 }); }],

    // ---- the keeper
    glass: [0.4, 0.2, (c, o) => strike(c, o, { f: 1174.7, d: 0.3, g: 0.5 }), 0.028],
    levelup: [2, 0.5, (c, o) => { [[587.3, 0], [880, 0.09], [1174.7, 0.18]].forEach(([f, at]) => strike(c, o, { f, at, of: CHURCH, d: 1.5, g: 0.22 })); hiss(c, o, { kind: 'highpass', f: 5000, a: 0.18, d: 0.5, g: 0.06 }); }],
    flarestep: [0.6, 0.42, (c, o) => { hiss(c, o, { f: 700, to: 4200, q: 0.8, a: 0.02, d: 0.26, g: 0.7 }); tone(c, o, { f: 190, to: 520, d: 0.14, g: 0.45 }); strike(c, o, { f: 1760, d: 0.35, g: 0.12 }); }],
    wound: [0.5, 0.6, (c, o) => { tone(c, o, { f: 170, to: 52, d: 0.24, g: 0.9 }); hiss(c, o, { kind: 'lowpass', f: 1500, to: 300, d: 0.14, g: 0.6 }); for (const f of [110, 117]) tone(c, o, { type: 'sawtooth', f, to: f * 0.8, d: 0.2, g: 0.25, lp: 900 }); }],
    death: [3.6, 0.7, (c, o) => { tone(c, o, { f: 440, to: 36, d: 1.6, g: 0.5 }); hiss(c, o, { kind: 'highpass', f: 2600, to: 7000, a: 0.12, d: 1.2, g: 0.22 }); strike(c, o, { f: 146.8, at: 0.2, of: CHURCH, d: 3.2, g: 0.4 }); }],
    mend: [0.6, 0.3, (c, o) => { tone(c, o, { f: 587.3, a: 0.03, d: 0.3, g: 0.5 }); tone(c, o, { f: 880, at: 0.09, a: 0.03, d: 0.38, g: 0.45 }); }],
    broth: [0.4, 0.4, (c, o) => { for (const [at, f] of [[0, 210], [0.12, 250]]) tone(c, o, { at, f, to: f * 1.7, a: 0.01, d: 0.07, g: 0.6 }); hiss(c, o, { f: 900, d: 0.05, g: 0.2 }); }],
    magnet: [1, 0.36, (c, o) => { tone(c, o, { f: 294, to: 1760, a: 0.35, d: 0.3, g: 0.4 }); hiss(c, o, { f: 700, to: 6000, q: 3, a: 0.4, d: 0.3, g: 0.35 }); strike(c, o, { f: 1760, at: 0.4, d: 0.5, g: 0.2 }); }],
    pearl: [3, 0.55, (c, o) => { strike(c, o, { f: 146.8, of: CHURCH, d: 2.6, g: 0.4 }); voice(c, o, { f: 293.7, a: 0.5, hold: 0.4, d: 1.4, g: 0.16 }); for (const [f, at] of [[1174.7, 0.1], [1396.9, 0.24], [1760, 0.38]]) strike(c, o, { f, at, d: 1.1, g: 0.13 }); }],
    flare: [1.4, 0.6, (c, o) => { hiss(c, o, { f: 350, to: 5200, q: 0.6, a: 0.04, d: 0.8, g: 0.8 }); tone(c, o, { f: 90, to: 34, d: 0.7, g: 0.8 }); for (const f of [587.3, 740, 880]) tone(c, o, { type: 'triangle', f, a: 0.06, d: 0.9, g: 0.12 }); }],
    evolving: [2.4, 0.42, (c, o) => { for (const f of [146.8, 174.6, 220]) voice(c, o, { f, a: 0.7, hold: 0.3, d: 1.2, g: 0.2 }); hiss(c, o, { f: 200, to: 1800, a: 0.9, d: 0.6, g: 0.2 }); }],
    light: [3, 0.6, (c, o) => { [293.7, 370, 440, 587.3, 740].forEach((f, i) => { tone(c, o, { type: 'sawtooth', f, at: i * 0.05, a: 0.05, d: 2.2, g: 0.09, lp: 2600, lpTo: 500 }); strike(c, o, { f: f * 2, at: i * 0.07, d: 1.6, g: 0.1 }); }); tone(c, o, { f: 110, to: 73, d: 1, g: 0.6 }); }],
    deep: [3.2, 0.6, (c, o) => { tone(c, o, { f: 98, to: 36, d: 2, g: 0.8 }); [146.8, 155.6, 220].forEach((f) => voice(c, o, { f, a: 0.15, hold: 0.4, d: 2, g: 0.18 })); hiss(c, o, { kind: 'lowpass', f: 900, to: 90, d: 1.4, g: 0.5 }); strike(c, o, { f: 220, at: 0.1, of: IRON, d: 1.8, g: 0.12 }); }],

    // ---- weapons
    hit: [0.09, 0.13, (c, o) => { tone(c, o, { f: 210, to: 95, d: 0.05, g: 0.7 }); hiss(c, o, { f: 1300, d: 0.028, g: 0.6 }); }, 0.055],
    crit: [0.16, 0.2, (c, o) => { tone(c, o, { f: 260, to: 90, d: 0.07, g: 0.8 }); hiss(c, o, { f: 2400, d: 0.04, g: 0.7 }); strike(c, o, { f: 1568, d: 0.12, g: 0.16 }); }, 0.09],
    throw: [0.3, 0.26, (c, o) => { hiss(c, o, { f: 1300, to: 3400, a: 0.012, d: 0.14, g: 0.8 }); tone(c, o, { type: 'triangle', f: 250, to: 170, d: 0.1, g: 0.5 }); }, 0.05],
    lance: [0.5, 0.26, (c, o) => { tone(c, o, { type: 'sawtooth', f: 880, to: 1900, d: 0.18, g: 0.3, lp: 5200 }); hiss(c, o, { kind: 'highpass', f: 4200, a: 0.01, d: 0.22, g: 0.4 }); strike(c, o, { f: 2349, d: 0.35, g: 0.2 }); }, 0.07],
    swing: [0.6, 0.36, (c, o) => { hiss(c, o, { f: 220, to: 760, q: 1.2, a: 0.14, d: 0.24, g: 0.9 }); for (let i = 0; i < 5; i++) strike(c, o, { at: 0.03 + i * 0.055, f: 1900 + (i % 3) * 420, of: IRON, d: 0.05, g: 0.09 }); }, 0.12],
    mooring: [1, 0.55, (c, o) => { tone(c, o, { f: 105, to: 30, d: 0.5, g: 0.9 }); hiss(c, o, { kind: 'lowpass', f: 1200, to: 160, d: 0.35, g: 0.6 }); strike(c, o, { f: 196, of: IRON, d: 0.8, g: 0.16 }); }, 0.12],
    lob: [0.4, 0.26, (c, o) => { tone(c, o, { type: 'triangle', f: 310, to: 150, d: 0.09, g: 0.7 }); hiss(c, o, { kind: 'highpass', f: 4500, at: 0.03, d: 0.28, g: 0.16 }); }, 0.08],
    ship: [1.4, 0.4, (c, o) => { tone(c, o, { type: 'sawtooth', f: 62, to: 96, a: 0.15, d: 0.9, g: 0.5, lp: 420, vib: [9, 60] }); hiss(c, o, { f: 600, to: 1500, q: 0.6, a: 0.2, d: 1, g: 0.5, trem: [13, 0.4] }); }],
    blast: [1, 0.5, (c, o) => { tone(c, o, { f: 135, to: 30, d: 0.5, g: 1 }); hiss(c, o, { kind: 'lowpass', f: 4200, to: 220, d: 0.42, g: 0.9 }); hiss(c, o, { kind: 'highpass', f: 1500, d: 0.03, g: 0.7 }); }, 0.07],
    depth: [1.4, 0.55, (c, o) => { tone(c, o, { f: 92, to: 24, d: 0.95, g: 1 }); hiss(c, o, { kind: 'lowpass', f: 900, to: 90, d: 0.8, g: 0.8 }); for (let i = 0; i < 6; i++) tone(c, o, { at: 0.1 + i * 0.07, f: 220 + Math.random() * 300, to: 700 + Math.random() * 500, d: 0.05, g: 0.14 }); }, 0.09],
    sting: [0.08, 0.1, (c, o) => { tone(c, o, { type: 'square', f: 1300, to: 520, d: 0.035, g: 0.3 }); tone(c, o, { f: 2500, to: 1800, d: 0.03, g: 0.5 }); }, 0.07],
    dart: [0.14, 0.12, (c, o) => tone(c, o, { type: 'triangle', f: 1568, to: 2349, d: 0.08, g: 0.6 }), 0.07],
    undertow: [1.6, 0.36, (c, o) => { hiss(c, o, { kind: 'lowpass', f: 260, to: 900, q: 4, a: 0.25, d: 1.1, g: 0.8, trem: [7, 0.4] }); tone(c, o, { f: 82, to: 48, a: 0.1, d: 1.1, g: 0.6 }); }, 0.2],
    maw: [0.8, 0.5, (c, o) => { for (const at of [0, 0.09]) { hiss(c, o, { at, f: 700, to: 250, q: 1.4, d: 0.1, g: 0.9 }); strike(c, o, { at, f: 330, of: IRON, d: 0.1, g: 0.12 }); } tone(c, o, { at: 0.08, f: 95, to: 30, d: 0.5, g: 0.9 }); }, 0.12],
    bolt: [0.6, 0.34, (c, o) => { hiss(c, o, { kind: 'highpass', f: 1900, d: 0.05, g: 1 }); hiss(c, o, { f: 1100, to: 240, q: 0.7, at: 0.01, d: 0.36, g: 0.7, trem: [31, 0.4] }); tone(c, o, { type: 'sawtooth', f: 96, to: 44, d: 0.18, g: 0.4, lp: 1400 }); }, 0.06],
    saint: [0.3, 0.2, (c, o) => { hiss(c, o, { f: 2000, to: 420, d: 0.18, g: 0.8 }); tone(c, o, { f: 480, to: 170, d: 0.1, g: 0.5 }); }, 0.06],
    peck: [0.08, 0.13, (c, o) => { tone(c, o, { f: 2100, to: 1250, d: 0.045, g: 0.5 }); hiss(c, o, { f: 3300, d: 0.02, g: 0.4 }); }, 0.07],
    hookburst: [0.7, 0.42, (c, o) => { hiss(c, o, { kind: 'lowpass', f: 1500, to: 200, d: 0.28, g: 0.8 }); strike(c, o, { f: 220, of: IRON, d: 0.5, g: 0.16 }); tone(c, o, { f: 120, to: 40, d: 0.3, g: 0.7 }); }, 0.08],
    splash: [0.45, 0.24, (c, o) => { hiss(c, o, { f: 1300, to: 500, q: 0.6, a: 0.012, d: 0.26, g: 0.8 }); for (let i = 0; i < 4; i++) tone(c, o, { at: 0.05 + i * 0.05, f: 380 + Math.random() * 300, to: 1000, d: 0.04, g: 0.14 }); }, 0.12],
    break: [0.35, 0.36, (c, o) => { hiss(c, o, { f: 950, q: 1, d: 0.07, g: 1 }); tone(c, o, { type: 'square', f: 190, to: 80, d: 0.05, g: 0.3 }); ticks(c, o, 4, 0.035, { at: 0.04, f: 1800, q: 3, d: 0.02, g: 0.5 }); }, 0.08],

    // ---- the drowned
    die: [0.3, 0.2, (c, o) => { hiss(c, o, { kind: 'lowpass', f: 1100, to: 180, d: 0.17, g: 0.9 }); tone(c, o, { f: 230, to: 62, d: 0.15, g: 0.6 }); tone(c, o, { at: 0.05, f: 380, to: 900, d: 0.04, g: 0.2 }); }, 0.045],
    'die.skitter': [0.14, 0.16, (c, o) => { ticks(c, o, 3, 0.018, { f: 3000, q: 1.5, d: 0.02, g: 0.8 }); tone(c, o, { type: 'square', f: 720, to: 190, d: 0.03, g: 0.25 }); }, 0.05],
    'die.brute': [0.8, 0.36, (c, o) => { tone(c, o, { f: 105, to: 36, d: 0.4, g: 0.9 }); hiss(c, o, { kind: 'lowpass', f: 700, to: 120, d: 0.4, g: 0.8 }); ticks(c, o, 7, 0.05, { at: 0.06, f: 900, q: 2, d: 0.04, g: 0.4 }); }, 0.1],
    'die.chorister': [0.5, 0.26, (c, o) => { voice(c, o, { f: 330, to: 170, a: 0.02, d: 0.34, g: 0.5, mouth: [[700, 5, 1], [1150, 7, 0.7], [2600, 9, 0.2]] }); hiss(c, o, { kind: 'lowpass', f: 900, to: 200, d: 0.16, g: 0.4 }); }, 0.09],
    'die.eel': [0.4, 0.24, (c, o) => { hiss(c, o, { f: 3600, to: 800, q: 1.2, d: 0.24, g: 0.8 }); tone(c, o, { f: 480, to: 110, d: 0.16, g: 0.5 }); }, 0.08],
    'die.jelly': [0.2, 0.22, (c, o) => { tone(c, o, { f: 290, to: 1300, d: 0.08, g: 0.7 }); hiss(c, o, { f: 2100, at: 0.05, d: 0.04, g: 0.5 }); }, 0.06],
    'die.thief': [1, 0.44, (c, o) => { for (let i = 0; i < 10; i++) strike(c, o, { at: i * 0.045, f: 1174.7 * Math.pow(2, [0, 3, 5, 7, 10, 12, 15][i % 7] / 12), d: 0.4, g: 0.2 }); }],
    'die.elite': [3, 0.6, (c, o) => { tone(c, o, { f: 80, to: 26, d: 1.1, g: 1 }); hiss(c, o, { kind: 'lowpass', f: 900, to: 90, d: 0.9, g: 0.8 }); strike(c, o, { f: 146.8, at: 0.05, of: CHURCH, d: 2.6, g: 0.3 }); ticks(c, o, 10, 0.06, { at: 0.1, f: 800, q: 2, d: 0.05, g: 0.3 }); }],
    sing: [0.8, 0.22, (c, o) => { for (const f of [220, 261.6]) voice(c, o, { f, a: 0.18, hold: 0.1, d: 0.4, g: 0.3 }); }, 0.12],
    hymn: [0.22, 0.14, (c, o) => { tone(c, o, { f: 760, to: 470, a: 0.01, d: 0.14, g: 0.6 }); hiss(c, o, { f: 1600, d: 0.08, g: 0.3 }); }, 0.09],
    lunge: [0.4, 0.3, (c, o) => { hiss(c, o, { f: 450, to: 1900, q: 0.9, a: 0.03, d: 0.22, g: 0.9 }); tone(c, o, { type: 'sawtooth', f: 105, to: 58, d: 0.2, g: 0.4, lp: 420 }); }, 0.09],
    coil: [0.45, 0.16, (c, o) => ticks(c, o, 11, 0.03, { kind: 'highpass', f: 3200, d: 0.016, g: 0.9 }), 0.1],
    whistle: [1.2, 0.2, (c, o) => { tone(c, o, { f: 2093, a: 0.02, hold: 0.16, d: 0.05, g: 0.4, vib: [26, 40] }); tone(c, o, { at: 0.2, f: 2093, to: 2794, slide: 0.1, a: 0.01, hold: 0.42, d: 0.12, g: 0.45, vib: [26, 40] }); }],
    stomp: [1.2, 0.56, (c, o) => { tone(c, o, { f: 84, to: 26, d: 0.7, g: 1 }); hiss(c, o, { kind: 'lowpass', f: 1000, to: 110, d: 0.55, g: 0.8 }); ticks(c, o, 8, 0.05, { at: 0.05, f: 700, q: 1.6, d: 0.05, g: 0.4 }); }],
    escaped: [0.7, 0.28, (c, o) => [1174.7, 1046.5, 880, 698.5].forEach((f, i) => strike(c, o, { f, at: i * 0.08, d: 0.25, g: 0.3 }))],
    horn: [2.6, 0.5, (c, o) => { for (const [f, g] of [[73.4, 0.5], [73.9, 0.4], [110, 0.35], [146.8, 0.2]]) tone(c, o, { type: 'sawtooth', f, a: 0.25, hold: 0.7, d: 1.3, g, lp: 520, q: 1 }); hiss(c, o, { f: 300, a: 0.25, d: 1.4, g: 0.12 }); }],
    ebb: [4.2, 0.4, (c, o) => { hiss(c, o, { f: 900, to: 260, q: 0.6, a: 1.1, d: 2.6, g: 0.8 }); for (const at of [0, 0.34]) strike(c, o, { at, f: 698.5, of: CHURCH, d: 1.7, g: 0.24 }); }],

    thunder: [5.5, 0.5, (c, o) => { hiss(c, o, { kind: 'lowpass', f: 1600, to: 200, a: 0.006, d: 0.7, g: 0.5 }); for (const [at, f, hold, d, g] of [[0.04, 260, 0.25, 1.6, 0.9], [0.55, 170, 0.35, 1.9, 0.9], [1.25, 210, 0.3, 2, 1], [2, 140, 0.4, 2.4, 0.8]]) hiss(c, o, { at: at + Math.random() * 0.12, kind: 'lowpass', f, to: f * 0.55, a: 0.16, hold, d, g, trem: [4 + Math.random() * 5, 0.35] }); tone(c, o, { f: 52, to: 28, a: 0.08, hold: 0.4, d: 2.6, g: 0.3 }); }, 1],

    // ---- Old Belfry
    toll: [5.5, 0.62, (c, o) => { strike(c, o, { f: 146.8, of: CHURCH, d: 5.2, g: 0.42 }); hiss(c, o, { f: 1800, d: 0.05, g: 0.4 }); tone(c, o, { f: 73.4, d: 1.8, g: 0.4 }); }, 0.2],
    slam: [1.6, 0.66, (c, o) => { tone(c, o, { f: 96, to: 24, d: 0.95, g: 1 }); hiss(c, o, { kind: 'lowpass', f: 2200, to: 110, d: 0.7, g: 0.9 }); hiss(c, o, { f: 1500, d: 0.04, g: 0.8 }); ticks(c, o, 10, 0.05, { at: 0.08, f: 800, q: 1.6, d: 0.06, g: 0.4 }); }],
    spike: [0.3, 0.26, (c, o) => { hiss(c, o, { f: 600, to: 2800, q: 1.1, d: 0.1, g: 0.9 }); tone(c, o, { type: 'square', f: 140, to: 66, d: 0.08, g: 0.3 }); }, 0.05],
    dive: [1.6, 0.5, (c, o) => { hiss(c, o, { kind: 'lowpass', f: 700, to: 90, a: 0.1, d: 1.1, g: 1, trem: [17, 0.35] }); tone(c, o, { f: 70, to: 30, a: 0.05, d: 1, g: 0.8 }); }],
    mark: [0.9, 0.4, (c, o) => { for (const at of [0, 0.26]) tone(c, o, { at, f: 73.4, to: 55, a: 0.01, d: 0.26, g: 0.9 }); }],
    erupt: [2, 0.7, (c, o) => { tone(c, o, { f: 100, to: 22, d: 1.2, g: 1 }); hiss(c, o, { kind: 'lowpass', f: 3200, to: 120, d: 0.95, g: 1 }); tone(c, o, { type: 'sawtooth', f: 66, to: 42, a: 0.03, d: 1, g: 0.5, lp: 380, vib: [11, 70] }); ticks(c, o, 14, 0.06, { at: 0.1, f: 900, q: 1.6, d: 0.06, g: 0.4 }); }],
    phase: [3.4, 0.62, (c, o) => { strike(c, o, { f: 155.6, of: CHURCH, d: 3, g: 0.34 }); for (let i = 0; i < 14; i++) strike(c, o, { at: Math.random() * 0.5, f: 1500 + Math.random() * 3000, d: 0.3, g: 0.12 }); hiss(c, o, { kind: 'lowpass', f: 1800, to: 100, d: 0.9, g: 0.8 }); }],
    vigil: [2.4, 0.42, (c, o) => { for (const f of [293.7, 349.2, 440]) voice(c, o, { f, a: 0.9, hold: 0.3, d: 1, g: 0.2, mouth: [[650, 4, 1], [1100, 6, 0.6], [2700, 9, 0.2]] }); tone(c, o, { type: 'sawtooth', f: 73.4, a: 0.8, d: 1.2, g: 0.3, lp: 500 }); }],
    dawn: [5, 0.7, (c, o) => { collapse(c, o); MORNING.forEach(([f], i) => tone(c, o, { type: 'sawtooth', f, at: 0.5 + i * 0.07, a: 0.7, d: 3, g: 0.08, lp: 700, lpTo: 2400 })); }],
    // The same chord, only it loses heart: its thirds sink to the minor, and the light goes out of it.
    silence: [5, 0.7, (c, o) => { collapse(c, o); MORNING.forEach(([f, to], i) => tone(c, o, { type: 'sawtooth', f, to, slide: 2.4, at: 0.5 + i * 0.07, a: 0.7, d: 3, g: 0.08, lp: 2200, lpTo: 260 })); }],
  };

  // Renders a recipe to a buffer, evens out its peak and cuts off what cannot be heard at the end of it.
  async function render(seconds, channels, make) {
    const rate = 44100, c = new OfflineAudioContext(channels, Math.ceil(seconds * rate), rate);
    make(c, c.destination);
    const b = await c.startRendering(), ears = Array.from({ length: channels }, (_, ch) => b.getChannelData(ch));
    let top = 0, end = 0;
    for (const d of ears) for (let i = 0; i < d.length; i++) { const v = Math.abs(d[i]); if (v > top) top = v; }
    if (!top) return b;
    for (const d of ears) for (let i = d.length - 1; i > end; i--) if (Math.abs(d[i]) > top * 0.0006) { end = i; break; }
    const tail = 900, length = Math.min(b.length, end + tail), out = c.createBuffer(channels, length, rate);
    ears.forEach((d, ch) => {
      const to = out.getChannelData(ch), k = 0.9 / top;
      for (let i = 0; i < length; i++) to[i] = d[i] * k * Math.min(1, (length - 1 - i) / tail); // no click where it is cut off
    });
    return out;
  }

  R.ring = [R.sing[0], R.sing[1] * 2, R.sing[2], R.sing[3]]; // a great many of them at once

  // events: which of the night's events make a sound, for whatever is not in the mixer's own list
  GT.synth = { recipes: R, events: {}, render, tone, hiss, strike, voice, ticks, CHURCH, GLASS, IRON };
})(window.GT = window.GT || {});
