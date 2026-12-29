import type { Tag } from "../../model/story.ts";
import type { Thread } from "../../model/threads.ts";
import type { Drawn } from "./drop.ts";
import { type Arc, middle, point, RING, TRACK } from "./geometry.ts";

/** From one dot to the next. */
const ACROSS = 30;
const DOWN = 15;
/** The dots stay this near to the centre, however many there are. */
const FARTHEST = 135;
/** Between lines of several tags that end at one scene, in degrees. */
const APART = 2;

interface ThreadLine {
  readonly scene: string;
  readonly path: string;
  /** Solid where the tag comes in and is last seen, dashed between, dotted to unplaced scenes. */
  readonly look: "solid" | "dashed" | "dotted";
}

export interface WheelThread {
  readonly tag: Tag;
  /** Where its dot is. */
  readonly x: number;
  readonly y: number;
  /** To the scenes that show. */
  readonly lines: readonly ThreadLine[];
}

/** A dot for each tag, and its lines to the scenes that have it. */
export function drawThreads(
  threads: readonly Thread[],
  ring: readonly Drawn[],
  track: readonly Drawn[],
): readonly WheelThread[] {
  const spots = grid(threads.length);
  const tagsOf = new Map<string, string[]>();
  for (const { tag, scenes } of threads) {
    for (const { scene } of scenes) tagsOf.set(scene.id, [...(tagsOf.get(scene.id) ?? []), tag.id]);
  }
  const ends = new Map<string, { readonly arc: Arc; readonly radius: number }>([
    ...ring.map(({ scene, arc }) => [scene, { arc, radius: RING.inner }] as const),
    ...track.map(({ scene, arc }) => [scene, { arc, radius: TRACK.inner }] as const),
  ]);
  return threads.map(({ tag, scenes }, i) => {
    const { x, y } = spots[i];
    const lines = scenes.flatMap(({ scene, name }): ThreadLine[] => {
      const end = ends.get(scene.id);
      if (!end) return [];
      const together = tagsOf.get(scene.id) ?? [];
      const apart = Math.min(APART, end.arc.width / (together.length + 1));
      const angle =
        middle(end.arc) + (together.indexOf(tag.id) - (together.length - 1) / 2) * apart;
      return [
        {
          scene: scene.id,
          path: `M ${x} ${y} L ${point(end.radius, angle)}`,
          look: name === "Unplaced" ? "dotted" : name.startsWith("Step") ? "dashed" : "solid",
        },
      ];
    });
    return { tag, x, y, lines };
  });
}

/** Places round the centre, row by row, about as high as wide. */
function grid(count: number): readonly { readonly x: number; readonly y: number }[] {
  const columns = Math.max(1, Math.ceil(Math.sqrt((count * DOWN) / ACROSS)));
  const rows = Math.ceil(count / columns);
  const corner = Math.hypot(((columns - 1) * ACROSS) / 2, ((rows - 1) * DOWN) / 2);
  const share = Math.min(1, FARTHEST / Math.max(1, corner));
  return Array.from({ length: count }, (_, i) => {
    const row = Math.floor(i / columns);
    const inRow = Math.min(columns, count - row * columns);
    const round = (number: number) => Math.round(number * share * 100) / 100 + 0;
    return {
      x: round(((i % columns) - (inRow - 1) / 2) * ACROSS),
      y: round((row - (rows - 1) / 2) * DOWN),
    };
  });
}
