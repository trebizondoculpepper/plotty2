import type { Color, IdeaType } from "./story.ts";

/** The ids of the types. They stand in story files, and in this order everywhere in the app. */
export const TAG_TYPE_IDS = [
  "location",
  "character",
  "thing",
  "macguffin",
  "scenario",
  "premise",
  "detail",
  "theme",
  "emotion",
  "event",
  "relationship",
  "utility",
  "unknown",
] as const;

export type TagTypeId = (typeof TAG_TYPE_IDS)[number];

/** Why a tag or an idea matters to the plot, such as a character or a theme. Every story has the same ones. */
export interface TagType {
  readonly id: TagTypeId;
  readonly name: string;
  readonly description: string;
  readonly example: string;
  /** What its tags and ideas have until the author gives one another. */
  readonly icon: string;
  readonly color: Color;
}

/** The colours are labels, so that each has a name. */
const TYPES: Readonly<Record<TagTypeId, Omit<TagType, "id">>> = {
  location: {
    name: "Location",
    description: "Where the action takes place. It can move, or be imagined.",
    example: "A jet cabin.",
    icon: "📍",
    color: "#bdf4bd",
  },
  character: {
    name: "Character",
    description: "Someone who takes part in the story.",
    example: "Cinderella.",
    icon: "👤",
    color: "#bdd4f4",
  },
  thing: {
    name: "Thing",
    description: "An object that matters for what it does, what it reveals or how it is used.",
    example: "The glass slipper. Its fit shows who Cinderella is.",
    icon: "🔑",
    color: "#f4d1bd",
  },
  macguffin: {
    name: "MacGuffin",
    description: "An object that matters because people want to get, protect or destroy it.",
    example:
      "The briefcase in Pulp Fiction. People risk their lives for it, and we never learn what is in it.",
    icon: "💼",
    color: "#f4e4bd",
  },
  scenario: {
    name: "Scenario",
    description:
      "A situation in a scene or a sequence that shapes what people do. It needs no danger or conflict.",
    example:
      "Two strangers dine in complete darkness, and talk more freely than they would in light.",
    icon: "🎬",
    color: "#bdf4e7",
  },
  premise: {
    name: "Premise",
    description: "The central idea, which can sustain a whole story.",
    example:
      "Unlikely heroes must travel on foot to destroy an artefact powerful enough to change the world.",
    icon: "💡",
    color: "#f0f4bd",
  },
  detail: {
    name: "Detail",
    description: "Something small that one could overlook, and that matters to the plot.",
    example: "A strand of thick web across the mouth of a cave.",
    icon: "🔍",
    color: "#cbbdf4",
  },
  theme: {
    name: "Theme",
    description: "An idea or a question that the whole story explores.",
    example: "Learning to value ordinary days.",
    icon: "🧭",
    color: "#e7bdf4",
  },
  emotion: {
    name: "Emotion",
    description: "A feeling worth following as the story goes on.",
    example: "Hopefulness at a first meeting.",
    icon: "💗",
    color: "#f4bddd",
  },
  event: {
    name: "Event",
    description: "Something that happens and changes the situation.",
    example: "The monster paralyses the traveller.",
    icon: "⚡",
    color: "#f4bdbd",
  },
  relationship: {
    name: "Narrative Relationship",
    description: "How parts of the story are connected, and what for.",
    example: "Cinderella loses the slipper, so that the prince can find her by it.",
    icon: "🔗",
    color: "#9abdef",
  },
  utility: {
    name: "Utility",
    description: "A mark for working on the story, and no part of what happens in it.",
    example: "Fix, on a scene that has to change.",
    icon: "📌",
    color: "#ededed",
  },
  unknown: {
    name: "Unknown",
    description: "No type has been chosen yet, or none fits.",
    example: "A new tag that waits to be sorted.",
    icon: "🏷️",
    color: "#cfcfcf",
  },
};

/** All of them, in their order. Unknown is the last. */
export const TAG_TYPES: readonly TagType[] = TAG_TYPE_IDS.map((id) => ({ id, ...TYPES[id] }));

/** Those of ideas. A tag of the other one is a stamp, and no idea is. */
export const IDEA_TYPE_IDS: readonly IdeaType[] = TAG_TYPE_IDS.filter((id) => id !== "utility");

/** What a new tag is, until the author chooses. */
export const FIRST_TAG_TYPE: TagTypeId = "unknown";

/** Whether its tags say something about the story. Those of Utility only help the author to work. */
export function isOfStory(id: TagTypeId): boolean {
  return id !== "utility";
}

export function tagType(id: TagTypeId): TagType {
  return { id, ...TYPES[id] };
}
