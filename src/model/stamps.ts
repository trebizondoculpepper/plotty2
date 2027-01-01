import { cleanName } from "./names.ts";
import { INTENSITY } from "./tagLinks.ts";
import { firstSymbol, isTextStamp, tagIcon } from "./tags.ts";
import type { Scene, Story, StoryEdit, Tag, TagLink } from "./story.ts";

/*
 * A stamp is how a tag of the type Utility shows on a scene. A scene has it exactly when it is linked
 * to that tag, and nothing else says so.
 */

/** A small mark on a scene. The author decides what each means. */
export interface Stamp {
  readonly tag: Tag;
  /** What the stamp Text says on this scene. Empty on every other. */
  readonly words: string;
}

type WithTags = Pick<Story, "tags">;

/** By the list of tags, since every scene asks. */
const known = new WeakMap<readonly Tag[], readonly Tag[]>();

/** All stamps of a story, in the order in which they show everywhere. */
export function stampTags({ tags }: WithTags): readonly Tag[] {
  const stamps = known.get(tags) ?? tags.filter(({ type }) => type === "utility");
  known.set(tags, stamps);
  return stamps;
}

/** The stamp with this id, unless its tag is gone or is no stamp any more. */
export function stampTag(story: WithTags, id: string | null): Tag | null {
  return stampTags(story).find((tag) => tag.id === id) ?? null;
}

/** The stamps on a scene. */
export function stampsOf(story: WithTags, { tags: links }: Pick<Scene, "tags">): readonly Stamp[] {
  return stampTags(story).flatMap((tag) => {
    const link = links.find((each) => each.tag === tag.id);
    return link ? [{ tag, words: link.words ?? "" }] : [];
  });
}

/** Its name for a screen reader and for the pointer. */
export function stampName({ tag, words }: Stamp): string {
  return words === "" ? tag.name : words;
}

/** What is drawn on it. An author can take the icon of a tag away, and then it is a letter. */
export function stampSign(tag: Tag): string {
  return tagIcon(tag) || firstSymbol(tag.name).toUpperCase();
}

/** A title with the stamps, for a drawing where a screen reader gets nothing but one name. */
export function withStamps(title: string, stamps: readonly Stamp[]): string {
  if (stamps.length === 0) return title;
  return `${title}, stamps: ${stamps.map(stampName).join(", ")}`;
}

/**
 * Puts a stamp on scenes. One that is there stays with its intensity and its role, and the stamp Text
 * gets the words.
 */
export function putStamp(
  story: Story,
  ids: readonly string[],
  stamp: string,
  words = "",
): StoryEdit<null> {
  const tag = stampTag(story, stamp);
  if (!tag || isMissing(story, ids)) return { ok: false, problem: "missing" };
  const own = wordsFor(tag, words);
  return changeScenes(story, ids, ({ tags }) => {
    const old = tags.find((link) => link.tag === stamp);
    if (old && (old.words ?? "") === own) return tags;
    const { words: _, ...rest } = old ?? { tag: stamp, intensity: INTENSITY.initial, role: "" };
    const link: TagLink = own === "" ? rest : { ...rest, words: own };
    return old ? tags.map((each) => (each === old ? link : each)) : [...tags, link];
  });
}

/** Puts a stamp on those of the scenes that don't have it. */
export function addStamp(
  story: Story,
  ids: readonly string[],
  stamp: string,
  words = "",
): StoryEdit<null> {
  const having = new Set(
    story.scenes.filter(({ tags }) => tags.some(({ tag }) => tag === stamp)).map(({ id }) => id),
  );
  return putStamp(
    story,
    ids.filter((id) => !having.has(id)),
    stamp,
    words,
  );
}

export function removeStamp(story: Story, ids: readonly string[], stamp: string): StoryEdit<null> {
  if (!stampTag(story, stamp) || isMissing(story, ids)) return { ok: false, problem: "missing" };
  return changeScenes(story, ids, ({ tags }) => without(tags, (tag) => tag === stamp));
}

/** Whether all of the scenes have the stamp. Without words, one with any words is the same. */
export function allHaveStamp(scenes: readonly Scene[], tag: Tag, words = ""): boolean {
  const own = wordsFor(tag, words);
  return scenes.every(({ tags }) =>
    tags.some((link) => link.tag === tag.id && (own === "" || own === link.words)),
  );
}

/**
 * What choosing a stamp for scenes does: it puts it on, or takes it off if all of them have it.
 * Other words take the place of the old ones. Without any, these stay.
 */
export function clickStamp(
  story: Story,
  ids: readonly string[],
  stamp: string,
  words = "",
): StoryEdit<"put" | "removed"> {
  const tag = stampTag(story, stamp);
  if (!tag) return { ok: false, problem: "missing" };
  const scenes = story.scenes.filter(({ id }) => ids.includes(id));
  const isOff = allHaveStamp(scenes, tag, words);
  const put = wordsFor(tag, words) === "" ? addStamp : putStamp;
  const edit = isOff ? removeStamp(story, ids, stamp) : put(story, ids, stamp, words);
  return edit.ok ? { ...edit, thing: isOff ? "removed" : "put" } : edit;
}

/** Takes every stamp off every scene. The tags stay. */
export function clearStamps(story: Story): Story {
  const stamps = new Set(stampTags(story).map(({ id }) => id));
  const all = story.scenes.map(({ id }) => id);
  const edit = changeScenes(story, all, ({ tags }) => without(tags, (tag) => stamps.has(tag)));
  return edit.ok ? edit.story : story;
}

export function countStamps(story: Story): number {
  return story.scenes.reduce((sum, scene) => sum + stampsOf(story, scene).length, 0);
}

const wordsFor = (tag: Tag, words: string) => (isTextStamp(tag) ? cleanName(words) : "");

/** The same list when nothing goes. */
function without(links: readonly TagLink[], goes: (tag: string) => boolean): readonly TagLink[] {
  return links.some(({ tag }) => goes(tag)) ? links.filter(({ tag }) => !goes(tag)) : links;
}

/** The same story when no scene changes, so that Undo has no step for it. */
function changeScenes(
  story: Story,
  ids: readonly string[],
  linksOf: (scene: Scene) => readonly TagLink[],
): StoryEdit<null> {
  const scenes = story.scenes.map((scene) => {
    const tags = ids.includes(scene.id) ? linksOf(scene) : scene.tags;
    return tags === scene.tags ? scene : { ...scene, tags };
  });
  const isSame = scenes.every((scene, i) => scene === story.scenes[i]);
  return { ok: true, story: isSame ? story : { ...story, scenes }, thing: null };
}

const isMissing = ({ scenes }: Story, ids: readonly string[]) =>
  ids.some((id) => !scenes.some((scene) => scene.id === id));
