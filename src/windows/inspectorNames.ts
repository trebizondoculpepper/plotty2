import { divisionOf } from "../model/storyKind.ts";
import type { Story } from "../model/story.ts";
import { tabNames, type Thing } from "../model/tabNames.ts";

/** What to call things in a sentence or a list, such as "Scene: Ash", so that no two are the same. */
export function inspectorNames(story: Story, things: readonly Thing[]): readonly string[] {
  const kinds = { scene: "Scene", chapter: divisionOf(story).One, tag: "Tag", idea: "Idea" };
  return tabNames(story, things).map(({ name, where }, i) => {
    const { kind, id } = things[i];
    if (kind === "jotter") return "Jotter";
    if (kind === "stamps") return "Stamps";
    if (kind === "note" || kind === "notes") return name;
    if (kind === "guidance") return "Guidance";
    // Its name begins with that already.
    if (kind === "scene-info" || kind === "chapter-info" || kind === "story-info")
      return `${name}${where === null ? "" : ` (${where})`}`;
    if (id === null) return "Scene Inspector, without a scene";
    return `${kinds[kind]}: ${name || "without a name"}${where === null ? "" : ` (${where})`}`;
  });
}
