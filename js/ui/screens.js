// Every screen that is not the night itself.
// Each function builds one screen from what it is given and returns its element;
// what the buttons do is decided by main.js.
(function (GT) {
  'use strict';

  const { time: clock, count, ordinal } = GT.util;
  const { h, picture, drawing, rank, cards } = GT.dom;

  const screen = (name, ...children) => h('section.screen.' + name, ...children);
  const item = (text, act, props) => h('button.item', Object.assign({ onclick: act }, props), text);

  // A button that asks once more before doing something that cannot be undone.
  function sure(text, question, act) {
    let asked = false;
    const b = item(text, () => { if (asked) act(); else { asked = true; b.textContent = question; } });
    b.addEventListener('blur', () => { asked = false; b.textContent = text; });
    return b;
  }

  // ------------------------------------------------------------- main menu

  const menu = (act) => screen('menu', h('nav', { 'aria-label': 'Main menu' }, item('Play', act.play, { 'data-first': true }), item('Endless night', act.endless), item('Logbook', act.logbook), item('Settings', act.settings)),
    h('button.item.small', { onclick: act.news }, 'What’s new'));

  // ------------------------------------------------------------- what is new

  function news(act) {
    const views = [];
    const sight = (id) => {
      const p = GT.places[id], view = GT.postcards.view(id, true, true);
      views.push(view);
      return h('div', view.el, h('b', p.name), h('p.fog', p.motto));
    };
    const el = screen('veil', h('div.pane.sheet', { style: { '--w': 360 } },
      h('h2', 'What’s new'),
      h('div.scroll.news', { tabindex: '-1' }, GT.news.map((u) => h('article',
        h('header', h('b', u.title), h('span.fog', u.date)),
        u.places ? h('div.sights', u.places.map(sight)) : null,
        h('ul', u.lines.map((line) => h('li', line)))))),
      h('div.foot', item('Back', act.back, { 'data-first': true }))));
    el.tick = (dt, still) => { for (const v of views) v.step(dt, true, still); };
    return el;
  }

  // ------------------------------------------------------------- where to keep the lamp

  // A small sun for each difficulty: risen on those on which somebody has seen the morning in this place.
  const SUN = ['....#....', '.#.....#.', '...###...', '..#####..', '#.#####.#', '.........', '#########'], RISEN = { '#': '#f7da7e' }, SET = { '#': '#2b4a52' };
  function suns(id) {
    const all = Object.values(GT.difficulties), seen = all.filter((d) => GT.save.of(id, d.id).mornings);
    return h('div.suns', { role: 'img', 'aria-label': seen.length ? `Morning seen on ${seen.map((d) => d.name).join(', ')}` : 'No morning seen yet' }, all.map((d) => drawing(SUN, seen.includes(d) ? RISEN : SET)));
  }

  // How hard the night is to be: four answers, and a line about the one that is chosen.
  function levels(chosen, turned) {
    const all = Object.values(GT.difficulties), back = (d) => d.back && Object.values(GT.save.data.records.places).some((b) => b.on[d.id] && b.on[d.id].mornings);
    const lines = all.map((d) => h('p.fog', { id: 'level-' + d.id }, back(d) ? d.back : d.line));
    const answers = all.map((d) => {
      const input = h('input', { type: 'radio', name: 'difficulty', value: d.id, 'aria-describedby': 'level-' + d.id });
      input.checked = d.id === chosen;
      input.addEventListener('change', () => { show(d.id); turned(d.id); });
      return h('label', { 'data-level': d.id }, input, d.name);
    });
    const show = (id) => all.forEach((d, i) => { for (const e of [lines[i], answers[i]]) e.classList.toggle('on', d.id === id); });
    show(chosen);
    return [h('div.levels', { role: 'radiogroup', 'aria-label': 'Difficulty' }, answers), h('div.lines', lines)];
  }

  // A card for each place, with a picture that looks out on it.
  function shore(p, i, endless, here, pick) {
    const all = GT.save.of(p.id), open = GT.isOpen(p, GT.save.data.records), view = GT.postcards.view(p.id, open);
    // What became of the nights there on this difficulty
    const past = (level) => {
      const b = GT.save.of(p.id, level), own = endless ? b.endless : b;
      return !open ? h('p.shut', p.opens.say)
        : own.bestTime ? rows([['Longest night', clock(own.bestTime)], endless ? [p.words.tally, count(own.bells)] : ['Mornings', count(b.mornings)]])
          : all.nights ? h('p.shut', 'No record yet.') : h('div.of.new', 'New');
    };
    let foot = h('div');
    const el = h('button.card.place', { style: { '--i': i }, disabled: !open, 'data-place': p.id, 'data-first': here, onclick: () => pick(p.id) },
      view.el, h('div.about', h('div.display', p.name), h('p.fog', p.motto), foot));
    if (all.mornings && !endless) view.el.append(suns(p.id));
    el.view = view;
    el.show = (level) => { const next = past(level); foot.replaceWith(next); foot = next; };
    return el;
  }
  // act.pick(place) begins a night there; act.level(difficulty) is told whenever that has changed.
  function places(endless, last, level, act) {
    const here = GT.isOpen(GT.placeOf(last), GT.save.data.records) ? GT.placeOf(last) : GT.places.parish, chosen = GT.difficultyOf(level).id;
    const all = Object.values(GT.places).map((p, i) => shore(p, i, endless, p === here, act.pick)), show = (id) => { for (const c of all) c.show(id); };
    show(chosen);
    const el = screen('veil.choice.shores',
      h('div', h('h2', endless ? 'Endless night' : 'Choose a shore'), levels(chosen, (id) => { show(id); act.level(id); })),
      cards(all),
      item('Back', act.back));
    el.tick = (dt, still) => { for (const c of all) c.view.step(dt, c === document.activeElement, still); };
    return el;
  }

  // ------------------------------------------------------------- settings

  function settings(act) {
    const s = GT.save.data.settings;
    const slider = (key, text) => {
      const out = h('output'), input = h('input', { type: 'range', min: 0, max: 100, step: 5, value: Math.round(s[key] * 100) });
      const show = () => { out.textContent = input.value; input.style.setProperty('--v', input.value / 100); };
      input.addEventListener('input', () => { s[key] = input.value / 100; show(); act.changed(key); });
      input.addEventListener('change', () => GT.save.write());
      show();
      return h('label', h('span', text), input, out);
    };
    const toggle = (text, on, change) => {
      const out = h('output', on ? 'On' : 'Off'), input = h('input', { type: 'checkbox', checked: on });
      input.checked = on;
      input.addEventListener('change', () => { out.textContent = input.checked ? 'On' : 'Off'; change(input.checked, input, out); });
      return h('label', h('span', text), input, out);
    };
    const flag = (key, text) => toggle(text, s[key], (v) => { s[key] = v; GT.save.write(); act.changed(key); });
    const note = h('p.warn', { role: 'status', hidden: true });

    const full = document.documentElement.requestFullscreen && document.fullscreenEnabled !== false
      ? toggle('Full screen', !!document.fullscreenElement, (v, input, out) => {
        const refused = () => { input.checked = !v; out.textContent = !v ? 'On' : 'Off'; note.hidden = false; note.textContent = 'This page is not allowed to fill the screen. Try opening the game in its own tab.'; };
        try { Promise.resolve(v ? document.documentElement.requestFullscreen() : document.exitFullscreen()).catch(refused); } catch (e) { refused(); }
      }) : null;

    return screen('veil', h('div.pane.sheet', { style: { '--w': 260 } },
      h('h2', 'Settings'),
      h('div.set', slider('music', 'Music'), slider('sound', 'Effects'), flag('shake', 'Screen shake'), flag('flashes', 'Bright flashes'), flag('numbers', 'Damage numbers'), full),
      note,
      GT.save.persistent ? null : h('p.note', 'This browser is not letting the game save, so changes last until you close the page.'),
      h('div.foot', item('Back', act.back, { 'data-first': true }))));
  }

  // ------------------------------------------------------------- lists shared by several screens

  const rows = (list) => h('dl.rows', list.filter(Boolean).map(([k, v, best]) => [h('dt', k), h('dd.num', { class: best ? 'best' : '' }, best ? h('small', 'New best') : null, v)]));
  const TINT = ['#c9bfa4', '#f7da7e', '#b79bf0'];

  function dealt(list) {
    const most = Math.max(1, ...list.map((o) => o.amount)), all = list.reduce((n, o) => n + o.amount, 0);
    return h('div.dealt', rows([['Damage dealt', count(all)]]), h('ul', list.slice().sort((a, b) => b.amount - a.amount).map((o) => h('li', picture('mini.' + o.id, o.form), h('span', o.name), h('b.num', count(o.amount)), h('div.bar', { style: { '--v': o.amount / most, '--c': TINT[o.form || 0] } })))));
  }

  // ------------------------------------------------------------- logbook

  function logbook(act) {
    const r = GT.save.data.records, e = r.endless, any = r.nights > 0, plain = r.nights > e.nights;
    const weapons = Object.keys(r.damage).filter((id) => GT.weapons[id] && r.damage[id] > 0).map((id) => ({ id, form: 0, name: GT.weapons[id].name, amount: r.damage[id] }));
    const spent = r.time >= 3600 ? `${Math.floor(r.time / 3600)} h ${Math.floor((r.time % 3600) / 60)} min` : `${Math.max(1, Math.round(r.time / 60))} min`;
    return screen('veil', h('div.pane.sheet', { style: { '--w': any ? 440 : 260 } },
      h('h2', 'Logbook'),
      any ? h('div.scroll.halves', { tabindex: '-1' },
        rows([
          ['Nights kept', count(r.nights)], ['Mornings seen', count(r.mornings)],
          r.fastestMorning ? ['Earliest morning', clock(r.fastestMorning)] : null,
          ...(plain ? [['Longest night', clock(r.bestTime)], ['Highest level', count(r.bestLevel)], ['Most slain in one night', count(r.bestKills)]] : []),
          ...(e.nights ? [['Longest endless night', clock(e.bestTime)], ['Most masters brought down', count(e.bells)]] : []),
          ['Slain in all', count(r.kills)], ['Time on the shore', spent],
          ...Object.values(GT.places).filter((p) => GT.save.of(p.id).nights).map((p) => [p.name, suns(p.id)]),
        ]),
        dealt(weapons))
        : h('p.fog', 'Nothing written yet. Keep the lamp through a night and it will be entered here.'),
      h('div.foot', item('Back', act.back, { 'data-first': true }), any ? sure('Reset', 'Reset everything?', act.erase) : null)));
  }

  // ------------------------------------------------------------- pause

  function pause(run, act) {
    const kit = [
      ...run.weapons.map((w) => [picture('mini.' + w.id, w.form), GT.weaponName(w), w.practice ? h('b.num', `+${w.practice * 15}%`) : rank(w.level, GT.MAX_WEAPON_LEVEL)]),
      ...run.charms.map((c) => { const d = GT.charms[c.id]; return [picture('mini.' + c.id), d.name, rank(c.level, GT.MAX_CHARM_LEVEL)]; }),
    ];
    return screen('veil', h('div.pane.sheet', { style: { '--w': 380 } },
      h('div', h('h2', 'Paused'), h('p.fog', { style: { 'margin-top': 'calc(3 * var(--u))' } }, `${run.place.name} on ${run.difficulty.name}`)),
      h('div.halves.scroll', { tabindex: '-1' },
        h('div.foot', { style: { 'flex-direction': 'column', gap: 'calc(2 * var(--u))' } }, item('Resume', act.resume, { 'data-first': true }), item('Settings', act.settings), sure('Abandon', 'Abandon the night?', act.abandon)),
        h('div.kit', kit.map(([icon, name, r]) => h('div', icon, h('span', name), r))))));
  }

  // ------------------------------------------------------------- choosing

  function card(o, i, pick) {
    const pearl = o.type === 'evolve' || o.type === 'spare';
    return h('button.card', { class: pearl ? ['', 'light', 'deep'][o.form] : '', style: { '--i': i }, onclick: () => pick(i), 'data-first': i === 0 },
      h('span.key', { 'aria-hidden': 'true' }, String(i + 1)),
      picture('icon.' + o.icon, o.form, 'icon'),
      h(pearl ? 'div.display' : 'div.name', o.name),
      h('div.of', { class: o.type === 'weapon' ? 'new' : '' }, o.note),
      o.rank ? rank(o.rank[0], o.rank[1], true) : null,
      o.text ? h('p', o.text) : null,
      o.rows.length ? h('dl.rows', o.rows.map((r) => [h('dt', r.label), h('dd.num', r.from !== undefined ? [h('s', r.from), ' → '] : null, r.to)])) : null);
  }

  const levelUp = (run, act) => screen('veil.choice',
    h('h2', `Level ${run.level - run.owed + 1}`),
    cards(run.offers.map((o, i) => card(o, i, act.pick))),
    h('button.redraw', { onclick: act.reroll, disabled: run.rerolls <= 0 }, 'Redraw ', h('span', run.rerolls === 1 ? 'one left' : `${run.rerolls} left`)));

  function evolve(run, act) {
    const w = run.offers[0].w;
    const what = w ? `Your ${w.def.name[0].toLowerCase() + w.def.name.slice(1)} can become one of two things.`
      : run.weapons.every((q) => q.form) ? 'Every weapon you hold has changed already. This one is for you.' : 'You carry pearls enough for every weapon. This one is for you.';
    return screen('veil.choice.evolve',
      h('div', h('h2.big', 'The pearl opens'), h('p.fog', { style: { 'margin-top': 'calc(5 * var(--u))' } }, what)),
      cards(run.offers.map((o, i) => card(o, i, act.pick))));
  }

  // ------------------------------------------------------------- the end of a night

  // "The bosun" -> "the bosun", "Grave eel" -> "a grave eel", "Old Belfry" stays as it is.
  const by = (name) => (name.startsWith('The ') ? 'the ' + name.slice(4) : name.startsWith('Old ') ? name : 'a ' + name[0].toLowerCase() + name.slice(1));

  // opened: the places that this night has opened
  function results(run, bests, opened, act) {
    const won = run.state === 'won', s = run.stats, w = run.place.words, tide = ` on the ${ordinal(run.tides)} ${w.tide}`;
    const what = won ? [w.won, run.difficulty.won].filter(Boolean).join(' ')
      : run.fell ? `Taken by ${by((GT.foes[run.fell] || GT.harms[run.fell]).name)}${!run.boss || run.endless ? tide : ''}${run.boss ? ', ' + w.still : ''}.`
        : w.leave;
    return screen('veil', h('div.pane.sheet', { style: { '--w': 440 } },
      h('div', h('h2.big', won ? 'Morning comes' : 'The light goes out'), h('p.fog', { style: { 'margin-top': 'calc(5 * var(--u))' } }, what),
        opened.map((p) => h('p.opened', `${p.name} ${p.name.endsWith('s') ? 'are' : 'is'} open to you now.`))),
      h('div.scroll.halves', { tabindex: '-1' },
        rows([
          ['Difficulty', run.difficulty.name], ['Time', clock(run.time), won ? bests.fastestMorning : bests.bestTime], ['Level', count(run.level), bests.bestLevel], ['Slain', count(s.kills), bests.bestKills],
          run.endless ? [w.tally, count(run.bells), bests.bells] : null, ['Elites slain', count(s.elites)], run.endless ? null : ['Weapons evolved', count(s.evolutions)], ['Damage taken', count(s.taken)],
        ]),
        dealt(run.weapons.map((w) => ({ id: w.id, form: w.form, name: GT.weaponName(w), amount: w.dealt })))),
      h('div.foot', item(won ? 'Another night' : 'Try again', act.again, { 'data-first': true }), item('Main menu', act.menu))));
  }

  GT.screens = { menu, news, places, settings, logbook, pause, levelUp, evolve, results };
})(window.GT = window.GT || {});
