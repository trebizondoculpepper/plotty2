import { allChapters, placedIn } from "./placement.ts";
import { addScene, type Chapter, type Scene, type Story, type StoryEdit } from "./story.ts";

import { CRUMB, middlesOf, nextAngle, putAt, putAtEnd, putBeside, type Middles } from "./track.ts";

/**
 * Where scenes can go. The end of null is the end of the shared unplaced chapter. They come into the
 * same one with an angle, which is where they stand on the outer track of the wheel.
 */
export type SceneSpot =
  | { readonly before: string }
  | { readonly after: string }
  | { readonly endOf: string | null }
  | { readonly at: number };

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
  return moveOn(unplacedMiddles(story), story, ids, spot);
}

/** The same, with the track as it was before. A scene that is new isn't on it yet. */
function moveOn(
  track: Middles,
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
  if ("at" in spot || "endOf" in spot) {
    // The angle is only for the track. In lists the scene comes last, as at the end.
    chapter = "at" in spot ? null : spot.endOf;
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
  const own = moving.map(({ id }) => id);
  const others = new Map([...track].filter(([id]) => !chosen.has(id)));
  const angles = placedIn(story)({ chapter })
    ? others
    : middlesAt(others, own, spot, rest, withEmptyChapters(track, story));
  // A scene that is dropped where it was already leaves nothing to undo. On the track the order can
  // be the same and the place another. Only the end is no place there, so the last one stays.
  const isThere = "endOf" in spot || own.every((id) => !isAway(track.get(id), angles.get(id)));
  if (isSameOrder(story, moved.story) && isThere) return { ok: true, story, thing: moving };
  const after = withAngles(moved.story, angles);
  return { ok: true, story: after, thing: storyOrder(after).filter(({ id }) => chosen.has(id)) };
}

function isAway(before: number | undefined, after: number | undefined): boolean {
  if (before === undefined || after === undefined) return before !== after;
  return Math.abs(before - after) > CRUMB;
}

/** Where the scenes stand on the track after a move to a spot that isn't in the book. */
function middlesAt(
  others: Middles,
  moving: readonly string[],
  spot: SceneSpot,
  rest: readonly Scene[],
  ring: Middles,
): Middles {
  if ("at" in spot) return putAt(others, moving, spot.at);
  if ("before" in spot) return putBeside(others, moving, spot.before, "before");
  if ("after" in spot) return putBeside(others, moving, spot.after, "after");
  const last = spot.endOf && rest.findLast(({ chapter }) => chapter === spot.endOf);
  if (last) return putBeside(others, moving, last.id, "after");
  // The first scenes of a chapter come right where it stood without any.
  const middle = spot.endOf === null ? undefined : ring.get(spot.endOf);
  return middle === undefined ? putAtEnd(others, moving) : putAt(others, moving, middle);
}

// Both the drawing and its controls use the same immutable story while the wheel turns.
const trackByStory = new WeakMap<
  Pick<Story, "chapters" | "unplacedChapters" | "scenes">,
  Middles
>();

/** Where the unplaced scenes stand on the outer track of the wheel. */
export function unplacedMiddles(
  story: Pick<Story, "chapters" | "unplacedChapters" | "scenes">,
): Middles {
  const previous = trackByStory.get(story);
  if (previous) return previous;
  const track = middlesOf(unplacedOrder(story));
  trackByStory.set(story, track);
  return track;
}

/** The same, and where the unplaced chapters without scenes stand, by their ids. */
export function ringMiddles(
  story: Pick<Story, "chapters" | "unplacedChapters" | "scenes">,
): Middles {
  return withEmptyChapters(unplacedMiddles(story), story);
}

/**
 * They have no place of their own, and wait after the scenes, or in the widest gap. No scene makes
 * room for them, since each stands where the author put it.
 */
function withEmptyChapters(
  track: Middles,
  { unplacedChapters, scenes }: Pick<Story, "unplacedChapters" | "scenes">,
): Middles {
  const empty = unplacedChapters.filter(({ id }) => !scenes.some(({ chapter }) => chapter === id));
  return empty.reduce<Middles>((ring, { id }) => new Map([...ring, [id, nextAngle(ring)]]), track);
}

function unplacedOrder(story: Pick<Story, "chapters" | "unplacedChapters" | "scenes">) {
  const isPlaced = placedIn(story);
  return storyOrder(story).filter((scene) => !isPlaced(scene));
}

/**
 * Keeps the unplaced scenes where they stood when others joined or left them. A new one gets the
 * next free place, and a placed one has no angle.
 */
export function keepAngles(before: Story, after: Story): Story {
  if (before.scenes === after.scenes && before.chapters === after.chapters) return after;
  const outside = unplacedOrder(before);
  const ids = new Set(outside.map(({ id }) => id));
  const unplaced = unplacedOrder(after);
  // Almost every edit, such as each letter that is typed, so this comes before the slow part.
  if (unplaced.length === ids.size && unplaced.every(({ id }) => ids.has(id))) return after;
  const was = middlesOf(outside);
  const known = unplaced.map((scene) => ({
    ...scene,
    angle: scene.angle ?? was.get(scene.id) ?? null,
  }));
  return withAngles(after, middlesOf(known));
}

/** The story with its unplaced scenes at these places, and no other scene with one. */
export function withAngles(story: Story, angles: Middles): Story {
  const scenes = story.scenes.map((scene) => {
    const angle = angles.get(scene.id) ?? null;
    return scene.angle === angle ? scene : { ...scene, angle };
  });
  // The same story again when all stand there already, so that whoever remembers it knows it.
  return scenes.every((scene, i) => scene === story.scenes[i]) ? story : { ...story, scenes };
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
  // The others stay where they are, also when there wasn't an angle for them yet.
  const track = unplacedMiddles(story);
  const added = addScene(withAngles(story, track), null);
  if (!added.ok) return added;
  // The new one makes room only where it goes, and none where it never stands.
  const moved = moveOn(track, added.story, [added.thing.id], spot);
  return moved.ok ? { ...moved, thing: moved.thing[0] } : moved;
}
