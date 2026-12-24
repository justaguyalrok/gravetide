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
| Redraw the choices, as often as the difficulty allows | R | Tap Redraw |
| Pause | Esc or P | The pause button |

### Where, and how hard

![Choosing where to keep the lamp, and how hard the night is to be](docs/places.png)

"Play" first asks two things.

How hard:

| | What it means |
| --- | --- |
| Easy | Fewer of the dead, softer blows, more help from whatever you find, and three redraws. |
| Medium | The night as it was meant to be kept, with two redraws. |
| Hard | More of the dead, quicker and tougher, a master who rests less between attacks, and one redraw. |
| Impossible | Everyone with a name comes twice, the master arrives already angry, broth barely helps, and there are no redraws. It can be beaten. Do not expect to. |

Warnings stay as long as ever on all four: a hard night is never an unfair one.

And where:

- **The Drowned Parish.** High water quickens the dead. Old Belfry rings the bell here.
- **The Winter Hulks.** Whaling ships frozen into the sea. Dark ice is thin: cross it briskly and it holds, linger and it gives way, and the crowd behind you goes through it. The Patience, a dead whale with a ship on her back, comes up through it at the end. Opens once you have lasted four minutes anywhere.
- **The Unlit Mile.** A sea-front promenade whose gas lamps have all gone out. The dead are slow in the light and quick in the dark, so light the lamps as you go: walk up to one and it catches. Three alight side by side set fire to everything between them. The Lamplighter comes round at the end to put them out, and you with them. Opens once you have lasted four minutes on the ice.

Records are kept for each place and each difficulty, and every morning you see hangs a small sun on that place's picture.

To look around without earning it, open the page with `?open` or `#open` at the end of its address. Every place is open then, and nothing else changes.

### How a night goes

