export const HOUSE_W = 176;

export const HOUSE_H = 84;

export const G = HOUSE_H - 1;

export const OX = 44;

interface HouseSpots {
  door: number;
  top: number;
  smoke: [number, number] | null;
  lights: [number, number, number][];
}

type Level = {
  level: number;
  name: string;
  perk: string;
  blurb: string;
  spots: HouseSpots;
  grounds?: [number, number, number][];
};

const LEVELS: Level[] = [
  {
    level: 1,
    name: "Driftwood Shed",
    perk: "Ore sells at the usual price.",
    blurb: "The reeve gave you a sheet of tin. You built the rest of the shed from whatever washed up.",
    spots: { door: 41, top: G - 31, smoke: null, lights: [[49, G - 13, 8]] },
  },
  {
    level: 2,
    name: "Timber Cabin",
    perk: "Your belt holds one extra potion.",
    blurb: "A log cabin with a chimney and a door that locks. The regulars at the Bent Nail asked who built it.",
    spots: {
      door: 44,
      top: G - 46,
      smoke: [61, G - 49],
      lights: [
        [29, G - 12, 10],
        [59, G - 12, 10],
      ],
    },
  },
  {
    level: 3,
    name: "Stone Cottage",
    perk: "Hesk pays 10% more for ore.",
    blurb: "You put flowers in front of the fieldstone walls. From the road you can just see them under the thatch.",
    spots: {
      door: 44,
      top: G - 56,
      smoke: [24, G - 55],
      lights: [
        [27, G - 13, 11],
        [61, G - 13, 11],
        [44, G - 37, 8],
      ],
    },
  },
  {
    level: 4,
    name: "Dwarven Longhouse",
    perk: "Ore sells for 20% more, and the belt holds two extra potions.",
    blurb:
      "The longhouse has cut stone walls and a slate roof. The garden has a wall of its own, and there are runes on the front door.",
    grounds: [
      [10, G - 16, 8],
      [165, G - 16, 8],
    ],
    spots: {
      door: 44,
      top: G - 70,
      smoke: [70, G - 66],
      lights: [
        [44, G - 27, 12],
        [19, G - 16, 9],
        [69, G - 16, 9],
        [33, G - 6, 8],
        [55, G - 6, 8],
      ],
    },
  },
  {
    level: 5,
    name: "Anvilhold Hall",
    perk: "Ore sells for 35% more, and the belt holds three extra potions.",
    blurb:
      "There's a gold anvil beside the fountain, high enough to see over the clipped hedges. Hard to picture that cell on Gullrock from here.",
    grounds: [
      [5, G - 25, 10],
      [171, G - 25, 10],
      [24, G - 12, 9],
    ],
    spots: {
      door: 38,
      top: G - 83,
      smoke: null,
      lights: [
        [38, G - 44, 14],
        [74, G - 52, 9],
        [74, G - 30, 9],
        [24, G - 6, 9],
        [52, G - 6, 9],
        [80, G - 80, 6],
      ],
    },
  },
];

export const HOUSE_LEVELS = LEVELS.map(({ grounds, ...L }) => ({
  ...L,
  spots: {
    door: L.spots.door + OX,
    top: L.spots.top,
    smoke: L.spots.smoke && ([L.spots.smoke[0] + OX, L.spots.smoke[1]] as [number, number]),
    lights: [...L.spots.lights.map(([x, y, r]) => [x + OX, y, r] as [number, number, number]), ...(grounds ?? [])],
  },
}));
