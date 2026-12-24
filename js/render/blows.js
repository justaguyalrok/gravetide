// What it looks like to be struck, burnt, chilled or killed. Every weapon has an
// element in each of its forms, and the sparks, the flash and the manner of dying follow from it.
(function (GT) {
  'use strict';

  const { TAU } = GT.util;
  const { G, Z, wild } = GT;

  const ELEMENT = {
    lamp: ['gold', 'blaze', 'brine'], harpoon: ['bone', 'blaze', 'deep'], anchor: ['bone', 'flame', 'deep'], storm: ['storm', 'gold', 'deep'],
    keg: ['blaze', 'flame', 'cold'], jelly: ['brine', 'gold', 'deep'], undertow: ['deep', 'gold', 'ink'], gull: ['bone', 'gold', 'deep'],
  };
  const SPARKS = { gold: 'spark', blaze: 'fire', flame: 'fire', brine: 'brine', bone: 'steel', storm: 'storm', deep: 'violet', cold: 'violet', ink: 'violet' };
  const TINT = { gold: 'gold', blaze: 'ember', flame: 'ember', brine: 'frost', bone: 'white', storm: 'storm', deep: 'violet', cold: 'violet', ink: 'violet' };
  const element = (w) => (w ? ELEMENT[w.id][w.form] : 'gold');
  const CUT = { blaze: 'gold', flame: 'gold', ink: 'deep' }; // a cut is gone at once, and fire is not

  // How each weapon kills: see remains.js.
  const MANNER = {
    lamp: ['motes', 'ash', 'brine'], harpoon: ['halves', 'ash', 'ink'], anchor: ['rubble', 'ash', 'ink'], storm: ['dust', 'dust', 'dust'],
    keg: ['rubble', 'ash', 'ink'], jelly: ['brine', 'motes', 'ink'], undertow: ['ink', 'motes', 'ink'], gull: ['halves', 'motes', 'rubble'],
  };
  // What falls off them.
  const LEAVES = {
    drowned0: ['weed', 'bone', 'arm'], drowned1: ['cap', 'bone', 'arm'], drowned2: ['skull', 'weed', 'bone'], skitter: ['claw', 'carapace'], thief: ['coin', 'coin', 'coin', 'coin', 'coin', 'coin', 'claw'],
    brute: ['barnacles', 'hide', 'bone', 'barnacles', 'hide'], chorister: ['hood', 'candle', 'robe'], eel: ['tail', 'fin'], jelly: ['bell'],
    bosun: ['tricorn', 'cutlass', 'skull', 'bone', 'bone', 'arm', 'weed'], oldbrute: ['spar', 'barnacles', 'barnacles', 'hide', 'hide', 'plank', 'plank', 'bone', 'bone'],
    choirmaster: ['mitre', 'candle', 'candle', 'candle', 'robe', 'robe', 'skull', 'bone'], matriarch: ['fin', 'fin', 'fin', 'tail', 'tail', 'bone', 'bone'],
  };
  const STAIN = { ash: 'scorch', motes: null, dust: 'ash', halves: 'slime', rubble: 'slime', ice: 'salt', brine: 'wet', ink: 'ink' };

  // Which picture shows it as it is now: a name, and a frame. `poses` has what each does beside walking about, by its way of going about things.
  const pose = { name: '', frame: 0, as(name, frame) { this.name = name; this.frame = frame; } };
  const sing = (e, s) => { if (e.state === 'cast') pose.as(s + '.sing', Math.min(4, e.t * 6.5)); };
  const poses = {
    lunge(e, s) { if (e.state === 'coil') pose.as(s + '.coil', Math.min(3, e.t * 6)); else if (e.state === 'lunge') pose.as(s + '.lunge', e.t * 14); },
    sing, conduct: sing,
    scuttle(e) { if (e.state === 'wait') pose.frame = 0; },
  };
  function look(e) {
    const d = e.def, act = poses[d.brain];
    pose.as(d.variants ? d.sprite + e.variant : d.sprite, e.anim * d.fps);
    if (act) act(e, d.sprite, pose);
    return pose;
  }

  const see = {
    hit(v, ev) {
      const e = ev.c, fx = v.fx, d = e.def;
      if (v.numbers && ev.a < 9000) fx.number(ev.x, ev.y, ev.a, ev.b ? 'crit' : 'plain', e);
      if (!(e.hitX || e.hitY) || --v.sparks < 0) return; // burning and drowning are not blows
      const el = element(e.hitBy), cut = G[CUT[el] || el], a = Math.atan2(e.hitY, e.hitX), up = e.y - ev.y, near = Math.min(d.r, 18) * 0.55, x = e.x - e.hitX * near, y = ev.y + 3 - e.hitY * near * 0.6;
      fx.burst(SPARKS[el], x, e.y, ev.b ? 8 : 3, ev.b ? 170 : 105, { glow: true, z: up, g: 230 }, a, 0.7);
      if (ev.b) { fx.star(x, y, 6, 17, cut, 0.13, a); fx.lamp(x, y, 46, 'white', 0.5, 0.12); } else {
        // A short cut across the blow
        const c = Math.cos(a + 1.25), s = Math.sin(a + 1.25), l = 4 + Math.min(8, d.r * 0.5);
        fx.glow.stroke(x - c * l, y - s * l, x + c * l, y + s * l, 0.6, 1.7, 70, 185, cut);
      }
    },

    slain(v, ev) {
      const e = ev.a, d = e.def, fx = v.fx, w = e.hitBy;
      if (d.boss) return;
      const x = e.x, y = e.y - (d.floats || 0), p = look(e), wet = fx.wet(e.x, e.y), big = d.mass > 5, blow = e.hitX || e.hitY;
      let how = w ? MANNER[w.id][w.form] : 'motes';
      if (e.burnT > 0 && !blow) how = 'ash';
      else if (e.slowT > 0 && (how === 'halves' || how === 'rubble')) how = 'ice';
      else if (how === 'rubble' && w && w.id === 'keg' && Math.random() < 0.4) how = 'ash';
      const dx = blow ? e.hitX : 0, dy = blow ? e.hitY : 0;
      v.remains.add(how, p.name, p.frame, x, y, e.face < 0, dx, dy, d.elite ? 1.9 : big ? 1.35 : d.rare ? 1.3 : 1);

      // Pieces of it, and of what it wore
      const all = LEAVES[p.name.split('.')[0]], hard = how === 'rubble' || how === 'halves' || how === 'ice' || how === 'dust', chance = d.elite || d.rare ? 1 : how === 'brine' || how === 'ink' || how === 'motes' ? 0.1 : big ? 0.7 : v.crowded ? 0.2 : 0.42;
      const some = d.elite || d.rare ? all : all.filter(() => Math.random() < chance * (big ? 1 : 0.6));
      if (some.length && (hard || Math.random() < 0.7)) fx.scatter(some, x, y, Math.min(34, d.eyes * 0.6), d.elite ? 120 : 82, blow ? Math.atan2(dy, dx) : undefined);

      const stain = STAIN[how];
      if (wet) { fx.splash(e.x, e.y, big ? 0.7 : 0.2); if (how === 'ash') fx.haze.disc(e.x, e.y - 6, 9, 150, Z.spray, 6, 1.2, 0.5); }
      else if (stain) fx.traces.stain(e.x, e.y, d.r * (how === 'brine' ? 1.3 : 1), d.r * 0.6, stain, d.elite ? 26 : how === 'ink' ? 20 : 14);
      if (how === 'brine' || how === 'ice') fx.burst('brine', x, e.y, big ? 16 : 6, 90, { z: d.eyes * 0.5, glow: true });
      else if (how === 'rubble' || how === 'halves') { fx.burst(d.id, x, e.y, big ? 18 : 5, 95, { z: d.eyes * 0.5 }, blow ? Math.atan2(dy, dx) : undefined, 1.2); fx.haze.disc(e.x, e.y - 2, d.r, 120, Z.dust, d.r * 0.5, 1.3, 0.5); }
      else if (how === 'ink') this.dragged(v, e.x, e.y, d.r);
      if (d.elite || d.rare) this.great(v, e, d);
      else if (big) { fx.shake(0.16); fx.haze.disc(e.x, e.y - 4, d.r * 1.3, 170, Z.dust, d.r * 0.7, 1.3, 0.6); }
      // Something lets go of it.
      if (d.elite || Math.random() < (v.crowded ? 0.12 : 0.34)) fx.bit('soul', x, e.y, d.eyes * 0.7, 0, 0, 36, 0.9 + Math.random() * 0.4, { g: -14, drag: 0, size: 2, glow: true, home: 0.1 + Math.random() * 6, trail: G.brine });
    },

    // Hands of ink come up and close over it.
    dragged(v, x, y, r) {
      const fx = v.fx, n = v.crowded ? 2 : 4, turned = Math.random() * TAU;
      fx.act(0.42, (k) => {
        const up = Math.sin(k * Math.PI);
        fx.glow.disc(x, y - 1, r * (0.7 + 0.5 * up), 70 + 60 * up, G.ink, r * 0.42 * (0.7 + 0.5 * up), 1.5, 0.3);
        for (let i = 0; i < n; i++) {
          const a = turned + (i / n) * TAU, bx = x + Math.cos(a) * r * 0.9, by = y + Math.sin(a) * r * 0.4, tall = r * (1.6 + (i % 3) * 0.4) * up;
          fx.glow.stroke(bx, by, bx - Math.cos(a) * r * 0.2, by - tall * 0.6, 1.9, 1.5, 110, 90, G.ink);
          fx.glow.stroke(bx - Math.cos(a) * r * 0.2, by - tall * 0.6, x + Math.cos(a) * r * 0.2, by - tall, 1.5, 0.6, 90, 30, G.ink);
        }
      });
    },

    // The fall of something with a name.
    great(v, e, d) {
      const fx = v.fx, x = e.x, y = e.y - d.eyes * 0.5, kind = d.rare ? G.gold : G.deep;
      fx.shake(0.6); fx.stop(d.elite ? 0.1 : 0.05); fx.flash(0.22);
      fx.sun(x, y, 15, d.elite ? 130 : 74, d.rare ? G.ray : G.dusk, 0.6, { heat: 230 });
      fx.front(x, e.y, d.elite ? 92 : 56, kind, 0.42, { w: 6, rough: 0.7 });
      fx.front(x, e.y, d.elite ? 128 : 70, Z.dust, 0.6, { w: 9, heat: 150, rough: 0.6, haze: true });
      fx.lamp(x, y, d.elite ? 190 : 120, d.rare ? 'lamp' : 'violet', 1, 0.7);
      fx.burst(d.id, x, e.y, 40, 190, { z: d.eyes * 0.6 });
      fx.burst(d.rare ? 'spark' : 'violet', x, e.y, 26, 230, { z: d.eyes * 0.6, glow: true, g: 120, trail: kind });
      if (fx.wet(e.x, e.y)) fx.splash(e.x, e.y, 1.4, 170); else fx.traces.cracks(e.x, e.y, 34, 24, Math.random());
      // What it had swallowed goes up out of it
      for (let i = 0; i < 9; i++) fx.bit('soul', x + wild(16), e.y + wild(8), Math.random() * 30, 0, 0, 30 + Math.random() * 34, 1.1 + Math.random() * 0.8, { g: -16, drag: 0, size: 2, glow: true, home: 0.1 + Math.random() * 6, trail: G.brine });
    },
  };

  // Burning, wading, digging a way up: whatever goes on for as long as they do.
  function tick(v, run, n) {
    const fx = v.fx, { glow, haze, traces } = fx, now = v.ticks, L = v.lit;
    const share = Math.min(1, 26 / Math.max(1, v.alight || 0)); // so much flame and no more, however many are burning
    let alight = 0;
    L.length = 0;
    for (const e of run.foes) {
      if (e.hidden || e.def.prop || !v.near(e.x, e.y, 40)) continue;
      const d = e.def, turn = e.id + now;
      if (e.burnT > 0 && !d.boss) {
        // Flames stand along the outline of the body itself, thickest about the head
        const s = Math.min(1, e.burnT * 1.5), big = d.r > 12, p = look(e), f = GT.pixelsOf(p.name, p.frame);
        alight += big ? 2.5 : 1;
        for (let i = (big ? 4 : 1.6) * share + Math.random(); i >= 1; i--) {
          let k = (Math.random() * f.n * 0.36) | 0;
          for (let j = 0; j < 5 && !f.E[k]; j++) k = (Math.random() * f.n * (j < 4 ? 0.36 : 1)) | 0;
          const w = 1.2 + Math.random() * (big ? 1.7 : 0.9);
          glow.disc(e.x + f.X[k] * (e.face < 0 ? -1 : 1), e.y - (d.floats || 0) + f.Y[k] + 1, w, (120 + Math.random() * 90) * s, G.flame, w * 1.5, 1.5);
        }
        if ((turn & 31) === 0) fx.bit('fire', e.x + wild(d.r), e.y, d.eyes, wild(14), 0, 34, 0.6, { glow: true, g: -30, drag: 0.6 });
        if (e.id % 3 === 0) L.push(e);
      }
      if (e.rise > 0 && (turn & 1)) {
        if (e.wet) { if ((turn & 7) < n) fx.splash(e.x + wild(6), e.y, 0.12); }
        else { haze.disc(e.x + wild(d.r), e.y - 1, 3 + Math.random() * 3, 130, Z.dust, 2.4, 1.4, 0.4); if (Math.random() < 0.3) fx.bit('sand', e.x + wild(d.r), e.y, 2, wild(40), wild(20), 60 + Math.random() * 50, 0.4); }
      }
      if (e.wet && !d.floats && ((turn * 7) & 15) < n) traces.dip(e.x, e.y + 1, 2 + d.r * 0.34, 34 + d.r * 3);
      if (d.mass > 5 && !e.wet && e.state === 'move' && ((turn * 3) & 31) < n) { traces.print(e.x + wild(d.r * 0.5), e.y + 1, 'gouge', 13); haze.disc(e.x + wild(d.r * 0.5), e.y, 4, 80, Z.dust, 2, 1.4, 0.4); }
      if (e.slowT > 0 && (turn & 63) === 0) fx.bit('brine', e.x + wild(d.r), e.y, d.eyes * Math.random(), 0, 0, -14, 0.7, { glow: true, g: 60, drag: 0 });
    }
    v.alight = alight;
  }

  // How a body is stained by what ails it: see STAINS in sprites.js.
  const cold = (e) => e.slowT > 0 || e.frail > 0;
  const coat = (e) => (e.def.prop ? null : e.burnT > 0 ? 'burnt' : cold(e) ? 'chilled' : null);

  // Marks laid over a body once it has been drawn, before the dark comes down.
  function ail(ctx, e, name, frame, x, y, flip, time) {
    const d = e.def;
    if (cold(e)) {
      // Salt glittering on it
      const f = d.boss ? null : GT.pixelsOf(name, frame), n = !f ? 0 : d.r > 12 ? 9 : 3;
      ctx.globalAlpha = 0.9; ctx.fillStyle = '#e4fff0';
      for (let i = 0; i < n; i++) if (((time * 2.2 + i * 0.37 + e.id * 0.13) % 1) < 0.45) { const k = (e.id * 131 + i * 977) % f.n; if (f.Y[k] < -(e.sink || 0)) ctx.fillRect(x + (flip ? -f.X[k] : f.X[k]), y + f.Y[k], 1, 1); }
    }
    ctx.globalAlpha = 1;
    if (e.stun > 0 && !d.boss) {
      ctx.fillStyle = '#ffe58a';
      for (let i = 0; i < 3; i++) { const g = time * 6 + i * 2.1, sx = Math.round(x + Math.cos(g) * (d.r * 0.6 + 4)), sy = Math.round(y - d.eyes - 9 + Math.sin(g) * 3); ctx.fillRect(sx - 1, sy, 3, 1); ctx.fillRect(sx, sy - 1, 1, 3); }
    }
  }

  // The moment of the blow: the body stands out of the dark in its own colours, overexposed, with a breath of the element about it.
  function flash(ctx, e, name, frame, x, y, flip) {
    if (e.flash <= 0.012) return;
    const SP = GT.sprites, soft = !(e.hitX || e.hitY) || e.hitBy && e.hitBy.id === 'undertow', k = soft ? 2 : e.flash > 0.07 ? 0 : e.flash > 0.04 ? 1 : 2, big = e.def.r > 12 ? 0.6 : 1;
    ctx.globalAlpha = [1, 1, 0.5][k];
    SP.draw(ctx, name, frame, x, y, flip, e.sink);
    if (k < 2) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = [1, 0.36][k] * big;
      SP.draw(ctx, name, frame, x, y, flip, e.sink);
      ctx.globalAlpha = [0.3, 0.1][k] * big;
      SP.tint(ctx, TINT[element(e.hitBy)], name, frame, x, y, flip, e.sink);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = 1;
  }

  GT.sights = Object.assign(GT.sights || {}, see);
  GT.blows = { look, poses, LEAVES, tick, coat, ail, flash, element, SPARKS };
})(window.GT = window.GT || {});
