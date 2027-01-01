import { cleanName, sameName } from "./names.ts";
import {
  picturesWithout,
  freshId,
  replace,
  unlinked,
  type Color,
  type Story,
  type StoryEdit,
  type Tag,
} from "./story.ts";
import { STAMP_LOOKS } from "./stampKinds.ts";
import { FIRST_TAG_TYPE, tagType, type TagTypeId } from "./tagTypes.ts";

type TagDetails = Omit<Tag, "id" | "stamp">;

type TagProblem =
  /** The name is empty. */
  | "blank"
  /** Another tag has the name. */
  | "taken"
  /** The story has no such tag. */
  | "missing";

/** Adds a tag. A name that exists gives the tag that has it, unchanged. */
export function addTag(
  story: Story,
  name: string,
  type: TagTypeId = FIRST_TAG_TYPE,
): StoryEdit<Tag, "blank"> {
  const clean = cleanName(name);
  if (clean === "") return { ok: false, problem: "blank" };
  const existing = story.tags.find((tag) => sameName(tag.name, clean));
  if (existing) return { ok: true, story, thing: existing };
  const thing: Tag = {
    id: freshId(story),
    name: clean,
    type,
    icon: null,
    description: "",
    color: null,
    otherNames: [],
    notes: "",
  };
  return { ok: true, story: { ...story, tags: [...story.tags, thing] }, thing };
}

export function editTag(
  story: Story,
  id: string,
  details: Partial<TagDetails>,
): StoryEdit<Tag, TagProblem> {
  const old = story.tags.find((tag) => tag.id === id);
  if (!old) return { ok: false, problem: "missing" };
  const {
    type = old.type,
    description = old.description,
    color = old.color,
    icon: symbol = old.icon,
    notes = old.notes,
  } = details;
  const name = cleanName(details.name ?? old.name);
  if (name === "") return { ok: false, problem: "blank" };
  if (story.tags.some((tag) => tag.id !== id && sameName(tag.name, name))) {
    return { ok: false, problem: "taken" };
  }
  const icon = symbol === null ? null : firstSymbol(symbol);
  const otherNames = differentNames(details.otherNames ?? old.otherNames);
  const thing = { ...old, name, type, icon, description, color, otherNames, notes };
  return { ok: true, story: { ...story, tags: replace(story.tags, thing) }, thing };
}

/** Whether its links can have words, each its own. That stays when its name or its type changes. */
export const isTextStamp = ({ stamp }: Pick<Tag, "stamp">) => stamp === "words";

/** The colour that a tag has: that of its type, unless the author gave it another. */
export function tagColor({ type, color }: Pick<Tag, "type" | "color">): Color {
  return color ?? tagType(type).color;
}

/** Its icon, in the same way. Empty when the author wants none. */
export function tagIcon({ type, icon }: Pick<Tag, "type" | "icon">): string {
  return icon ?? tagType(type).icon;
}

/** Its icon and its name, where there can be only words. */
export function tagWords(tag: Pick<Tag, "type" | "icon" | "name">): string {
  return `${tagIcon(tag)} ${tag.name}`.trim();
}

/** Gives a tag a colour of its own, or with null that of its type. */
export function recolorTag(
  story: Story,
  id: string,
  color: Color | null,
): StoryEdit<Tag, TagProblem> {
  const old = story.tags.find((tag) => tag.id === id);
  if (old?.color === color) return { ok: true, story, thing: old };
  return editTag(story, id, { color });
}

/** Takes a tag out of the story and out of every scene. The scenes stay. */
export function deleteTag(story: Story, id: string): StoryEdit<Tag> {
  const thing = story.tags.find((tag) => tag.id === id);
  if (!thing) return { ok: false, problem: "missing" };
  const tags = story.tags.filter((tag) => tag !== thing);
  const scenes = story.scenes.map((scene) =>
    scene.tags.some((link) => link.tag === id)
      ? { ...scene, tags: scene.tags.filter((link) => link.tag !== id) }
      : scene,
  );
  const ideas = unlinked(story.ideas, "tag", id);
  const pictures = picturesWithout(story, [id]);
  return { ok: true, story: { ...story, tags, scenes, ideas, pictures }, thing };
}

/**
 * The first symbol as a reader sees it, which can be several characters to a computer. The sign of
 * the stamp Text counts as one.
 */
export function firstSymbol(text: string): string {
  const { sign } = STAMP_LOOKS.words;
  if (text.trim() === sign) return sign;
  const [first] = new Intl.Segmenter("en", { granularity: "grapheme" }).segment(text.trim());
  return first?.segment ?? "";
}

/** Clean names, each once. */
export function differentNames(names: readonly string[]): readonly string[] {
  const kept: string[] = [];
  for (const name of names.map(cleanName)) {
    if (name !== "" && !kept.some((other) => sameName(other, name))) kept.push(name);
  }
  return kept;
}

/** Whether a search in the list of tags finds this one, by its name or another of its names. */
export function isFoundBy({ name, otherNames }: Tag, search: string): boolean {
  const words = cleanName(search).toLowerCase();
  return [name, ...otherNames].some((each) => each.toLowerCase().includes(words));
}
