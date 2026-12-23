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

  const rank = (n, max, next) => h('div.rank', { 'aria-label': `Level ${n} of ${max}`, role: 'img' }, Array.from({ length: max }, (_, i) => h(i === n - 1 && next ? 'i.now' : i < n ? 'i.on' : 'i')));

  // ------------------------------------------------------------- moving between things with the keys

  const FOCUSABLE = 'button:not([disabled]), input:not([disabled])';
  const within = (root) => [...root.querySelectorAll(FOCUSABLE)].filter((e) => e.offsetParent !== null);

  // Picks the nearest thing in the direction pressed; wraps round at the ends.
  function move(root, dx, dy) {
    const all = within(root), now = document.activeElement;
    if (!all.length) return false;
    if (!all.includes(now)) { all[0].focus({ preventScroll: true }); return true; }
    const mid = (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const [x, y] = mid(now);
    let best = null, score = Infinity, far = null, last = -Infinity;
    for (const e of all) {
      if (e === now) continue;
      const [ex, ey] = mid(e), along = (ex - x) * dx + (ey - y) * dy, across = Math.abs((ex - x) * dy) + Math.abs((ey - y) * dx);
      if (along > 4) { const v = along + across * 2; if (v < score) { score = v; best = e; } } else if (along < -4) { const v = -along - across * 2; if (v > last) { last = v; far = e; } }
    }
    const to = best || far;
    if (!to) return false;
    to.focus({ preventScroll: false });
    return true;
  }

  GT.dom = { h, picture, rank, within, move };
})(window.GT = window.GT || {});
