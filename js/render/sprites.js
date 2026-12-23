// Loads the sprite sheets and draws from them.
//
// The pictures may have come straight off the disk (file://), in which case the
// browser will not let their pixels be read back. So nothing here ever reads
// them: the tinted copies are made by compositing alone.
(function (GT) {
  'use strict';

  const FILES = {
    main: 'assets/sprites.png', walkers: 'assets/walkers.png', boss: 'assets/boss.png',
    sky: 'assets/title-sky.png', clouds: 'assets/title-clouds.png', parish: 'assets/title-parish.png', land: 'assets/title-land.png', shore: 'assets/title-shore.png',
  };
  const img = {}, table = {};
  for (const sheet of ['main', 'walkers']) for (const [name, s] of Object.entries(GT.spriteTable[sheet])) { s.sheet = sheet; table[name] = s; }

  // Everything that walks, in one flat colour. Made the first time it is wanted.
  const TINTS = { white: '#fff6da', gold: '#ffdf86', ember: '#ff8e3e', frost: '#8fe6cc', violet: '#a98be8', storm: '#d2f0ff', char: '#0c0a12', blood: '#e8604f' };
  const tints = {};
  function tinted(colour) {
    if (tints[colour]) return tints[colour];
    const c = document.createElement('canvas'), image = img.walkers;
    c.width = image.width; c.height = image.height;
    const g = c.getContext('2d');
    g.drawImage(image, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = TINTS[colour];
    g.fillRect(0, 0, c.width, c.height);
    return (tints[colour] = c);
  }

  // Everything that walks, stained through: one picture to draw instead of two.
  const STAINS = { burnt: ['char', 0.3], chilled: ['frost', 0.24] };
  const coats = {};
  function stained(name) {
    if (coats[name]) return coats[name];
    const c = document.createElement('canvas'), image = img.walkers, [colour, strength] = STAINS[name];
    c.width = image.width; c.height = image.height;
    const g = c.getContext('2d');
    g.drawImage(image, 0, 0);
    g.globalCompositeOperation = 'source-atop';
    g.globalAlpha = strength;
    g.drawImage(tinted(colour), 0, 0);
    return (coats[name] = c);
  }

  function load() {
    return Promise.all(Object.keys(FILES).map((key) => new Promise((done, fail) => {
      const i = new Image();
      i.onload = () => { img[key] = i; done(); };
      i.onerror = () => fail(new Error(`Could not load ${FILES[key]}`));
      i.src = FILES[key];
    }))).then(() => { for (const colour of ['white', 'ember']) tinted(colour); for (const coat in STAINS) stained(coat); });
  }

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
    img,
    get: (name) => table[name],
    // coat: for walkers only, one of STAINS.
    draw(ctx, name, i, x, y, flip, sink, coat) {
      const s = table[name];
      blit(ctx, coat ? stained(coat) : img[s.sheet], s, s.f[frame(s, i)], x, y, flip, sink);
    },
    // Only the pixels that give off light; drawn after the darkness has been laid over everything.
    glow(ctx, name, i, x, y, flip, sink) {
      const s = table[name];
      if (s.g) blit(ctx, img[s.sheet], s.g, s.g.f[frame(s, i)], x, y, flip, sink);
    },
    // The shape of a walker in a single colour, one of TINTS.
    tint(ctx, colour, name, i, x, y, flip, sink) {
      const s = table[name];
      blit(ctx, tinted(colour), s, s.f[frame(s, i)], x, y, flip, sink);
    },
    boss(ctx, name, i, x, y, flip, glow, sink) {
      const s = GT.spriteTable.boss[name], part = glow ? s.g : s;
      if (part) blit(ctx, img.boss, part, part.f[frame(s, i)], x, y, flip, sink);
    },
  };
})(window.GT = window.GT || {});
