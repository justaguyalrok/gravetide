// Loads the sprite sheets and draws from them.
//
// The pictures may have come straight off the disk (file://), in which case the
// browser will not let their pixels be read back. So nothing here ever reads
// them: the white copies used for hit flashes are made by compositing alone.
(function (GT) {
  'use strict';

  const FILES = {
    main: 'assets/sprites.png', boss: 'assets/boss.png',
    sky: 'assets/title-sky.png', clouds: 'assets/title-clouds.png', parish: 'assets/title-parish.png', land: 'assets/title-land.png', shore: 'assets/title-shore.png',
  };
  const img = {}, white = {};

  function whiten(image) {
    const c = document.createElement('canvas');
    c.width = image.width; c.height = image.height;
    const g = c.getContext('2d');
    g.drawImage(image, 0, 0);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = '#fff6da';
    g.fillRect(0, 0, c.width, c.height);
    return c;
  }

  function load() {
    return Promise.all(Object.keys(FILES).map((key) => new Promise((done, fail) => {
      const i = new Image();
      i.onload = () => { img[key] = i; done(); };
      i.onerror = () => fail(new Error(`Could not load ${FILES[key]}`));
      i.src = FILES[key];
    }))).then(() => {
      white.main = whiten(img.main);
      white.boss = whiten(img.boss);
    });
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
    get: (name) => GT.spriteTable.main[name],
    draw(ctx, name, i, x, y, flip, sink) {
      const s = GT.spriteTable.main[name];
      blit(ctx, img.main, s, s.f[frame(s, i)], x, y, flip, sink);
    },
    // Only the pixels that give off light; drawn after the darkness has been laid over everything.
    glow(ctx, name, i, x, y, flip, sink) {
      const s = GT.spriteTable.main[name];
      if (s.g) blit(ctx, img.main, s, s.g[frame(s, i)], x, y, flip, sink);
    },
    flash(ctx, name, i, x, y, flip, sink) {
      const s = GT.spriteTable.main[name];
      blit(ctx, white.main, s, s.f[frame(s, i)], x, y, flip, sink);
    },
    boss(ctx, name, i, x, y, flip, layer, sink) {
      const s = GT.spriteTable.boss[name], at = frame(s, i);
      blit(ctx, layer === 'flash' ? white.boss : img.boss, s, layer === 'glow' ? s.g[at] : s.f[at], x, y, flip, sink);
    },
  };
})(window.GT = window.GT || {});
