import { chapterWhere } from "./chapters.ts";
import { allChapters } from "./placement.ts";
import { sceneWhere } from "./scenePlace.ts";
import type { Story } from "./story.ts";
import { chapterTitle, ideaWords, sceneTitle } from "./titles.ts";

/** A scene, a chapter, a tag or an idea. */
export interface Thing {
  readonly kind: "scene" | "chapter" | "tag" | "idea";
  /** null for the place of a scene that isn't chosen yet. */
  readonly id: string | null;
}

export interface TabName {
  readonly name: string;
  /** What tells it from another one of the same name, or null when there is none. */
  readonly where: string | null;
}

/** What to call things that stand in one row of tabs, so that no two are called the same. */
export function tabNames(story: Story, things: readonly Thing[]): readonly TabName[] {
  const plain = things.map((thing) => nameOf(story, thing));
  const places = things.map((thing, i) =>
    plain.some((name, other) => other !== i && isSame(name, plain[i]))
      ? whereIs(story, thing)
      : null,
  );
  return plain.map((name, i) => {
    const where = places[i];
    if (where === null) return { name, where };
    const same = plain.flatMap((other, at) =>
      isSame(other, name) && places[at] === where ? [at] : [],
    );
    return { name, where: same.length > 1 ? `${where} (${same.indexOf(i) + 1})` : where };
  });
}

const isSame = (one: string, other: string) =>
  one.trim().toLowerCase() === other.trim().toLowerCase();

function nameOf(story: Story, { kind, id }: Thing): string {
  if (kind === "tag") return story.tags.find((tag) => tag.id === id)?.name ?? "";
  if (kind === "idea") {
    const idea = story.ideas.find((each) => each.id === id);
    return idea ? ideaWords(idea).trim().split("\n")[0] : "";
  }
  if (kind === "chapter") {
    const chapter = allChapters(story).find((each) => each.id === id);
    return chapter ? chapterTitle(chapter, story) : "";
  }
  const scene = story.scenes.find((each) => each.id === id);
  return scene ? sceneTitle(scene) : "Scene";
}

function whereIs(story: Story, { kind, id }: Thing): string {
  if (kind === "tag") return "Tag";
  if (kind === "idea") return "Idea";
  if (kind === "chapter" && id !== null) return chapterWhere(story, id);
  const scene = story.scenes.find((each) => each.id === id);
  return scene ? sceneWhere(story, scene) : "Not chosen yet";
}
