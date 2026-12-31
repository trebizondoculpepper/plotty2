import { allChapters, partOf } from "./placement.ts";
import type { JotterTab } from "./jotter.ts";
import { toPlainText } from "./richText.ts";
import { storyOrder } from "./sceneOrder.ts";
import { FIRST_PROMPT, type Scene, type Story } from "./story.ts";
import { allNotes } from "./allNotes.ts";
import { activeLinks } from "./ideaLinks.ts";
import { divisionOf } from "./storyKind.ts";
import { chapterPlace, chapterTitle, ideaWords, sceneTitle } from "./titles.ts";
import { patternOf } from "./words.ts";

/** What can be searched, in the order in which the results show. */
export const SEARCH_KINDS = [
  "scenes",
  "text",
  "chapters",
  "tags",
  "ideas",
  "notes",
  "jotter",
  "story",
] as const;
export type SearchKind = (typeof SEARCH_KINDS)[number];

/** What a result leads to. */
type Source =
  | { readonly what: "scene"; readonly id: string; readonly field: "title" | "precis" | "text" }
  | { readonly what: "role"; readonly id: string; readonly tag: string }
  | { readonly what: "chapter"; readonly id: string }
  /** The chapters to show don't list it, so this opens its Inspector. */
  | { readonly what: "unplacedChapter"; readonly id: string }
  /** The library has everything about a tag. */
  | { readonly what: "tag"; readonly id: string }
  | { readonly what: "otherName"; readonly id: string; readonly name: string }
  | { readonly what: "idea"; readonly id: string }
  /** The id is that of its idea. */
  | { readonly what: "note"; readonly id: string; readonly scene: string }
  /** The id is that of the scene or chapter, and empty for the whole book. */
  | { readonly what: "jotter"; readonly id: string; readonly tab: JotterTab }
  | { readonly what: "story"; readonly field: "title" | "synopsis" };

/** One text of the story. */
export interface Entry {
  readonly kind: SearchKind;
  readonly source: Source;
  /** What the text belongs to, such as the title of a scene. */
  readonly title: string;
  /** Which text of it this is, such as "Précis". It is the name of its field in the app. */
  readonly where: string;
  /** The chapter of a scene, or that it has none. Empty for anything else. */
  readonly place: string;
  readonly text: string;
}

export interface Found extends Entry {
  /** The line with the first match, cut around it. */
  readonly excerpt: string;
  /** How many more matches the text has. */
  readonly more: number;
}

/** How much of a line shows before the match, and in all. */
const BEFORE = 40;
const LENGTH = 140;

/** Every text that the author wrote and can look for, in the order of the kinds and of the story. */
export function searchable(story: Story): readonly Entry[] {
  const entries: Entry[] = [];
  const add = (
    kind: SearchKind,
    source: Source,
    [title, where, text]: readonly [string, string, string],
    place = "",
  ) => {
    if (text.trim() !== "") entries.push({ kind, source, title, where, place, text });
  };
  const division = divisionOf(story);
  const chapters = new Map(allChapters(story).map((each) => [each.id, chapterTitle(each, story)]));
  const tags = new Map(story.tags.map(({ id, name }) => [id, name]));

  for (const scene of storyOrder(story)) {
    const { id, chapter, prompt } = scene;
    const title = sceneTitle(scene);
    const place = chapterPlace(story, chapter);
    const { precis, text, notes } = plainTexts(scene);
    const at = (field: "title" | "precis" | "text") => ({ what: "scene", id, field }) as const;
    add("scenes", at("title"), [title, "Title", scene.title], place);
    add("scenes", at("precis"), [title, "Précis", precis], place);
    // It shows only while there is no précis.
    if (precis === "" && prompt !== FIRST_PROMPT) {
      add("scenes", at("precis"), [title, "Prompt", prompt], place);
    }
    for (const { words } of scene.stamps) {
      add("scenes", at("title"), [title, "Stamp", words], place);
    }
    add("text", at("text"), [title, "Main text", text], place);
    for (const { tag, role } of scene.tags) {
      const words = [title, `Role of ${tags.get(tag) ?? ""}`, role] as const;
      add("tags", { what: "role", id, tag }, words, place);
    }
    add("jotter", { what: "jotter", id, tab: "scene" }, [title, "Jotter", notes], place);
  }
  for (const { id, title, notes } of allChapters(story)) {
    const name = chapters.get(id) ?? "";
    const isPlaced = partOf(story, id) === "chapters";
    const place = isPlaced ? "" : "Unplaced";
    const words = [name, division.One, title] as const;
    add("chapters", { what: isPlaced ? "chapter" : "unplacedChapter", id }, words, place);
    const jotted = [name, "Jotter", toPlainText(notes)] as const;
    add("jotter", { what: "jotter", id, tab: "chapter" }, jotted, place);
  }
  for (const { id, name, otherNames, description, notes } of story.tags) {
    const source = { what: "tag", id } as const;
    add("tags", source, [name, "Name", name]);
    for (const other of otherNames) {
      add("tags", { what: "otherName", id, name: other }, [name, "Other name", other]);
    }
    add("tags", source, [name, "Description", toPlainText(description)]);
    add("tags", source, [name, "Notes", notes]);
  }
  for (const { idea, passage, scene } of allNotes(story)) {
    // Those that are resolved have their place in Ideas.
    if (idea.where === "retired") continue;
    const source = { what: "note", id: passage.id, scene: scene.id } as const;
    add("notes", source, [`“${passage.words}”`, "Note", toPlainText(idea.text)], sceneTitle(scene));
    add("notes", source, [`“${passage.words}”`, "Passage", passage.words], sceneTitle(scene));
  }
  for (const idea of story.ideas) {
    const { id, passages, reason, text, where } = idea;
    const name = firstLine(ideaWords(idea));
    const isResolved = where === "retired";
    if (passages.length > 0 && !isResolved) continue;
    const source = { what: "idea", id } as const;
    add("ideas", source, [name, isResolved ? "Resolved idea" : "Idea", toPlainText(text)]);
    for (const { words } of passages) add("ideas", source, [name, "Passage", words]);
    add("ideas", source, [name, "Reason", reason]);
  }
  const ideas = new Map(story.ideas.map((idea) => [idea.id, firstLine(ideaWords(idea))]));
  for (const { between, label } of activeLinks(story)) {
    const [id, other] = between;
    const names = `${ideas.get(id) ?? ""} – ${ideas.get(other) ?? ""}`;
    add("ideas", { what: "idea", id }, [names, "Link", label]);
  }
  const book = story.title.trim() === "" ? "Whole book" : story.title;
  const ofBook = { what: "jotter", id: "", tab: "book" } as const;
  add("jotter", ofBook, [book, "Jotter", toPlainText(story.notes)]);
  add("story", { what: "story", field: "title" }, [book, "Title", story.title]);
  const synopsis = toPlainText(story.synopsis);
  add("story", { what: "story", field: "synopsis" }, [book, "Synopsis", synopsis]);
  return entries.toSorted((a, b) => SEARCH_KINDS.indexOf(a.kind) - SEARCH_KINDS.indexOf(b.kind));
}

