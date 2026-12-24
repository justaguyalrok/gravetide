// Loads the sprite sheets and draws from them.
//
// The pictures may have come straight off the disk (file://), in which case the
// browser will not let their pixels be read back. So nothing here ever reads
// them: the tinted copies are made by compositing alone.
(function (GT) {
  'use strict';

  const FILES = {
    main: 'assets/sprites.png', walkers: 'assets/walkers.png', frozen: 'assets/frozen.png', promenade: 'assets/promenade.png', boss: 'assets/boss.png', patience: 'assets/patience.png', lamplighter: 'assets/lamplighter.png',
    sky: 'assets/title-sky.png', clouds: 'assets/title-clouds.png', parish: 'assets/title-parish.png', land: 'assets/title-land.png', shore: 'assets/title-shore.png', postcards: 'assets/postcards.png',
  };
  const img = {}, table = {}, great = {};
  const list = (into, ...sheets) => { for (const sheet of sheets) for (const [name, s] of Object.entries(GT.spriteTable[sheet])) { s.sheet = sheet; into[name] = s; } };
  list(table, 'main', 'walkers', 'frozen', 'promenade');
  list(great, 'boss', 'patience', 'lamplighter');

  // Everything on a sheet of walkers, in one flat colour. Made the first time it is wanted.
  const TINTS = { white: '#fff6da', gold: '#ffdf86', ember: '#ff8e3e', frost: '#8fe6cc', violet: '#a98be8', storm: '#d2f0ff', char: '#0c0a12', blood: '#e8604f' };
  const tints = { main: {}, walkers: {}, frozen: {}, promenade: {} };
  function tinted(sheet, colour) {
    if (tints[sheet][colour]) return tints[sheet][colour];
    const c = document.createElement('canvas'), image = img[sheet];
    c.width = image.width; c.height = image.height;
    const g = c.getContext('2d');
    g.drawImage(image, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = TINTS[colour];
    g.fillRect(0, 0, c.width, c.height);
    return (tints[sheet][colour] = c);
  }

  // The same, stained through: one picture to draw instead of two.
  const STAINS = { burnt: ['char', 0.3], chilled: ['frost', 0.24] };
  const coats = { main: {}, walkers: {}, frozen: {}, promenade: {} };
  function stained(sheet, name) {
    if (coats[sheet][name]) return coats[sheet][name];
    const c = document.createElement('canvas'), image = img[sheet], [colour, strength] = STAINS[name];
    c.width = image.width; c.height = image.height;
    const g = c.getContext('2d');
    g.drawImage(image, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = strength;
    g.drawImage(tinted(sheet, colour), 0, 0);
    return (coats[sheet][name] = c);
  }

  function load() {
    return Promise.all(Object.keys(FILES).map((key) => new Promise((done, fail) => {
      const i = new Image();
      i.onload = () => { img[key] = i; done(); };
      i.onerror = () => fail(new Error(`Could not load ${FILES[key]}`));
      i.src = FILES[key];
    }))).then(() => ready('walkers'));
  }
  // The copies that every night is sure to want, made beforehand.
  function ready(sheet) { for (const colour of ['white', 'ember']) tinted(sheet, colour); for (const coat in STAINS) stained(sheet, coat); }

  // Draws one frame with its anchor on (x, y), which must be whole numbers.
  // sink: how many rows of it are under water or sand.
  function blit(ctx, image, s, at, x, y, flip, sink) {
    const h = sink ? Math.min(s.h, s.ay + 1 - sink) : s.h;
    if (h <= 0) return;
    const top = y - s.ay + (sink || 0);
    if (flip) {
      ctx.setTransform(-1, 0, 0, 1, x + s.ax + 1, 0);
      ctx.drawImage(image, at[0], at[1], s.w, h, 0, top, s.w, h);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    } else ctx.drawImage(image, at[0], at[1], s.w, h, x - s.ax, top, s.w, h);
  }

  const frame = (s, i) => ((i | 0) % s.f.length + s.f.length) % s.f.length;

  GT.sprites = {
    load,
    ready,
    img,
    get: (name) => table[name],
    // coat: for walkers only, one of STAINS.
    draw(ctx, name, i, x, y, flip, sink, coat) {
      const s = table[name];
      blit(ctx, coat ? stained(s.sheet, coat) : img[s.sheet], s, s.f[frame(s, i)], x, y, flip, sink);
    },
    // Only the pixels that give off light; drawn after the darkness has been laid over everything.
    glow(ctx, name, i, x, y, flip, sink) {
      const s = table[name];
      if (s.g) blit(ctx, img[s.sheet], s.g, s.g.f[frame(s, i)], x, y, flip, sink);
    },
    // Its shape in a single colour, one of TINTS.
    tint(ctx, colour, name, i, x, y, flip, sink) {
      const s = table[name];
      blit(ctx, tinted(s.sheet, colour), s, s.f[frame(s, i)], x, y, flip, sink);
    },
    boss(ctx, name, i, x, y, flip, glow, sink) {
      const s = great[name], part = glow ? s.g : s;
      if (part) blit(ctx, img[s.sheet], part, part.f[frame(s, i)], x, y, flip, sink);
    },
  };
})(window.GT = window.GT || {});
