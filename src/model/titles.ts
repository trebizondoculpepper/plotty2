import { cleanName, sameName } from "./names.ts";
import { allChapters } from "./placement.ts";
import type { Chapter, Idea, Scene, Story } from "./story.ts";
import { divisionOf } from "./storyKind.ts";

/** The title of a scene as it shows, also when it has none. */
export function sceneTitle({ title }: Pick<Scene, "title">): string {
  return title.trim() === "" ? "Untitled" : title;
}

/** The title of a chapter as it shows, also when it has none. */
export function chapterTitle(
  { title }: Pick<Chapter, "title">,
  story: Pick<Story, "kind">,
): string {
  return title.trim() === "" ? `Untitled ${divisionOf(story).one}` : title;
}

/**
 * What to call where a scene is: the title of a chapter of the book, "Unplaced: " and the title of
 * one outside it, or "Unplaced" without any.
 */
export function chapterPlace(story: Story, id: string | null): string {
  const chapter = allChapters(story).find((each) => each.id === id);
  if (!chapter) return "Unplaced";
  const title = chapterTitle(chapter, story);
  return story.chapters.includes(chapter) ? title : `Unplaced: ${title}`;
}

/**
 * The titles of the chapters of the book, or of those outside it. One that several of them have gets
 * their places, such as "Cut (2)" and "Cut (5)". So does one that reads like such a title itself.
 */
export function distinctTitles(
  chapters: readonly Chapter[],
  story: Pick<Story, "kind">,
): readonly string[] {
  const titles = chapters.map((chapter) => chapterTitle(chapter, story));
  return withPlaces(titles, titles);
}

/** Goes on until no two are the same. Two with places never are, since those differ. */
function withPlaces(titles: readonly string[], shown: readonly string[]): readonly string[] {
  const next = titles.map((title, i) =>
    shown[i] !== title || shown.some((other, j) => j !== i && sameName(other, title))
      ? `${cleanName(title)} (${i + 1})`
      : title,
  );
  return next.every((title, i) => title === shown[i]) ? next : withPlaces(titles, next);
}

/** The words of an idea as they show. A note without any shows its passage. */
export function ideaWords({ text, passages }: Pick<Idea, "text" | "passages">): string {
  return text.trim() === "" && passages.length > 0 ? `“${passages[0].words}”` : text;
}

/**
 * The title itself, or with the first number that makes it one that none of the others has, such as
 * "Cinderella (2)". One that ends with such a number goes on from it. A blank one stays blank. No
 * number makes it one of `coming`, which will get their titles later.
 */
export function freeTitle(
  title: string,
  others: readonly string[],
  coming: readonly string[] = [],
): string {
  const isIn = (titles: readonly string[], one: string) =>
    titles.some((other) => sameName(other, one));
  if (title.trim() === "" || !isIn(others, title)) return title;
  const [, name = title, last = "1"] = /^(.+) \((\d{1,3})\)$/s.exec(title.trim()) ?? [];
  for (let number = Number(last) + 1; ; number += 1) {
    const next = `${name.trim()} (${number})`;
    if (!isIn(others, next) && !isIn(coming, next)) return next;
  }
}

/** What a story is called where it has no title yet. */
export function storyTitle({ title }: Pick<Story, "title">): string {
  return title.trim() === "" ? "Untitled plot" : title;
}

/** What kind of story it is, and its title, such as "Novel — Cinderella". */
export function storyHeading(story: Pick<Story, "title" | "kind">): string {
  return `${story.kind === "play" ? "Play" : "Novel"} — ${storyTitle(story).trim()}`;
}
