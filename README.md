# Gravetide

![The title screen: a lighthouse at dusk, and figures standing in the water](docs/title.png)

The tide has gone out too far, and what it uncovered is walking home. You are Maud Tallow, keeper of the last lamp on the shore. Hold on until morning.

Gravetide is a pixel-art survival game for one player. Your weapons fight on their own. You decide where to stand, what to pick up, and what your weapons turn into. It is plain HTML, CSS and JavaScript on a canvas: nothing to install, nothing to build, no server.

## Play

Open `index.html` in a browser.

|  | Keyboard and mouse | Touch |
| --- | --- | --- |
| Walk | WASD, arrow keys, or hold the left mouse button | Drag anywhere |
| Flare: a quick step that shoves and dazzles | Space, Shift or right-click | The flare button, or a second finger |
| Choose | Click, 1 to 3, or arrow keys and Enter | Tap |
| Redraw the choices, twice a night | R | Tap Redraw |
| Pause | Esc or P | The pause button |

### How a night goes

![A crowd of the drowned closing in on the keeper](docs/night.png)

- A night is five tides of two minutes. The sea climbs over the parish and falls back, a little higher each time. Most of the dead move faster in water than on land.
- The dead leave sea-glass. Gather it to gain a level. Each level offers three choices and mends 5 health.
- You can carry four weapons and four charms. Baskets on the sand hold supplies, and every falling tide leaves more of them.
- Elites drop black pearls, and so does the pearl thief, if you can catch it. A pearl changes a weapon that has reached level 6. Give it to the Light or to the Deep: each of the eight weapons has one form for either.
- At ten minutes Old Belfry walks ashore. Bring it down and morning comes.

![Three choices on reaching level 13](docs/choice.png)

![Old Belfry, a bell tower carried by a crab, rings its bell](docs/boss.png)

## Put it on GitHub Pages

1. In the repository on GitHub, open Settings, then Pages.
2. Under Build and deployment, set Source to "Deploy from a branch". Choose `main` and the `/ (root)` folder, then save.

The game appears at https://justaguyalrok.github.io/gravetide/ within about ten minutes, and every later push to `main` updates it. The empty `.nojekyll` file tells Pages to serve everything exactly as it is.

## Saves

Settings and the logbook are kept in the browser's local storage under the key `gravetide.save`. Each browser keeps its own. Reset in the logbook clears the records and leaves the settings alone.

## Where things are

| Path | What it holds |
| --- | --- |
| `index.html` | The page. It loads every script in order, so a new script needs a line here. |
| `js/data/` | Weapons, charms, enemies and the night's timetable. Most balancing happens here. |
| `js/sim/` | The rules. Nothing in here draws or makes a sound, so it also runs in Node. |
| `js/render/` | Ground, water, light, sprites and effects on the canvas. |
| `js/ui/`, `css/` | The display during play, the menus and the other screens. |
| `js/audio/` | Sound effects and music, all synthesised when the game starts. |
| `js/core/` | Small helpers, saving, and keyboard, mouse and touch input. |
| `js/main.js` | The loop that ties the rest together. |
| `assets/` | Sprite sheets and fonts, written by the programs in `tools/art/`. |
| `tests/` | Tests of the rules, and an automated player. |

The game loop advances the rules in fixed steps of 1/60 second. The rules report what happened as a list of events, and the drawing, sound and display each react to that list.

### Adding a weapon

1. Describe it in `js/data/weapons.js`: its numbers, its upgrades and its two evolved forms.
2. Write what it does in `js/sim/arsenal.js`.
3. Draw its effects in `js/render/view.js` and its icon in `tools/art/icons.mjs`.
4. Give it a sound in `js/audio/synth.js` and play it from `js/audio/mixer.js`.

### Adding an enemy

1. Describe it in `js/data/foes.js`, and say when it arrives in `js/data/night.js`.
2. If it moves in a new way, add that to `js/sim/foes.js`.
3. Draw it in `tools/art/foes.mjs`, add it to `tools/art/build.mjs`, and rebuild the art.

## Tests and tools

These need Node (tested with version 22). The game itself does not.

Check the rules:

```bash
node --test
```

Let the automated player keep 28 nights and report how they went:

```bash
node tests/balance.mjs
```

Redraw every sprite:

```bash
node tools/art/build.mjs
```

The fonts have their own build scripts, `tools/art/build_font.py` and `tools/art/build_gothic.py`. They need Python with `fonttools` and `brotli`.

## Credits

The blackletter is [Jacquard 12 and Jacquard 24](https://fonts.google.com/specimen/Jacquard+12), with a redrawn capital O, under the SIL Open Font License (`assets/fonts/OFL.txt`). The logo began as New Rocker, also under that licence. Everything else, from the small lettering to the sprites, sounds and music, was made for this game.
