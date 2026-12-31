import { sameName } from "./names.ts";
import { storyOrder } from "./sceneOrder.ts";
import type { Idea, Picture, Scene, Story, StoryEdit, Tag, TagLink } from "./story.ts";
import { differentNames, isTextStamp, tagColor, tagIcon } from "./tags.ts";

/** What a merged tag loses, since the first one keeps its own. */
export type DiscardedPart = "type" | "icon" | "color" | "notes";

interface MergedScene {
  readonly scene: Scene;
  /** The links that become one, in the order in which the tags were chosen. */
  readonly before: readonly TagLink[];
  readonly link: TagLink;
}

/** What merging some tags would give. Nothing has changed yet. */
export interface TagMerge {
  /** The tags as they are, in the order in which they were chosen. The first one stays. */
  readonly tags: readonly Tag[];
  readonly merged: Tag;
  /** Each scene that has any of them, in story order. */
  readonly scenes: readonly MergedScene[];
  /** The ideas that would name the first tag in place of another one, as they would be. */
  readonly ideas: readonly Idea[];
  /** The pictures of the other tags, which the first one would get. */
  readonly pictures: readonly Picture[];
  /** What goes with each of the other tags. One that loses nothing isn't here. */
  readonly discarded: readonly { readonly tag: Tag; readonly parts: readonly DiscardedPart[] }[];
}

/** The story lacks one of the tags, or they are fewer than two different ones. */
type MergeProblem = "missing" | "too few";

type TagMergePlan =
  | { readonly ok: true; readonly merge: TagMerge }
  | { readonly ok: false; readonly problem: MergeProblem };

/** Works out what merging tags would give, in the order in which they were chosen. It changes nothing. */
export function previewTagMerge(story: Story, ids: readonly string[]): TagMergePlan {
  const chosen = [...new Set(ids)];
  const tags = chosen.flatMap((id) => story.tags.find((tag) => tag.id === id) ?? []);
  if (tags.length < chosen.length) return { ok: false, problem: "missing" };
  if (tags.length < 2) return { ok: false, problem: "too few" };
  const [first, ...others] = tags;
  const isOther = (id: string) => others.some((tag) => tag.id === id);
  const names = [...first.otherNames, ...others.flatMap((tag) => [tag.name, ...tag.otherNames])];
  const merged: Tag = {
    ...first,
    description: tags
      .map(({ description }) => description)
      .filter((description) => description.trim() !== "")
      .join(""),
    otherNames: differentNames(names).filter((name) => !sameName(name, first.name)),
  };
  const scenes = storyOrder(story).flatMap((scene) => {
    const before = tags.flatMap(({ id }) => scene.tags.find((link) => link.tag === id) ?? []);
    return before.length === 0 ? [] : [{ scene, before, link: mergedLink(first, before) }];
  });
  const ideas = story.ideas
    .filter(({ tags: own, became }) => own.some(isOther) || became.some(({ id }) => isOther(id)))
    .map((idea) => renamed(idea, first.id, isOther));
  const pictures = story.pictures.filter(({ of }) => isOther(of));
  const discarded = others
    .map((tag) => ({ tag, parts: discardedParts(first, tag) }))
    .filter(({ parts }) => parts.length > 0);
  return { ok: true, merge: { tags, merged, scenes, ideas, pictures, discarded } };
}

/** Makes several tags one, exactly as the preview says. The first one chosen stays. */
export function mergeTags(story: Story, ids: readonly string[]): StoryEdit<Tag, MergeProblem> {
  const plan = previewTagMerge(story, ids);
  if (!plan.ok) return plan;
  const { merged, scenes, ideas, pictures, tags } = plan.merge;
  const isMerged = (id: string) => tags.some((tag) => tag.id === id);
  const links = new Map(scenes.map(({ scene, link }) => [scene.id, link]));
  const byId = new Map(ideas.map((idea) => [idea.id, idea]));
  const thing = merged;
  const now: Story = {
    ...story,
    tags: story.tags.flatMap((tag) => {
      if (tag.id === merged.id) return [merged];
      return isMerged(tag.id) ? [] : [tag];
    }),
    scenes: story.scenes.map((scene) => {
      const link = links.get(scene.id);
      if (!link) return scene;
      // It stands where the first of them stood.
      const at = scene.tags.findIndex(({ tag }) => isMerged(tag));
      return {
        ...scene,
        tags: scene.tags.flatMap((each, i) => {
          if (i === at) return [link];
          return isMerged(each.tag) ? [] : [each];
        }),
      };
    }),
    ideas: story.ideas.map((idea) => byId.get(idea.id) ?? idea),
    pictures: story.pictures.map((picture) =>
      pictures.includes(picture) ? { ...picture, of: merged.id } : picture,
    ),
  };
  return { ok: true, story: now, thing };
}

/** The strongest one counts, for or against, and of two that are as strong the one for. */
function mergedLink(tag: Tag, links: readonly TagLink[]): TagLink {
  const intensity = links
    .map((link) => link.intensity)
    .reduce((most, each) => {
      const [size, other] = [Math.abs(most), Math.abs(each)];
      return other > size || (other === size && each > most) ? each : most;
    });
  const words = links.map((link) => link.words ?? "").filter((each) => each !== "");
  const hasWords = isTextStamp(tag);
  // Words that the tag can't have are kept beside what it does in the scene.
  const roles = [...links.map(({ role }) => role.trim()), ...(hasWords ? [] : words)];
  const role = roles.filter((each) => each !== "").join("; ");
  const link = { tag: tag.id, intensity, role };
  return hasWords && words.length > 0 ? { ...link, words: words.join("; ") } : link;
}

/** An idea with the first tag in place of the others, and each tag once. */
function renamed(idea: Idea, first: string, isOther: (id: string) => boolean): Idea {
  const now = (id: string) => (isOther(id) ? first : id);
  const became = idea.became
    .map((link) => (link.kind === "tag" ? { ...link, id: now(link.id) } : link))
    .filter((link, i, all) => all.findIndex(({ id }) => id === link.id) === i);
  // What it became isn't among the tags that it was given.
  const tags = [...new Set(idea.tags.map(now))].filter(
    (tag) => !became.some(({ id }) => id === tag),
  );
  return { ...idea, tags, became };
}

/** The look of a tag counts as it shows, also where it comes from the type. */
function discardedParts(first: Tag, tag: Tag): readonly DiscardedPart[] {
  const parts: readonly (readonly [DiscardedPart, boolean])[] = [
    ["type", tag.type !== first.type],
    ["icon", tagIcon(tag) !== tagIcon(first)],
    ["color", tagColor(tag) !== tagColor(first)],
    ["notes", tag.notes.trim() !== ""],
  ];
  return parts.filter(([, isLost]) => isLost).map(([part]) => part);
}
