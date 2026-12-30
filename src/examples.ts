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
  description: "A finished plan to look around in, with its chapters, scenes and tags.",
  read: () => readExample("cinderella"),
};

const SHREK: Example = {
  name: "Shrek",
  icon: "🧅",
  description:
    "The film as a plan in twelve stages, the Hero’s Journey, with a note on each scene.",
  read: () => readExample("shrek"),
};

const FINDING_NEMO: Example = {
  name: "Finding Nemo",
  icon: "🐠",
  description: "The film as a chain of consequences, the Story Spine, with a note on each scene.",
  read: () => readExample("finding-nemo"),
};

const BABY_BOOM: Example = {
  name: "Baby Boom",
  icon: "🍎",
  description: "The film as a turn from success to something of her own, the Heroine’s Journey.",
  read: () => readExample("baby-boom"),
};

const BACK_TO_THE_FUTURE: Example = {
  name: "Back to the Future",
  icon: "⚡",
  description:
    "The film in three acts, in which the last one answers nearly everything in the first.",
  read: () => readExample("back-to-the-future"),
};

const JULIUS_CAESAR: Example = {
  name: "Julius Caesar",
  icon: "🗡️",
  description: "Shakespeare’s play in five acts, which rises to a murder and falls from a speech.",
  read: () => readExample("julius-caesar"),
};

const GROUNDHOG_DAY: Example = {
  name: "Groundhog Day",
  icon: "⏰",
  description: "The film in fifteen beats, the Save the Cat beat sheet, from contempt to care.",
  read: () => readExample("groundhog-day"),
};

const SILENCE_OF_THE_LAMBS: Example = {
  name: "The Silence of the Lambs",
  icon: "🦋",
  description: "The film in seven points, from carrying out orders to following her own thoughts.",
  read: () => readExample("silence-of-the-lambs"),
};

const PRIDE_AND_PREJUDICE: Example = {
  name: "Pride and Prejudice",
  icon: "💌",
  description: "Austen’s novel in seven points, from a first impression to a second proposal.",
  read: () => readExample("pride-and-prejudice"),
};

const MY_NEIGHBOR_TOTORO: Example = {
  name: "My Neighbor Totoro",
  icon: "🌳",
  description: "The film in four parts, Kishōtenketsu, with a turn and without an enemy.",
  read: () => readExample("my-neighbor-totoro"),
};

const STAR_WARS: Example = {
  name: "Star Wars",
  icon: "🌌",
  description:
    "The first film as a journey in seventeen stages, Campbell’s Monomyth, and where it leaves them.",
  read: () => readExample("star-wars"),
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
];

function readExample(name: string): Story {
  const read = readStory(FILES[`../examples/${name}.story.ts`]);
  if (!read.ok) throw new Error(read.message);
  return read.story;
}
