// Ties everything together: loading, the menus, the loop, and a night from start to finish.
(function (GT) {
  'use strict';

  const { h, move, turn, within } = GT.dom;
  const STEP = 1 / 60;
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  let stage, view, title, hud, ui, sound, input;
  let run = null; // the night being played, if any
  let paused = false;
  let spare = 0; // time not yet simulated
  let last = 0;
  let wipe = null; // the iris between the menu and the shore
  const pace = new GT.Pace();

  // ------------------------------------------------------------- screens

  let shown = null; // the screen on top
  let ready = 0; // when it starts to take input, so a stray key does not choose for you

  function open(el, wait) {
    close();
    shown = el;
    ui.append(el);
    void el.offsetWidth; // let the browser see it closed before it opens
    el.classList.add('in');
    ready = performance.now() + (wait || 0);
    if (wait) setTimeout(() => el.classList.add('ready'), wait + 160);
    quiet = true;
    const first = el.querySelector('[data-first]');
    if (first) first.focus({ preventScroll: true });
    quiet = false;
    ui.classList.add('busy');
    hud.cover(true);
  }
  function close() {
    if (!shown) return;
    const old = shown;
    shown = null;
    ui.classList.remove('busy');
    hud.cover(false);
    old.classList.remove('in');
    old.inert = true;
    setTimeout(() => old.remove(), 170);
  }
  let quiet = false; // focus moved by the game, not the player

  const press = (fn) => () => { if (performance.now() < ready) return; sound.play('press'); fn(); };

  function menu() {
    open(GT.screens.menu({ play: press(() => choosePlace(false)), endless: press(() => choosePlace(true)), logbook: press(logbook), settings: press(() => settings(menu)), news: press(news) }));
  }
  function choosePlace(endless) {
    const { data } = GT.save;
    open(GT.screens.places(endless, data.last, data.difficulty, {
      pick: (id) => press(() => begin(id, endless, data.difficulty))(),
      level(id) { data.difficulty = id; GT.save.write(); sound.play('press'); },
      back: press(menu),
    }));
  }
  function settings(back) {
    open(GT.screens.settings({ back: press(back), changed: (key) => { apply(); if (key === 'sound') sound.play('move'); } }));
  }
  function logbook() {
    open(GT.screens.logbook({ back: press(menu), erase: press(() => { GT.save.reset(); logbook(); }) }));
  }
  function news() {
    open(GT.screens.news({ back: press(menu) }));
  }
  function pause() {
    if (!run || run.state !== 'play' || wipe) return;
    paused = true;
    sound.duck(true);
    open(GT.screens.pause(run, { resume: press(resume), settings: press(() => settings(pause)), abandon: press(abandon) }));
  }
  function resume() {
    close();
    paused = false;
    last = performance.now();
    input.wants = false;
    sound.duck(false);
  }
  function abandon() {
    run.state = 'dead';
    paused = false;
    finish();
  }

  // Everything the settings can change, put into effect.
  function apply() {
    const s = GT.save.data.settings;
    view.numbers = s.numbers;
    view.shaking = s.shake;
    view.flashing(s.flashes);
    sound.levels(s.music, s.sound);
  }

  // ------------------------------------------------------------- a night

  // Closes the picture to a circle, does something in the dark, and opens it again.
  function through(from, act, to) {
    if (wipe) return;
    wipe = { t: 0, dir: 1, from, act, to };
  }
  const heroOnTitle = () => [title.keeper.x - 9, title.keeper.y - 27];
  const heroOnShore = () => [stage.W / 2, stage.H / 2 - 8];

  // The ground of each place, which is laid out behind the closed iris when somebody goes there for the first time.
  const laid = new Set();
  const heights = (seed) => { if (!GT.terrain.height) GT.terrain.init(seed); }; // the street is made of the shore's, so there are only ever the one lot
  const LAY = {
    shore(seed) { heights(seed); GT.grounds.shore.build(seed); },
    ice(seed) { GT.ice.init(seed); GT.grounds.ice.build(seed); GT.sprites.ready('frozen'); },
    street(seed) { heights(seed); GT.grounds.street.build(seed); GT.sprites.ready('promenade'); },
  };
  function lay(land) {
    if (laid.has(land)) return;
    laid.add(land);
    LAY[land]((Math.random() * 4294967296) >>> 0);
  }

  function begin(place, endless, difficulty) {
    const again = !!run;
    close();
    GT.save.data.last = place;
    GT.save.write();
    through(again ? heroOnShore : heroOnTitle, () => {
      lay(GT.placeOf(place).land);
      run = new GT.Run({ w: stage.W, h: stage.H, endless, place, difficulty });
      view.reset(run);
      hud.begin(run);
      hud.visible(true);
      input.wants = false;
      paused = false;
      spare = 0;
      over = false;
      sound.scene('night', run.place.id);
    }, heroOnShore);
  }
  function leave() {
    close();
    hud.visible(false);
    through(heroOnShore, () => { run = null; sound.scene('menu'); }, heroOnTitle);
    wipe.then = menu;
  }

  let over = false; // the results are already up
  function finish() {
    over = true;
    const { records } = GT.save.data, shut = GT.shut(records), bests = GT.save.record(run), opened = shut.filter((p) => GT.isOpen(p, records));
    hud.visible(false);
    sound.scene(run.state === 'won' ? 'morning' : 'silence');
    open(GT.screens.results(run, bests, opened, { again: press(() => begin(run.place.id, run.endless, run.difficulty.id)), menu: press(leave) }), 420);
  }

  function choose() {
    const act = {
      pick(i) {
        if (performance.now() < ready || !run.offers || shown.classList.contains('picked')) return;
        const cards = shown.querySelectorAll('.card');
        shown.classList.add('picked');
        cards[i].classList.add('taken');
        sound.play(run.state === 'evolve' ? 'change' : 'take');
        setTimeout(() => {
          run.choose(i);
          close();
          input.wants = false;
          last = performance.now();
        }, calm.matches ? 60 : 190);
      },
      reroll: () => { if (performance.now() >= ready && run.reroll()) { sound.play('redraw'); choose(); } },
    };
    open(run.state === 'evolve' ? GT.screens.evolve(run, act) : GT.screens.levelUp(run, act), 300);
  }

  // ------------------------------------------------------------- the loop

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000)), began = performance.now();
    last = now;
    if (stage.fit()) resized();

    if (run) night(dt); else { title.bare = !!shown && shown.classList.contains('shores'); title.draw(calm.matches ? dt * 0.4 : dt); }
    if (wipe) blend(dt);
    if (shown && shown.tick) shown.tick(dt, calm.matches);
    sound.step(dt, run, paused, view.weather.rain);
    if (run && run.state === 'play' && !paused && !wipe) view.fx.thrift = pace.step(dt, (performance.now() - began) / 1000);
  }

  function night(dt) {
    const going = !paused && !wipe, fx = view.fx;
    run.view.w = stage.W; run.view.h = stage.H;
    if (going || (wipe && wipe.dir < 0)) {
      if (fx.hold > 0) fx.hold -= dt;
      else {
        spare = Math.min(spare + dt, STEP * 6);
        while (spare >= STEP) {
          spare -= STEP;
          const u = stage.unit;
          run.step(STEP, wipe ? { x: 0, y: 0 } : input.read((stage.W / 2) * u, (stage.H / 2) * u));
          if (run.events.length) {
            view.hear(run);
            sound.hear(run);
            hud.hear(run, input.touch);
            run.events.length = 0;
          }
          if (run.state === 'level' || run.state === 'evolve') { spare = 0; break; }
          if (fx.hold > 0) break;
        }
      }
      if ((run.state === 'level' || run.state === 'evolve') && !shown) choose();
      if ((run.state === 'dead' || run.state === 'won') && !over) finish();
    }
    if (!paused) view.step(dt, run);
    view.draw(run, Math.min(1, spare / STEP), dt);
    if (!paused) hud.update(run, dt, input.touch);
    hud.fingers(input.touch);
    if (input.stick && going && run.state === 'play') thumb();
  }

  // Shows where a thumb is steering from.
  function thumb() {
    const { ctx, unit } = stage, s = input.stick, x = s.x0 / unit, y = s.y0 / unit, dx = (s.x - s.x0) / unit, dy = (s.y - s.y0) / unit, d = Math.hypot(dx, dy) || 1, r = 34 / unit, m = Math.min(1, r / d);
    ctx.fillStyle = '#ece3cc';
    ctx.globalAlpha = 0.28; GT.shapes.ring(ctx, x, y, r, 2, r);
    ctx.globalAlpha = 0.5; GT.shapes.disc(ctx, x + dx * m, y + dy * m, r * 0.36, r * 0.36);
    ctx.globalAlpha = 1;
  }

  function blend(dt) {
    const { ctx, W, H } = stage, far = Math.hypot(W, H) * 0.62, time = calm.matches ? 0.12 : wipe.dir > 0 ? 0.42 : 0.5;
    wipe.t += dt / time;
    const q = Math.min(1, wipe.t), [x, y] = (wipe.dir > 0 ? wipe.from : wipe.to)();
    GT.iris(ctx, x, y, wipe.dir > 0 ? far * (1 - q) * (1 - q) : far * q * q, W, H);
    if (wipe.t < 1) return;
    if (wipe.dir > 0) { wipe.act(); wipe.dir = -1; wipe.t = 0; } else { const then = wipe.then; wipe = null; if (then) then(); }
  }

  function resized() {
    view.resize();
    title.resize();
    const root = document.documentElement.style, u = stage.unit;
    root.setProperty('--menu-x', (title.logo.x + 20) * u + 'px');
    root.setProperty('--menu-y', (title.logo.y + 84) * u + 'px');
  }

  // ------------------------------------------------------------- keys for the menus

  function keys(e) {
    sound.wake();
    const code = e.code || '', esc = code === 'Escape', p = code === 'KeyP';
    if (!shown) {
      if ((esc || p) && run) { e.preventDefault(); pause(); }
      if (code.startsWith('Arrow') || code === 'Space') e.preventDefault();
      return;
    }
    if (performance.now() < ready) { e.preventDefault(); return; }
    const held = document.activeElement, slider = held && held.type === 'range';
    const way = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }[code];
    // One press, one step: a key held since before the screen opened must not run through the choices.
    if (way && !(slider && way[0])) {
      e.preventDefault();
      if (way[0] && held && held.type === 'radio') { if (!e.repeat) turn(shown, held, way[0]); return; }
      if (!e.repeat && move(shown, way[0], way[1])) return;
      const list = shown.querySelector('.scroll'); // nothing further that way, so read on
      if (list && way[1]) list.scrollTop += way[1] * 28;
      return;
    }
    if (e.repeat && (code === 'Enter' || code === 'Space')) { e.preventDefault(); return; }
    if (code === 'Enter' && held && held.type === 'checkbox') { e.preventDefault(); held.click(); return; }
    if (code === 'Enter' && held && held.type === 'radio') { // that is settled; back to the card that was in hand
      const row = shown.querySelector('.cards');
      e.preventDefault();
      if (row && row.last) row.last.focus({ preventScroll: true }); else move(shown, 0, 1);
      return;
    }
    if (run && run.offers) {
      const n = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[code], cards = shown.querySelectorAll('.card');
      if (n !== undefined && cards[n]) { cards[n].focus({ preventScroll: true }); cards[n].click(); }
      if (code === 'KeyR') { const b = shown.querySelector('.redraw'); if (b) b.click(); }
      return;
    }
    if (paused && p) { e.preventDefault(); resume(); return; }
    // Escape always goes back one step; every screen that can be left has one button for it.
    if (esc) {
      e.preventDefault();
      if (paused && shown.querySelector('.kit')) { sound.play('press'); resume(); return; }
      const back = within(shown).find((b) => b.textContent === 'Back');
      if (back) back.click();
    }
  }

  // ------------------------------------------------------------- starting up

  function listen() {
    window.addEventListener('keydown', keys);
    // A mouse may start the sound as it presses, a finger only as it lifts.
    for (const type of ['pointerdown', 'pointerup', 'click']) window.addEventListener(type, () => sound.wake(), true);
    // The mouse and the keys share one selection.
    ui.addEventListener('pointerover', (e) => {
      if (e.pointerType !== 'mouse') return;
      const on = e.target.closest('button, label');
      const to = on && (on.tagName === 'LABEL' ? on.querySelector('input') : on);
      if (to && shown && shown.contains(to) && document.activeElement !== to) to.focus({ preventScroll: true });
    });
    ui.addEventListener('mousedown', (e) => { if (!e.target.closest('button, input, label')) e.preventDefault(); });
    ui.addEventListener('focusin', () => { if (!quiet && shown) sound.play('move'); });
    window.addEventListener('blur', pause);
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); sound.rest(document.hidden); });
  }

  // For testers: every place is open, whatever they have done. The end after # will do as well, since a page that shows this one
  // within itself may pass on nothing else of its address.
  function tour() { GT.everywhere = /[?&]open\b/.test(location.search) || location.hash === '#open'; }

  async function start() {
    const wait = document.getElementById('wait');
    try {
      GT.save.load();
      if (calm.matches && !GT.save.known) GT.save.data.settings.shake = GT.save.data.settings.flashes = false;
      const fonts = ['10px Keeper', 'bold 10px Keeper', '21px "Gothic 12"', '43px "Gothic 24"'].map((f) => document.fonts.load(f));
      await Promise.all([GT.sprites.load(), ...fonts]);
    } catch (e) {
      wait.textContent = 'Some of the game’s files could not be loaded. Check that the assets folder sits next to index.html, then reload the page.';
      return;
    }
    GT.sound.prepare();
    tour();
    window.addEventListener('hashchange', tour);
    lay('shore');

    stage = GT.stage;
    ui = document.getElementById('ui');
    sound = GT.sound;
    input = GT.input;
    stage.init(document.getElementById('shore'));
    view = new GT.View(stage);
    title = new GT.Title(stage);
    hud = new GT.Hud(ui, { pause, flare: () => { input.wants = true; } });
    input.attach(stage.canvas);
    apply();
    resized();
    listen();
    wait.remove();
    sound.scene('menu');
    if (GT.save.missed(GT.news.length)) news(); else menu();
    last = performance.now();
    requestAnimationFrame(frame);
  }

  // Lets the browser tests look inside.
  GT.debug = { get run() { return run; }, get view() { return view; }, get shown() { return shown; } };

  start();
})(window.GT = window.GT || {});
