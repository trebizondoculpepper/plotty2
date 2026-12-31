import type { Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";

/** "1 scene", "2 scenes". */
export function count(number: number, thing: string): string {
  return `${number.toLocaleString("en")} ${thing}${number === 1 ? "" : "s"}`;
}

/** "a", "a and b", "a, b and c". */
export function listed(words: readonly string[]): string {
  return new Intl.ListFormat("en-GB").format(words);
}

/** What a search among tags found: "1 of 3 tags matches." */
export function matchWords(found: number, all: number): string {
  return `${found} of ${count(all, "tag")} ${found === 1 ? "matches" : "match"}.`;
}

/** What the pointer shows over the title of a chapter, which may be cut there. */
export function inspectorHint(title: string, story: Pick<Story, "kind">): string {
  return `${title}. Double-click for the ${divisionOf(story).One} Inspector`;
}

/** The size of something in a file, such as "312 kB" or "1.4 MB". */
export function fileSize(bytes: number): string {
  const kilobytes = Math.max(1, Math.round(bytes / 1000));
  return kilobytes < 1000 ? `${kilobytes} kB` : `${(bytes / 1_000_000).toFixed(1)} MB`;
}

/** As in "at 14:05", with the day when that isn’t today, as in "on 28 Dec 2026 at 14:05". */
export function whenWords(at: number, now = new Date()): string {
  const then = new Date(at);
  const time = then.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  if (then.toDateString() === now.toDateString()) return `at ${time}`;
  return `on ${then.toLocaleDateString("en-GB", { dateStyle: "medium" })} at ${time}`;
}
