// The score.
//
// A lament in D minor, in the rocking six-eight of a boat at anchor. The menu plays
// it straight. During the night it comes and goes in layers, thickening as the
// tide climbs and thinning as it falls. Old Belfry has its own, on the organ.
// That is the parish. Every other place has a score of its own, in a file of its own.
//
// Instruments are rendered once, like the sound effects, and played back at
// different speeds for different notes.
(function (GT) {
  'use strict';

  const { tone, hiss, strike, voice, CHURCH, IRON } = GT.synth;
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // ------------------------------------------------------------- instruments

  // A plucked string, worked out sample by sample: a burst of noise going round
  // and round a delay line, losing a little brightness each time.
  function pluck(rate, f, seconds) {
    const n = Math.ceil(rate * seconds), out = new Float32Array(n);
    for (const [cents, g] of [[-3, 0.6], [4, 0.5]]) {
      const len = rate / (f * Math.pow(2, cents / 1200)) - 0.5, size = Math.floor(len), line = new Float32Array(size + 1);
      let last = 0;
      for (let i = 0; i <= size; i++) { last = last * 0.45 + (Math.random() * 2 - 1) * 0.55; line[i] = last * (0.6 + 0.4 * Math.sin((i / size) * Math.PI * 4.5)); }
      const frac = len - size;
      let p = 0, prev = 0;
      for (let i = 0; i < n; i++) {
        const a = line[p], b = line[(p + 1) % (size + 1)], v = a * (1 - frac) + b * frac;
        line[p] = 0.4975 * (v + prev) * 0.9985;
        prev = v;
        out[i] += v * g;
        p = (p + 1) % (size + 1);
      }
    }
    return out;
  }

  // name: [note it is recorded at, seconds, recipe]
  const INSTRUMENTS = {
    dulcimer: [62, 2.6, (c, o) => { const b = c.createBuffer(1, Math.ceil(c.sampleRate * 2.6), c.sampleRate); b.copyToChannel(pluck(c.sampleRate, hz(62), 2.6), 0); const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.setValueAtTime(1, 0); g.gain.setValueAtTime(1, 1.6); g.gain.linearRampToValueAtTime(0, 2.6); s.connect(g).connect(o); s.start(0); tone(c, o, { type: 'triangle', f: hz(62), d: 0.5, g: 0.2 }); hiss(c, o, { f: 2600, d: 0.012, g: 0.16 }); }],
    strings: [57, 6.4, (c, o) => { for (const [cents, g] of [[-13, 0.5], [-5, 0.7], [0, 0.8], [6, 0.7], [12, 0.5]]) tone(c, o, { type: 'sawtooth', f: hz(57), cents, a: 0.7, hold: 4.4, d: 1.2, g: g * 0.2, lp: 950, vib: [4.6, 5, 1.2] }); }],
    cello: [50, 3.4, (c, o) => { for (const [cents, g] of [[-3, 0.6], [3, 0.6]]) tone(c, o, { type: 'sawtooth', f: hz(50), cents, a: 0.09, hold: 2, d: 1.2, g: g * 0.4, lp: 1250, lpTo: 700, q: 1.2, vib: [5.3, 13, 0.7] }); tone(c, o, { f: hz(50), a: 0.09, hold: 2, d: 1.2, g: 0.3 }); hiss(c, o, { f: 1900, a: 0.05, d: 0.2, g: 0.05 }); }],
    choir: [57, 6.4, (c, o) => { voice(c, o, { f: hz(57), a: 1, hold: 3.8, d: 1.5, g: 0.4, spread: [-15, -6, 3, 11], vib: [4.8, 17, 1] }); hiss(c, o, { f: 900, q: 1.4, a: 1, hold: 3.8, d: 1.5, g: 0.02 }); }],
    organ: [57, 3.4, (c, o) => { for (const [r, g] of [[0.5, 0.45], [1, 0.8], [2, 0.6], [3, 0.26], [4, 0.34], [6, 0.12], [8, 0.16]]) for (const cents of [-3, 3]) tone(c, o, { f: hz(57) * r, cents, a: 0.012, hold: 2.6, d: 0.7, g: g * 0.24 }); hiss(c, o, { f: 1700, a: 0.004, d: 0.05, g: 0.1 }); }],
    bass: [38, 2, (c, o) => { tone(c, o, { type: 'triangle', f: hz(38), a: 0.006, d: 1.5, g: 0.8 }); tone(c, o, { type: 'sawtooth', f: hz(38), a: 0.006, d: 0.8, g: 0.3, lp: 420, lpTo: 120 }); tone(c, o, { f: hz(26), d: 1, g: 0.4 }); }],
    bell: [62, 5, (c, o) => strike(c, o, { f: hz(62), of: CHURCH, d: 4.8, g: 0.4 })],
    drone: [38, 9, (c, o) => { for (const [m, g, cents] of [[38, 0.5, -4], [38, 0.5, 5], [45, 0.3, 3], [50, 0.16, -6]]) tone(c, o, { type: 'sawtooth', f: hz(m), cents, a: 2.2, hold: 4, d: 2.6, g: g * 0.5, lp: 260, q: 1.4, vib: [0.4, 7] }); }],
    drum: [60, 1, (c, o) => { tone(c, o, { f: 118, to: 46, slide: 0.12, d: 0.7, g: 1 }); hiss(c, o, { kind: 'lowpass', f: 900, d: 0.05, g: 0.6 }); }],
    deck: [60, 0.5, (c, o) => { tone(c, o, { f: 190, to: 92, slide: 0.05, d: 0.16, g: 0.7 }); hiss(c, o, { f: 480, q: 0.8, d: 0.12, g: 0.7 }); }],
    knock: [60, 0.2, (c, o) => { tone(c, o, { type: 'triangle', f: 840, to: 700, d: 0.05, g: 0.6 }); hiss(c, o, { f: 1900, d: 0.014, g: 0.4 }); }],
    shingle: [60, 0.3, (c, o) => hiss(c, o, { f: 4600, q: 0.7, a: 0.03, d: 0.13, g: 0.7 })],
    chain: [60, 0.5, (c, o) => { for (const at of [0, 0.03, 0.055]) strike(c, o, { at, f: 1450 + at * 9000, of: IRON, d: 0.2, g: 0.2 }); hiss(c, o, { kind: 'highpass', f: 5000, d: 0.08, g: 0.2 }); }],
  };

  // A sound that goes on for ever, as a loop in stereo. Both ends are mixed together so the join cannot be heard.
  // fill: puts the sources for one ear on a bus, given which ear and how many seconds to cover.
  async function bed(secs, lap, loud, fill) {
    const rate = 44100, c = new OfflineAudioContext(2, rate * (secs + lap), rate);
    for (let ch = 0; ch < 2; ch++) {
      const merge = c.createChannelMerger(2), bus = c.createGain();
      bus.connect(merge, 0, ch); merge.connect(c.destination);
      fill(c, bus, ch, secs + lap);
    }
    const b = await c.startRendering(), out = new AudioBuffer({ length: rate * secs, numberOfChannels: 2, sampleRate: rate });
    for (let ch = 0; ch < 2; ch++) {
      const s = b.getChannelData(ch), d = out.getChannelData(ch), n = rate * lap;
      for (let i = 0; i < d.length; i++) d[i] = loud * (i < n ? s[i] * Math.sqrt(i / n) + s[rate * secs + i] * Math.sqrt(1 - i / n) : s[i]);
    }
    return out;
  }

  // The sea itself
  const sea = () => bed(15, 3, 2.2, (c, bus, ch, all) => {
    hiss(c, bus, { kind: 'lowpass', f: 320, a: 0.01, hold: all - 0.02, d: 0.01, g: 0.4, long: 11 });
    for (const [at, a, d, f] of [[0.4 + ch * 0.5, 2.6, 3.4, 700], [5.6 + ch * 0.3, 3, 3.6, 900], [11 + ch * 0.4, 2.2, 3.6, 620]]) hiss(c, bus, { at, a, d, f, to: f * 0.55, q: 0.5, g: 0.5 });
  });

  // Rain on sand and on the water: a wash of it, and the drops that fall close by.
  const rain = () => bed(9, 2, 1, (c, bus, ch, all) => {
    for (const [f, q, g] of [[480, 0.5, 0.26], [1500, 0.5, 0.2], [3600, 0.8, 0.09]]) hiss(c, bus, { kind: 'bandpass', f, q, a: 0.01, hold: all - 0.02, d: 0.01, g, long: 11 });
    for (let i = 0; i < 110; i++) { const f = 900 + Math.random() * 2100; tone(c, bus, { at: Math.random() * (all - 0.1), f, to: f * 0.55, d: 0.01 + Math.random() * 0.02, g: 0.02 + Math.random() * Math.random() * 0.12 }); }
  });

  // ------------------------------------------------------------- harmony and tune

  // Root for the bass, then three notes for the middle.
  const CHORDS = {
    Dm: [38, 57, 62, 65], Bb: [34, 58, 62, 65], F: [41, 57, 60, 65], C: [36, 55, 60, 64], Gm: [43, 58, 62, 67], A: [33, 57, 61, 64], Eb: [39, 58, 63, 67],
    D: [38, 57, 62, 66], G: [43, 59, 62, 67], Bm: [35, 59, 62, 66],
  };

  // [midi note, length in eighths], one line for each bar of six.
  const TUNE = [
    [[57, 2], [62, 1], [65, 2], [64, 1]], [[62, 3], [57, 3]], [[58, 2], [62, 1], [67, 2], [65, 1]], [[65, 3], [60, 3]],
    [[67, 2], [69, 1], [70, 2], [67, 1]], [[69, 3], [65, 3]], [[64, 2], [65, 1], [64, 2], [61, 1]], [[62, 6]],
    [[72, 2], [69, 1], [65, 2], [69, 1]], [[67, 3], [64, 3]], [[65, 2], [64, 1], [62, 2], [65, 1]], [[64, 4], [57, 2]],
    [[62, 2], [65, 1], [70, 2], [69, 1]], [[67, 3], [70, 3]], [[69, 2], [67, 1], [64, 2], [61, 1]], [[62, 6]],
  ];
  const TUNE_CHORDS = ['Dm', 'Dm', 'Bb', 'F', 'Gm', 'Dm', 'A', 'Dm', 'F', 'C', 'Dm', 'A', 'Bb', 'Gm', 'A', 'Dm'];
  // The same tune with the sun on it
  const MORNING = [
    [[57, 2], [62, 1], [66, 2], [64, 1]], [[62, 3], [57, 3]], [[59, 2], [62, 1], [67, 2], [66, 1]], [[66, 3], [62, 3]],
    [[67, 2], [69, 1], [71, 2], [67, 1]], [[69, 3], [66, 3]], [[64, 2], [66, 1], [64, 2], [61, 1]], [[62, 6]],
  ];
  const MORNING_CHORDS = ['D', 'D', 'G', 'Bm', 'G', 'D', 'A', 'D'];

  // Eight bars for each tide, and the bell.
  const NIGHT = [
    ['Dm', 'Dm', 'Bb', 'C', 'Dm', 'Dm', 'Gm', 'A'],
    ['Dm', 'C', 'Bb', 'A', 'Dm', 'C', 'Gm', 'A'],
    ['Dm', 'F', 'Gm', 'A', 'Dm', 'Bb', 'Gm', 'A'],
    ['Dm', 'Eb', 'Dm', 'C', 'Bb', 'Gm', 'A', 'A'],
    ['Dm', 'Gm', 'Bb', 'A', 'Dm', 'Eb', 'A', 'A'],
  ];
  const BELFRY = ['Dm', 'Dm', 'Gm', 'A', 'Dm', 'Bb', 'Eb', 'A'];

  // ------------------------------------------------------------- the pieces, a bar at a time

  // eighth: seconds, or a function of the mood; beats: how many of them to a bar, 6 unless it says otherwise; with: what it needs besides the common instruments;
  // once: how many bars there are, for one that is not played round and round.
  // play(instrument, midi note, when in eighths, length in eighths, loudness, pan)
  const PIECES = {
    menu: {
      eighth: 0.385,
      bar(n, play) {
        const i = n % 22, k = Math.min(i, 15), chord = CHORDS[i < 16 ? TUNE_CHORDS[k] : ['Dm', 'Bb', 'F', 'C', 'Gm', 'A'][i - 16]], [root, a, b, c] = chord;
        if (n % 2 === 0) play('drone', 38, 0, 24, 0.24);
        for (const m of [a, b, c]) play('strings', m, 0, 6.6, i < 8 ? 0.2 : 0.27, (m - 62) * 0.05);
        const run = [a, b, c, b + 12, c, b];
        run.forEach((m, j) => play('dulcimer', m, j + (Math.random() - 0.5) * 0.04, 3, (j % 3 === 0 ? 0.34 : 0.22) * (i < 16 ? 0.85 : 1), -0.25));
        play('bass', root < 36 ? root + 12 : root, 0, 6, 0.3);
        if (i < 16) {
          let at = 0;
          for (const [m, len] of TUNE[i]) { play(i < 8 ? 'cello' : 'choir', m, at, len + 0.3, i < 8 ? 0.42 : 0.34, 0.12); if (i >= 8) play('dulcimer', m + 12, at, 4, 0.34, 0.25); at += len; }
        } else if (i % 2 === 0) play('bell', 74, 0, 12, 0.12, 0.3);
      },
    },

    night: {
      eighth: 0.31,
      bar(n, play, mood) {
        const i = n % 8, round = Math.floor(n / 8), set = NIGHT[Math.min(4, mood.tide)], [root, a, b, c] = CHORDS[set[i]], e = mood.heat, low = root < 36 ? root + 12 : root;
        if (n % 2 === 0) play('drone', 38, 0, 26, 0.34);
        // The harmony, a breath on every chord
        for (const m of [a, b, c]) play('strings', m - (e < 0.35 ? 12 : 0), 0, 6.5, 0.13 + e * 0.15, (m - 62) * 0.05);
        // Something picking its way about in the dark
        const run = [a, c, b, c + 12, b, a];
        run.forEach((m, j) => { if (Math.random() < 0.34 + e * 0.6) play('dulcimer', m + (round & 1 && j > 2 ? 12 : 0), j, 3, 0.16 + (j % 3 === 0 ? 0.12 : 0) + e * 0.08, j & 1 ? 0.35 : -0.35); });
        if (i === 0) play('bell', 50, 0, 16, 0.2);
        // The pulse
        if (e > 0.18) { play('bass', low, 0, 3, 0.42 + e * 0.16); play('bass', low, 3, 3, 0.34 + e * 0.14); if (e > 0.6) play('bass', low + 12, 5, 1, 0.3); }
        if (e > 0.32) for (let j = 0; j < 6; j++) play('shingle', 60 + (j % 3 === 0 ? 0 : 5), j, 1, (j % 3 === 0 ? 0.17 : 0.08) + e * 0.05, 0.3);
        if (e > 0.45) { play('drum', 60, 0, 3, 0.4 + e * 0.2); play('drum', 62, 3, 3, 0.26 + e * 0.2); play('knock', 60, 2, 1, 0.16, -0.4); play('knock', 65, 5, 1, 0.2, -0.4); }
        if (e > 0.68) { play('deck', 60, 3, 2, 0.34, 0.1); play('drum', 67, 4.5, 1, 0.3); if (i % 4 === 3) for (const j of [4, 4.5, 5, 5.5]) play('drum', 62 + j, j, 1, 0.34); }
        // Low strings digging in
        if (e > 0.55) [low + 12, low + 12, low + 19, low + 12, low + 24, low + 19].forEach((m, j) => play('cello', m, j, 0.9, 0.2 + (j % 3 === 0 ? 0.12 : 0), -0.15));
        if (e > 0.74) for (const m of [a, c]) play('choir', m, 0, 6.6, 0.24, m === a ? -0.4 : 0.4);
        // The tune surfaces every other round, over the chords it was written for
        if (round % 2 === 1 && mood.tide === 0 && i < 2) this.sing(play, TUNE[i], 'bell', 0.16);
        if (e > 0.5 && round % 2 === 1) { const m = [c, b, a, b][i % 4] + 12; play('choir', m, 0, 6.4, 0.22, 0.2); }
      },
      sing(play, line, who, g) { let at = 0; for (const [m, len] of line) { play(who, m + 12, at, len + 2, g, 0.25); at += len; } },
    },

    belfry: {
      eighth: 0.232,
      bar(n, play, mood) {
        const i = n % 8, round = Math.floor(n / 8), [root, a, b, c] = CHORDS[BELFRY[i]], low = root < 36 ? root + 12 : root, last = mood.heat > 0.8;
        // The organ will not stop
        const run = round % 4 === 3 ? [c, a, b, c + 12, b, c] : [c, b, a, c, b, a];
        run.forEach((m, j) => play('organ', m + (round & 1 ? 12 : 0), j, 0.95, 0.27 + (j % 3 === 0 ? 0.07 : 0), 0.2));
        play('organ', low, 0, 2.8, 0.34, -0.2); play('organ', low, 3, 2.8, 0.3, -0.2);
        play('bass', low, 0, 3, 0.55); play('bass', low, 2, 1, 0.3); play('bass', low, 3, 3, 0.5); if (i & 1) play('bass', low + 12, 5, 1, 0.4);
        play('drum', 60, 0, 3, 0.66); play('drum', 60, 3, 2, 0.46); play('deck', 60, 3, 2, 0.46, 0.1);
        for (let j = 0; j < 6; j++) play('shingle', j % 3 === 0 ? 60 : 66, j, 1, 0.15, 0.35);
        play('chain', 60, i & 1 ? 2 : 5, 1, 0.12, -0.4);
        if (i % 4 === 3) for (const j of [3, 3.5, 4, 4.5, 5, 5.5]) play('drum', 58 + j * 2, j, 1, 0.42);
        if (n % 4 === 0) play('bell', 50, 0, 20, 0.42);
        // The lament again, at half the speed, from a good many throats
        if (round % 2 === 1 || last) { const line = TUNE[(i >> 1) + (round % 4 === 3 ? 4 : 0)], half = i & 1; let at = 0; for (const [m, len] of line) { const s = at * 2 - half * 6; if (s >= 0 && s < 6) play('choir', m + 0, s, len * 2 + 0.6, 0.4, 0); at += len; } }
        else for (const m of [a, c]) play('strings', m, 0, 6.6, 0.26, m === a ? -0.4 : 0.4);
        if (last) for (const m of [b + 12, c + 12]) play('strings', m, 0, 6.6, 0.24, 0.3);
      },
    },

    morning: {
      eighth: 0.42, once: 9,
      bar(n, play) {
        const i = Math.min(n, 7), [root, a, b, c] = CHORDS[MORNING_CHORDS[i]];
        if (n === 8) { for (const m of [38, 57, 62, 66]) play('strings', m, 0, 12, 0.24); play('dulcimer', 74, 0, 16, 0.3); play('dulcimer', 81, 1, 16, 0.2); play('dulcimer', 86, 2, 16, 0.2); return; }
        for (const m of [a, b, c]) play('strings', m, 0, 6.6, 0.26, (m - 62) * 0.05);
        play('bass', root < 36 ? root + 12 : root, 0, 6, 0.3);
        [a, b, c, b + 12, c, b].forEach((m, j) => play('dulcimer', m, j, 3, j % 3 === 0 ? 0.34 : 0.24, -0.25));
        let at = 0;
        for (const [m, len] of MORNING[i]) { play('cello', m, at, len + 0.3, 0.4, 0.1); play('dulcimer', m + 12, at, 4, 0.34, 0.25); at += len; }
      },
    },

    // One voice, once, and then only the sea
    silence: {
      eighth: 0.46, once: 9,
      bar(n, play) {
        if (n === 0) { play('drone', 38, 0, 24, 0.5); return; }
        const line = TUNE[n - 1], chord = CHORDS[TUNE_CHORDS[n - 1]];
        if (n === 5) play('drone', 38, 0, 24, 0.44);
        let at = 0;
        for (const [m, len] of line) { play('cello', m, at, len + 0.4, 0.4); at += len; }
        if (n > 2) play('dulcimer', chord[1], 0, 6, 0.22, -0.2);
        if (n === 8) play('bell', 50, 0, 20, 0.24);
      },
    },
  };

  // How long an eighth of a piece is at the moment
  const pace = (piece, mood) => (typeof piece.eighth === 'function' ? piece.eighth(mood) : piece.eighth);

  // Plays one note of a rendered instrument by changing its speed.
  function note(c, instrument, dry, wet, t, midi, len, g, pan) {
    if (!instrument) return;
    const s = c.createBufferSource(), v = c.createGain(), end = t + len, rate = Math.pow(2, (midi - instrument.note) / 12), full = instrument.buffer.duration / rate;
    s.buffer = instrument.buffer;
    s.playbackRate.value = rate;
    v.gain.setValueAtTime(g, t);
    let last = s.connect(v);
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); last = last.connect(p); }
    last.connect(dry);
    if (wet) last.connect(wet);
    s.start(Math.max(c.currentTime, t));
    if (end < t + full - 0.05) { v.gain.setValueAtTime(g, end); v.gain.exponentialRampToValueAtTime(0.0005, end + 0.35); s.stop(end + 0.4); }
  }

  // What is played at each place, and what is to be heard there all night long: how loud, at a swell of 0 and of 1.
  // far: something that sounds in the distance now and then.
  const SUITES = { parish: { night: 'night', master: 'belfry', morning: 'morning', silence: 'silence', beds: { sea: [0.16, 0.32] } } };

  GT.score = { INSTRUMENTS, PIECES, SUITES, BEDS: { sea, rain }, bed, note, pace, hz };
})(window.GT = window.GT || {});
