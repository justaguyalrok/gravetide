// What a level or a pearl offers, and what taking it does.
(function (GT) {
  'use strict';

  // Room for four weapons and four charms, and for one more of each once the bell has fallen.
  const slots = (run) => (run.bells ? 5 : 4);

  const fmt = (key, v) => {
    if (key === 'cooldown' || key === 'duration') return `${v.toFixed(1)}s`;
    if (key === 'arc') return `${Math.round((v * 180) / Math.PI)}°`;
    if (key === 'recall') return `${Math.round(v * 100)}%`;
    if (key === 'speed') return v < 20 ? v.toFixed(1) : String(Math.round(v));
    return String(Math.round(v));
  };
  const label = (def, key) => (def.labels && def.labels[key]) || GT.STAT_LABELS[key] || key;
  const applied = (v, c) => (c.mul ? v * c.mul : v + c.add);

  // ------------------------------------------------------------- cards

  const newWeapon = (id) => {
    const d = GT.weapons[id];
    return { type: 'weapon', id, icon: id, form: 0, name: d.name, note: 'New weapon', text: d.blurb, rows: [] };
  };
  const upgrade = (w, up) => ({
    type: 'upgrade', w, up, icon: w.id, form: 0, name: up.name, note: w.def.name, rank: [w.level + 1, GT.MAX_WEAPON_LEVEL], text: '',
    rows: Object.keys(up.change).map((k) => ({ label: label(w.def, k), from: fmt(k, w.s[k]), to: fmt(k, applied(w.s[k], up.change[k])) })),
  });
  const charm = (run, id) => {
    const d = GT.charms[id], held = run.charms.find((c) => c.id === id), level = held ? held.level : 0;
    const rows = [d, d.also].filter(Boolean).map((r) => ({ label: r.label, from: held ? r.show(d.per * level) : undefined, to: r.show(d.per * (level + 1)) }));
    return { type: 'charm', id, icon: id, name: d.name, note: held ? 'Charm' : 'New charm', rank: held ? [level + 1, GT.MAX_CHARM_LEVEL] : null, text: d.blurb, rows };
  };
  const resolve = (run) => ({ type: 'resolve', icon: 'hoard', name: 'Resolve', note: 'The night is long', text: 'All weapons hit harder, for good.', rows: [{ label: 'Damage', from: `+${run.resolve * 4}%`, to: `+${run.resolve * 4 + 4}%` }] });
  const supper = (run) => ({ type: 'broth', icon: 'broth', name: 'Hot broth', note: 'Eat while it is warm', text: '', rows: [{ label: 'Health', from: String(Math.ceil(run.keeper.hp)), to: String(Math.ceil(Math.min(run.keeper.maxHp, run.keeper.hp + 40))) }] });

  const pot = (run) => ({ type: 'pot', icon: 'kettle', name: 'Another pot', note: 'There is always time', text: 'More health, for good.', rows: [{ label: 'Health', from: `+${run.pots * 8}`, to: `+${run.pots * 8 + 8}` }] });

  // Endless nights only: a finished weapon can still be handled better.
  const practice = (w) => ({ type: 'practice', w, icon: w.id, form: w.form, name: 'Practice', note: GT.weaponName(w), text: 'This weapon hits harder, for good.', rows: [{ label: 'Damage', from: `+${w.practice * 15}%`, to: `+${w.practice * 15 + 15}%` }] });

  const key = (o) => o.type + (o.w ? o.w.id + (o.up ? o.up.id : '') : o.id || '');

  // ------------------------------------------------------------- the draw

  GT.levelOffers = function (run, previous) {
    const rng = run.rng, offers = [], used = new Set();
    const before = new Set((previous || []).map(key));

    const pools = {
      upgrade: [], weapon: [], newCharm: [], charm: [],
    };
    for (const w of run.weapons) {
      if (w.form || w.level >= GT.MAX_WEAPON_LEVEL) continue;
      for (const up of w.def.upgrades) if ((w.taken[up.id] || 0) < up.max) pools.upgrade.push(upgrade(w, up));
    }
    if (run.weapons.length < slots(run)) for (const id of Object.keys(GT.weapons)) if (!run.weapons.some((w) => w.id === id)) pools.weapon.push(newWeapon(id));
    for (const id of Object.keys(GT.charms)) {
      const held = run.charms.find((c) => c.id === id);
      if (held && held.level < GT.MAX_CHARM_LEVEL) pools.charm.push(charm(run, id));
      else if (!held && run.charms.length < slots(run)) pools.newCharm.push(charm(run, id));
    }

    // Two cards for the same weapon is a choice; three is a rut.
    const crowded = (o) => o.type === 'upgrade' && offers.filter((p) => p.w === o.w).length >= 2;
    const take = (pool) => {
      const open = pool.filter((o) => !used.has(key(o)) && !crowded(o));
      if (!open.length) return false;
      const fresh = open.filter((o) => !before.has(key(o))), o = rng.pick(fresh.length ? fresh : open);
      used.add(key(o));
      offers.push(o);
      return true;
    };

    // Early on, always at least one new weapon to look at.
    if (run.weapons.length < 3 && pools.weapon.length && (run.weapons.length === 1 || rng.chance(0.75))) take(pools.weapon);

    let guard = 0;
    while (offers.length < 3 && guard++ < 24) {
      const g = rng.weighted([
        { pool: 'upgrade', weight: pools.upgrade.length ? 5 : 0 },
        { pool: 'weapon', weight: pools.weapon.length ? (run.weapons.length < 3 ? 2 : 1.3) : 0 },
        { pool: 'charm', weight: pools.charm.length ? 2.1 : 0 },
        { pool: 'newCharm', weight: pools.newCharm.length ? 1.7 : 0 },
        { pool: 'none', weight: 0.001 },
      ]).pool;
      if (g !== 'none' && !take(pools[g])) pools[g] = []; // nothing left there
    }
    // Nothing left to learn, or nearly
    const extras = [resolve(run), supper(run), pot(run)];
    if (run.endless) extras.push(...run.weapons.filter((w) => w.form).map(practice));
    while (offers.length < 3) if (!run.endless) offers.push(extras.shift()); else take(extras);
    // Shuffle, so the guaranteed card is not always the first.
    for (let i = offers.length - 1; i > 0; i--) { const j = rng.int(0, i), t = offers[i]; offers[i] = offers[j]; offers[j] = t; }
    return offers;
  };

  const ready = (run) => run.weapons.find((w) => w.form === 0 && w.level >= GT.MAX_WEAPON_LEVEL);
  // How many weapons, held or still to come, have yet to change.
  const waiting = (run) => slots(run) - run.weapons.filter((w) => w.form).length;
  // A pearl waits for a finished weapon. Once every weapon has changed it has nothing to wait for, and in an
  // endless night neither has one that is left over.
  GT.pearlOpens = (run) => run.pearls > 0 && (!!ready(run) || !waiting(run) || (run.endless && run.pearls > waiting(run)));

  // The longest-serving finished weapon goes first. Both answers are always offered.
  GT.evolutionOffers = function (run) {
    const w = ready(run);
    if (!w) return [
      { type: 'spare', form: 1, icon: 'pearl', name: 'Feed the lamp', note: 'The Light', text: 'All weapons hit harder, for good.', rows: [{ label: 'Damage', from: `+${run.resolve * 4}%`, to: `+${run.resolve * 4 + 12}%` }] },
      { type: 'spare', form: 2, icon: 'pearl', name: 'Swallow it', note: 'The Deep', text: 'Every wound closes, and you can bear more.', rows: [{ label: 'Health', from: String(run.keeper.maxHp), to: String(run.keeper.maxHp + 24) }] },
    ];
    return [1, 2].map((form) => {
      const e = form === 1 ? w.def.light : w.def.deep;
      return { type: 'evolve', w, form, icon: w.id, name: e.name, note: form === 1 ? 'The Light' : 'The Deep', text: e.blurb, rows: [] };
    });
  };

  GT.takeOffer = function (run, o) {
    if (o.type === 'weapon') run.addWeapon(o.id);
    else if (o.type === 'upgrade') {
      for (const k of Object.keys(o.up.change)) o.w.s[k] = applied(o.w.s[k], o.up.change[k]);
      o.w.taken[o.up.id] = (o.w.taken[o.up.id] || 0) + 1;
      o.w.level++;
    } else if (o.type === 'charm') {
      const held = run.charms.find((c) => c.id === o.id);
      if (held) held.level++; else run.charms.push({ id: o.id, level: 1 });
      run.refresh();
    } else if (o.type === 'practice') o.w.practice++;
    else if (o.type === 'resolve') { run.resolve++; run.refresh(); }
    else if (o.type === 'pot') { run.pots++; run.refresh(); }
    else if (o.type === 'broth') run.mend(40);
    else if (o.type === 'spare') {
      if (o.form === 1) run.resolve += 3; else run.pots += 3;
      run.refresh();
      if (o.form === 2) run.mend(run.keeper.maxHp);
      run.emit('evolved', run.keeper.x, run.keeper.y, o.form);
    }
    else if (o.type === 'evolve') {
      const e = o.form === 1 ? o.w.def.light : o.w.def.deep;
      GT.stowWeapon(run, o.w);
      Object.assign(o.w.s, e.set);
      for (const k of Object.keys(e.mul)) o.w.s[k] *= e.mul[k];
      o.w.form = o.form;
      run.stats.evolutions++;
      run.emit('evolved', run.keeper.x, run.keeper.y, o.form, o.w);
    }
  };

  GT.slots = slots;
  GT.weaponName = (w) => (w.form === 1 ? w.def.light.name : w.form === 2 ? w.def.deep.name : w.def.name);
})(window.GT = window.GT || {});
