// The Drowned Parish: churchyard, black sand, and a sea that climbs higher with every tide.
(function (GT) {
  'use strict';

  GT.places.parish = {
    id: 'parish',
    name: 'The Drowned Parish',
    motto: 'High water quickens the dead.',
    opens: null,
    sea: { low: [0.08, 0.12, 0.17, 0.23, 0.3], high: [0.36, 0.45, 0.54, 0.64, 0.76], lower: [0.2, 0.27, 0.34], higher: [0.66, 0.76, 0.86], ringing: 0.62 },
    land: 'shore',
    first: 'drowned',
    brood: 'skitter',
    prop: 'creel',
    kinds: ['drowned', 'skitter', 'eel', 'brute', 'chorister', 'jelly'],
    named: ['bosun', 'oldbrute', 'choirmaster', 'matriarch'],
    ring: 'jelly',
    master: 'belfry',

    arrivals: [
      { foe: 'drowned', from: 0, to: 600, every: [0.8, 0.26], size: [1, 3] },
      { foe: 'drowned', from: 16, to: 600, every: [13, 7], size: [10, 30], pack: true },
      { foe: 'skitter', from: 42, to: 600, every: [12, 7], size: [12, 34], pack: true },
      { foe: 'eel', from: 132, to: 600, every: [4.8, 1.3], size: [1, 2] },
      { foe: 'brute', from: 190, to: 600, every: [11, 2.6], size: [1, 2] },
      { foe: 'chorister', from: 250, to: 600, every: [6, 2.2], size: [1, 2] },
      { foe: 'jelly', from: 330, to: 600, every: [4, 1.5], size: [2, 4] },
      { foe: 'drowned', from: 612, to: 2400, every: [2.2, 1.2], size: [1, 2] },
      { foe: 'skitter', from: 625, to: 2400, every: [16, 10], size: [6, 10], pack: true },
    ],
    crowd: [
      { foe: 'drowned', from: 0, to: 360, every: [0.34, 0.26], size: [1, 3] },
      { foe: 'drowned', from: 4, to: 360, every: [9, 7], size: [24, 30], pack: true },
      { foe: 'skitter', from: 8, to: 360, every: [9, 7], size: [24, 34], pack: true },
      { foe: 'eel', from: 3, to: 360, every: [1.9, 1.3], size: [1, 2] },
      { foe: 'brute', from: 5, to: 360, every: [3.4, 2.6], size: [1, 2] },
      { foe: 'chorister', from: 4, to: 360, every: [3, 2.2], size: [1, 2] },
      { foe: 'jelly', from: 2, to: 360, every: [2, 1.5], size: [2, 4] },
      { foe: 'drowned', from: 372, to: 2160, every: [2.2, 1.2], size: [1, 2] },
      { foe: 'skitter', from: 385, to: 2160, every: [16, 10], size: [6, 10], pack: true },
    ],
    moments: [
      { at: 96, foe: 'thief' },
      { at: 120, foe: 'bosun' },
      { at: 236, foe: 'thief' },
      { at: 240, foe: 'oldbrute' },
      { at: 300, foe: 'jelly', ring: 26 },
      { at: 360, foe: 'choirmaster' },
      { at: 420, foe: 'jelly', ring: 32 },
      { at: 436, foe: 'thief' },
      { at: 480, foe: 'matriarch' },
      { at: 508, foe: 'matriarch' },
      { at: 535, foe: 'jelly', ring: 38 },
      { at: 600, foe: 'belfry' },
    ],

    words: {
      tide: 'tide',
      begin: ['The first tide', 'Keep your lamp lit until morning.'],
      forever: ['An endless night', 'No morning comes to this one.'],
      ebb: ['The tide goes out', 'The %s will come higher.'], // %s: which tide is next
      last: ['The tide goes out', 'The last is the highest.'],
      next: ['The tide goes out', 'After this one, the bell.'],
      lessons: { baskets: 'The tide has gone out and left baskets on the sand. Walk your weapons over them.' },
      // For everyone who arrives with a name...
      arrive: {
        bosun: ['The bosun', 'Still short of a crew.'],
        oldbrute: ['Old barnacle', 'When it lifts itself, get clear.'],
        choirmaster: ['The choirmaster', 'The choir is one voice short.'],
        matriarch: ['The matriarch', 'Those eels were her children.'],
        thief: ['A pearl thief', 'Catch it before it slips away.'],
        jelly: ['Corpse lanterns', 'They have you ringed. Break out.'],
        belfry: ['Old Belfry', 'It has come to ring you in.'],
      },
      // ...and in an endless night they come back, and bring company.
      company: {
        bosun: ['bosuns', 'Now they have a crew.'],
        oldbrute: ['old barnacles', 'When they lift themselves, get clear.'],
        choirmaster: ['choirmasters', 'They cannot agree on the tune.'],
        matriarch: ['matriarchs', 'The whole family has come.'],
      },
      again: ['It has put itself back together.', 'It remembers you.', 'It is not tired. Are you?'],
      // Every tide after the fifth is led by somebody.
      leads: {
        drowned: 'Every grave along the coast is empty.',
        skitter: 'The wrack has grown legs.',
        eel: 'Keep an eye on the shallows.',
        brute: 'Heavy feet, and a great many of them.',
        chorister: 'The choir is at full strength.',
        jelly: 'Lanterns, as far as you can see.',
      },
      stirs: ['It is cracking', 'Do not let up.'],
      fallen: ['The bell is silent', 'But that is not the morning.'],
      silent: ['Silent again', 'No morning. It will be back.'],
      dawn: ['Morning', 'The bell is silent.'],
      still: 'with the bell still ringing', // how a night was lost to the master, or with it about
      leave: 'You leave the shore to the tide.',
      tally: 'Bells silenced',
      won: 'Old Belfry is down, and the sea has gone back to where it belongs.',
    },
  };
})(window.GT = window.GT || {});
