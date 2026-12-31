import { cleanName } from "./names.ts";
import { addTag, isTextStamp } from "./tags.ts";
import {
  addScene,
  editScene,
  replace,
  type Scene,
  type SceneWords,
  type Story,
  type StoryEdit,
  type Tag,
  type TagLink,
} from "./story.ts";

/** The intensities that a link can have. Everything that shows or checks one takes them from here. */
export const INTENSITY = { min: -5, max: 5, step: 0.5, initial: 1 } as const;

interface LinkDetails {
  /** null is an emptied field, and gives the initial intensity. */
  readonly intensity: number | null;
  readonly role: string;
  /** Left out for every tag but the stamp "Text". */
  readonly words: string;
}

type LinkProblem =
  /** The story has no such scene or tag, or they aren't linked. */
  | "missing"
  /** The intensity is outside the range or between two steps. */
  | "intensity";

/** Links a tag to a scene. If they are linked already, this gives that link, unchanged. */
export function linkTag(
  story: Story,
  sceneId: string,
  tagId: string,
  { intensity = null, role = "", words = "" }: Partial<LinkDetails> = {},
): StoryEdit<TagLink, LinkProblem> {
  const { scene, tag, link } = find(story, sceneId, tagId);
  if (!scene || !tag) return { ok: false, problem: "missing" };
  if (link) return { ok: true, story, thing: link };
  const thing = linkOf(tag, { intensity, role, words });
  if (!thing) return { ok: false, problem: "intensity" };
  return { ok: true, story: withLinks(story, scene, [...scene.tags, thing]), thing };
}

/**
 * Keeps what the author wrote in a scene, and links the tags that it names. Links that the scene
 * has already stay as they are, and none goes.
 */
export function writeScene(
  story: Story,
  sceneId: string,
  words: Partial<SceneWords>,
  named: readonly string[] = [],
): StoryEdit<Scene> {
  const edit = editScene(story, sceneId, words);
  if (!edit.ok) return edit;
  const has = (id: string) => edit.thing.tags.some(({ tag }) => tag === id);
  const isNew = (id: string) => !has(id) && story.tags.some((tag) => tag.id === id);
  const links = [...new Set(named)].filter(isNew).map((tag) => ({
    ...{ tag, intensity: INTENSITY.initial, role: "" },
  }));
  if (links.length === 0) return edit;
  const thing = { ...edit.thing, tags: [...edit.thing.tags, ...links] };
  return { ok: true, story: withLinks(edit.story, edit.thing, thing.tags), thing };
}

/** Adds an unplaced scene that has the tag. */
export function addTaggedScene(
  story: Story,
  tagId: string,
  title: string,
): StoryEdit<Scene, LinkProblem> {
  const added = addScene(story, null, { title });
  if (!added.ok) return added;
  const linked = linkTag(added.story, added.thing.id, tagId);
  if (!linked.ok) return linked;
  return { ok: true, story: linked.story, thing: added.thing };
}

/** Links the tag with a name to a scene, and makes that tag if there is none. */
export function linkTagNamed(
  story: Story,
  sceneId: string,
  name: string,
): StoryEdit<TagLink, LinkProblem | "blank"> {
  const added = addTag(story, name);
  if (!added.ok) return { ok: false, problem: "blank" };
  return linkTag(added.story, sceneId, added.thing.id);
}

export function editTagLink(
  story: Story,
  sceneId: string,
  tagId: string,
  details: Partial<LinkDetails>,
): StoryEdit<TagLink, LinkProblem> {
  const { scene, tag, link } = find(story, sceneId, tagId);
  if (!scene || !tag || !link) return { ok: false, problem: "missing" };
  const { intensity = link.intensity, role = link.role, words = link.words ?? "" } = details;
  const thing = linkOf(tag, { intensity, role, words });
  if (!thing) return { ok: false, problem: "intensity" };
  const links = scene.tags.map((other) => (other === link ? thing : other));
  return { ok: true, story: withLinks(story, scene, links), thing };
}

/** Takes a tag off a scene. Both stay in the story. */
export function unlinkTag(story: Story, sceneId: string, tagId: string): StoryEdit<TagLink> {
  const { scene, link } = find(story, sceneId, tagId);
  if (!scene || !link) return { ok: false, problem: "missing" };
  const links = scene.tags.filter((other) => other !== link);
  return { ok: true, story: withLinks(story, scene, links), thing: link };
}

/** Takes tags off scenes, in one step. What isn't linked is left as it is. */
export function unlinkTags(
  story: Story,
  links: readonly { readonly scene: string; readonly tag: string }[],
): StoryEdit<null> {
  const after = links.reduce((now, { scene, tag }) => {
    const edit = unlinkTag(now, scene, tag);
    return edit.ok ? edit.story : now;
  }, story);
  if (after === story) return { ok: false, problem: "missing" };
  return { ok: true, story: after, thing: null };
}

/** The intensity that a link gets for any number. null gives the one of a new link. */
export function nearestIntensity(number: number | null): number {
  if (number === null) return INTENSITY.initial;
  const { min, max, step } = INTENSITY;
  const steps = Math.round((Math.min(max, Math.max(min, number)) - min) / step);
  // Adding 0 turns -0 into 0.
  return min + steps * step + 0;
}

function find(story: Story, sceneId: string, tagId: string) {
  const scene = story.scenes.find(({ id }) => id === sceneId);
  const tag = story.tags.find(({ id }) => id === tagId);
  return { scene, tag, link: scene?.tags.find((link) => link.tag === tagId) };
}

function withLinks(story: Story, scene: Scene, tags: readonly TagLink[]): Story {
  return { ...story, scenes: replace(story.scenes, { ...scene, tags }) };
}

/** Nothing when a link can't have the intensity. */
function linkOf(tag: Tag, details: LinkDetails): TagLink | undefined {
  const value = details.intensity ?? INTENSITY.initial;
  const { min, max, step } = INTENSITY;
  if (!(value >= min && value <= max && Number.isInteger((value - min) / step))) return undefined;
  // Adding 0 turns -0 into 0.
  const link = { tag: tag.id, intensity: value + 0, role: cleanName(details.role) };
  const words = isTextStamp(tag) ? cleanName(details.words) : "";
  return words === "" ? link : { ...link, words };
}
