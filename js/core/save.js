// Settings and lifetime records, kept in localStorage.
// Storage can be missing or blocked (private windows, embedded pages); the game
// then simply plays on without remembering.
(function (GT) {
  'use strict';

  const KEY = 'gravetide.save';
  const VERSION = 1;

  const bests = () => ({
    nights: 0, mornings: 0, bestTime: 0, bestLevel: 0, bestKills: 0, fastestMorning: 0,
    endless: { nights: 0, bestTime: 0, bestLevel: 0, bestKills: 0, bells: 0 },
  });
  const fresh = () => ({
    version: VERSION,
    settings: { music: 0.6, sound: 0.8, shake: true, flashes: true, numbers: true },
    records: Object.assign(bests(), { kills: 0, elites: 0, evolutions: 0, time: 0, damage: {}, places: {} }), // of all places together, and of each
    last: 'parish', // the place where the lamp was kept last, and
    difficulty: 'medium', // how hard a night it was
    seen: {}, // one-time hints already shown
    news: 0, // how many updates of the game there had been when the log of them was last shown
  });

  // Fills gaps in an older or damaged save without discarding what is there.
  function merge(base, saved) {
    if (!saved || typeof saved !== 'object') return base;
    for (const k of Object.keys(base)) {
      const b = base[k], s = saved[k];
      if (s === undefined || s === null) continue;
      if (b && typeof b === 'object') base[k] = Object.keys(b).length ? merge(b, s) : (typeof s === 'object' ? s : b);
      else if (typeof s === typeof b && (typeof s !== 'number' || Number.isFinite(s))) base[k] = s;
    }
    return base;
  }

  // The book of one place: its bests over all difficulties, and `on` each of them.
  function book(saved) {
    const b = merge(bests(), saved), on = saved && saved.on;
    b.on = {};
    if (on && typeof on === 'object') { for (const id of Object.keys(on)) if (on[id] && typeof on[id] === 'object') b.on[id] = merge(bests(), on[id]); }
    else if (b.nights) b.on.medium = merge(bests(), saved); // there was no choice
    return b;
  }

  // Reads what was saved, whichever edition of the game wrote it.
  function read(saved) {
    const data = merge(fresh(), saved), r = data.records, written = saved && saved.records && saved.records.places, places = {};
    if (written && typeof written === 'object') for (const id of Object.keys(written)) places[id] = book(written[id]);
    else if (r.nights) places.parish = book(r); // it was the only place there was
    r.places = places;
    data.version = VERSION;
    return data;
  }

  const store = {
    data: fresh(),
    persistent: true,
    known: false, // whether somebody has played here before
    load() {
      let text = null;
      try {
        text = localStorage.getItem(KEY);
      } catch (e) {
        store.persistent = false;
      }
      store.known = !!text;
      return store.restore(text);
    },
    restore(text) {
      try { store.data = read(JSON.parse(text)); } catch (e) { store.data = fresh(); } // unreadable, so start again
      return store.data;
    },
    write() {
      try {
        localStorage.setItem(KEY, JSON.stringify(store.data));
      } catch (e) {
        store.persistent = false;
      }
    },
    // What is known of a place, on one difficulty or on all of them together, whether or not anybody has been there.
    of(id, difficulty) {
      const b = store.data.records.places[id];
      return (difficulty ? b && b.on[difficulty] : b) || bests();
    },
    // Folds a finished run into the lifetime records. Returns which bests it beat.
    // An endless night counts towards the totals, but its bests are measured only against others of its kind, in the same place
    // and on the same difficulty.
    record(run) {
      const r = store.data.records, s = run.stats, id = run.place ? run.place.id : 'parish', level = run.difficulty ? run.difficulty.id : 'medium';
      const enter = (b) => {
        const own = run.endless ? b.endless : b, beaten = {};
        const best = (key, v) => { if (v > own[key]) { beaten[key] = own[key] > 0; own[key] = v; } };
        b.nights++;
        if (run.endless) own.nights++;
        if (run.state === 'won') {
          b.mornings++;
          if (!b.fastestMorning || run.time < b.fastestMorning) { b.fastestMorning = run.time; beaten.fastestMorning = true; }
        }
        best('bestTime', run.time);
        best('bestLevel', run.level);
        best('bestKills', s.kills);
        if (run.endless) best('bells', run.bells);
        return beaten;
      };
      const place = r.places[id] || (r.places[id] = book());
      enter(r);
      enter(place);
      const beaten = enter(place.on[level] || (place.on[level] = bests()));
      r.kills += s.kills;
      r.elites += s.elites;
      r.evolutions += s.evolutions;
      r.time += run.time;
      for (const w of run.weapons) r.damage[w.id] = (r.damage[w.id] || 0) + Math.round(w.dealt);
      store.write();
      return beaten;
    },
    // Whether somebody who has played before has yet to be told of the newest of so many updates. To ask is to tell them, and
    // whoever is new has missed nothing.
    missed(count) {
      const { data } = store, missed = store.known && data.news < count;
      data.news = Math.max(data.news, count);
      if (missed) store.write();
      return missed;
    },
    reset() {
      const { settings, news } = store.data;
      store.data = Object.assign(fresh(), { settings, news });
      store.write();
    },
  };

  GT.save = store;
})(window.GT = window.GT || {});
