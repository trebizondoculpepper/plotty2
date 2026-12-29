import type { Story } from "./story.ts";

export const STORY_KINDS = ["novel", "play"] as const;
/** What the author is writing, which decides the words of the app. */
export type StoryKind = (typeof STORY_KINDS)[number];

/** What the app calls the parts that hold the scenes. */
interface Division {
  readonly one: string;
  readonly many: string;
  /** With "a" or "an". */
  readonly a: string;
  /** To begin a sentence or a label. */
  readonly One: string;
  readonly Many: string;
  readonly short: string;
}

const DIVISIONS: Readonly<Record<StoryKind, Division>> = {
  novel: {
    one: "chapter",
    many: "chapters",
    a: "a chapter",
    One: "Chapter",
    Many: "Chapters",
    short: "CH",
  },
  play: { one: "act", many: "acts", a: "an act", One: "Act", Many: "Acts", short: "ACT" },
};

/** The words for a chapter, which in a play is an act. */
export function divisionOf({ kind }: Pick<Story, "kind">): Division {
  return DIVISIONS[kind];
}

/** The title that the first chapter gets from the app. */
export function firstTitle(kind: StoryKind): string {
  return `${DIVISIONS[kind].One} 1`;
}

/** Whether there is only the chapter that the app made, so that the author has divided nothing. */
export function isImplicit({ kind, chapters }: Pick<Story, "kind" | "chapters">): boolean {
  return chapters.length === 1 && chapters[0].title === firstTitle(kind);
}

/**
 * Makes the story a novel or a play. The author's words stay as they are. Only the title of a
 * single chapter that still has the one from the app goes along.
 */
export function chooseKind(story: Story, kind: StoryKind): Story {
  if (kind === story.kind) return story;
  const chapters = isImplicit(story)
    ? story.chapters.map((only) => ({ ...only, title: firstTitle(kind) }))
    : story.chapters;
  return { ...story, kind, chapters };
}
