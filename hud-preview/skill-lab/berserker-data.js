/* Berserker (Arctron Warrior, two-handed axe): everything the skill lab needs to know about this job.
 * PLACEHOLDER = every number of damage, HP, healing and cooldown here is made up for the lab. The design (NOVUS Master Core System v2.8, 04.2) has no final numbers yet.
 * Times inside `clip` are clip seconds. Another job gets its own file like this one and its own page. */
export const BERSERKER = {
  job: 'Berserker', title: 'Berserker Skill Lab', cls: 'warrior',
  sets: { 1: 'axe32', 32: 'axe32', 42: 'axe42', 55: 'axe55' }, // axe worn with each set (there is no Axe 1)
  show: ['42'], // sets with a button on the page; the first one is worn at the start. The others keep their data and come back when they are listed here
  hero: { hp: 5200 }, // PLACEHOLDER
  /** place = [x, z] in metres from the hero, z+ = toward the camera. every / first = seconds between blows and before the first one. */
  enemies: [
    { name: 'Dummy A', hp: 3200, atk: 90, size: 1, place: [2.25, 1.3], every: 4.2, first: 2.2 }, // PLACEHOLDER
    { name: 'Dummy B', hp: 3200, atk: 90, size: 1, place: [2.8, 0.1], every: 4.2, first: 3.4 }, // PLACEHOLDER
    { name: 'Dummy C', hp: 3200, atk: 90, size: 1, place: [1.15, -1.95], every: 4.2, first: 4.6 }, // PLACEHOLDER
    { name: 'Boss Dummy', hp: 42000, atk: 260, size: 1.45, boss: true, place: [3.3, -1.5], every: 5.6, first: 5.2 }, // PLACEHOLDER
  ],
  skills: [
    {
      id: 'cleave', name: 'Devastating Cleave', key: '1', icon: 'cleave', ready: true,
      text: 'Cut right, cut left, then a leaping chop with a shockwave. Bonus damage on staggered targets.',
      cooldown: 7, spread: 0.08, staggerBonus: 0.5, // PLACEHOLDER
      clip: { name: 'cleave', move: { label: 'Devastating Cleave', rate: 1, into: 0.16, out: 0.25, hits: [0.605, 0.955, 1.95], slide: 1, crisp: 2 } },
      look: 'axe', charge: [0.16, 0.46],
      /** Parts in order. cut = seconds in which the axe draws its sheet; hit = its heaviest moment. A flat cut hits each dummy when the axe passes it, up to `reach` metres.
       *  slam: hits everybody as its ring runs over them, up to `reach` metres from the blade. */
      cuts: [
        { cut: [0.485, 0.76], hit: 0.605, reach: 2.9, damage: 240, hitstop: 0.06, nextStop: 0.02, shake: 0.06 }, // damage: PLACEHOLDER
        { cut: [0.85, 1.1], hit: 0.955, reach: 2.9, damage: 280, hitstop: 0.07, nextStop: 0.02, shake: 0.08 }, // damage: PLACEHOLDER
        { cut: [1.79, 1.955], hit: 1.955, slam: true, reach: 3.2, damage: 760, hitstop: 0.17, nextStop: 0, shake: 0.24 }, // damage: PLACEHOLDER
      ],
      cling: 1.36, leap: 1.47, // the blade flashes; the feet leave the ground
    },
    {
      id: 'reaver', name: 'Blood Reaver', key: '2', icon: 'reaver', ready: true,
      text: 'One heavy hit on a single target. Part of the damage returns as HP.',
      cooldown: 9, spread: 0.08, // PLACEHOLDER
      clip: { name: 'reaver', move: { label: 'Blood Reaver', rate: 1, into: 0.17, out: 0.25, hits: [0.9], slide: 1, crisp: 2 } },
      look: 'blood', charge: [0.22, 0.58], cling: 0.58, leap: 0.68,
      /** single: hits only the dummy where the axe lands. */
      cuts: [{ cut: [0.77, 0.93], hit: 0.905, single: true, reach: 3.4, damage: 1150, hitstop: 0.2, nextStop: 0, shake: 0.26 }], // damage: PLACEHOLDER
      /** share = part of the real damage that returns as HP. flow = seconds in which the energy runs, tear = the axe comes out, heal = seconds in which the HP arrives. */
      drain: { share: 0.35, flow: [0.92, 1.95], tear: 1.44, heal: [1.2, 1.8] }, // share: PLACEHOLDER
    },
    {
      id: 'resolve', name: 'Iron Resolve', key: '3', icon: 'resolve', ready: true,
      text: 'Guard stance. Blocked damage gives recovery energy, which returns as HP when the guard ends.',
      cooldown: 10, // PLACEHOLDER
      clip: { name: 'resolve', push: ['resolve-near', 'resolve-far'], move: { label: 'Iron Resolve', rate: 1, into: 0.16, out: 0.25, hits: [], slide: 0, crisp: 2 } },
      look: 'iron', charge: [9, 9], cuts: [],
      /** stamp = the front foot lands; up / down = seconds between which blows are blocked. blows = moments at which a hammer lands on the shaft; the last one belongs to the Boss while it stands.
       *  block = part of a blow that is taken away; the same amount goes into the energy meter (never above `max`). share = part of the energy that comes back as HP in the seconds `heal`. Energy as HP is OUR ASSUMPTION, the design does not say it. */
      guard: { stamp: 0.34, up: 0.36, down: 3.74, blows: [0.98, 1.52, 2.06, 2.6, 3.2], block: 0.8, max: 600, release: 3.9, heal: [3.92, 4.3], share: 1 }, // block, max, share: PLACEHOLDER
    },
    {
      id: 'breaker', name: 'Worldbreaker', key: '4', icon: 'breaker', ultimate: true, ready: true,
      text: 'Ultimate. Ground slam with a large shockwave. Knocks normal targets down; the Boss stays on its feet.',
      cooldown: 24, spread: 0.06, // PLACEHOLDER. No ultimate gauge: the design does not mention one, so a long cooldown is all that holds it back
      clip: { name: 'breaker', move: { label: 'Worldbreaker', rate: 1, into: 0.17, out: 0.25, hits: [2.465], slide: 1, crisp: 2 } },
      look: 'gold', charge: [9, 9], leap: 1.63,
      /** front = speed of the shock wall in metres per second; every dummy is hit when the wall reaches it. push / stagger = how hard it is thrown back and for how many seconds it is staggered. knock = seconds a normal dummy is off its feet, falling and getting up included (NOVUS 04.2: knockdown on normal enemies, damage on a boss); shorter than the stagger, so it never strikes from the ground. */
      cuts: [{ cut: [2.18, 2.47], hit: 2.465, slam: true, reach: 6.5, front: 10, damage: 2100, push: 2.4, stagger: 2.6, knock: 2, hitstop: 0.24, nextStop: 0, shake: 0.4 }], // damage, push, stagger, knock: PLACEHOLDER
      /** gather = seconds in which the power runs into the axe and the body, hang = the glint at the highest point, stuck = the axe stands in the ground (goes in from the first to the second moment, held as at `as`, comes out from the third to the fourth; `down` = metres deeper than the clip has it), tear = the axe comes free, close = the ground sinks back. pull = how far the camera draws back (part of the picture). */
      quake: { gather: [0.42, 1.6], hang: 1.98, stuck: { at: [2.41, 2.46, 3.3, 3.42], as: 2.7, down: 0.05 }, tear: 3.44, close: [3.5, 4.34], pull: 0.16 },
    },
  ],
  passives: [
    /** leech: share = part of the real damage of every hit that comes back as HP, `flight` seconds after the hit. Blood Reaver's own drain is counted apart and comes on top, outside the limit. cap = most HP one blow may give back, all its targets together (NOVUS 04.2: "dengan batas balancing"). */
    { id: 'hunger', name: 'Battle Hunger', text: 'Part of damage dealt becomes HP.', leech: { share: 0.04, flight: 0.5, cap: 150 } }, // share, cap: PLACEHOLDER
    /** tough: hp = added to the max HP, resist = part of every blow taken that is removed. Iron Resolve blocks first, the resistance lowers what is left. */
    { id: 'body', name: 'Unyielding Body', text: 'More max HP and resistance.', tough: { hp: 0.2, resist: 0.15 } }, // PLACEHOLDER
    /** stack: one stack per blow that lands, however many targets it strikes; the blow itself uses the stacks built before it. crit = more Critical Rate per stack (NOVUS v2.8, 04.2: "Attack Speed or Critical Rate"; the user chose Critical Rate, 2026-12-26), rolled for every target. power = damage of a critical hit. The hero has no Critical Rate of his own here.
     *  window = seconds without a hit before the stacks begin to fall, fade = seconds between two falling stacks. */
    { id: 'rhythm', name: "Executioner's Rhythm", text: 'Consecutive hits build stacks.', stack: { max: 5, crit: 0.05, power: 1.5, window: 4, fade: 0.5 } }, // PLACEHOLDER
  ],
}
