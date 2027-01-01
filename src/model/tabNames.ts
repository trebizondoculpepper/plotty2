import { chapterWhere } from "./chapters.ts";
import { notesOn } from "./passages.ts";
import { allChapters } from "./placement.ts";
import { sceneWhere } from "./scenePlace.ts";
import type { Story } from "./story.ts";
import { chapterTitle, ideaWords, sceneTitle, storyTitle } from "./titles.ts";

/** A scene, a chapter, a tag or an idea, the figures of something, the advice of a guide, a note on a passage by the id of that, all notes, or the Jotter or Stamps, which are about no single one. */
export interface Thing {
  readonly kind:
    | "scene"
    | "chapter"
    | "tag"
    | "idea"
    | "jotter"
    | "stamps"
    | "note"
    | "notes"
    | "guidance"
    | "scene-info"
    | "chapter-info"
    | "story-info";
  /** null for the place of a scene that isn't chosen yet. */
  readonly id: string | null;
  /** Which one of several that show the same thing, from 1. */
  readonly view?: number | null;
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
  const isViewed = (i: number) => (things[i].view ?? null) !== null;
  return plain.map((name, i) => {
    const where = places[i] ?? (isViewed(i) ? whereIs(story, things[i]) : null);
    if (where === null) return { name, where };
    const same = things.flatMap((_, at) =>
      isSame(plain[at], name) && places[at] === places[i] ? [at] : [],
    );
    // Two things that nothing tells apart are counted, and two views of one thing are one of them.
    const keys = [...new Set(same.map((at) => keyOf(things[at], at)))];
    const number = keys.length > 1 ? keys.indexOf(keyOf(things[i], i)) + 1 : null;
    // The number of a view is the one in its title, so that of the thing looks different beside it.
    const isMixed = same.some(isViewed);
    const counted =
      number === null ? where : isMixed ? `${where} ${number}` : `${where} (${number})`;
    return { name, where: isViewed(i) ? `${counted} (${things[i].view})` : counted };
  });
}

/** What is the same for two views of one thing. */
const keyOf = ({ kind, id }: Thing, at: number) => (id === null ? `${at}` : `${kind} ${id}`);

const isSame = (one: string, other: string) =>
  one.trim().toLowerCase() === other.trim().toLowerCase();

function nameOf(story: Story, { kind, id }: Thing): string {
  if (kind === "jotter") return "Jotter";
  if (kind === "stamps") return "Stamps";
  if (kind === "guidance") return "Guidance";
  if (kind === "notes") return "Margin notes";
  if (kind === "note") {
    const { scene, number } = noteAt(story, id);
    return scene ? `${sceneTitle(scene)}, note${number === null ? "" : ` ${number}`}` : "Note";
  }
  if (kind === "story-info") return `Info: ${storyTitle(story)}`;
  if (kind === "scene-info") return `Info: ${nameOf(story, { kind: "scene", id })}`;
  if (kind === "chapter-info") return `Info: ${nameOf(story, { kind: "chapter", id })}`;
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

/** The scene of a note, its number there, and the words that it is on. */
function noteAt(story: Story, id: string | null) {
  const passage = story.ideas.flatMap(({ passages }) => passages).find((each) => each.id === id);
  const scene = story.scenes.find((each) => each.id === passage?.scene);
  const note = scene && notesOn(story, scene).find((each) => each.passage.id === id);
  return { scene, number: note?.place?.number ?? null, words: passage?.words ?? "" };
}

function whereIs(story: Story, { kind, id }: Thing): string {
  if (kind === "jotter") return "Notes";
  if (kind === "stamps") return "Scenes";
  if (kind === "guidance") return "Story structure";
  if (kind === "notes") return "Text";
  if (kind === "note") return `“${noteAt(story, id).words}”`;
  if (kind === "story-info") return "Story";
  if (kind === "tag") return "Tag";
  if (kind === "idea") return "Idea";
  if ((kind === "chapter" || kind === "chapter-info") && id !== null)
    return chapterWhere(story, id);
  const scene = story.scenes.find((each) => each.id === id);
  return scene ? sceneWhere(story, scene) : "Not chosen yet";
}
