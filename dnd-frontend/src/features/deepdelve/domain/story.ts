import type { MiningState } from "@features/deepdelve/api/types";

export const FOREMAN = "Foreman Ottilie Brasshand";

export const ARRIVAL =
  "The Gullrock ferry has dropped you on Saltbell. Mine enough ore from the Anvil and the reeve will clear your name.";

export const PAGES: string[] = [
  "First day of the deep cut. Forty-one of us went down on one lift. The old hands put the hum down to running water. I know what water sounds like. Left the boy Wick at the lift with the last good candle. He'll ring the bell when it's time to come up.",
  "Walked off the edge of the Old Road map today. There's a boot print in the stone, hard and smooth as glass, pointing downhill. It must have been there a long time. Crew in good spirits. It's only day four.",
  "The galleries glitter like a cracked geode. Sorrel says the bright patches move as soon as she looks away. I've put her on watch to see if she can catch one at it.",
  "We ate the soup cold in the Cold Halls. Hardly a word over supper. When we sealed the stair for the night, the hum got louder.",
  "Nobody slept in that heat. I lay awake counting the beats in the rock. Three slow and one quick, over and over.",
  "Lost Dagna and Ferrin in Darkfall. Their lamps went out on the way down. We waited and never heard them land. I cut their names into the seal. Wick, if you find this, two rings for those two.",
  "Something below us is drawing heat out of the mountain. The crew asked to turn around. I ordered them to seal the way behind us. I'd come this far expecting to give that order.",
  "The bones here are older than the dwarves. Every skull is turned to face down the shaft. I catch myself leaning over the edge to hear the singing.",
  "Nine of us now. We'll reach the voice tomorrow if we keep this pace. I caught myself singing its part at supper. It sounds lonely down there.",
  "We found a crater big enough for a cathedral. It's still warm. There's a shaft in the middle and the song is coming up through it. The star never stopped falling. It's sinking so slowly that I might still catch it. Tell Wick he can stop ringing the bell. O.B.",
];

export const SEALS: string[] = [
  "TURN BACK. THE ROAD BELOW IS CLOSED BY ORDER OF THE FOREMAN.",
  "Road sealed. Nobody is to follow us.",
  "If you can read this, you've got a good pick and no sense.",
  "We sealed this from below. Leave it shut.",
  "Don't let it wake. Don't let it wake. Don't let it wake.",
  "DAGNA AND FERRIN. TWO RINGS WHEN YOU PASS.",
  "We sealed the way back.",
  "It sang the same thing to all of us.",
  "Wick, I'm sorry.",
];

export const STAR_FLOOR = "The floor here is warm. Far below it, something is still humming.";

export const engraving = (depth: number) => SEALS[depth - 1] ?? STAR_FLOOR;

const BY_DEPTH: string[][] = [
  [
    "Three hundred years this lift's been running. I still oil it myself.",
    "Bell rang again last night. On its own. It does that.",
    "Since you're going down, bring me back anything with writing on it.",
    "The Gullrock ferry brings somebody like you every season. I know that rusty pick. They hand it out with the work pardon.",
    "Fill your end of the ore bargain and the reeve will scrub your name off the Gullrock wall.",
    "Forty-one went down this lift. You'd make forty-two. Try to come back up, eh?",
  ],
  [
    "The Old Road. The foreman used to sing on it. Badly.",
    "The kobolds on the Old Road are thieves. Keep hold of your satchel.",
    "Heard the Bent Nail let you drink there last night. Nobody's done that for a Gullrock face in years.",
    "The seals were put there to stop folk going further down. Mind them.",
  ],
  [
    "Cold Halls already? You're quicker than the last lot.",
    "If you hear a hum, it's water. That's what we all told ourselves.",
  ],
  [
    "When you pass through Darkfall again, give the bell two rings for me.",
    "Take all those lights with you. Darkfall's a poor place to save on candles.",
    "The reeve asked after you. I heard your name at the Bent Nail too, and for once nobody spat.",
  ],
  [
    "All those skulls face down in Bonewhite. If you get the urge to look over the edge, come back to the lift.",
    "I got as far as the Cold Halls. I could've gone on, but somebody had to wait at the lift.",
  ],
  [
    "She went on after the song, then. That sounds like her.",
    "It's still falling. Some nights the bell rings so soft I think it's her, very far away.",
    "If you go after her, I'll be here at the bell.",
    "Folk on Saltbell call you an Anvil delver now. Haven't heard anybody call you Gullrock in weeks.",
  ],
];

export const wickLines = (state: MiningState) => {
  const d = state.deepestDepth;
  const lines = [...BY_DEPTH[d >= 10 ? 5 : d >= 8 ? 4 : d >= 6 ? 3 : d >= 4 ? 2 : d >= 2 ? 1 : 0]];
  const pages = state.pages.length;
  if (pages === 1) lines.push('"The boy Wick." I was ninety. She always did round down.');
  if (pages > 0 && pages < PAGES.length)
    lines.push("That's her handwriting all right. Hold it up to the candle and read it to me, would you?");
  if (pages >= 6)
    lines.push(
      "I rang twice for Dagna and Ferrin every night after they went down. I'd have done it even without her note.",
    );
  if (pages === PAGES.length)
    lines.push('"The bell can stop now." No. I\'ll ring it till one of you comes back up with her.');
  if (state.foxRevealed)
    lines.push("Saw a silver fox sniffing round the lift. It pricked up its ears right when the humming started.");
  lines.push("My candle? Never burnt down. Stopped asking why around year forty.");
  return lines;
};

