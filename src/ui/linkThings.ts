import { storyOrder } from "../model/sceneOrder.ts";
import { WHOLE_BOOK, type Belonging, type Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
import { distinctTitles as distinctChapters } from "../model/titles.ts";
import { numbered } from "./ideaNames.ts";
import { distinctTitles, scenePlaces } from "./sceneMoves.ts";

/** Everything that an idea can belong to, the book first, and then in the order of the story. No two have the same name. */
export function linkThings(
  story: Pick<Story, "kind" | "chapters" | "unplacedChapters" | "scenes">,
): readonly (Belonging & { readonly name: string })[] {
  const { One } = divisionOf(story);
  const scenes = storyOrder(story);
  const titles = distinctTitles(scenes, scenePlaces(story));
  const chapters = (part: "chapters" | "unplacedChapters", before: string) => {
    const names = distinctChapters(story[part], story);
    return story[part].map(({ id }, i) => ({
      kind: "chapter" as const,
      id,
      name: `${One}: ${before}${names[i]}`,
    }));
  };
  const things = [
    { ...WHOLE_BOOK, name: "Whole book" },
    ...chapters("chapters", ""),
    ...chapters("unplacedChapters", "Unplaced: "),
    ...scenes.map(({ id }) => ({ kind: "scene" as const, id, name: `Scene: ${titles.get(id)}` })),
  ];
  // A title can read like another one with its place, such as "Unplaced: Fog".
  const names = numbered(things.map(({ name }) => name));
  return things.map((thing, i) => ({ ...thing, name: names[i] }));
}
