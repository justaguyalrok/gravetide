// What is new in the game, the newest update first. The title screen leads to it, and whoever has played before is shown it
// once after each update.
//
// Add an update here at the top whenever the public game is brought up to date, with the day on which that happens. Keep it
// short. If it brings a new place, name it under `places`, and its picture is shown.
(function (GT) {
  'use strict';

  GT.news = [
    {
      date: '24 December 2026',
      title: 'Two new places, four difficulties',
      places: ['hulks', 'mile'],
      lines: [
        'Both open as you play: the ice first, then the Mile.',
        'Every place can be played on Easy, Medium, Hard or Impossible. Medium is the game as it was.',
        'Fixed: a flare at the very start of a night could stop the game, and the arrow keys skipped some buttons.',
      ],
    },
    {
      date: '23 December 2026',
      title: 'Endless night and new effects',
      lines: [
        'Endless night: morning never comes, and the tides go on until you fall.',
        'Old Belfry returns again and again, harder to break each time.',
        'All eight weapons look new in each of their forms, and every tide has its own weather and light.',
      ],
    },
    {
      date: '23 December 2026',
      title: 'First version',
      lines: [
        'Five tides on the shore of a drowned parish, and Old Belfry at the end of them.',
        'Eight weapons, each with two forms to change into, and ten charms.',
      ],
    },
  ];
})(window.GT = window.GT || {});
