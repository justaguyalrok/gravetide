// Keeps pace on slow machines: watches how long the pictures take, and says how much of the
// ornament to give up. Only what is for show is ever thinned out, never the game.
(function (GT) {
  'use strict';

  const LATE = 0.0205; // seconds between two pictures. Any longer, and the second one came late
  const BUSY = 0.0065; // if the game needed less than this, it is not the game that is slow
  const WEIGHT = 7, ENOUGH = 420; // a late picture counts seven, a timely one takes one off again: more than one in eight is too many

  class Pace {
    constructor() {
      this.level = 0; // 0 everything, 1 less of it, 2 the least
      this.late = 0;
      this.fine = 0; // seconds without trouble
      this.wary = 20; // how many of those before anything is put back; longer each time
    }
    // gap: seconds since the last picture. work: how many of them the game itself needed.
    step(gap, work) {
      const late = gap > LATE && work > BUSY;
      this.late = Math.max(0, this.late + (late ? WEIGHT : -1));
      this.fine = late ? Math.max(0, this.fine - 1) : this.fine + gap;
      if (this.late > ENOUGH && this.level < 2) { this.level++; this.late = this.fine = 0; }
      else if (this.fine > this.wary && this.level > 0) { this.level--; this.late = this.fine = 0; this.wary *= 2; }
      return this.level;
    }
  }

  GT.Pace = Pace;
})(window.GT = window.GT || {});
