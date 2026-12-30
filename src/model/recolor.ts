import { allChapters } from "./placement.ts";
import { replace, type Color, type Story, type StoryEdit } from "./story.ts";

/** What can have a colour that the author gave it, or none. */
export type Colored = "scenes" | "chapters" | "ideas";

/** Whether it is a colour as a story has them, such as "#d8eed8". */
export function isColor(value: string): value is Color {
  return /^#[0-9a-f]{6}$/.test(value);
}

/** The colour that all of them have, null when none has one, and undefined when they differ. */
export function sharedColor(
  things: readonly { readonly color: Color | null }[],
): Color | null | undefined {
  const [first] = things;
  return things.every(({ color }) => color === first.color) ? first?.color : undefined;
}

/** Gives things a colour, or takes theirs away. The same story comes back if they have it. */
export function recolor(
  story: Story,
  part: Colored,
  ids: readonly string[],
  color: Color | null,
): StoryEdit<null> {
  const things: readonly { readonly id: string; readonly color: Color | null }[] =
    part === "chapters" ? allChapters(story) : story[part];
  const chosen = things.filter(({ id }) => ids.includes(id));
  if (chosen.length < new Set(ids).size) return { ok: false, problem: "missing" };
  const changed = chosen.filter((thing) => thing.color !== color).map(({ id }) => id);
  if (changed.length === 0) return { ok: true, story, thing: null };
  const edited = changed.reduce((now, id) => withColor(now, part, id, color), story);
  return { ok: true, story: edited, thing: null };
}

function withColor(story: Story, part: Colored, id: string, color: Color | null): Story {
  const paint = <Thing extends { readonly id: string }>(all: readonly Thing[]) => {
    const thing = all.find((each) => each.id === id);
    return thing ? replace(all, { ...thing, color }) : all;
  };
  if (part === "scenes") return { ...story, scenes: paint(story.scenes) };
  if (part === "chapters") {
    const { chapters, unplacedChapters } = story;
    return { ...story, chapters: paint(chapters), unplacedChapters: paint(unplacedChapters) };
  }
  return { ...story, ideas: paint(story.ideas) };
}