/** The texts with these words, whatever their capitals. Without any words there are none. */
export function searchStory(entries: readonly Entry[], words: string): readonly Found[] {
  const pattern = patternOf(words, "g");
  if (!pattern) return [];
  return entries.flatMap((entry) => {
    let first = -1;
    let matches = 0;
    for (const match of entry.text.matchAll(pattern)) {
      if (first < 0) first = match.index;
      matches += 1;
    }
    if (first < 0) return [];
    return [{ ...entry, excerpt: around(entry.text, first), more: matches - 1 }];
  });
}

/** Every note on a passage once, for an author who has typed nothing. */
export function notesToBrowse(entries: readonly Entry[]): readonly Found[] {
  const seen = new Set<string>();
  return entries.flatMap((entry) => {
    if (entry.source.what !== "note" || seen.has(entry.source.id)) return [];
    seen.add(entry.source.id);
    // A note without words of its own has nothing to say beyond its passage.
    const excerpt = entry.where === "Note" ? around(entry.text, 0) : "";
    return [{ ...entry, excerpt, more: 0 }];
  });
}

/** How many there are of each kind. */
export function countKinds(found: readonly Found[]): Readonly<Record<SearchKind, number>> {
  const counts = {
    scenes: 0,
    text: 0,
    chapters: 0,
    tags: 0,
    ideas: 0,
    notes: 0,
    jotter: 0,
    story: 0,
  };
  for (const { kind } of found) counts[kind] += 1;
  return counts;
}

function around(text: string, at: number): string {
  const start = text.lastIndexOf("\n", at - 1) + 1;
  const end = text.indexOf("\n", at);
  const line = text.slice(start, end < 0 ? undefined : end);
  let from = at - start <= BEFORE ? 0 : at - start - BEFORE;
  // Begins with a whole word, if one begins before the match.
  if (from > 0) {
    const space = line.indexOf(" ", from);
    if (space >= 0 && space < at - start) from = space + 1;
  }
  const cut = line.slice(from, from + LENGTH);
  return `${from > 0 ? "…" : ""}${cut}${from + LENGTH < line.length ? "…" : ""}`;
}

function firstLine(text: string): string {
  return text.trim().split("\n", 1)[0];
}

interface PlainTexts {
  readonly precis: string;
  readonly text: string;
  readonly notes: string;
}

/** Of a scene, which is another object after each change to it. A long story has a lot of text. */
const known = new WeakMap<Scene, PlainTexts>();

function plainTexts(scene: Scene): PlainTexts {
  const old = known.get(scene);
  if (old) return old;
  const texts = {
    precis: toPlainText(scene.precis),
    text: toPlainText(scene.text),
    notes: toPlainText(scene.notes),
  };
  known.set(scene, texts);
  return texts;
}
