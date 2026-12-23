// Every weapon, its upgrade path and its two evolutions.
//
// base      starting numbers
// upgrades  what a level can bring; each line lists the numbers it changes
//           ({ mul } or { add }) and how many times it may be taken
// light     what the weapon becomes when given to the Light
// deep      what it becomes when given to the Deep
//           set: overrides, mul: multipliers applied on top of earlier upgrades
//
// How each one behaves lives in sim/arsenal.js under the same id.
(function (GT) {
  'use strict';

  GT.MAX_WEAPON_LEVEL = 6;

  // Names for the numbers shown on cards.
  GT.STAT_LABELS = {
    damage: 'Damage', count: 'Number', area: 'Reach', cooldown: 'Cooldown', speed: 'Speed', arc: 'Width',
    duration: 'Lasts', chains: 'Chains', recall: 'Return damage', radius: 'Orbit',
  };

  GT.weapons = {
    lamp: {
      name: 'Keeper’s lamp',
      blurb: 'A beam that turns about you and sears whatever it crosses.',
      labels: { count: 'Beams', area: 'Length', speed: 'Turning' },
      base: { damage: 11, count: 1, area: 78, arc: 0.27, speed: 2.7, tick: 0.34, knock: 26 },
      upgrades: [
        { id: 'damage', name: 'Trimmed wick', max: 3, change: { damage: { mul: 1.32 } } },
        { id: 'length', name: 'Taller flame', max: 2, change: { area: { add: 18 } } },
        { id: 'speed', name: 'Oiled bearing', max: 2, change: { speed: { mul: 1.25 } } },
        { id: 'arc', name: 'Wider lens', max: 2, change: { arc: { mul: 1.35 } } },
        { id: 'beam', name: 'Second lens', max: 1, change: { count: { add: 1 } } },
      ],
      light: { name: 'The great light', blurb: 'Three beams reach the edge of the dark and set the drowned ablaze.', set: { count: 3 }, mul: { area: 1.7, damage: 1.65 } },
      deep: { name: 'Drowned lamp', blurb: 'A cold beam slows and weakens. The dead shed wisps that hunt the living dead.', set: {}, mul: { damage: 1.75, arc: 1.5, area: 1.2 } },
    },
    harpoon: {
      name: 'Whaler’s harpoon',
      blurb: 'Runs through a whole line of enemies, then is hauled back through them.',
      labels: { count: 'Harpoons', area: 'Range' },
      base: { damage: 15, count: 1, area: 165, cooldown: 1.55, speed: 400, recall: 0.5, knock: 60 },
      upgrades: [
        { id: 'damage', name: 'Whetted head', max: 3, change: { damage: { mul: 1.32 } } },
        { id: 'count', name: 'Another line', max: 2, change: { count: { add: 1 } } },
        { id: 'cooldown', name: 'Quick hands', max: 2, change: { cooldown: { mul: 0.8 } } },
        { id: 'recall', name: 'Back barbs', max: 1, change: { recall: { add: 0.6 } } },
      ],
      light: { name: 'Sunlance', blurb: 'Lances of daylight cross the whole shore and leave it burning.', set: { recall: 0, area: 430 }, mul: { damage: 1.9 } },
      deep: { name: 'Leviathan hook', blurb: 'Hooks drag everything they catch back to you, then burst.', set: { recall: 0.9 }, mul: { count: 1.5, damage: 1.3 } },
    },
    anchor: {
      name: 'Grave anchor',
      blurb: 'Swings a full circle on its chain and throws enemies back.',
      labels: { count: 'Anchors', area: 'Swing' },
      base: { damage: 28, count: 1, area: 54, cooldown: 1.9, speed: 11, size: 17, knock: 210 },
      upgrades: [
        { id: 'damage', name: 'More iron', max: 3, change: { damage: { mul: 1.32 } } },
        { id: 'area', name: 'Longer chain', max: 2, change: { area: { add: 12 } } },
        { id: 'cooldown', name: 'Rolling gait', max: 2, change: { cooldown: { mul: 0.8 } } },
        { id: 'count', name: 'Its twin', max: 1, change: { count: { add: 1 } } },
      ],
      light: { name: 'Forge anchor', blurb: 'White hot, and it never stops turning.', set: { cooldown: 0, speed: 6.4 }, mul: { area: 1.2, damage: 1.05 } },
      deep: { name: 'Dead man’s mooring', blurb: 'Every swing ends in a slam that stuns everything nearby.', set: {}, mul: { damage: 1.7 } },
    },
    storm: {
      name: 'Bottled storm',
      blurb: 'Lightning strikes at random and leaps from body to body.',
      labels: { count: 'Strikes' },
      base: { damage: 16, count: 1, chains: 3, area: 62, cooldown: 1.45, knock: 20 },
      upgrades: [
        { id: 'damage', name: 'Darker cloud', max: 3, change: { damage: { mul: 1.32 } } },
        { id: 'count', name: 'Loose cork', max: 2, change: { count: { add: 1 } } },
        { id: 'chains', name: 'Wet ground', max: 2, change: { chains: { add: 2 } } },
        { id: 'cooldown', name: 'Falling glass', max: 2, change: { cooldown: { mul: 0.82 } } },
      ],
      light: { name: 'Saint’s fire', blurb: 'Every body the lightning touches goes off like a flare.', set: {}, mul: { damage: 1.25 } },
      deep: { name: 'Black squall', blurb: 'A cloud hunts the thickest crowd and does not stop raining.', set: { cooldown: 0.16, count: 1, chains: 2 }, mul: { damage: 1.1 } },
    },
    keg: {
      name: 'Powder keg',
      blurb: 'Lobs a lit keg into the crowd.',
      labels: { count: 'Kegs', area: 'Blast' },
      base: { damage: 24, count: 1, area: 40, cooldown: 2.3, flight: 0.6, knock: 150 },
      upgrades: [
        { id: 'damage', name: 'Fine grain', max: 3, change: { damage: { mul: 1.32 } } },
        { id: 'area', name: 'Bigger barrel', max: 2, change: { area: { mul: 1.22 } } },
        { id: 'count', name: 'Spare keg', max: 2, change: { count: { add: 1 } } },
        { id: 'cooldown', name: 'Short fuse', max: 2, change: { cooldown: { mul: 0.82 } } },
      ],
      light: { name: 'Fireship', blurb: 'A burning hulk sails straight through the horde.', set: { cooldown: 4.8 }, mul: { damage: 1.4 } },
      deep: { name: 'Depth charge', blurb: 'Sinks first and drags the crowd in, then goes off.', set: {}, mul: { damage: 2.3, area: 1.45 } },
    },
    jelly: {
      name: 'Moon jellies',
      blurb: 'Circle you slowly. Their sting slows whatever it touches.',
      labels: { count: 'Jellies' },
      base: { damage: 13, count: 3, radius: 46, speed: 2.5, tick: 0.45, size: 11, knock: 34 },
      upgrades: [
        { id: 'count', name: 'Another moon', max: 3, change: { count: { add: 1 } } },
        { id: 'damage', name: 'Stronger sting', max: 3, change: { damage: { mul: 1.32 } } },
        { id: 'radius', name: 'Wider orbit', max: 2, change: { radius: { add: 10 } } },
        { id: 'speed', name: 'Spring tide', max: 1, change: { speed: { mul: 1.35 } } },
      ],
      light: { name: 'Halo of moons', blurb: 'Bright moons that throw darts of light as they turn.', set: {}, mul: { damage: 1.75, radius: 1.1 } },
      deep: { name: 'The bloom', blurb: 'What the jellies kill hatches into more of them, and those go hunting.', set: {}, mul: { damage: 2 } },
    },
    undertow: {
      name: 'Undertow',
      blurb: 'Opens a whirlpool of shadow that pulls enemies down.',
      labels: { count: 'Pools', area: 'Width' },
      base: { damage: 6, count: 1, area: 38, duration: 2.2, cooldown: 3.8, tick: 0.25, pull: 70 },
      upgrades: [
        { id: 'damage', name: 'Colder water', max: 3, change: { damage: { mul: 1.32 } } },
        { id: 'area', name: 'Wider mouth', max: 2, change: { area: { mul: 1.22 } } },
        { id: 'duration', name: 'Longer breath', max: 2, change: { duration: { add: 0.7 } } },
        { id: 'count', name: 'Second pool', max: 1, change: { count: { add: 1 } } },
      ],
      light: { name: 'Moonwell', blurb: 'The pool follows you, burns what enters it and mends you as it feeds.', set: { cooldown: 0, count: 1 }, mul: { area: 1.6, damage: 2.5 } },
      deep: { name: 'Maw of the deep', blurb: 'It has teeth now. It closes on whatever is left inside.', set: {}, mul: { area: 1.3, damage: 1.2 } },
    },
    gull: {
      name: 'Pale gulls',
      blurb: 'Spectral birds that pick a victim, dive, and wheel round for another.',
      labels: { count: 'Gulls' },
      base: { damage: 14, count: 2, speed: 245, area: 190, knock: 45 },
      upgrades: [
        { id: 'count', name: 'One more beak', max: 3, change: { count: { add: 1 } } },
        { id: 'damage', name: 'Hungry season', max: 3, change: { damage: { mul: 1.32 } } },
        { id: 'speed', name: 'Following wind', max: 2, change: { speed: { mul: 1.22 } } },
      ],
      light: { name: 'The albatross', blurb: 'One vast bird crosses and recrosses the shore. Nothing stops it.', set: { count: 1, speed: 330 }, mul: { damage: 6 } },
      deep: { name: 'Murmuration', blurb: 'A dark flock that grows with every kill.', set: {}, mul: { count: 1.6, damage: 1 } },
    },
  };

  for (const id of Object.keys(GT.weapons)) GT.weapons[id].id = id;
})(window.GT = window.GT || {});
