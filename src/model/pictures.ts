import { allChapters } from "./placement.ts";
import { freshId, type Picture, type Story, type StoryEdit } from "./story.ts";
import { chapterTitle, ideaWords, sceneTitle } from "./titles.ts";

/** Whether a text is an image that every browser shows, and that holds nothing to run. */
export function isImage(text: string): boolean {
  return /^data:image\/(?:avif|jpeg|png|webp);base64,[\dA-Za-z+/]+={0,2}$/.test(text);
}

/**
 * Adds a picture of a scene, a chapter, a tag or an idea after its others. `source` is the
 * description that it was made from, which stays as it is when the author rewrites that.
 */
export function addPicture(
  story: Story,
  of: string,
  { source, image }: Pick<Picture, "source" | "image">,
): StoryEdit<Picture, "missing" | "image"> {
  if (nameOf(story, of) === null) return { ok: false, problem: "missing" };
  if (!isImage(image)) return { ok: false, problem: "image" };
  const thing = { id: freshId(story), of, source, image };
  return { ok: true, story: { ...story, pictures: [...story.pictures, thing] }, thing };
}

/** The names of what some pictures are of, each once. */
export function picturedNames(story: Story, ids: readonly string[]): readonly string[] {
  const chosen = story.pictures.filter(({ id }) => ids.includes(id));
  return [...new Set(chosen.map(({ of }) => of))].flatMap((of) => nameOf(story, of) ?? []);
}

/** What a scene, chapter, tag or idea is called, or null if the story has no such thing. */
function nameOf(story: Story, id: string): string | null {
  const isIt = (thing: { readonly id: string }) => thing.id === id;
  const tag = story.tags.find(isIt);
  if (tag) return tag.name;
  const scene = story.scenes.find(isIt);
  if (scene) return sceneTitle(scene);
  const chapter = allChapters(story).find(isIt);
  if (chapter) return chapterTitle(chapter, story);
  const idea = story.ideas.find(isIt);
  // The first line is enough to know it by.
  return idea ? ideaWords(idea).trim().split("\n", 1)[0] || "Untitled idea" : null;
}
