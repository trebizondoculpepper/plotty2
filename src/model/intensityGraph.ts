import { placedIn } from "./placement.ts";
import { shownScenes } from "./chapters.ts";
import { storyOrder } from "./sceneOrder.ts";
import type { Scene, Story, Tag } from "./story.ts";
import type { Thread } from "./threads.ts";

/** A placed scene that shows. */
interface GraphColumn {
  readonly scene: Scene;
  /** Its number in the whole story, from 1. */
  readonly number: number;
}

/** A place on the graph: in columns from the left, where 0 is the middle of the first. */
interface Spot {
  readonly x: number;
  readonly intensity: number;
}

/** An intensity that the author set. */
export interface GraphPoint extends Spot {
  readonly scene: Scene;
  readonly role: string;
  /** "Introduced", "Step 1", "Last seen" or "Unplaced". */
  readonly name: string;
}

interface Stretch {
  readonly from: Spot;
  readonly to: Spot;
  /** The author set both ends, in scenes next to each other. Otherwise it is only assumed. */
  readonly isSolid: boolean;
}

/** The intensity of a tag over time. */
export interface GraphLine {
  readonly tag: Tag;
  readonly points: readonly GraphPoint[];
  readonly stretches: readonly Stretch[];
  /** Where the line goes through a scene that doesn't have the tag. */
  readonly assumed: readonly Spot[];
  /** In columns of the unplaced scenes, which no line joins. */
  readonly unplaced: readonly GraphPoint[];
}

export interface IntensityGraph {
  readonly columns: readonly GraphColumn[];
  readonly unplaced: readonly Scene[];
  /** Of the tags that have something to show, in the order of the threads. */
  readonly lines: readonly GraphLine[];
}

/** Draws threads as lines through the scenes of the chosen chapters. */
export function intensityGraph(
  story: Story,
  threads: readonly Thread[],
  chosenChapters: readonly string[],
): IntensityGraph {
  const order = storyOrder(story);
  const placed = order.filter(placedIn(story));
  const unplaced = order.slice(placed.length);
  const isShown = shownScenes(story, chosenChapters);
  const columns = placed
    .map((scene, i) => ({ scene, number: i + 1 }))
    .filter(({ scene }) => isShown(scene));
  const lines = threads
    .map((thread) => lineOf(thread, placed, columns, unplaced))
    .filter((line) => line.stretches.length + line.unplaced.length > 0);
  return { columns, unplaced, lines };
}

/** How much goes on in each column: the sizes of the intensities that are set there. */
export function overall(lines: readonly GraphLine[], columns: number): readonly number[] {
  const sums = Array.from({ length: columns }, () => 0);
  for (const { points } of lines) {
    for (const { x, intensity } of points) sums[x] += Math.abs(intensity);
  }
  return sums;
}

function lineOf(
  { tag, scenes }: Thread,
  placed: readonly Scene[],
  columns: readonly GraphColumn[],
  unplaced: readonly Scene[],
): GraphLine {
  const set = new Map(scenes.map((place) => [place.scene.id, place]));
  const pointsIn = (row: readonly Scene[]) =>
    row.flatMap((scene, x): GraphPoint[] => {
      const place = set.get(scene.id);
      if (!place) return [];
      const { link, name } = place;
      return [{ x, intensity: link.intensity, scene, role: link.role, name }];
    });

  // What the intensity is in each scene, set or assumed, and null before the first with the tag.
  let now: number | null = null;
  const known = placed.map(({ id }) => (now = set.get(id)?.link.intensity ?? now));
  const stretches: Stretch[] = [];
  columns.forEach(({ scene, number }, x) => {
    const at = number - 1;
    const intensity = known[at];
    if (intensity === null) return;
    const to = { x, intensity };
    const before = known[at - 1] ?? null;
    if (x === 0) {
      // It comes in from a chapter that doesn't show.
      if (before !== null)
        stretches.push({ from: { x: -0.5, intensity: before }, to, isSolid: false });
      return;
    }
    const previous = columns[x - 1];
    const last = known[previous.number - 1];
    const isNext = previous.number === number - 1;
    if (last !== null) {
      const isSolid = isNext && set.has(previous.scene.id) && set.has(scene.id);
      stretches.push({ from: { x: x - 1, intensity: last }, to, isSolid });
    } else if (before !== null) {
      // It began in a chapter between the two that doesn't show.
      stretches.push({ from: { x: x - 0.5, intensity: before }, to, isSolid: false });
    }
  });
  const x = columns.length - 1;
  const end = x < 0 ? null : known[columns[x].number - 1];
  if (end !== null) {
    const from = { x, intensity: end };
    stretches.push({ from, to: { x: x + 0.5, intensity: end }, isSolid: false });
  }
  return {
    tag,
    points: pointsIn(columns.map(({ scene }) => scene)),
    stretches,
    assumed: columns.flatMap(({ scene, number }, column) => {
      const intensity = known[number - 1];
      return intensity === null || set.has(scene.id) ? [] : [{ x: column, intensity }];
    }),
    unplaced: pointsIn(unplaced),
  };
}
