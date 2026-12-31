import { cleanName } from "./names.ts";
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
  {
    name = "",
    source,
    shows = "",
    image,
  }: Pick<Picture, "source" | "image"> & Partial<Pick<Picture, "name" | "shows">>,
): StoryEdit<Picture, "missing" | "image"> {
  if (nameOf(story, of) === null) return { ok: false, problem: "missing" };
  if (!isImage(image)) return { ok: false, problem: "image" };
  const thing = {
    id: freshId(story),
    of,
    name: cleanName(name),
    source,
    shows: shows.trim(),
    image,
    standsForScene: false,
  };
  return { ok: true, story: { ...story, pictures: [...story.pictures, thing] }, thing };
}

/** The pictures of one scene, chapter, tag or idea, in the order in which they were added. */
export function picturesOf({ pictures }: Story, id: string): readonly Picture[] {
  return pictures.filter(({ of }) => of === id);
}

/** What a picture shows, for someone who can't see it. One from before has what it was made from. */
export function pictureWords({ shows, source }: Pick<Picture, "shows" | "source">): string {
  return shows || source.trim() || "Without a description";
}

/** What a picture is called among those of its thing, which is its number until the author names it. */
export function pictureName({ name }: Pick<Picture, "name">, at: number): string {
  return name === "" ? `Picture ${at + 1}` : name;
}

/**
 * Lets one of its own pictures stand for a scene, or none, so that words alone do. It changes no
 * picture itself, and the others stay.
 */
export function chooseScenePicture(
  story: Story,
  scene: string,
  picture: string | null,
): StoryEdit<Picture | null> {
  const own = picturesOf(story, scene);
  const thing = own.find(({ id }) => id === picture) ?? null;
  if (!story.scenes.some(({ id }) => id === scene) || (picture !== null && !thing)) {
    return { ok: false, problem: "missing" };
  }
  if ((own.find(({ standsForScene }) => standsForScene) ?? null) === thing) {
    return { ok: true, story, thing };
  }
  const pictures = story.pictures.map((each) =>
    each.of === scene && each.standsForScene !== (each === thing)
      ? { ...each, standsForScene: each === thing }
      : each,
  );
  const now = pictures.find(({ id }) => id === picture) ?? null;
  return { ok: true, story: { ...story, pictures }, thing: now };
}

/** Names a picture, to tell it from the others of the same thing. An empty name takes it away. */
export function namePicture(story: Story, id: string, name: string): StoryEdit<Picture> {
  const old = story.pictures.find((each) => each.id === id);
  if (!old) return { ok: false, problem: "missing" };
  if (old.name === cleanName(name)) return { ok: true, story, thing: old };
  const thing = { ...old, name: cleanName(name) };
  const pictures = story.pictures.map((each) => (each === old ? thing : each));
  return { ok: true, story: { ...story, pictures }, thing };
}

/** Takes one picture out of the story. What it was of stays, and so do the others. */
export function removePicture(story: Story, id: string): StoryEdit<Picture> {
  const thing = story.pictures.find((each) => each.id === id);
  if (!thing) return { ok: false, problem: "missing" };
  return {
    ok: true,
    story: { ...story, pictures: story.pictures.filter((each) => each !== thing) },
    thing,
  };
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
