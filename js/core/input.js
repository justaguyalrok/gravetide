// Keyboard, mouse and touch, reduced to a direction and a flare.
(function (GT) {
  'use strict';

  const WALK = { KeyW: [0, -1], ArrowUp: [0, -1], KeyS: [0, 1], ArrowDown: [0, 1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
  const FLARE = new Set(['Space', 'ShiftLeft', 'ShiftRight']);
  const REACH = 34; // how far a thumb has to travel for a full walk, in CSS pixels

  const held = new Set();
  const input = {
    touch: window.matchMedia('(pointer: coarse)').matches, // the last thing used was a finger
    stick: null, // where a finger went down and where it is now
    walk: null, // the mouse, while its button is held
    wants: false,

    attach(surface) {
      window.addEventListener('keydown', (e) => {
        if (WALK[e.code]) held.add(e.code);
        if (WALK[e.code] || FLARE.has(e.code)) input.touch = false;
        if (FLARE.has(e.code) && !e.repeat) input.wants = true;
      });
      window.addEventListener('keyup', (e) => held.delete(e.code));
      window.addEventListener('blur', () => input.release());

      window.addEventListener('pointerdown', (e) => { input.touch = e.pointerType === 'touch'; }, true);
      surface.addEventListener('pointerdown', (e) => {
        if (input.touch) {
          if (input.stick) { input.wants = true; return; } // a second finger throws the flare
          input.stick = { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY };
        } else if (e.button === 2) { input.wants = true; return; } else if (e.button === 0) input.walk = { id: e.pointerId, x: e.clientX, y: e.clientY };
        try { surface.setPointerCapture(e.pointerId); } catch (err) { /* the pointer has already gone */ }
      });
      surface.addEventListener('pointermove', (e) => {
        for (const p of [input.stick, input.walk]) if (p && p.id === e.pointerId) { p.x = e.clientX; p.y = e.clientY; }
        const s = input.stick;
        if (s) { // the ring follows a thumb that wanders off
          const dx = s.x - s.x0, dy = s.y - s.y0, d = Math.hypot(dx, dy);
          if (d > REACH * 1.5) { s.x0 = s.x - (dx / d) * REACH * 1.5; s.y0 = s.y - (dy / d) * REACH * 1.5; }
        }
      });
      const up = (e) => { if (input.stick && input.stick.id === e.pointerId) input.stick = null; if (input.walk && input.walk.id === e.pointerId) input.walk = null; };
      surface.addEventListener('pointerup', up);
      surface.addEventListener('pointercancel', up);
      window.addEventListener('contextmenu', (e) => e.preventDefault());
    },

    release() { held.clear(); input.stick = null; input.walk = null; input.wants = false; },

    // Where to go, given where the keeper stands on screen (CSS pixels).
    read(hx, hy) {
      const out = { x: 0, y: 0, flare: input.wants };
      input.wants = false;
      for (const code of held) { out.x += WALK[code][0]; out.y += WALK[code][1]; }
      out.x = Math.sign(out.x); out.y = Math.sign(out.y);
      if (out.x || out.y) return out;
      if (input.stick) {
        const dx = input.stick.x - input.stick.x0, dy = input.stick.y - input.stick.y0, d = Math.hypot(dx, dy);
        if (d > 5) { const m = Math.min(1, d / REACH); out.x = (dx / d) * m; out.y = (dy / d) * m; }
      } else if (input.walk) {
        const dx = input.walk.x - hx, dy = input.walk.y - hy, d = Math.hypot(dx, dy);
        if (d > 14) { out.x = dx / d; out.y = dy / d; }
      }
      return out;
    },
  };

  GT.input = input;
})(window.GT = window.GT || {});
