// Passive finds. `stat` is the player number they feed; `per` is what each level adds.
(function (GT) {
  'use strict';

  GT.MAX_CHARM_LEVEL = 5;

  const pct = (v) => `+${Math.round(v * 100)}%`;

  GT.charms = {
    powder: { name: 'Dry powder', blurb: 'All weapons hit harder.', stat: 'might', per: 0.12, show: pct, label: 'Damage' },
    glass: { name: 'Watch glass', blurb: 'Weapons recover sooner.', stat: 'haste', per: 0.09, show: pct, label: 'Haste' },
    spyglass: { name: 'Spyglass', blurb: 'Everything reaches further.', stat: 'area', per: 0.09, show: pct, label: 'Reach' },
    boots: { name: 'Sea boots', blurb: 'You move faster.', stat: 'move', per: 0.07, show: pct, label: 'Speed' },
    compass: { name: 'Lodestone', blurb: 'Sea-glass comes to you from further away.', stat: 'pickup', per: 0.3, show: pct, label: 'Pull' },
    oilskin: { name: 'Tarred oilskin', blurb: 'Every blow lands softer.', stat: 'armour', per: 1.5, show: (v) => `−${v}`, label: 'Damage taken' },
    kettle: { name: 'Galley kettle', blurb: 'More health, and it slowly comes back.', stat: 'vigour', per: 1, show: (v) => `+${v * 12}`, label: 'Health', also: { show: (v) => `${(v * 0.25).toFixed(2)}/s`, label: 'Healing' } },
    knuckle: { name: 'Saint’s knuckle', blurb: 'More blows strike true for double damage.', stat: 'crit', per: 0.07, show: pct, label: 'Critical chance' },
    ledger: { name: 'Keeper’s log', blurb: 'You learn more from every shard.', stat: 'wisdom', per: 0.08, show: pct, label: 'Experience' },
    wick: { name: 'Spare wick', blurb: 'Your flare returns sooner and burns brighter.', stat: 'flare', per: 0.16, show: pct, label: 'Flare' },
  };

  for (const id of Object.keys(GT.charms)) GT.charms[id].id = id;
})(window.GT = window.GT || {});
