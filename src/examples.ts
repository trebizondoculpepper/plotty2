import type { Story } from "./model/story.ts";
import { readStory } from "./storage/readStory.ts";

/** The words of each story file, which is read as any other and never run. */
const FILES = import.meta.glob<string>("../examples/*.story.ts", {
  query: "?raw",
  import: "default",
  eager: true,
});

/** A whole story to look at and to change, as the New story screen shows it. */
export interface Example {
  readonly name: string;
  /** One symbol. */
  readonly icon: string;
  readonly description: string;
  /** Reads it afresh, so that a story made from it has nothing to do with the next one. */
  readonly read: () => Story;
}

const CINDERELLA: Example = {
  name: "Cinderella",
  icon: "👠",
  description:
    "Cinderella longs to escape her stepmother’s house and go to the royal ball. Magic gives her one night there, until midnight, and leaves the prince with only a glass slipper to find her by.",
  read: () => readExample("cinderella"),
};

const SHREK: Example = {
  name: "Shrek",
  icon: "🧅",
  description:
    "An ogre sets out to rescue a princess so he can get his swamp back. His growing affection for her complicates his plans for a quiet life alone.",
  read: () => readExample("shrek"),
};

const FINDING_NEMO: Example = {
  name: "Finding Nemo",
  icon: "🐠",
  description:
    "A clownfish who fears the open sea crosses it to bring back his captured son. The ocean is full of dangers, and his own fear is what he has to let go of last.",
  read: () => readExample("finding-nemo"),
};

const BABY_BOOM: Example = {
  name: "Baby Boom",
  icon: "🍎",
  description:
    "A driven executive wants to be made partner, until she inherits a baby and the firm has no room for both. She starts again in the country, and has to decide what success is worth to her.",
  read: () => readExample("baby-boom"),
};

const BACK_TO_THE_FUTURE: Example = {
  name: "Back to the Future",
  icon: "⚡",
  description:
    "A teenager stranded in 1955 wants to get home to 1985. First he must make his parents fall in love, after he has spoiled their first meeting and his own mother has fallen for him.",
  read: () => readExample("back-to-the-future"),
};

const JULIUS_CAESAR: Example = {
  name: "Julius Caesar",
  icon: "🗡️",
  description:
    "Brutus wants to save the Roman Republic, and joins a plot to kill his friend Caesar. Antony turns the crowd against the killers, and the freedom they hoped for becomes civil war.",
  read: () => readExample("julius-caesar"),
};

const GROUNDHOG_DAY: Example = {
  name: "Groundhog Day",
  icon: "⏰",
  description:
    "A scornful weatherman wants to leave a small town, but wakes there to the same day again and again. No trick wins him the woman he loves or a way out while he thinks only of himself.",
  read: () => readExample("groundhog-day"),
};

const SILENCE_OF_THE_LAMBS: Example = {
  name: "The Silence of the Lambs",
  icon: "🦋",
  description:
    "A trainee FBI agent wants to save a senator’s daughter from a serial killer. The only one who can help is an imprisoned murderer, who asks for her most painful memories in return.",
  read: () => readExample("silence-of-the-lambs"),
};

const PRIDE_AND_PREJUDICE: Example = {
  name: "Pride and Prejudice",
  icon: "💌",
  description:
    "Elizabeth Bennet wants to marry for love, although her family needs her to marry for money. Her quick judgement of the proud Mr Darcy, and his of her family, stand between them.",
  read: () => readExample("pride-and-prejudice"),
};

const MY_NEIGHBOR_TOTORO: Example = {
  name: "My Neighbor Totoro",
  icon: "🌳",
  description:
    "Two sisters move to the country and long for their mother to come home from hospital. When bad news sends the younger one off alone to find her, the elder asks a spirit of the forest for help.",
  read: () => readExample("my-neighbor-totoro"),
};

const STAR_WARS: Example = {
  name: "Star Wars",
  icon: "🌌",
  description:
    "A farm boy longs to leave his desert planet, and sets out to help a captured princess. The Empire’s battle station stands against them, and he has to learn to trust more than his eyes.",
  read: () => readExample("star-wars"),
};

const ORIENT_EXPRESS: Example = {
  name: "Murder on the Orient Express",
  icon: "🚂",
  description:
    "A rich passenger is stabbed on a train that is stuck in the snow. Hercule Poirot wants to find the killer among his fellow travellers before the line is clear, but every one of them has an alibi.",
  read: () => readExample("murder-on-the-orient-express"),
};

const HARRY_MET_SALLY: Example = {
  name: "When Harry Met Sally…",
  icon: "🥧",
  description:
    "Harry is sure that men and women can’t be friends, and Sally is sure that they can. Years later they are each other’s best friend, and afraid to lose that by wanting more.",
  read: () => readExample("when-harry-met-sally"),
};

export const EXAMPLES: readonly Example[] = [
  CINDERELLA,
  SHREK,
  FINDING_NEMO,
  BABY_BOOM,
  BACK_TO_THE_FUTURE,
  JULIUS_CAESAR,
  GROUNDHOG_DAY,
  SILENCE_OF_THE_LAMBS,
  PRIDE_AND_PREJUDICE,
  MY_NEIGHBOR_TOTORO,
  STAR_WARS,
  ORIENT_EXPRESS,
  HARRY_MET_SALLY,
];

function readExample(name: string): Story {
  const read = readStory(FILES[`../examples/${name}.story.ts`]);
  if (!read.ok) throw new Error(read.message);
  return read.story;
}
