// Loads the whole game into Node, with as much of a page as it needs: canvases that take every stroke and keep none of
// it, but complain about a picture that is not there or a place that is no number, which a browser passes over in silence.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const none = () => {};

function pen(canvas) {
  const pixels = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
  const somewhere = (what, at) => { for (const v of at) if (!Number.isFinite(v)) throw new Error(`${what} at ${at.join(', ')}`); };
  const g = {
    canvas,
    createImageData: (w, h) => pixels(w, h), getImageData: (x, y, w, h) => pixels(w, h), measureText: () => ({ width: 8 }),
    createLinearGradient: () => ({ addColorStop: none }), createRadialGradient: () => ({ addColorStop: none }), createPattern: () => ({}),
    drawImage(image, ...at) { if (!image) throw new Error('no such picture'); somewhere('a picture', at); },
    fillRect: (...at) => somewhere('a stroke', at),
  };
  return new Proxy(g, { get: (o, key) => (key in o ? o[key] : none) });
}

class Element {
  constructor(tag) {
    Object.assign(this, { tag, nodeType: 1, children: [], dataset: {}, width: 300, height: 150, clientWidth: 392, clientHeight: 208, textContent: '', offsetParent: null });
    this.style = { setProperty: none, removeProperty: none };
    this.classList = { add: none, remove: none, toggle: none, contains: () => false };
  }
  getContext() { return this.g || (this.g = pen(this)); }
  append(...children) { this.children.push(...children); }
  replaceChildren(...children) { this.children = children; }
  querySelectorAll() { return []; }
  querySelector() { return null; }
  getBoundingClientRect() { return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }; }
}
for (const name of ['setAttribute', 'removeAttribute', 'addEventListener', 'removeEventListener', 'remove', 'focus', 'blur', 'animate']) Element.prototype[name] = none;

// Everything that index.html loads, but for main.js, which would start the game.
export async function loadPage() {
  const store = new Map(), window = { innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1, addEventListener: none, matchMedia: () => ({ matches: false, addEventListener: none }) };
  const localStorage = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  const document = { createElement: (tag) => new Element(tag), documentElement: new Element('html'), addEventListener: none, hidden: false, activeElement: null };
  class Image { set src(file) { fs.accessSync(path.join(root, file)); this.width = this.height = 2048; setTimeout(() => this.onload()); } }
  const context = vm.createContext({ window, document, localStorage, Image, console, Math, performance, setTimeout, getComputedStyle: () => ({ getPropertyValue: () => '2' }) });
  const files = [...fs.readFileSync(path.join(root, 'index.html'), 'utf8').matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]).filter((file) => file !== 'js/main.js');
  for (const file of files) vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
  const { GT } = window;
  await GT.sprites.load();
  return GT;
}

// Somewhere to draw to, W by H.
export const stage = (W, H) => ({ W, H, ctx: pen({ width: W, height: H }) });
export const element = (tag) => new Element(tag);
