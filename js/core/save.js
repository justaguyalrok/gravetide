// Settings and lifetime records, kept in localStorage.
// Storage can be missing or blocked (private windows, embedded pages); the game
// then simply plays on without remembering.
(function (GT) {
  'use strict';

  const KEY = 'gravetide.save';
  const VERSION = 1;

  const fresh = () => ({
    version: VERSION,
    settings: { music: 0.6, sound: 0.8, shake: true, flashes: true, numbers: true },
    records: {
      nights: 0, mornings: 0, bestTime: 0, bestLevel: 0, bestKills: 0, kills: 0, elites: 0, evolutions: 0, time: 0, fastestMorning: 0, damage: {},
      endless: { nights: 0, bestTime: 0, bestLevel: 0, bestKills: 0, bells: 0 },
    },
    seen: {}, // one-time hints already shown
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

  const store = {
    data: fresh(),
    persistent: true,
    load() {
      let text = null;
      try {
        text = localStorage.getItem(KEY);
      } catch (e) {
        store.persistent = false;
      }
      try {
        store.data = merge(fresh(), JSON.parse(text));
        store.data.version = VERSION;
      } catch (e) {
        store.data = fresh(); // unreadable, so start again
      }
      return store.data;
    },
    write() {
      try {
        localStorage.setItem(KEY, JSON.stringify(store.data));
      } catch (e) {
        store.persistent = false;
      }
    },
    // Folds a finished run into the lifetime records. Returns which bests it beat.
    // An endless night counts towards the totals, but its bests are measured only against others of its kind.
    record(run) {
      const r = store.data.records, s = run.stats, bests = {}, own = run.endless ? r.endless : r;
      r.nights++;
      if (run.endless) own.nights++;
      if (run.state === 'won') {
        r.mornings++;
        if (!r.fastestMorning || run.time < r.fastestMorning) { r.fastestMorning = run.time; bests.fastestMorning = true; }
      }
      const best = (key, v) => { if (v > own[key]) { bests[key] = own[key] > 0; own[key] = v; } };
      best('bestTime', run.time);
      best('bestLevel', run.level);
      best('bestKills', s.kills);
      if (run.endless) best('bells', run.bells);
      r.kills += s.kills;
      r.elites += s.elites;
      r.evolutions += s.evolutions;
      r.time += run.time;
      for (const w of run.weapons) r.damage[w.id] = (r.damage[w.id] || 0) + Math.round(w.dealt);
      store.write();
      return bests;
    },
    reset() {
      const settings = store.data.settings;
      store.data = fresh();
      store.data.settings = settings;
      store.write();
    },
  };

  GT.save = store;
})(window.GT = window.GT || {});
