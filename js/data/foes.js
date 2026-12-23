// The drowned and their neighbours.
//
// r      body radius           mass  how hard it is to shove
// swim   speed multiplier while standing in water
// brain  behaviour in sim/foes.js
// xp     sea-glass it leaves behind
// sturdy health does not grow with the night
(function (GT) {
  'use strict';

  GT.foes = {
    drowned: { name: 'The drowned', hp: 10, speed: 38, damage: 8, r: 8, mass: 1, xp: 1, swim: 1.3, brain: 'walk', sprite: 'drowned', shadow: 18, fps: 9, eyes: 26 },
    skitter: { name: 'Wrack skitter', hp: 5, speed: 66, damage: 5, r: 7, mass: 0.5, xp: 1, swim: 1, brain: 'scuttle', sprite: 'skitter', shadow: 18, fps: 16, eyes: 11 },
    brute: { name: 'Barnacled brute', hp: 85, speed: 27, damage: 18, r: 17, mass: 7, xp: 8, swim: 1.15, brain: 'walk', sprite: 'brute', shadow: 40, fps: 7, brood: 3, eyes: 33 },
    chorister: { name: 'Drowned chorister', hp: 24, speed: 34, damage: 9, r: 8, mass: 1.2, xp: 4, swim: 1, brain: 'sing', sprite: 'chorister', shadow: 18, fps: 8, range: 150, shot: 9, eyes: 30 },
    eel: { name: 'Grave eel', hp: 23, speed: 46, damage: 11, r: 9, mass: 1.4, xp: 4, swim: 1.35, brain: 'lunge', sprite: 'eel', shadow: 40, fps: 11, eyes: 12 },
    jelly: { name: 'Corpse lantern', hp: 17, speed: 40, damage: 9, r: 9, mass: 0.8, xp: 2, swim: 1.2, brain: 'pulse', sprite: 'jelly', shadow: 18, fps: 9, eyes: 24, floats: 6 },
    thief: { name: 'Pearl thief', hp: 110, speed: 96, damage: 0, r: 9, mass: 1, xp: 0, swim: 1, brain: 'flee', sprite: 'thief', shadow: 26, fps: 18, rare: true, hoard: 14, eyes: 16 },

    bosun: { name: 'The bosun', sturdy: true, hp: 760, speed: 38, damage: 16, r: 13, mass: 14, xp: 0, swim: 1.2, brain: 'duel', sprite: 'bosun', shadow: 26, fps: 9, elite: true, hoard: 16, eyes: 40 },
    oldbrute: { name: 'Old barnacle', sturdy: true, hp: 2700, speed: 27, damage: 24, r: 23, mass: 40, xp: 0, swim: 1.1, brain: 'stomp', sprite: 'oldbrute', shadow: 60, fps: 6, elite: true, hoard: 20, brood: 8, eyes: 44 },
    choirmaster: { name: 'The choirmaster', sturdy: true, hp: 4600, speed: 36, damage: 16, r: 12, mass: 14, xp: 0, swim: 1, brain: 'conduct', sprite: 'choirmaster', shadow: 26, fps: 8, elite: true, hoard: 24, range: 135, shot: 13, eyes: 44 },
    matriarch: { name: 'The matriarch', sturdy: true, hp: 4400, speed: 56, damage: 22, r: 14, mass: 16, xp: 0, swim: 1.25, brain: 'lunge', sprite: 'matriarch', shadow: 60, fps: 11, elite: true, hoard: 16, eyes: 18 },

    belfry: { name: 'Old Belfry', sturdy: true, hp: 38000, speed: 34, damage: 18, r: 40, mass: 400, xp: 0, swim: 1, brain: 'boss', sprite: null, shadow: 110, fps: 9, boss: true, hoard: 60, eyes: 0 },
  };

  for (const id of Object.keys(GT.foes)) GT.foes[id].id = id;
})(window.GT = window.GT || {});
