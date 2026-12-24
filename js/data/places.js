// The places where the lamp can be kept. Each has a file of its own, which adds itself to this list:
//
// name, motto   what it is called, and its rule in a line
// opens         what a player must have done to go there: { on, time, say }. `on` is a place; without it any will do.
// sea           share of it under water at each low and each high tide, in the first round and the later ones, and while the bell rings
// first, brood  who is about when the night begins, and what comes out of whatever bursts
// prop          what the supplies are in
// kinds         who can lead a tide in the later rounds of an endless night
// named, ring   the four who have names, and those who come up all round the keeper at once
// master        who walks when the bell rings
// arrivals      who comes, from when until when, how often (seconds between arrivals, start to end), and how many at once.
//               `pack` arrives together from one side; the rest are scattered around the edge of sight.
//               `most` is how many of them there can be at a time.
// crowd         the same for a later round. Whoever leads the tide comes GT.night.LEAD times as often, and everyone else a little less.
// moments       things that happen once in the first round
// land          its rule, one of GT.lands
// words         what is said there: mostly a title and a line under it. `tide` is what its tides are called. `lessons` are each given
//               once ever: `baskets` when the first supplies are left behind, any others when its land says that it is time (GT.lands: lesson)
(function (GT) {
  'use strict';

  GT.places = {};
  GT.placeOf = (id) => (Object.prototype.hasOwnProperty.call(GT.places, id) ? GT.places[id] : GT.places.parish);

  GT.everywhere = false; // whether every place is open, for somebody who only wants to look around

  // Whether somebody with these records may go there.
  GT.isOpen = function (place, records) {
    if (!place.opens || GT.everywhere) return true;
    const { on, time } = place.opens, books = on ? [records.places[on]] : [records, ...Object.values(records.places)];
    return books.some((b) => b && Math.max(b.bestTime, b.endless.bestTime) >= time);
  };
  GT.shut = (records) => Object.values(GT.places).filter((p) => !GT.isOpen(p, records));
})(window.GT = window.GT || {});
