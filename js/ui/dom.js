// Small helpers for building the interface.
(function (GT) {
  'use strict';

  // h('div.name', { onclick }, child, 'text', [more])
  function h(tag, props, ...children) {
    const [name, ...classes] = tag.split('.'), el = document.createElement(name || 'div');
    if (classes.length) el.className = classes.join(' ');
    if (props && (typeof props !== 'object' || props.nodeType || Array.isArray(props))) { children.unshift(props); props = null; }
    for (const [k, v] of Object.entries(props || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'style') for (const [p, q] of Object.entries(v)) el.style.setProperty(p, q);
      else if (k === 'class') el.classList.add(...v.split(' ').filter(Boolean));
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of children.flat(3)) if (c !== undefined && c !== null && c !== false) el.append(c);
    return el;
  }

  // A picture from the sprite sheet, as its own little canvas.
  function picture(name, frame, cls) {
    const s = GT.sprites.get(name), c = h('canvas' + (cls ? '.' + cls : ''), { 'aria-hidden': 'true' }), at = s.f[(frame || 0) % s.f.length];
    c.width = s.w; c.height = s.h;
    c.style.width = `calc(${s.w} * var(--u))`;
    c.style.height = `calc(${s.h} * var(--u))`;
    c.getContext('2d').drawImage(GT.sprites.img.main, at[0], at[1], s.w, s.h, 0, 0, s.w, s.h);
    return c;
  }

  // One spelt out in letters, a row at a time; colours says what each letter stands for.
  function drawing(rows, colours) {
    const c = h('canvas', { 'aria-hidden': 'true' }), w = rows[0].length, g = c.getContext('2d');
    c.width = w; c.height = rows.length;
    c.style.width = `calc(${w} * var(--u))`; c.style.height = `calc(${rows.length} * var(--u))`;
    rows.forEach((r, y) => { for (let x = 0; x < w; x++) if (colours[r[x]]) { g.fillStyle = colours[r[x]]; g.fillRect(x, y, 1, 1); } });
    return c;
  }

  const rank = (n, max, next) => h('div.rank', { 'aria-label': `Level ${n} of ${max}`, role: 'img' }, Array.from({ length: max }, (_, i) => h(i === n - 1 && next ? 'i.now' : i < n ? 'i.on' : 'i')));

  // ------------------------------------------------------------- moving between things with the keys

  const FOCUSABLE = 'button:not([disabled]), input:not([disabled])';
  // Of several answers to one question, only the one that is chosen can be stepped onto. From there, `turn` changes it.
  const within = (root) => [...root.querySelectorAll(FOCUSABLE)].filter((e) => e.offsetParent !== null && (e.type !== 'radio' || e.checked));

  // A row of cards. It keeps in mind which of them was last in hand.
  function cards(list) {
    const el = h('div.cards', { onfocusin: (e) => { el.last = e.target; } }, list);
    return el;
  }

  // Up and down go from row to row, left and right stay in the one they are in, and both go round at the ends. Of a row,
  // whatever lies at least partly straight ahead comes first, however long or short it is, and then what is least to the
  // side; but a row of cards is come back to at the one that was last in hand.
  function move(root, dx, dy) {
    const all = within(root), now = document.activeElement;
    if (!all.length) return false;
    if (!all.includes(now)) { all[0].focus({ preventScroll: true }); return true; }
    const level = (p, q) => Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top) > 4, least = (list, f) => list.reduce((p, q) => (f(q) < f(p) ? q : p));
    const a = now.getBoundingClientRect(), way = dx + dy, mid = (b) => (dx ? b.left + b.right : b.top + b.bottom) / 2;
    const others = all.filter((e) => e !== now).map((e) => ({ e, b: e.getBoundingClientRect() })).filter((o) => level(o.b, a) === !!dx);
    if (!others.length) return false;
    const ahead = others.filter((o) => (mid(o.b) - mid(a)) * way > 0), from = ahead.length ? ahead : others;
    let to;
    if (dx) to = least(from, (o) => mid(o.b) * way).e;
    else {
      const first = least(from, (o) => (way > 0 ? o.b.top : -o.b.bottom)), row = from.filter((o) => level(o.b, first.b));
      to = least(row, ({ b }) => Math.max(0, b.left - a.right, a.left - b.right) * 1e4 + Math.abs(b.left + b.right - a.left - a.right)).e;
      const { last } = to.closest('.cards') || {};
      if (row.some((o) => o.e === last)) to = last;
    }
    to.focus({ preventScroll: false });
    return true;
  }

  // Chooses the answer before or after the present one. It stops at the first and at the last.
  function turn(root, radio, way) {
    const all = [...root.querySelectorAll('input[type=radio]')].filter((e) => e.name === radio.name), now = all.findIndex((e) => e.checked), to = all[now + way];
    (to || all[now]).focus({ preventScroll: true });
    if (to) to.click();
  }

  GT.dom = { h, picture, drawing, rank, within, cards, move, turn };
})(window.GT = window.GT || {});
