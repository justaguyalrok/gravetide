// A stand-in player: keeps its distance, picks up glass, dodges what it can see coming.
export function makeBot(GT, run, skill = 1) {
  const { TAU } = GT.util;
  const N = 24, icy = !!run.land.strain, lamps = run.land.lit ? GT.street : null, { land } = run;
  let hold = 0, dir = { x: 0, y: 0 };
  // How far a point is from a line that starts at x0, y0 and runs `len` along c, s; far away if it is behind or beyond.
  const beside = (x, y, x0, y0, c, s, len) => { const t = (x - x0) * c + (y - y0) * s; return t > -6 && t < len ? Math.abs((x - x0) * -s + (y - y0) * c) : 99; };
  return function think(dt) {
    const k = run.keeper;
    if ((hold -= dt) > 0) return { x: dir.x, y: dir.y, flare: false };
    hold = 0.09 + (1 - skill) * 0.16;
    const near = run.foes.filter((e) => !e.hidden && !e.def.prop && Math.hypot(e.x - k.x, e.y - k.y) < 170);
    const glass = run.drops.filter((g) => !g.pulled && Math.hypot(g.x - k.x, g.y - k.y) < 230);
    const creels = run.foes.filter((e) => e.def.prop && Math.hypot(e.x - k.x, e.y - k.y) < 200);
    // Dead lamps within reach, and what each is worth: more when two of its neighbours burn already
    const wicks = [], dusk = run.hostile.some((h) => h.kind === 'dusk');
    if (lamps) for (let i = 0; i < lamps.LAMPS; i++) {
      if (land.lit[i] > 0 || land.hot[i] > 0) continue;
      const x = lamps.unwrap(lamps.x[i], k.x), y = lamps.unwrap(lamps.y[i], k.y);
      if (Math.hypot(x - k.x, y - k.y) < 210) wicks.push({ x, y, worth: 1 + land.warm[i] * 2 + Math.max(0, ...lamps.threes.filter((t) => t.includes(i)).map((t) => t.filter((j) => land.lit[j] > 0).length)) * 0.8 });
    }
    let best = -Infinity, bx = 0, by = 0;
    for (let i = 0; i <= N; i++) {
      const a = (i / N) * TAU, sx = i === N ? 0 : Math.cos(a), sy = i === N ? 0 : Math.sin(a);
      let score = 0;
      for (const step of [16, 38, 66, 104]) {
        const x = k.x + sx * step, y = k.y + sy * step, w = step === 16 ? 1.3 : step === 38 ? 1 : step === 66 ? 0.7 : 0.45;
        for (const e of near) {
          const d = Math.hypot(e.x - x, e.y - y) - e.r - 8;
          const fear = (e.def.damage || 0) * (e.def.boss ? 2 : 1);
          if (d < 4) score -= fear * 2.2 * w; else if (d < 40) score -= (fear * 9 * w) / (d + 8);
          if (e.def.brain === 'stomp' && e.state === 'coil' && d + e.r < 116) score -= (116 - d - e.r) * 0.9 * w;
          if (e.def.brain === 'charge' && (e.state === 'coil' || e.state === 'lunge')) { if (beside(x, y, e.x, e.y, e.ax, e.ay, 320) < e.r + 16) score -= 26 * w; }
          else if (e.def.brain === 'ride' && (e.state === 'coil' || e.state === 'lunge')) { if (beside(x, y, e.x, e.y, e.ax, e.ay, 350) < e.r + 14) score -= 20 * w; }
          else if (e.def.brain === 'omnibus' && e.state === 'lunge') { if (beside(x, y, e.x, e.y, e.ax, e.ay, 700) < e.r + 18) score -= 40 * w; }
          else if (e.def.brain === 'aim' && e.state === 'cast') { if (beside(x, y, e.x, e.y, e.ax, e.ay, 230) < 14) score -= 12 * w; }
          else if ((e.state === 'coil' || e.state === 'lunge') && !['stomp', 'sweep', 'vault', 'gallop', 'omnibus'].includes(e.def.brain)) { const t = (x - e.x) * e.ax + (y - e.y) * e.ay, off = Math.abs((x - e.x) * -e.ay + (y - e.y) * e.ax); if (t > 0 && t < 170 && off < 20) score -= 14 * w; }
        }
        for (const h of run.hostile) {
          if (h.kind === 'spear' || h.kind === 'line') { const a = h.a, len = h.kind === 'line' ? h.len : h.life * 310; if (beside(x, y, h.x, h.y, Math.cos(a), Math.sin(a), len) < 13) score -= 13 * w; }
          else if (h.kind === 'lane') { if (beside(x, y, h.x, h.y, Math.cos(h.a), Math.sin(h.a), h.len) < h.r + 16) score -= 40 * w; }
          else if (h.kind === 'oil' || h.kind === 'hoof') { if (Math.hypot(h.x - x, h.y - y) < h.r + 8) score -= 14 * w; }
          else if ((h.kind === 'arc' || h.kind === 'snap') && !h.up) { const d = Math.hypot(x - h.x, y - h.y); if (d < h.r + 9 && Math.abs(GT.util.turn(Math.atan2(y - h.y, x - h.x), h.a)) < h.half + 0.15) score -= 26 * w; }
          else if (h.kind === 'route') { if (beside(x, y, h.x, h.y, Math.cos(h.a), Math.sin(h.a), h.len) < h.r + 18) score -= 40 * w; }
          else if (h.kind === 'main') { if (beside(x, y, h.x, h.y, Math.cos(h.a), Math.sin(h.a), h.len) < h.r + 12) score -= 26 * w; }
          else if (h.kind === 'dusk') { // it has yet to come by there, and only a lamp or a gap will keep it off
            const d = Math.hypot(x - h.x, y - h.y);
            if (d < h.r + 10 && land.lamp(x, y) < 0) { const g = Math.atan2(y - h.y, x - h.x); let off = 9; for (const q of h.gaps) off = Math.min(off, Math.abs(GT.util.turn(g, q))); score -= Math.min(1, Math.max(0, off - h.gapW * 0.6) * 1.6) * (h.r - d < 70 ? 46 : 26) * w; }
          }
          else if (h.kind === 'card') { for (const t of [0.15, 0.35, 0.6]) { const c = GT.card.at(h, h.t - h.wait + t); if (c && Math.hypot(c.x - x, c.y - y) < 20) score -= h.damage * 0.9 * w; } }
          else if ((h.kind === 'icicle' || h.kind === 'stilt' || h.kind === 'gas' || h.kind === 'mantle') && !h.up) { if (Math.hypot(h.x - x, h.y - y) < h.r + 10) score -= 24 * w; }
          else if (h.kind === 'song') { if (land.thin(x, y) > 0 && Math.hypot(h.x - k.x, h.y - k.y) > h.r) score -= 9 * w; }
          else if (h.kind === 'hymn' || h.kind === 'shard') { for (const t of [0.15, 0.35, 0.6]) { const d = Math.hypot(h.x + h.vx * t - x, h.y + h.vy * t - y); if (d < 20) score -= h.damage * 0.9 * w; } }
          else if (h.kind === 'spike' && !h.up) { if (Math.hypot(h.x - x, h.y - y) < h.r + 12) score -= 26 * w; }
          else if (h.kind === 'mark') { if (Math.hypot(h.x - x, h.y - y) < h.r + 10) score -= 60 * w; }
          else if (h.kind === 'ring' && h.gaps && h.r < Math.hypot(k.x - h.x, k.y - h.y)) { const g = Math.atan2(y - h.y, x - h.x); let off = 9; for (const q of h.gaps) off = Math.min(off, Math.abs(GT.util.turn(g, q))); score -= Math.max(0, off - h.gapW * 0.6) * 30 * w; }
        }
        if (icy) {
          if (land.depth(x, y) > 0) score -= 30 * w;
          else if (land.thin(x, y) > 0) score -= (i === N ? 14 : 0.6) * w + land.strain[GT.ice.at(x, y)] * 14 * w;
        }
        for (const q of wicks) { const d = Math.hypot(q.x - x, q.y - y); score += ((d < lamps.NEAR - 3 ? 46 : 0) + 1500 / (d + 26)) * (dusk ? 0.5 : 0.12) * q.worth * w * (d < lamps.NEAR - 3 && i === N ? 1.25 : 1); }
        if (lamps && land.lamp(x, y) >= 0) score += 5 * w; // where the dead are slow
        for (const g of glass) { const d = Math.hypot(g.x - x, g.y - y); score += ((g.xp ? 1 + g.xp * 0.2 : g.kind === 'broth' ? (k.hp < k.maxHp - 25 ? 16 : 0) : 8) * 46) / (d + 22) * w; }
        for (const c of creels) { const d = Math.hypot(c.x - x, c.y - y); score += 60 / (d + 40) * w * (k.hp < k.maxHp * 0.6 ? 1.6 : 0.8); }
        if (run.boss && !run.boss.hidden) { const d = Math.hypot(run.boss.x - x, run.boss.y - y); score -= Math.abs(d - 95) * 0.05 * w; }
      }
      if (icy && i < N) for (const q of [4, 8, 12, 20]) if (land.depth(k.x + sx * q, k.y + sy * q) > 0) score -= 26; // looks where it is going
      if (i < N) score += (sx * dir.x + sy * dir.y) * 1.5;
      if (score > best) { best = score; bx = sx; by = sy; }
    }
    dir = { x: bx, y: by };
    // Flare when hemmed in, or when a ring is about to land.
    let press = 0;
    for (const e of near) if (Math.hypot(e.x - k.x, e.y - k.y) < e.r + 22) press += e.def.damage;
    let ring = false;
    for (const h of run.hostile) if (h.kind === 'ring') { const d = Math.hypot(k.x - h.x, k.y - h.y); if (h.r < d && d - h.r < 16) ring = true; }
    return { x: bx, y: by, flare: k.flareT <= 0 && (press > 17 || (ring && skill > 0.5)) };
  };
}

