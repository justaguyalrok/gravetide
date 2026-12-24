// Plays the sounds and the score, and decides which of the night's events are worth hearing.
(function (GT) {
  'use strict';

  const { clamp, lerp } = GT.util, { recipes } = GT.synth, { INSTRUMENTS, PIECES, SUITES, BEDS } = GT.score;
  const AHEAD = 0.45; // how far in advance the music is written, in seconds

  let ctx = null, out = null, effects = null, music = null, veil = null, room = null;
  let volume = { music: 0.6, sound: 0.8 };
  const sounds = new Map(), instruments = new Map(), lastAt = new Map();
  const beds = Object.fromEntries(Object.keys(BEDS).map((name) => [name, { buffer: null, g: null, level: 0 }])); // what goes on all night long
  let live = 0, resting = false;
  let place = 'parish';

  // What a place calls by the same name may sound different there, and so may what is done by one kind or another.
  const named = (name, where) => (recipes[name + '@' + where] ? name + '@' + where : name);
  const kind = (name, def) => (recipes[name + '.' + def.id] ? name + '.' + def.id : name);

  // ------------------------------------------------------------- setting up

  // Everything is rendered in the background as soon as the page opens, a few at a time.
  let preparing = null;
  function prepare() {
    if (preparing || typeof OfflineAudioContext === 'undefined') return preparing;
    const jobs = [
      ...Object.entries(INSTRUMENTS).map(([name, [note, secs, make]]) => () => GT.synth.render(secs, 1, make).then((b) => instruments.set(name, { note, buffer: b }))),
      ...Object.keys(beds).map((name) => () => BEDS[name]().then((b) => { beds[name].buffer = b; })),
      ...Object.entries(recipes).map(([name, [secs, , make]]) => () => GT.synth.render(secs, 1, make).then((b) => sounds.set(name, b))),
    ];
    const worker = async () => { while (jobs.length) { const job = jobs.shift(); try { await job(); } catch (e) { /* that one sound stays silent */ } } };
    preparing = Promise.all([worker(), worker(), worker()]);
    return preparing;
  }

  // Browsers only allow sound after the first key or click.
  function wake() {
    if (ctx) { if (ctx.state === 'suspended' && !document.hidden) ctx.resume(); return; }
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    try { ctx = new Context({ latencyHint: 'interactive' }); } catch (e) { return; }
    const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
    out = ctx.createDynamicsCompressor();
    out.threshold.value = -14; out.knee.value = 12; out.ratio.value = 5; out.attack.value = 0.004; out.release.value = 0.18;
    out.connect(gain(0.9, ctx.destination)); // headroom, for both sliders at full
    effects = gain(1, out);
    veil = ctx.createBiquadFilter(); // closes over the music when the game is paused
    veil.type = 'lowpass'; veil.frequency.value = 19000; veil.Q.value = 0.3;
    veil.connect(out);
    music = gain(1, veil);
    room = ctx.createConvolver();
    room.buffer = echo();
    room.connect(gain(0.5, out));
    set();
  }

  // The inside of a flooded nave
  function echo() {
    const n = Math.floor(ctx.sampleRate * 2.4), b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch);
      let low = 0;
      for (let i = 0; i < n; i++) { const t = i / n, k = 0.5 - 0.42 * t; low += ((Math.random() * 2 - 1) - low) * k; d[i] = low * Math.pow(1 - t, 3.2) * (i < 900 ? i / 900 : 1) * 0.5; }
    }
    return b;
  }
  const curve = (v) => v * v; // so that half way along the slider sounds like half
  function set() {
    if (!ctx) return;
    effects.gain.setTargetAtTime(curve(volume.sound) * 1.35, ctx.currentTime, 0.02);
    music.gain.setTargetAtTime(curve(volume.music) * 1.45, ctx.currentTime, 0.05);
  }

  // ------------------------------------------------------------- effects

  // opts: rate, gain, pan, wet
  function play(asked, opts) {
    const name = named(asked, place), b = sounds.get(name);
    if (!ctx || !b || resting || volume.sound <= 0) return;
    const [, loud, , gap] = recipes[name], now = ctx.currentTime, o = opts || {};
    if (now - (lastAt.get(name) || -9) < (gap || 0.02)) return;
    if (live > 30 && loud < 0.3) return; // the small sounds give way first
    lastAt.set(name, now);
    const s = ctx.createBufferSource(), g = ctx.createGain();
    s.buffer = b;
    s.playbackRate.value = o.rate || 0.95 + Math.random() * 0.1;
    g.gain.value = loud * (o.gain === undefined ? 1 : o.gain);
    let last = s.connect(g);
    if (o.pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = clamp(o.pan, -0.8, 0.8); last = last.connect(p); }
    last.connect(effects);
    if (o.wet) { const w = ctx.createGain(); w.gain.value = o.wet * curve(volume.sound); last.connect(w).connect(room); }
    live++;
    s.onended = () => { live--; };
    s.start();
  }

  // Shards picked up in quick succession climb a scale.
  const SCALE = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24];
  let rung = 0, picked = 0;
  function shard(tier) {
    const now = ctx.currentTime;
    if (now - picked < 0.03) return;
    rung = now - picked < 0.45 ? Math.min(SCALE.length - 1, rung + 1) : 0;
    picked = now;
    play('glass', { rate: Math.pow(2, (SCALE[rung] - (tier > 1 ? 5 : 0)) / 12), gain: 0.8 + tier * 0.2 });
  }

  // What to play for each event of the night: a name, or a function of the event. The places add their own.
  const HEAR = Object.assign({
    hit: (e, at, play) => play(e.b ? 'crit' : 'hit', at),
    slain: (e, at, play) => { const d = e.a.def; if (d.boss) return; play(d.elite ? 'die.elite' : kind('die', d), Object.assign(at, d.elite ? { wet: 0.5 } : null)); },
    wound: (e, at, play) => play('wound'), death: (e, at, play) => play('death', { wet: 0.6, rate: 1 }), mend: (e, at, play) => play('mend'),
    find: (e, at, play) => { if (e.a === 'broth') play('broth'); }, break: 'break', magnet: (e, at, play) => play('magnet'), flare: (e, at, play) => play('flare', { wet: 0.3 }),
    pearl: (e, at, play) => play('pearl', { wet: 0.5, rate: 1 }), glass: (e) => shard(e.a),
    flarestep: (e, at, play) => play('flarestep'), levelup: (e, at, play) => play('levelup', { wet: 0.35, rate: 1 }),
    evolving: (e, at, play) => play('evolving', { wet: 0.5, rate: 1 }), evolved: (e, at, play) => play(e.a === 1 ? 'light' : 'deep', { wet: 0.6, rate: 1 }),
    sing: 'sing', hymn: 'hymn', hymnhit: 'sting', lunge: 'lunge', coil: (e, at, play) => play(kind('coil', e.a.def), at), aim: (e, at, play) => play(kind('aim', e.a.def), at), whistle: (e, at, play) => play('whistle', { wet: 0.4, rate: 1 }), stomp: 'stomp', escaped: 'escaped', spike: 'spike',
    throw: (e, at, play) => play(e.a === 1 ? 'lance' : 'throw', at), swing: (e, at, play) => play(e.a && e.a.def ? kind('swing', e.a.def) : 'swing', at), mooring: 'mooring', ship: 'ship', lob: 'lob', sting: 'sting', dart: 'dart', undertow: 'undertow', maw: 'maw', saint: 'saint', peck: 'peck', hookburst: 'hookburst', splash: 'splash', wisp: 'dart',
    bolt: (e, at, play) => play('bolt', Object.assign(at, { gain: (at.gain || 1) * (e.b === 2 ? 0.4 : 1) })), blast: (e, at, play) => play(e.b ? 'depth' : 'blast', at),
    ebb: (e, at, play) => { if (e.a < GT.night.BELL) play('ebb', { wet: 0.4, rate: 1 }); },
    arrive: (e, at, play) => { if (e.a.boss) play('toll', { wet: 0.8, rate: 1 }); else if (e.a.elite) play('horn', { wet: 0.5, rate: 1 }); else play('escaped', { rate: 1.3 }); }, ring: (e, at, play) => play('ring', { wet: 0.6 }),
    slam: (e, at, play) => play('slam', { wet: 0.25 }), toll: (e, at, play) => play('toll', { wet: 0.5, rate: 1 }), dive: (e, at, play) => play('dive', { wet: 0.2 }), mark: (e, at, play) => { if (e.a && !e.a.def.boss) play('knock', at); else play('mark'); }, erupt: (e, at, play) => play('erupt', { wet: 0.3 }),
    phase: (e, at, play) => play('phase', { wet: 0.6, rate: 1 }), boss: (e, at, play) => { if (e.a === 'vigil') play('vigil', { wet: 0.5, rate: 1 }); }, dawn: (e, at, play) => play('dawn', { wet: 0.7, rate: 1 }), silence: (e, at, play) => play('silence', { wet: 0.7, rate: 1 }),
  }, GT.synth.events);

  function hear(run) {
    if (!ctx || ctx.state !== 'running') return;
    const k = run.keeper, half = run.view.w / 2;
    for (const e of run.events) {
      const does = HEAR[e.type];
      if (!does) continue;
      const dx = (e.x - k.x) / half, far = Math.abs(dx) + Math.abs(e.y - k.y) / half, at = { pan: dx * 0.7, gain: clamp(1.15 - far * 0.45, 0.3, 1) };
      if (typeof does === 'string') play(does, at); else does(e, at, play);
    }
  }

  // ------------------------------------------------------------- music

  let piece = null; // { name, bus, bar, next }
  let wanted = 'menu', afresh = false;
  const mood = { tide: 0, heat: 0 };
  // The instruments of other places come after the common ones, and nothing waits for those it does not need.
  const extra = new Set(Object.values(PIECES).flatMap((p) => p.with || [])), common = Object.keys(INSTRUMENTS).filter((name) => !extra.has(name));
  const playable = (p) => common.every((name) => instruments.has(name)) && (p.with || []).every((name) => instruments.has(name));

  function begin(name) {
    const now = ctx.currentTime;
    if (piece) { const old = piece; old.bus.gain.setTargetAtTime(0, now, 0.35); old.echo.gain.setTargetAtTime(0, now, 0.35); setTimeout(() => { old.bus.disconnect(); old.echo.disconnect(); }, 2600); }
    const bus = ctx.createGain(), echoBus = ctx.createGain();
    bus.connect(music);
    const send = ctx.createGain(); send.gain.value = 0.34;
    echoBus.connect(send); send.connect(room);
    piece = { name, bus, echo: echoBus, bar: 0, next: now + (name === SUITES[place].master ? 0.1 : name === 'menu' ? 0.3 : 0.9) };
  }

  // Where the sound goes when the interface covers the game
  function duck(on) {
    if (!ctx) return;
    veil.frequency.setTargetAtTime(on ? 620 : 19000, ctx.currentTime, on ? 0.12 : 0.2);
  }

  // rain: how hard it is raining, from 0 to 1
  let choosing = false, fret = 0, far = 9;
  function step(dt, run, paused, rain) {
    if (!ctx || ctx.state !== 'running') return;
    const now = ctx.currentTime, suite = SUITES[place];

    const ashore = run && wanted === 'night'; // and not in a menu
    for (const [name, bed] of Object.entries(beds)) {
      const range = suite.beds[name];
      bed.level = !ashore ? (name === 'sea' ? 0.3 : 0) : name === 'rain' ? (rain || 0) * 0.3 : range ? lerp(range[0], range[1], run.tide.swell) : 0;
      if (!bed.buffer) continue;
      if (!bed.g) {
        const s = ctx.createBufferSource();
        bed.g = ctx.createGain(); bed.g.gain.value = 0;
        s.buffer = bed.buffer; s.loop = true;
        s.connect(bed.g).connect(music); s.start();
      }
      bed.g.gain.setTargetAtTime(bed.level, now, 1.2);
    }
    if (ashore && !paused && run.state === 'play') {
      // Whatever is about to give way under the keeper complains first: faster and higher, the nearer it is.
      const peril = run.land.peril();
      if (peril > 0.16) { fret += dt * (1.6 + peril * 9); if (fret > 1) { fret = 0; play('creak', { rate: 0.72 + peril * 0.75, gain: 0.35 + peril * 0.65 }); } } else fret = 0.9;
      if (suite.far && (far -= dt * (1 + run.tide.swell * 1.6)) <= 0) { far = 8 + Math.random() * 14; play(suite.far, { rate: 0.6 + Math.random() * 0.7, gain: 0.3 + Math.random() * 0.45, pan: Math.random() * 1.6 - 0.8, wet: 0.9 }); }
    }

    if (run) {
      const open = !paused && (run.state === 'level' || run.state === 'evolve');
      if (open !== choosing) { choosing = open; duck(open || paused); }
      // The music follows the tide, and how much trouble you are in.
      mood.tide = run.round ? 2 + (run.tides % 3) : Math.min(4, run.tide.index);
      const crowd = clamp(run.foes.length / 180, 0, 1), to = run.boss ? 0.6 + 0.2 * (run.boss.phase || 0) : clamp(0.06 + run.tide.swell * 0.42 + mood.tide * 0.08 + crowd * 0.24, 0, 1);
      mood.heat += (to - mood.heat) * Math.min(1, dt * 0.6);
    }

    // The master of the place has music of its own, which starts a breath before it does and stops with it.
    const rings = run && (run.boss || (!run.calm && run.time - run.began > GT.night.bellAt(run.round) - 1.5));
    const name = wanted === 'night' && rings && (run.state === 'play' || run.state === 'level' || run.state === 'evolve') ? suite.master : wanted === 'menu' ? 'menu' : suite[wanted];
    if (!playable(PIECES[name])) return;
    if (!piece || piece.name !== name || afresh) { begin(name); afresh = false; }
    const p = PIECES[piece.name];
    if (piece.next < now) piece.next = now + 0.05; // the page was asleep
    while (piece.next < now + AHEAD) {
      const eighth = GT.score.pace(p, mood);
      if (!p.once || piece.bar < p.once) p.bar(piece.bar, (n, m, at, len, g, pan) => GT.score.note(ctx, instruments.get(n), piece.bus, piece.echo, piece.next + at * eighth, m, len * eighth, g, pan), mood);
      piece.bar++;
      piece.next += eighth * (p.beats || 6);
    }
  }

  GT.sound = {
    prepare, wake, play, hear, step, duck,
    // name: 'menu', 'night', 'morning' or 'silence'; where: at which place
    scene(name, where) { wanted = name; if (where) place = where; if (name === 'night') { afresh = true; mood.heat = 0; } duck(false); },
    levels(m, s) { volume = { music: m, sound: s }; set(); },
    // Stops everything while the page is out of sight.
    rest(hidden) { resting = hidden; if (ctx) { if (hidden) ctx.suspend(); else ctx.resume(); } },
    // For the tests
    hearing: HEAR, named,
    get state() { return { ctx: ctx && ctx.state, sounds: sounds.size, instruments: instruments.size, piece: piece && piece.name, bar: piece && piece.bar, live }; },
  };
})(window.GT = window.GT || {});
