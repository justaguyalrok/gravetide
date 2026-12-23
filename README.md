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

![The keeper's lamp sweeping the shore in three beams while a crowd of the drowned burns](docs/night.png)

- A night is five tides of two minutes. The sea climbs over the parish and falls back, a little higher each time. Most of the dead move faster in water than on land.
- The dead leave sea-glass. Gather it to gain a level. Each level offers three choices and mends 5 health.
- You can carry four weapons and four charms. Baskets on the sand hold supplies, and every falling tide leaves more of them.
- Elites drop black pearls, and so does the pearl thief, if you can catch it. A pearl changes a weapon that has reached level 6. Give it to the Light or to the Deep: each of the eight weapons has one form for either.
- At ten minutes Old Belfry walks ashore. Bring it down and morning comes.

![Three choices on reaching level 12](docs/choice.png)

![Old Belfry, a bell tower carried by a crab, rings its bell](docs/boss.png)

### An endless night

Choose Endless night on the title screen and morning never comes. It begins like any other night, but when Old Belfry falls the tides go on, and so do you, for as long as you can stand.

- After a few quiet seconds come three more tides, and then the bell again. Old Belfry is harder to break each time.
- One kind of enemy leads each of the later tides. It comes in numbers and brings its own weather.
- The first bell makes room for a fifth weapon and a fifth charm. Every bell leaves two black pearls and two more redraws.
- Elites begin to come in company, and the dead never stop growing stronger, so every endless night ends sooner or later.

The logbook keeps the records of endless nights apart from the rest.

![Twenty minutes into an endless night: chains, gulls and a whirlpool against the dead on every side](docs/endless.png)

## Put it on GitHub Pages

1. In the repository on GitHub, open Settings, then Pages.
2. Under Build and deployment, set Source to "Deploy from a branch". Choose `main` and the `/ (root)` folder, then save.

The game appears at https://justaguyalrok.github.io/gravetide/ within about ten minutes, and every later push to `main` updates it. The empty `.nojekyll` file tells Pages to serve everything exactly as it is.

## Settings and saves

Screen shake, bright flashes and damage numbers can each be turned off in Settings. If your system asks for reduced motion, shake and flashes start turned off.

Settings and the logbook are kept in the browser's local storage under the key `gravetide.save`. Each browser keeps its own. Reset in the logbook clears the records and leaves the settings alone.

## Where things are

| Path | What it holds |
| --- | --- |
| `index.html` | The page. It loads every script in order, so a new script needs a line here. |
| `js/data/` | Weapons, charms, enemies and the night's timetable. Most balancing happens here. |
| `js/sim/` | The rules. Nothing in here draws or makes a sound, so it also runs in Node. |
| `js/render/` | Ground, water, weather, light, sprites and effects on the canvas. See below. |
| `js/ui/`, `css/` | The display during play, the menus and the other screens. |
| `js/audio/` | Sound effects and music, all synthesised when the game starts. |
| `js/core/` | Small helpers, saving, keyboard, mouse and touch input, and a watch on whether the machine is keeping up. |
| `js/main.js` | The loop that ties the rest together. |
| `assets/` | Sprite sheets and fonts, written by the programs in `tools/art/`. |
| `tests/` | Tests of the rules, and an automated player. |

The game loop advances the rules in fixed steps of 1/60 second. The rules report what happened as a list of events, and the drawing, sound and display each react to that list.

### How it is drawn

`js/render/view.js` draws each frame from the ground up, with help from these:

| Files in `js/render/` | What they draw |
| --- | --- |
| `ground.js`, `traces.js`, `floor.js` | Sand and sea; footprints, scorch marks and ripples; shadows, reflections and whirlpools. |
| `field.js`, `effects.js`, `waves.js` | Fire, ink and smoke, kept as heat that cools and rises; sparks, rings and shafts of light. |
| `blows.js`, `remains.js` | Being struck, burnt or chilled, and eight ways of coming apart. |
| `arms.js`, `jaws.js`, `chain.js`, `spout.js` | The eight weapons in all their forms. |
| `moments.js`, `crew.js`, `belfry.js`, `walls.js` | The keeper's own moments, the enemies' warnings and entrances, and Old Belfry. |
| `weather.js`, `light.js` | The weather of each tide, and the dark with the lamps in it. |

Things burn, splash and break into their own pixels while the game runs, so the sprite sheets hold only bodies, scenery and icons.

If a machine falls behind, `js/core/pace.js` has the view give up ornament, such as mist and some of the rain and sparks, until it keeps up again. Nothing you need to see goes.

### Adding a weapon

1. Describe it in `js/data/weapons.js`: its numbers, its upgrades and its two evolved forms.
2. Write what it does in `js/sim/arsenal.js`.
3. Draw it in `js/render/arms.js` and its icon in `tools/art/icons.mjs`. In `js/render/blows.js`, say which element it strikes with and how its victims come apart.
4. Give it a sound in `js/audio/synth.js` and play it from `js/audio/mixer.js`.

### Adding an enemy

1. Describe it in `js/data/foes.js`, and say when it arrives in `js/data/night.js`: under `arrivals` for the first five tides, and under `crowd` for the later ones of an endless night.
2. If it moves in a new way, add that to `js/sim/foes.js`.
3. Draw it in `tools/art/foes.mjs`, add it to `tools/art/build.mjs`, and rebuild the art.
4. List what falls off it in `js/render/blows.js`, choosing from the pieces in `tools/art/pieces.mjs`.
5. If it should lead tides of its own, add it to `KINDS` in `js/data/night.js`, and give it a line of text (`LEADERS` in `js/ui/hud.js`), its weather (`BRINGS` in `js/render/weather.js`) and the colour of its sky (`LED` in `js/render/view.js`).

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

The same for a dozen endless nights:

```bash
node tests/balance.mjs 12 1 1 endless
```

Redraw every sprite:

```bash
node tools/art/build.mjs
```

The fonts have their own build scripts, `tools/art/build_font.py` and `tools/art/build_gothic.py`. They need Python with `fonttools` and `brotli`.

## Credits

The blackletter is [Jacquard 12 and Jacquard 24](https://fonts.google.com/specimen/Jacquard+12), with a redrawn capital O, under the SIL Open Font License (`assets/fonts/OFL.txt`). The logo began as New Rocker, also under that licence. Everything else, from the small lettering to the sprites, sounds and music, was made for this game.
