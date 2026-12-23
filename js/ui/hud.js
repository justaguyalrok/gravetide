// What is shown while the night goes on: experience, the tide, what you carry,
// the boss, and a word now and then.
(function (GT) {
  'use strict';

  const { clamp, time: clock, count } = GT.util;
  const { h, picture } = GT.dom;

  const ORDINAL = ['first', 'second', 'third', 'fourth', 'fifth'];
  const CHART = { w: 132, h: 18 };

  // A line for everyone who arrives with a name.
  const ARRIVALS = {
    bosun: ['The bosun', 'Still short of a crew.'],
    oldbrute: ['Old barnacle', 'When it lifts itself, get clear.'],
    choirmaster: ['The choirmaster', 'The choir is one voice short.'],
    matriarch: ['The matriarch', 'Those eels were her children.'],
    thief: ['A pearl thief', 'Catch it before it slips away.'],
    jelly: ['Corpse lanterns', 'They have you ringed. Break out.'],
    belfry: ['Old Belfry', 'It has come to ring you in.'],
  };

  const HINTS = {
    walk: { keys: ['Walk with ', ['WASD'], ', the ', ['arrow keys'], ', or by holding the mouse'], touch: ['Drag anywhere to walk'] },
    glass: { keys: ['Your weapons fight on their own. Gather the sea-glass the drowned leave behind.'] },
    flare: { keys: [['Space'], ' throws a flare and carries you through the crowd'], touch: ['The flare button carries you through the crowd'] },
    baskets: { keys: ['The tide has gone out and left baskets on the sand. Walk your weapons over them.'] },
    pearl: { keys: ['A black pearl. Bring any weapon to level 6 and it will change.'] },
  };

  function drawing(rows, colours) {
    const c = h('canvas', { 'aria-hidden': 'true' }), w = rows[0].length, g = c.getContext('2d');
    c.width = w; c.height = rows.length;
    c.style.width = `calc(${w} * var(--u))`; c.style.height = `calc(${rows.length} * var(--u))`;
    rows.forEach((r, y) => { for (let x = 0; x < w; x++) if (colours[r[x]]) { g.fillStyle = colours[r[x]]; g.fillRect(x, y, 1, 1); } });
    return c;
  }
  const SKULL = ['.#####.', '#######', '#o.#o.#', '#..#..#', '###.###', '.#####.', '.#.#.#.'];
  const BELL = ['...#...', '..###..', '..#o#..', '.##o##.', '.##o##.', '#######', '...#...'];

  class Hud {
    constructor(root, actions) {
      const el = (this.el = {});
      el.xp = h('i');
      el.xpBar = h('div.xp', el.xp);
      el.level = h('div.level');
      el.weapons = h('div.held'); el.charms = h('div.held'); el.pearls = h('div.pearls');
      el.chart = h('canvas', { width: CHART.w, height: CHART.h, role: 'img', 'aria-label': 'Tide', style: { width: `calc(${CHART.w} * var(--u))`, height: `calc(${CHART.h} * var(--u))` } });
      el.clock = h('div.clock.outlined.num');
      el.kills = h('b.num');
      el.title = h('div.display.big.outlined'); el.sub = h('div.outlined');
      el.say = h('div.say', { role: 'status' }, el.title, el.sub);
      el.hint = h('div.hint', { role: 'status' });
      el.lag = h('i.lag'); el.now = h('i.now');
      el.boss = h('div.boss', h('div.display.outlined', 'Old Belfry'), h('div.track', el.lag, el.now, h('b', { style: { left: '65%' } }), h('b', { style: { left: '30%' } })));
      el.touch = h('button.touch', { 'aria-label': 'Flare', tabindex: '-1', onpointerdown: (e) => { e.preventDefault(); e.stopPropagation(); actions.flare(); } });
      this.root = h('div', { id: 'hud' },
        el.xpBar,
        h('div.left', h('div.outlined', el.level), el.weapons, el.charms, el.pearls),
        h('div.middle', el.chart, el.clock),
        h('div.right', h('span.outlined', drawing(SKULL, { '#': '#ece3cc', o: '#081118', '.': null }), el.kills), h('button.hold', { 'aria-label': 'Pause', tabindex: '-1', onclick: () => actions.pause() })),
        el.say, el.hint, el.boss, el.touch);
      root.append(this.root);
      this.bell = drawing(BELL, { '#': '#d8a53c', o: '#ffe58a' });
      this.was = {};
      this.covered = false;
      this.visible(false);
    }

    begin(run) {
      this.was = {};
      this.lines = [];
      this.line = 0;
      this.tip = null;
      this.tipLeft = 0;
      this.walked = 0;
      this.shown = 0;
      this.met = 0;
      this.el.say.classList.remove('on');
      this.el.hint.classList.remove('on');
      this.root.classList.remove('fight');
      this.el.boss.classList.remove('on');
      if (!this.el.touch.firstChild) this.el.touch.append(picture('icon.lamp', 0));
      this.say('The first tide', 'Keep your lamp lit until morning.');
      this.update(run, 0);
    }
    // While it is hidden, or a screen stands in front, neither a pointer nor a screen reader should find its buttons.
    visible(on) { this.on = on; this.root.classList.toggle('on', on); this.root.inert = !on || this.covered; }
    cover(covered) { this.covered = covered; this.root.inert = !this.on || covered; }
    fingers(on) { this.root.classList.toggle('fingers', on); }

    // Only touches the page when the value has changed.
    set(key, value, apply) {
      if (this.was[key] === value) return;
      this.was[key] = value;
      apply(value);
    }

    say(title, sub, urgent) {
      if (urgent) { this.lines.length = 0; this.line = Math.min(this.line, 0.35); }
      this.lines.push([title, sub]);
    }

    // A hint is shown once per player, ever.
    hint(id, touch) {
      const seen = GT.save.data.seen;
      if (seen[id] || this.tip) return;
      seen[id] = true;
      GT.save.write();
      const def = HINTS[id], parts = (touch && def.touch) || def.keys;
      this.el.hint.replaceChildren(...parts.map((p) => (Array.isArray(p) ? h('kbd', p[0]) : p)));
      this.tip = id;
      this.tipLeft = 9;
      this.el.hint.classList.add('on');
    }
    // Clears the middle of the screen.
    hush() { this.lines.length = 0; this.line = Math.min(this.line, 0.35); this.tipLeft = Math.min(this.tipLeft, 0.3); }
    learned(id) { if (this.tip === id) this.tipLeft = Math.min(this.tipLeft, 0.6); }

    hear(run, touch) {
      for (const e of run.events) {
        if (e.type === 'ebb' && e.a < 5) { this.say('The tide goes out', e.a < 4 ? `The ${ORDINAL[e.a]} will come higher.` : 'The last is the highest.'); this.hint('baskets', touch); }
        else if (e.type === 'arrive') { const l = ARRIVALS[e.a.id]; if (l) this.say(l[0], l[1], true); }
        else if (e.type === 'ring') this.say(...ARRIVALS.jelly, true);
        else if (e.type === 'pearl' && run.state === 'play') this.hint('pearl', touch);
        else if (e.type === 'levelup') this.learned('glass');
        else if (e.type === 'flarestep') { GT.save.data.seen.flare = true; this.learned('flare'); }
        else if (e.type === 'break') this.learned('baskets');
        else if (e.type === 'dawn') this.say('Morning', 'The bell is silent.', true);
        else if (e.type === 'death') this.hush();
        else if (e.type === 'phase' && e.a === 2) this.say('It is cracking', 'Do not let up.', true);
      }
    }

    update(run, dt, touch) {
      const el = this.el, k = run.keeper;
      this.set('xp', Math.round((run.xp / run.need) * 300) / 300, (v) => { el.xp.style.transform = `scaleX(${clamp(v, 0, 1)})`; });
      this.set('level', run.level, (v) => { el.level.textContent = `Level ${v}`; });
      this.set('clock', Math.floor(run.time), (v) => { el.clock.textContent = clock(v); });
      this.set('kills', run.stats.kills, (v) => { el.kills.textContent = count(v); });
      this.set('pearls', run.pearls, (v) => { el.pearls.replaceChildren(...(v ? [picture('pearl', 0), String(v)] : [])); });
      this.set('kit', run.weapons.map((w) => w.id + w.level + w.form).join() + '|' + run.charms.map((c) => c.id + c.level).join(), () => {
        const pips = (n, max) => h('div.pips', Array.from({ length: max }, (_, i) => h(i < n ? 'i.on' : 'i')));
        el.weapons.replaceChildren(...run.weapons.map((w) => h('div.slot', { class: ['', 'light', 'deep'][w.form] }, picture('mini.' + w.id, w.form), pips(w.level, GT.MAX_WEAPON_LEVEL))));
        el.charms.replaceChildren(...run.charms.map((c) => h('div.slot', picture('mini.' + c.id), pips(c.level, GT.MAX_CHARM_LEVEL))));
      });
      this.set('chart', Math.floor(Math.min(run.time, 640) * 2), () => this.chart(run.time));

      const b = run.boss;
      this.set('fight', !!b, (v) => { this.root.classList.toggle('fight', v); this.met = 0; });
      // Its health is drawn once its name has had a moment to itself, and fills as it appears.
      this.set('bar', !!b && this.met > 2.8, (v) => el.boss.classList.toggle('on', v));
      if (b) {
        this.met += dt;
        const v = clamp(b.hp / b.maxHp, 0, 1) * clamp((this.met - 2.9) / 0.8, 0, 1);
        this.shown = v > this.shown ? v : Math.max(v, this.shown - dt * (0.05 + (this.shown - v) * 1.4));
        el.now.style.transform = `scaleX(${v})`;
        el.lag.style.transform = `scaleX(${this.shown})`;
      }
      this.set('flareWait', k.flareT > 0, (v) => el.touch.classList.toggle('wait', v));

      // One announcement at a time
      if (this.line > 0) { this.line -= dt; if (this.line <= 0.35) el.say.classList.remove('on'); }
      else if (this.lines.length) { const [t, s] = this.lines.shift(); el.title.textContent = t; el.sub.textContent = s; el.say.classList.add('on'); this.line = 3.4; }

      if (this.tip) {
        this.tipLeft -= dt;
        if (this.tipLeft <= 0.3) el.hint.classList.remove('on');
        if (this.tipLeft <= 0) this.tip = null;
      } else if (run.state === 'play') {
        if (run.time > 0.8 && !this.walked) this.hint('walk', touch);
        else if (run.time > 5) this.hint('glass', touch);
        if (run.time > 24 || (run.time > 12 && k.hp < k.maxHp * 0.8)) this.hint('flare', touch);
      }
      if (k.moving) { this.walked += dt; if (this.walked > 1) this.learned('walk'); }
    }

    // The night at a glance: five tides, how high each will climb, and the bell at the end.
    chart(now) {
      const g = this.el.chart.getContext('2d'), { w, h: H } = CHART, last = w - 10;
      g.clearRect(0, 0, w, H);
      const y = (t) => H - 2 - Math.round((GT.night.tideAt(t).level - 0.05) * 17), at = Math.min(last, Math.round((now / GT.night.BOSS_AT) * last));
      for (let x = 0; x <= last; x++) {
        const t = Math.min(GT.night.BOSS_AT - 0.01, (x / last) * GT.night.BOSS_AT), top = y(t), past = x <= at;
        g.fillStyle = '#081118'; g.fillRect(x, top - 1, 1, H - top + 1);
        g.fillStyle = past ? '#2f6e6c' : '#17323a'; g.fillRect(x, top, 1, H - 1 - top);
        g.fillStyle = past ? '#9be8d2' : '#4f7f80'; g.fillRect(x, top, 1, 1);
      }
      g.drawImage(this.bell, w - 8, 1);
      if (now < GT.night.BOSS_AT) {
        const top = y(now);
        g.fillStyle = '#081118'; g.fillRect(at - 2, top - 3, 5, 5);
        g.fillStyle = '#ffe58a'; g.fillRect(at - 1, top - 2, 3, 3);
        g.fillStyle = '#ffffff'; g.fillRect(at, top - 1, 1, 1);
      }
    }
  }

  GT.Hud = Hud;
  GT.ORDINAL = ORDINAL;
})(window.GT = window.GT || {});
