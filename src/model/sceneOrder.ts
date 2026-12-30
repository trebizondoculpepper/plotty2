import { allChapters } from "./placement.ts";
import { addScene, type Chapter, type Scene, type Story, type StoryEdit } from "./story.ts";

/** Where scenes can go. The end of null is the end of the shared unplaced chapter. */
export type SceneSpot =
  | { readonly before: string }
  | { readonly after: string }
  | { readonly endOf: string | null };

type Direction = "earlier" | "later";

/** The placed scenes, chapter by chapter, and then the unplaced ones, those without a chapter last. */
export function storyOrder(
  story: Pick<Story, "chapters" | "unplacedChapters" | "scenes">,
): readonly Scene[] {
  return [
    ...scenesIn(allChapters(story), story.scenes),
    ...story.scenes.filter(({ chapter }) => chapter === null),
  ];
}

/**
 * Moves scenes to one place, where they follow each other in story order. They take the chapter
 * that they land in, placed or not, and nothing else about them changes.
 */
export function moveScenes(
  story: Story,
  ids: readonly string[],
  spot: SceneSpot,
): StoryEdit<readonly Scene[]> {
  const chosen = new Set(ids);
  const moving = storyOrder(story).filter(({ id }) => chosen.has(id));
  if (moving.length < chosen.size) return { ok: false, problem: "missing" };

  const rest = story.scenes.filter(({ id }) => !chosen.has(id));
  let chapter: string | null;
  let at: number;
  if ("endOf" in spot) {
    chapter = spot.endOf;
    if (chapter !== null && !allChapters(story).some(({ id }) => id === chapter)) {
      return { ok: false, problem: "missing" };
    }
    const last = rest.findLastIndex((scene) => scene.chapter === chapter);
    at = last < 0 ? rest.length : last + 1;
  } else {
    const besideId = "before" in spot ? spot.before : spot.after;
    const beside = story.scenes.find(({ id }) => id === besideId);
    if (!beside) return { ok: false, problem: "missing" };
    if (chosen.has(besideId)) return { ok: true, story, thing: moving };
    chapter = beside.chapter;
    at = rest.indexOf(beside) + ("before" in spot ? 0 : 1);
  }
  if (moving.length === 0) return { ok: true, story, thing: moving };

  const moved = insert(story, rest, at, moving, chapter);
  // A scene that is dropped where it was already leaves nothing to undo.
  if (isSameOrder(story, moved.story)) return { ok: true, story, thing: moving };
  return { ok: true, ...moved };
}

/**
 * Moves placed scenes one step through the story. Each passes the scene next to it and takes that
 * scene's chapter. One that would pass another chosen scene, or the end of the story, stays.
 * Unplaced scenes don't move.
 */
export function stepScenes(story: Story, ids: readonly string[], direction: Direction): Story {
  const chosen = new Set(ids);
  const later = direction === "later";
  const queue = placedScenes(story).filter(({ id }) => chosen.has(id));
  if (later) queue.reverse();
  return queue.reduce((now, { id }) => {
    const placed = placedScenes(now);
    const next = placed[placed.findIndex((scene) => scene.id === id) + (later ? 1 : -1)];
    if (!next || chosen.has(next.id)) return now;
    const moving = placed.filter((scene) => scene.id === id);
    const rest = now.scenes.filter((scene) => scene.id !== id);
    return insert(now, rest, rest.indexOf(next) + (later ? 1 : 0), moving, next.chapter).story;
  }, story);
}

function isSameOrder(one: Story, other: Story): boolean {
  const others = storyOrder(other);
  return storyOrder(one).every(
    ({ id, chapter }, i) => others[i].id === id && others[i].chapter === chapter,
  );
}

function insert(
  story: Story,
  rest: readonly Scene[],
  at: number,
  moving: readonly Scene[],
  chapter: string | null,
): { readonly story: Story; readonly thing: readonly Scene[] } {
  const thing = moving.map((scene) => ({ ...scene, chapter }));
  return { story: { ...story, scenes: rest.toSpliced(at, 0, ...thing) }, thing };
}

const placedScenes = ({ chapters, scenes }: Story) => scenesIn(chapters, scenes);

function scenesIn(chapters: readonly Chapter[], scenes: readonly Scene[]): Scene[] {
  return chapters.flatMap(({ id }) => scenes.filter(({ chapter }) => chapter === id));
}

/** Adds a "New Card" at a place, in the chapter that is there, or unplaced as well. */
export function addSceneAt(story: Story, spot: SceneSpot): StoryEdit<Scene> {
  const added = addScene(story, null);
  if (!added.ok) return added;
  const moved = moveScenes(added.story, [added.thing.id], spot);
  return moved.ok ? { ...moved, thing: moved.thing[0] } : moved;
}