const DREAMS: [number, string][] = [
  [1, "A bell rings underwater. The lake gets warmer with every ring."],
  [1, "In the dream you're a candle. Someone shields the flame from the wind with an old, knotted hand."],
  [1, "You dream of nothing at all and wake up rested. Wick would call that a miracle."],
  [1, "You dream of your old cell at Gullrock. The door's been open for weeks. You still knock before you walk out."],
  [3, "Everyone in the Bent Nail raises a mug when you come in. Nobody spits this time. You wake up grinning."],
  [2, "A kobold in your dream counts your ore twice, gets two different numbers, and weeps."],
  [3, "Forty-one lanterns go down the stair. One stays at the landing."],
  [4, "The rock in your dream sings three slow notes and one quick one. You already know the next verse."],
  [5, 'A dwarf with brass hands looks up from her ledger. "Not yet."'],
  [6, "You dream of a drop with no bottom. Two names fall past you, laughing."],
  [7, "Fire runs uphill in the gutter alongside the stair."],
  [8, "In the dream every skull turns to watch you sleep. They're not unkind about it."],
  [9, "You dream of a small silver fox running up a dark shaft, looking back as if you ought to follow."],
  [10, "You watch a star sink through the stone. It's deep enough that you can barely make out your name in the hum."],
];

export const dreamsFor = (deepest: number) => DREAMS.filter(([d]) => d <= deepest).map(([, text]) => text);

export const MOSS_LINES = [
  '"I can take it straight from your coin pouch at camp."',
  '"Brasshand? Sold her a lantern once. Overcharged her. Still feel bad about it."',
  '"Fire\'s the only thing a mimic respects. Fire and exact change."',
  '"I don\'t go down. I just never seem to come up."',
];

export const BLESSINGS: Record<"shield" | "regen" | "glow", { name: string; blurb: string }> = {
  shield: {
    name: "Blessing of the Ward",
    blurb: "A pale shield surrounds you. Incoming hits deal 30% less damage.",
  },
  regen: {
    name: "Blessing of Mending",
    blurb: "Recover 2% of your health each second, even in the dark. Poison stops the healing.",
  },
  glow: {
    name: "Blessing of the Glow",
    blurb: "Your lantern lights a 50% wider area.",
  },
};

export const YULETIDE_BLESSING = {
  name: "Yuletide Blessing",
  blurb:
    "For six real-time hours, recover 2% of your health per second and gain one extra ore per mined block. Poison stops the healing.",
};

export const WARES: Record<string, { name: string; blurb: string }> = {
  greater: {
    name: "Greater Healing Potion",
    blurb:
      "Sister Maren brews it herself. It restores all your health and takes up the same belt space as Hesk's draughts. Click the hotbar's potion slot to choose what you drink with Q.",
  },
  bomb: {
    name: "Blasting Bomb",
    blurb:
      "Press B to ready it. Aim at an open tile and press B again to light the fuse. After two seconds, the blast clears rock, ore and treasure within 7 tiles. It can hit you for 200 damage before armor.",
  },
  holyTorch: {
    name: "Holy Torch",
    blurb:
      "Its blue light reaches twice as far and heals you twice as fast as a regular torch. Undead in its light lose 8% of their maximum health per second. Select it in the torch slot, then press T to plant one.",
  },
  revive: {
    name: "Scroll of Second Breath",
    blurb: "Read it when you fall. You'll get up at full health where you fell and keep everything in your satchel.",
  },
  recall: {
    name: "Scroll of the Tide",
    blurb: "Press R anywhere in the mine to return straight to camp with your haul.",
  },
  firebolt: {
    name: "Scroll of Firebolt",
    blurb:
      "Learn Firebolt permanently. Press F or right-click to fire at the cursor for 3× your pick's damage. The bolt lights its path without damaging rock. Mimics can only be hurt by fire.",
  },
  fireball: {
    name: "Scroll of Fireball",
    blurb:
      "Moss only sells this in the Flamewell. It permanently replaces Firebolt with Fireball. A hit bursts for 5× your pick's damage and burns monsters within 2 tiles.",
  },
  potion: {
    name: "Healing draught",
    blurb: "Press Q to drink it and heal 60% of your health. Upgrading your home can add room on your belt.",
  },
  chart: {
    name: "Prospector's Chart",
    blurb:
      "Moss drew this survey himself. It marks chests, geodes, diamonds and ledger pages with an X, even in the dark. It marks the motherlode too, if there is one.",
  },
  oil: {
    name: "Lamp Oil",
    blurb: "Moss's oil burns smoky. Your lantern reaches 50% farther until you leave this level.",
  },
  magmaCore: {
    name: "Magma Core",
    blurb: "Moss pried this out of a salamander himself. He's only got one to sell.",
  },
  torch: {
    name: "Torch",
    blurb: "Twice Hesk's price, but Hesk isn't down here.",
  },
};
