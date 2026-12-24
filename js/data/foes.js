// The dead of every place.
//
// r      body radius           mass  how hard it is to shove, and how heavy on the ice
// swim   speed multiplier while standing in water
// brain  behaviour, in sim/foes.js, sim/frozen.js and sim/promenade.js
// xp     sea-glass it leaves behind
// swims, floats   at home in open water, or above it
// ghost  goes through the others instead of pushing them aside
// last   what it does when it is struck down, one of GT.lasts
(function (GT) {
  'use strict';

  GT.foes = {
    // The Drowned Parish
    drowned: { name: 'The drowned', hp: 10, speed: 38, damage: 8, r: 8, mass: 1, xp: 1, swim: 1.3, brain: 'walk', sprite: 'drowned', variants: 3, shadow: 18, fps: 9, eyes: 26 },
    skitter: { name: 'Wrack skitter', hp: 5, speed: 66, damage: 5, r: 7, mass: 0.5, xp: 1, swim: 1, brain: 'scuttle', sprite: 'skitter', shadow: 18, fps: 16, eyes: 11 },
    brute: { name: 'Barnacled brute', hp: 85, speed: 27, damage: 18, r: 17, mass: 7, xp: 8, swim: 1.15, brain: 'walk', sprite: 'brute', shadow: 40, fps: 7, brood: 3, eyes: 33 },
    chorister: { name: 'Drowned chorister', hp: 24, speed: 34, damage: 9, r: 8, mass: 1.2, xp: 4, swim: 1, brain: 'sing', sprite: 'chorister', shadow: 18, fps: 8, range: 150, shot: 9, eyes: 30 },
    eel: { name: 'Grave eel', hp: 23, speed: 46, damage: 11, r: 9, mass: 1.4, xp: 4, swim: 1.35, brain: 'lunge', sprite: 'eel', shadow: 40, fps: 11, eyes: 12 },
    jelly: { name: 'Corpse lantern', hp: 17, speed: 40, damage: 9, r: 9, mass: 0.8, xp: 2, swim: 1.2, ghost: true, brain: 'pulse', sprite: 'jelly', shadow: 18, fps: 9, eyes: 24, floats: 6 },

    bosun: { name: 'The bosun', hp: 760, speed: 38, damage: 16, r: 13, mass: 14, xp: 0, swim: 1.2, brain: 'duel', sprite: 'bosun', shadow: 26, fps: 9, elite: true, hoard: 16, eyes: 40 },
    oldbrute: { name: 'Old barnacle', hp: 2700, speed: 27, damage: 24, r: 23, mass: 40, xp: 0, swim: 1.1, brain: 'stomp', sprite: 'oldbrute', shadow: 60, fps: 6, elite: true, hoard: 20, brood: 8, eyes: 44 },
    choirmaster: { name: 'The choirmaster', hp: 4600, speed: 36, damage: 16, r: 12, mass: 14, xp: 0, swim: 1, brain: 'conduct', sprite: 'choirmaster', shadow: 26, fps: 8, elite: true, hoard: 24, range: 135, shot: 13, eyes: 44 },
    matriarch: { name: 'The matriarch', hp: 4400, speed: 56, damage: 22, r: 14, mass: 16, xp: 0, swim: 1.25, brain: 'lunge', sprite: 'matriarch', shadow: 60, fps: 11, elite: true, hoard: 16, eyes: 18 },

    belfry: { name: 'Old Belfry', hp: 38000, speed: 34, damage: 18, r: 40, mass: 400, xp: 0, swim: 1, brain: 'boss', sprite: null, shadow: 110, fps: 9, boss: true, hoard: 60, eyes: 0 },

    // The Winter Hulks. heat: how fast it thaws what it stands on; chills: for how many seconds a touch slows
    winterer: { name: 'The overwintered', hp: 10, speed: 37, damage: 8, r: 8, mass: 1, xp: 1, swim: 1, brain: 'walk', sprite: 'winterer', variants: 3, shadow: 18, fps: 8, eyes: 26 },
    haniver: { name: 'Jenny haniver', hp: 5, speed: 66, damage: 5, r: 7, mass: 0.5, xp: 1, swim: 1, swims: true, brain: 'scuttle', sprite: 'haniver', shadow: 18, fps: 15, eyes: 11 },
    trypot: { name: 'Try-pot bearer', hp: 95, speed: 28, damage: 18, r: 17, mass: 7, xp: 8, swim: 1, heat: 0.034, last: 'spill', brain: 'walk', sprite: 'trypot', shadow: 40, fps: 7, eyes: 34 },
    harpooner: { name: 'Dead harpooner', hp: 24, speed: 34, damage: 9, r: 8, mass: 1.2, xp: 4, swim: 1, brain: 'aim', sprite: 'harpooner', shadow: 18, fps: 8, range: 165, shot: 11, eyes: 28 },
    narwhal: { name: 'Hollow narwhal', hp: 22, speed: 58, damage: 12, r: 11, mass: 3, xp: 4, swim: 1, swims: true, ghost: true, brain: 'lurk', sprite: 'narwhal', shadow: 40, fps: 10, eyes: 16 },
    breath: { name: 'Last breath', hp: 17, speed: 40, damage: 8, r: 9, mass: 0.8, xp: 2, swim: 1, chills: 1.4, ghost: true, brain: 'pulse', sprite: 'breath', shadow: 18, fps: 8, eyes: 24, floats: 7 },

    flenser: { name: 'The flenser', hp: 760, speed: 37, damage: 16, r: 13, mass: 14, xp: 0, swim: 1, brain: 'sweep', sprite: 'flenser', shadow: 26, fps: 8, elite: true, hoard: 16, eyes: 40 },
    whitebear: { name: 'The white bear', hp: 2700, speed: 42, damage: 22, r: 21, mass: 40, xp: 0, swim: 1, brain: 'charge', sprite: 'whitebear', shadow: 60, fps: 9, elite: true, hoard: 20, eyes: 30 },
    figurehead: { name: 'The figurehead', hp: 4600, speed: 36, damage: 16, r: 12, mass: 14, xp: 0, swim: 1, brain: 'broadside', sprite: 'figurehead', shadow: 26, fps: 8, elite: true, hoard: 24, range: 140, shot: 13, eyes: 44 },
    unicorn: { name: 'The old unicorn', hp: 4400, speed: 84, damage: 22, r: 17, mass: 16, xp: 0, swim: 1, swims: true, ghost: true, brain: 'lurk', sprite: 'unicorn', shadow: 60, fps: 10, elite: true, hoard: 16, eyes: 22 },

    patience: { name: 'The Patience', hp: 42000, speed: 62, damage: 18, shot: 14, r: 40, mass: 400, xp: 0, swim: 1, brain: 'patience', sprite: null, shadow: 110, fps: 9, boss: true, hoard: 60, eyes: 0 },

    // The Unlit Mile. route: it keeps to its way, however far that leads
    stroller: { name: 'The stroller', hp: 11, speed: 37, damage: 8, r: 8, mass: 1, xp: 1, swim: 1, brain: 'walk', sprite: 'stroller', variants: 3, shadow: 18, fps: 8, eyes: 27 },
    moth: { name: 'Mantle moth', hp: 6, speed: 64, damage: 5, r: 7, mass: 0.5, xp: 1, swim: 1, brain: 'flit', sprite: 'moth', shadow: 14, fps: 16, eyes: 12, floats: 10 },
    machine: { name: 'Bathing machine', hp: 90, speed: 27, damage: 18, r: 17, mass: 7, xp: 8, swim: 1.1, brain: 'walk', sprite: 'machine', shadow: 40, fps: 6, brood: 3, eyes: 34 },
    photographer: { name: 'Dead photographer', hp: 24, speed: 34, damage: 9, r: 8, mass: 1.2, xp: 4, swim: 1, brain: 'pose', sprite: 'photographer', shadow: 18, fps: 8, range: 150, shot: 10, eyes: 28 },
    rider: { name: 'Ghost rider', hp: 22, speed: 58, damage: 12, r: 9, mass: 1.8, xp: 4, swim: 1, brain: 'ride', sprite: 'rider', shadow: 26, fps: 12, eyes: 38 },
    balloon: { name: 'Lost balloon', hp: 19, speed: 38, damage: 8, r: 9, mass: 0.6, xp: 2, swim: 1, ghost: true, last: 'pop', brain: 'drift', sprite: 'balloon', variants: 3, shadow: 14, fps: 6, eyes: 26, floats: 8 },

    apprentice: { name: 'The apprentice', hp: 760, speed: 38, damage: 14, r: 12, mass: 12, xp: 0, swim: 1, brain: 'vault', sprite: 'apprentice', shadow: 26, fps: 10, elite: true, hoard: 16, eyes: 38 },
    omnibus: { name: 'The last omnibus', hp: 2700, speed: 40, damage: 20, r: 23, mass: 60, xp: 0, swim: 1, ghost: true, route: true, brain: 'omnibus', sprite: 'omnibus', shadow: 90, fps: 12, elite: true, hoard: 20, eyes: 50 },
    clairvoyant: { name: 'The clairvoyant', hp: 4600, speed: 36, damage: 16, r: 12, mass: 14, xp: 0, swim: 1, brain: 'deal', sprite: 'clairvoyant', shadow: 26, fps: 8, elite: true, hoard: 24, range: 140, shot: 13, eyes: 40 },
    galloper: { name: 'The galloper', hp: 4400, speed: 60, damage: 22, r: 16, mass: 16, xp: 0, swim: 1, brain: 'gallop', sprite: 'galloper', shadow: 60, fps: 10, elite: true, hoard: 16, eyes: 34 },

    lamplighter: { name: 'The Lamplighter', hp: 49000, speed: 40, damage: 18, r: 34, mass: 400, xp: 0, swim: 1, brain: 'lamplighter', sprite: null, shadow: 90, fps: 9, boss: true, hoard: 60, eyes: 0, last: 'lamps' },

    // Everywhere
    thief: { name: 'Pearl thief', hp: 110, speed: 96, damage: 0, r: 9, mass: 1, xp: 0, swim: 1, swims: true, brain: 'flee', sprite: 'thief', shadow: 26, fps: 18, rare: true, hoard: 14, eyes: 16 },
    // Scenery with a use: break them open for supplies.
    creel: { name: 'Creel', hp: 1, speed: 0, damage: 0, r: 9, mass: 1000, xp: 0, swim: 1, brain: 'still', sprite: 'creel', shadow: 18, fps: 1, prop: true, eyes: 8 },
    cask: { name: 'Cask', hp: 1, speed: 0, damage: 0, r: 9, mass: 1000, xp: 0, swim: 1, brain: 'still', sprite: 'cask', shadow: 18, fps: 1, prop: true, eyes: 8 },
    hamper: { name: 'Hamper', hp: 1, speed: 0, damage: 0, r: 9, mass: 1000, xp: 0, swim: 1, brain: 'still', sprite: 'hamper', shadow: 18, fps: 1, prop: true, eyes: 8 },
  };

  for (const id of Object.keys(GT.foes)) GT.foes[id].id = id;
})(window.GT = window.GT || {});