![The keeper's lamp sweeping the shore in three beams while a crowd of the drowned burns](docs/night.png)

- A night is five tides of two minutes. In the parish the sea climbs and falls back, a little higher each time; on the ice the swell does the same, and leaves less that will bear you; on the Mile it is the dark that rises, and the lamps burn down the sooner for it.
- The dead leave sea-glass. Gather it to gain a level. Each level offers three choices and mends 5 health.
- You can carry four weapons and four charms. Baskets on the ground hold supplies, and every falling tide leaves more of them.
- Elites drop black pearls, and so does the pearl thief, if you can catch it. A pearl changes a weapon that has reached level 6. Give it to the Light or to the Deep: each of the eight weapons has one form for either.
- At ten minutes the master of the place arrives. Bring it down and morning comes.

![Three choices on reaching level 12](docs/choice.png)

![Old Belfry, a bell tower carried by a crab, rings its bell](docs/boss.png)

![The Patience lies on the ice with the wreck on her back, and the sea runs out from under her in waves](docs/patience.png)

![The Lamplighter on his stilts among the lamps of the Mile, with light running out of his open lantern in broken rings](docs/lamplighter.png)

### An endless night

Choose Endless night on the title screen and morning never comes. It begins like any other night in the place you choose, but when its master falls the tides go on, and so do you, for as long as you can stand.

- After a few quiet seconds come three more tides, and then the master again, harder to break each time.
- One kind of enemy leads each of the later tides. It comes in numbers and brings its own weather.
- The master's first fall makes room for a fifth weapon and a fifth charm. Every fall leaves two black pearls and two more redraws.
- Elites begin to come in company, and the dead never stop growing stronger, so every endless night ends sooner or later.

The logbook keeps the records of endless nights apart from the rest.

![Twenty minutes into an endless night: chains, gulls and a whirlpool against the dead on every side](docs/endless.png)

## Put it on GitHub Pages

1. In the repository on GitHub, open Settings, then Pages.
2. Under Build and deployment, set Source to "Deploy from a branch". Choose `main` and the `/ (root)` folder, then save.

The game appears at https://justaguyalrok.github.io/gravetide/ within about ten minutes, and every later push to `main` updates it. The empty `.nojekyll` file tells Pages to serve everything exactly as it is.

### Tell people what is new

"What's new" on the title screen opens a log of every update. Whoever has played before is shown it once, the first time they come back after an update; newcomers are not.

Before a change goes to `main`, add an entry at the top of `js/data/news.js`: the date, a title and a few short lines. If the update brings a new place, name it under `places` and its picture appears too. The game does the rest.

## Settings and saves

Screen shake, bright flashes and damage numbers can each be turned off in Settings. If your system asks for reduced motion, shake and flashes start turned off.

Settings and the logbook are kept in the browser's local storage under the key `gravetide.save`. Each browser keeps its own. Reset in the logbook clears the records and leaves the settings alone.

## Where things are

| Path | What it holds |
| --- | --- |
| `index.html` | The page. It loads every script in order, so a new script needs a line here. |
| `js/data/` | Weapons, charms, enemies, difficulties, the clock of a night, the log of updates (`news.js`), and a file for each place with its timetable and its words. Most balancing happens here. |
| `js/sim/` | The rules. Nothing in here draws or makes a sound, so it also runs in Node. `ice.js` is the rule of the Winter Hulks, `frozen.js` its enemies, and `patience.js` its master; for the Unlit Mile these are `street.js`, `promenade.js` and `lamplighter.js`. `boss.js` is Old Belfry. |
| `js/render/` | Ground, water, weather, light, sprites and effects on the canvas. See below. |
| `js/ui/`, `css/` | The display during play, the menus, the living postcards and the other screens. |
| `js/audio/` | Sound effects and music, all synthesised when the game starts. |
| `js/core/` | Small helpers, saving, keyboard, mouse and touch input, and a watch on whether the machine is keeping up. |
| `js/main.js` | The loop that ties the rest together. |
| `assets/` | Sprite sheets and fonts, written by the programs in `tools/art/`. |
| `tests/` | Tests of the rules, of the log of updates, of whether everything in them can be seen and heard, and of where the keys lead; and an automated player. |

The game loop advances the rules in fixed steps of 1/60 second. The rules report what happened as a list of events, and the drawing, sound and display each react to that list.

### How it is drawn

`js/render/view.js` draws each frame from the ground up, with help from these:

| Files in `js/render/` | What they draw |
| --- | --- |
| `scenes.js` | What sets the places apart to look at: the colours of their hours, their weather, scenery and morning. |
| `ground.js`, `floe.js`, `cobbles.js`, `traces.js`, `floor.js` | Sand and sea; ice and open water; the paving of the Mile; footprints, scorch marks and ripples; shadows, reflections and whirlpools. |
| `field.js`, `effects.js`, `waves.js` | Fire, ink and smoke, kept as heat that cools and rises; sparks, rings and shafts of light. |
| `blows.js`, `remains.js` | Being struck, burnt or chilled, and eight ways of coming apart. |
| `arms.js`, `jaws.js`, `chain.js`, `spout.js` | The eight weapons in all their forms. |
| `threats.js`, `walls.js` | Whatever is on its way to the keeper, and every warning of it. |
| `moments.js`, `crew.js`, `frozen.js`, `promenade.js` | The keeper's own moments; the enemies' entrances and blows, in the parish, on the ice and on the Mile, whose lamps are in the last of these. |
| `belfry.js`, `patience.js`, `lamplighter.js` | The three masters. |
| `weather.js`, `light.js` | The weather of each tide, and the dark with the lamps in it. |

Things burn, splash and break into their own pixels while the game runs, so the sprite sheets hold only bodies, scenery and icons.

If a machine falls behind, `js/core/pace.js` has the view give up ornament, such as mist and some of the rain and sparks, until it keeps up again. Nothing you need to see goes.

### Adding a weapon

1. Describe it in `js/data/weapons.js`: its numbers, its upgrades and its two evolved forms.
2. Write what it does in `js/sim/arsenal.js`.
3. Draw it in `js/render/arms.js` and its icon in `tools/art/icons.mjs`. In `js/render/blows.js`, say which element it strikes with and how its victims come apart.
4. Give it a sound in `js/audio/synth.js` and play it from `js/audio/mixer.js`.

### Adding an enemy

1. Describe it in `js/data/foes.js`, and say when it arrives in the file of its place, such as `js/data/parish.js`: under `arrivals` for the first five tides, and under `crowd` for the later ones of an endless night.
2. If it moves in a new way, add a brain to `js/sim/foes.js`, or to the file of its place beside it. Anything new it throws also needs an entry in `GT.hostiles` for the rules and in `GT.threats` for its looks and its warning.
3. Draw it in `tools/art/foes.mjs`, `tools/art/frozen.mjs` or `tools/art/promenade.mjs`, add it to `tools/art/build.mjs`, and rebuild the art.
4. List what falls off it in `js/render/blows.js`, choosing from the pieces in `tools/art/pieces.mjs`.
5. If it should lead tides of its own, add it to `kinds` in the file of its place with a line under `words.leads`, and give it a sky (`led` in `js/render/scenes.js`) and its weather (`brings`, beside it).

### Adding a place

Start from `js/data/places.js`, which lists everything a place has to say about itself, and from `js/data/hulks.js`, which says it. Then it needs a rule (`GT.lands`), a ground (`GT.grounds`), a scene (`GT.scenes`), a master (`GT.brains` and `GT.masters`), music and sounds (`GT.score.SUITES`), and a postcard (`tools/art/postcards.mjs` and `js/ui/postcards.js`). Then run the tests: they name whatever has been forgotten.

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

And for another place, on another difficulty:

```bash
node tests/balance.mjs 28 1 1 mile hard
```

Redraw every sprite:

```bash
node tools/art/build.mjs
```

The fonts have their own build scripts, `tools/art/build_font.py` and `tools/art/build_gothic.py`. They need Python with `fonttools` and `brotli`.

## Credits

The blackletter is [Jacquard 12 and Jacquard 24](https://fonts.google.com/specimen/Jacquard+12), with a redrawn capital O, under the SIL Open Font License (`assets/fonts/OFL.txt`). The logo began as New Rocker, also under that licence. Everything else, from the small lettering to the sprites, sounds and music, was made for this game.