// Prefers finishing a weapon, then a fourth weapon, then charms.
export function pickCard(run) {
  if (run.state === 'evolve') return run.rng.int(0, 1);
  let best = 0, bs = -1;
  run.offers.forEach((o, i) => {
    let s = run.rng() * 1.5;
    if (o.type === 'upgrade') s += 3 + o.w.level * 0.6;
    if (o.type === 'weapon') s += run.weapons.length < 3 ? 4.4 : 2.6;
    if (o.type === 'charm') s += 2.4 + (o.id === 'powder' || o.id === 'glass' ? 1.4 : 0) + (o.rank ? 0.6 : 0);
    if (s > bs) { bs = s; best = i; }
  });
  return best;
}

export function play(GT, seed, options = {}) {
  const run = new GT.Run(Object.assign({ seed }, options));
  const think = options.idle ? () => ({ x: 0, y: 0, flare: false }) : makeBot(GT, run, options.skill === undefined ? 1 : options.skill);
  const log = [], dt = 1 / 60, limit = options.until || 900;
  let nextLog = 0, bossAt = 0, bossEnd = 0, peak = 0, firstLevel = 0, choices = 0;
  while (run.time < limit && run.state !== 'dead' && run.state !== 'won') {
    if (run.state === 'level' || run.state === 'evolve') {
      if (!firstLevel) firstLevel = run.time;
      run.choose(pickCard(run));
      if (++choices > limit) throw new Error('stuck on a choice');
      continue;
    }
    run.step(dt, think(dt));
    run.events.length = 0;
    peak = Math.max(peak, run.foes.length);
    if (run.boss && !bossAt) bossAt = run.time;
    if (run.state === 'dawn' && !bossEnd) bossEnd = run.time;
    if (options.each) options.each(run);
    if (run.time >= nextLog) { nextLog += 60; log.push({ t: Math.round(run.time), lv: run.level, hp: Math.round(run.keeper.hp), foes: run.foes.length, kills: run.stats.kills, pearls: run.pearls, evo: run.stats.evolutions, taken: run.stats.taken }); }
  }
  return { run, log, peak, firstLevel, bossTime: bossEnd && bossAt ? bossEnd - bossAt : 0, bossLeft: run.boss ? run.boss.hp / run.boss.maxHp : null };
}
