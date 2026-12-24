// What each place looks like: the colour of its night, its weather, and what stands about in it.
//
//   grit     what flies up off the ground when it is struck
//   hours    the colour of the night, second by second: whatever the lamps do not reach is multiplied by it
//   lamp     the colour of the keeper's lamp on such ground: see light.js
//   led      in the later rounds of an endless night, its colour by whoever leads the tide
//   bell     and while the bell rings
//   morning  its light: what the dark gives way to, how much every colour is lifted, the shafts of the sun, and a wash over it all
//   glare    how much of a flash such ground can take, 1 being all of it
//   tides    the weather of the five tides, and of the bell: see weather.js
//   fog      the colour of its mist, if that is not the parish's
//   brings   which of those comes with whoever leads
//   stand    puts whatever stands in the view into the picture, by way of put(name, x, y, flip, seed, sunk, flat)
//
// and, for a place that has anything to say at those moments (the Winter Hulks and the Unlit Mile: see frozen.js and promenade.js):
//
//   tick     sixty times a second
//   before   the ground is about to be painted
//   floor    it has been, and nobody stands on it yet
//   light    what gives light there, beside the keeper and whatever has a light of its own
//   shine    whatever is seen over the dark is about to be drawn
//   halo     the air is alight about the keeper's lamp, and may be about others
//   edge     everything has been drawn, and only the edges of the picture are left
(function (GT) {
  'use strict';

  const { hash } = GT.util;
  const FINE = { mist: 0, wind: 0.1, rain: 0, storm: 0, gleam: 0, patch: 0, snow: 0, aurora: 0 };
  const weather = (o) => Object.assign({}, FINE, o);

  // Goes through the squares of a lattice that the view touches, with some to spare at each side.
  function squares(v, w, h, side, above, below, fn) {
    const { W, H } = v.stage;
    for (let cy = Math.floor((v.oy - above) / h), y1 = Math.floor((v.oy + H + below) / h); cy <= y1; cy++) for (let cx = Math.floor((v.ox - side) / w), x1 = Math.floor((v.ox + W + side) / w); cx <= x1; cx++) fn(cx, cy);
  }

  // ------------------------------------------------------------- the parish

  const parish = {
    grit: 'sand',
    lamp: 'lamp',
    hours: [[0, [156, 160, 184]], [90, [138, 151, 179]], [240, [120, 136, 168]], [420, [108, 125, 161]], [560, [102, 115, 157]], [605, [122, 107, 148]], [2400, [122, 107, 148]]],
    led: { drowned: [100, 118, 152], skitter: [132, 118, 134], eel: [94, 122, 150], brute: [112, 108, 150], chorister: [122, 126, 160], jelly: [96, 130, 148] },
    bell: [122, 107, 148],
    morning: { sky: [255, 236, 212], lift: [150, 122, 92], shafts: [46, 32, 14], wash: [26, 14, 10] },
    glare: 1,
    // Mist lying on the sand; a drying wind, with sand and spindrift in it; rain; a storm, with lightning that throws
    // long shadows; dead calm, fog, and a sea that shines wherever it is touched; and when Old Belfry walks, a little of everything.
    tides: [
      weather({ mist: 0.5, gleam: 0.12, patch: 1 }), weather({ mist: 0.1, wind: 1, gleam: 0.1, patch: 1 }), weather({ mist: 0.16, wind: 0.34, rain: 0.62, gleam: 0.1, patch: 0.4 }),
      weather({ wind: 0.8, rain: 1, storm: 1, gleam: 0.1 }), weather({ mist: 1, wind: 0, gleam: 1, patch: 0.7 }), weather({ mist: 0.3, wind: 0.5, rain: 0.34, storm: 0.6, gleam: 0.5, patch: 0.3 }),
    ],
    brings: { drowned: 2, skitter: 1, eel: 2, brute: 3, chorister: 0, jelly: 4 },

    // Decided by the lie of the land and nothing else.
    stand(v, run, put) {
      const T = GT.terrain, turf = GT.grounds.shore.TURF + 5, { level } = run.tide;
      squares(v, 58, 44, 40, 52, 60, (cx, cy) => {
        const r = hash(cx, cy, 77);
        if (r > 0.5) return;
        const x = Math.floor((cx + 0.15 + hash(cx, cy, 78) * 0.7) * 58), y = Math.floor((cy + 0.15 + hash(cx, cy, 79) * 0.7) * 44);
        const h = T.height[((y & T.MASK) << 10) | (x & T.MASK)], q = hash(cx, cy, 80), s = hash(cx, cy, 81);
        let name;
        if (h > turf) {
          if (r > 0.4) return;
          name = q < 0.6 ? `prop.grave${(s * 4) | 0}` : q < 0.72 ? 'prop.fence' : q < 0.82 ? 'prop.candles' : q < 0.88 ? 'prop.angel' : q < 0.94 ? 'prop.post' : 'prop.rock0';
        } else if (h > 118) {
          if (r > 0.3) return;
          name = q < 0.34 ? `litter${(s * 6) | 0}` : q < 0.6 ? `prop.rock${(s * 3) | 0}` : q < 0.72 ? `prop.kelp${(s * 2) | 0}` : q < 0.8 ? 'prop.post' : q < 0.85 ? 'prop.pew' : q < 0.9 ? 'prop.candles' : q < 0.95 ? `prop.grave${(s * 4) | 0}` : q < 0.975 ? 'prop.boat' : 'prop.anchor';
        } else {
          if (r > 0.27) return;
          name = q < 0.3 ? `litter${(s * 6) | 0}` : q < 0.62 ? `prop.kelp${(s * 2) | 0}` : q < 0.76 ? `prop.rock${(s * 3) | 0}` : q < 0.86 ? `prop.rib${(s * 2) | 0}` : q < 0.92 ? 'prop.post' : q < 0.96 ? 'prop.boat' : 'prop.anchor';
        }
        const depth = T.depth(x, y, level), flat = /^(litter|prop\.kelp)/.test(name);
        if (!flat || depth < 0.02) put(name, x, y, s > 0.5, s, depth > 0 ? Math.round(1 + depth * 46) : 0, flat);
      });
    },
  };

  // ------------------------------------------------------------- the Winter Hulks

  const hulks = {
    grit: 'snow',
    lamp: 'hearth',
    hours: [[0, [88, 106, 146]], [90, [82, 102, 140]], [240, [76, 92, 132]], [420, [72, 86, 128]], [560, [64, 84, 126]], [605, [76, 74, 126]], [2400, [76, 74, 126]]],
    led: { winterer: [70, 86, 128], haniver: [88, 92, 118], narwhal: [64, 92, 126], trypot: [88, 74, 112], harpooner: [76, 88, 134], breath: [72, 100, 126] },
    bell: [76, 74, 126],
    morning: { sky: [255, 214, 196], lift: [34, 14, 12], shafts: [44, 26, 8], wash: [22, 6, 4] }, // it is pale enough already
    glare: 0.55,
    // Still and starry; a wind that drives the snow along the ice; snowfall; a whiteout; a storm in the sky and none
    // below it; and when the Patience is about, a little of everything.
    tides: [
      weather({ mist: 0.1, gleam: 0.3, patch: 0.3, snow: 0.05, aurora: 0.85 }), weather({ wind: 0.95, gleam: 0.2, patch: 0.7, snow: 0.16, aurora: 0.4 }), weather({ mist: 0.1, wind: 0.2, gleam: 0.2, snow: 0.8, aurora: 0.2 }),
      weather({ mist: 0.66, wind: 1, gleam: 0.2, snow: 1 }), weather({ wind: 0, gleam: 1, aurora: 1.6 }), weather({ mist: 0.3, wind: 0.55, gleam: 0.6, snow: 0.4, aurora: 1 }),
    ],
    brings: { winterer: 2, haniver: 1, narwhal: 4, trypot: 3, harpooner: 0, breath: 3 },

    // Decided by how much the ice will bear: nobody pitches a tent where it is thin. What goes through it is gone for the night.
    stand(v, run, put) {
      const { ice } = GT, { land } = run, { fittings, aboard } = GT.grounds.ice, { W, H } = v.stage;
      const set = (name, x, y, s) => {
        const p = ice.at(x, y), open = land.open[p], gone = land.long[p] - open;
        if (v.lost.has(p) && !(open > 0 && gone < 1.4)) return;
        const flat = /^(scrap|prop\.drift)/.test(name), sunk = open > 0 ? 1 + Math.floor(gone * gone * 90) : 0;
        if (!flat || sunk === 0) put(name, x, y, s > 0.5, s, sunk, flat);
      };
      for (const f of fittings) for (let y = f.y + Math.floor((v.oy - 10 - f.y) / 1024 + 1) * 1024; y < v.oy + H + 120; y += 1024) for (let x = f.x + Math.floor((v.ox - 50 - f.x) / 1024 + 1) * 1024; x < v.ox + W + 50; x += 1024) set(f.name, x, y, f.s);
      squares(v, 62, 48, 60, 60, 84, (cx, cy) => {
        const r = hash(cx, cy, 87);
        if (r > 0.46) return;
        const x = Math.floor((cx + 0.15 + hash(cx, cy, 88) * 0.7) * 62), y = Math.floor((cy + 0.15 + hash(cx, cy, 89) * 0.7) * 48), t = ice.thick[ice.at(x, y)], q = hash(cx, cy, 90), s = hash(cx, cy, 91), n = (s * 97) % 1;
        if (aboard(x, y)) return;
        if (t > 0.74) {
          if (r > 0.36) return;
          set(q < 0.2 ? `prop.ridge${(n * 3) | 0}` : q < 0.42 ? `prop.drift${(n * 2) | 0}` : q < 0.6 ? `scrap${(n * 6) | 0}` : q < 0.68 ? 'prop.irons' : q < 0.76 ? `prop.crates${(n * 2) | 0}` : q < 0.82 ? 'prop.lantern' : q < 0.87 ? 'prop.cairn' : q < 0.92 ? 'prop.sledge' : q < 0.95 ? 'prop.tent' : q < 0.98 ? 'prop.skull' : 'prop.jaws', x, y, s);
        } else if (r < (t > 0.5 ? 0.2 : 0.06)) set(q < 0.35 && t > 0.5 ? `prop.drift${(n * 2) | 0}` : q < 0.84 ? `scrap${(n * 6) | 0}` : 'prop.irons', x, y, s);
      });
    },
  };

  // ------------------------------------------------------------- the Unlit Mile

  const mile = {
    grit: 'grime',
    lamp: 'lamp',
    fog: '#c79a66',
    hours: [[0, [94, 82, 110]], [90, [86, 76, 106]], [240, [78, 68, 100]], [420, [70, 62, 96]], [560, [62, 56, 92]], [605, [68, 52, 90]], [2400, [68, 52, 90]]],
    led: { stroller: [72, 62, 98], moth: [84, 74, 92], machine: [82, 56, 84], photographer: [74, 74, 108], rider: [62, 66, 100], balloon: [86, 60, 100] },
    bell: [68, 52, 90],
    morning: { sky: [255, 222, 190], lift: [116, 88, 62], shafts: [48, 30, 12], wash: [26, 13, 9] },
    glare: 0.85,
    // Amber fog, always, more or less of it: a still evening; a wind with paper in it; drizzle; thick fog; and fog again, over
    // water in which something is alight. When the Lamplighter comes there is a wind to put out whatever he has missed.
    tides: [
      weather({ mist: 0.55, gleam: 0.16, patch: 0.3 }), weather({ mist: 0.42, wind: 0.85, gleam: 0.12, patch: 0.2 }), weather({ mist: 0.5, wind: 0.2, rain: 0.42, gleam: 0.2 }),
      weather({ mist: 1, gleam: 0.3 }), weather({ mist: 0.8, wind: 0.3, rain: 0.2, gleam: 1 }), weather({ mist: 0.6, wind: 0.62, rain: 0.2, gleam: 0.7 }),
    ],
    brings: { stroller: 0, moth: 4, machine: 2, photographer: 3, rider: 1, balloon: 1 },

    // The lamps, wherever the rules have them, and whatever else the town had put along its front.
    stand(v, run, put) {
      const S = GT.street, { land } = run, { W, H } = v.stage, { fittings } = GT.grounds.street;
      const each = (x, y, side, above, below, fn) => { for (let py = y + Math.ceil((v.oy - above - y) / 1024) * 1024; py < v.oy + H + below; py += 1024) for (let px = x + Math.ceil((v.ox - side - x) / 1024) * 1024; px < v.ox + W + side; px += 1024) fn(px, py); };
      const under = (x, y) => { const d = land.depth(x, y); return d > 0 ? Math.round(1 + d * 30) : 0; };
      for (let i = 0; i < S.LAMPS; i++) each(S.x[i], S.y[i], 26, 6, 100, (x, y) => put((land.lit[i] > 0 ? 'prop.lit' : 'prop.lamp') + S.look[i], x, y, false, (i * 0.377) % 1, under(x, y)));
      for (const f of fittings) each(f.x, f.y, 74, 6, 122, (x, y) => { const sunk = under(x, y); if (!f.flat || sunk === 0) put(f.name, x, y, f.s > 0.5, f.s, sunk, f.flat); });
    },
  };

  GT.scenes = { parish, hulks, mile };
  // Things with a light of their own: how far above the foot of each it is, how far it reaches, and its colour.
  GT.glims = { 'prop.candles': { up: 12, r: 52, half: 6, colour: 'candle' }, 'prop.lantern': { up: 23, r: 70, half: 7, colour: 'hearth' }, 'prop.automaton': { up: 24, r: 42, half: 5, colour: 'violet' } };
  for (let i = 0; i < 3; i++) GT.glims['prop.lit' + i] = { up: 72, r: 60, half: 6, colour: 'mantle' };
  // Things whose shadow is thinner than they are: half of how broad it is.
  GT.girth = { 'prop.telescope': 4, 'prop.postbox': 6, 'prop.bandstand': 44, 'prop.kiosk': 20, 'prop.booth': 13 };
  for (let i = 0; i < 3; i++) GT.girth['prop.lit' + i] = GT.girth['prop.lamp' + i] = 3;
  // Things tall enough to walk behind: how far they reach to each side, and how high. They grow thin while the keeper is there.
  GT.hides = { 'prop.bandstand': [66, 110], 'prop.kiosk': [26, 72], 'prop.booth': [18, 76] };
})(window.GT = window.GT || {});
