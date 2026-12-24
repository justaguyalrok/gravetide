// How hard the night is. Every place can be kept on any of these, ordinary nights and endless ones alike.
// Medium is the measure: the numbers in the other tables are its numbers, and these say what the rest make of them.
//
// health, named   how much the nameless can take, and everybody with a name
// harm, pace      how hard they hit, and how fast they come
// often, crowd    how much more often they arrive, and how many more there can be at once
// company         how many of each with a name come together
// temper          how many of its tempers the master has lost before it even arrives (of two)
// rest            how long it waits between one attack and the next. How long it warns you never changes.
// mend            what broth and a new level give back, and how long the lamps of the Mile burn
// worth           what their sea-glass is worth
// redraws         how many times the cards can be drawn again
// line            what it means, in a line. `back` takes its place once a morning has been seen on it,
//                 `begin` is said as the night begins, and `won` is what it adds to a morning
(function (GT) {
  'use strict';

  GT.difficulties = {
    easy: { name: 'Easy', line: 'Fewer of the dead, and softer blows.', health: 0.8, named: 0.7, harm: 0.6, pace: 0.92, often: 0.85, crowd: 0.85, company: 1, temper: 0, rest: 1.3, mend: 1.3, worth: 1.15, redraws: 3 },
    medium: { name: 'Medium', line: 'The night as it was meant to be kept.', health: 1, named: 1, harm: 1, pace: 1, often: 1, crowd: 1, company: 1, temper: 0, rest: 1, mend: 1, worth: 1, redraws: 2 },
    hard: { name: 'Hard', line: 'More of the dead, quicker and harder to put down.', health: 1.1, named: 1.2, harm: 1.2, pace: 1.03, often: 1.08, crowd: 1.05, company: 1, temper: 0, rest: 0.85, mend: 0.9, worth: 1, redraws: 1 },
    impossible: {
      name: 'Impossible', line: 'Everyone with a name comes twice. Nobody has come back.', back: 'Everyone with a name comes twice. Only you have come back.',
      begin: 'Nobody expects to see you again.', won: 'Nobody will believe you.',
      health: 1.35, named: 1.5, harm: 1.6, pace: 1.08, often: 1.2, crowd: 1.1, company: 2, temper: 1, rest: 0.65, mend: 0.6, worth: 1, redraws: 0,
    },
  };
  for (const id of Object.keys(GT.difficulties)) GT.difficulties[id].id = id;

  GT.difficultyOf = (id) => (Object.prototype.hasOwnProperty.call(GT.difficulties, id) ? GT.difficulties[id] : GT.difficulties.medium);
})(window.GT = window.GT || {});
