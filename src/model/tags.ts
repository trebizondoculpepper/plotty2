import { cleanName, sameName } from "./names.ts";
import {
  freshId,
  replace,
  unlinked,
  type Color,
  type Story,
  type StoryEdit,
  type Tag,
} from "./story.ts";
import {
  addTagType,
  BUILT_IN,
  removeTagType,
  renameTagType,
  type TagType,
  type TagTypeEdit,
  type TagTypeProblem,
} from "./tagTypes.ts";

/** New tags take these in turn. None is among the labels that an author can choose. */
export const TAG_COLORS: readonly Color[] = [
  "#d6e4f7",
  "#d8eed8",
  "#f1dff0",
  "#f6e8cc",
  "#e6e4df",
  "#f3d9c8",
];

type TagDetails = Omit<Tag, "id">;

type TagProblem =
  /** The name is empty. */
  | "blank"
  /** Another tag has the name. */
  | "taken"
  /** The story has no such type. */
  | "no such type"
  /** The story has no such tag. */
  | "missing";

/** Adds a tag. A name that exists gives the tag that has it, unchanged. */
export function addTag(
  story: Story,
  name: string,
  type: string = BUILT_IN.unknown,
): StoryEdit<Tag, "blank" | "no such type"> {
  const clean = cleanName(name);
  if (clean === "") return { ok: false, problem: "blank" };
  const existing = story.tags.find((tag) => sameName(tag.name, clean));
  if (existing) return { ok: true, story, thing: existing };
  if (!hasType(story, type)) return { ok: false, problem: "no such type" };
  const thing: Tag = {
    id: freshId(story),
    name: clean,
    type,
    icon: "",
    description: "",
    color: TAG_COLORS[story.tags.length % TAG_COLORS.length],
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
    notes = old.notes,
  } = details;
  const name = cleanName(details.name ?? old.name);
  if (name === "") return { ok: false, problem: "blank" };
  if (story.tags.some((tag) => tag.id !== id && sameName(tag.name, name))) {
    return { ok: false, problem: "taken" };
  }
  if (!hasType(story, type)) return { ok: false, problem: "no such type" };
  const icon = firstSymbol(details.icon ?? old.icon);
  const otherNames = differentNames(details.otherNames ?? old.otherNames);
  const thing = { id, name, type, icon, description, color, otherNames, notes };
  return { ok: true, story: { ...story, tags: replace(story.tags, thing) }, thing };
}

/** The colour that the author gave a tag, or null while it has the one that it got by itself. */
export function labelOf({ color }: Pick<Tag, "color">): Color | null {
  return TAG_COLORS.includes(color) ? null : color;
}

/** Gives a tag a colour, or with null one of those that new tags take. */
export function recolorTag(
  story: Story,
  id: string,
  color: Color | null,
): StoryEdit<Tag, TagProblem> {
  const at = story.tags.findIndex((tag) => tag.id === id);
  if (at < 0) return { ok: false, problem: "missing" };
  const old = story.tags[at];
  if (labelOf(old) === color) return { ok: true, story, thing: old };
  return editTag(story, id, { color: color ?? TAG_COLORS[at % TAG_COLORS.length] });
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
  return { ok: true, story: { ...story, tags, scenes, ideas }, thing };
}

export function addType(story: Story, name: string): StoryEdit<TagType, TagTypeProblem> {
  return withTypes(story, addTagType(story.tagTypes, name));
}

export function renameType(
  story: Story,
  id: string,
  name: string,
): StoryEdit<TagType, TagTypeProblem> {
  return withTypes(story, renameTagType(story.tagTypes, id, name));
}

/** Removes a type. Its tags stay, with everything else they have, and become Unknown. */
export function removeType(story: Story, id: string): StoryEdit<TagType, TagTypeProblem> {
  const edit = withTypes(story, removeTagType(story.tagTypes, id));
  if (!edit.ok) return edit;
  const tags = story.tags.map((tag) =>
    tag.type === id ? { ...tag, type: BUILT_IN.unknown } : tag,
  );
  return { ...edit, story: { ...edit.story, tags } };
}

function withTypes(story: Story, edit: TagTypeEdit): StoryEdit<TagType, TagTypeProblem> {
  if (!edit.ok) return edit;
  return { ok: true, story: { ...story, tagTypes: edit.types }, thing: edit.type };
}

function hasType(story: Story, id: string): boolean {
  return story.tagTypes.some((type) => type.id === id);
}

/** The first symbol as a reader sees it, which can be several characters to a computer. */
export function firstSymbol(text: string): string {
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
