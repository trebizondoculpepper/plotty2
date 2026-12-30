import { placedIn } from "../../model/placement.ts";
import { storyOrder } from "../../model/sceneOrder.ts";
import type { Scene, Story, Tag } from "../../model/story.ts";
import type { Thread, ThreadScene } from "../../model/threads.ts";

/** From one scene to the next, in pixels like everything here. */
export const COLUMN = 140;
/** From one tag to the next. */
export const LEVEL = 64;
/** Above the first level, for the titles of chapters and scenes. */
export const HEAD = 52;
/** Between the placed scenes and the others. */
const APART = 40;
/** A dot stays this far from the line of a tag that its scene doesn't have. */
const CLEAR = 20;

interface WebTag extends Pick<ThreadScene, "link" | "name"> {
  readonly tag: Tag;
}

interface WebDot {
  readonly scene: Scene;
  readonly x: number;
  readonly y: number;
  /** The chosen tags that the scene has, from the top. */
  readonly tags: readonly WebTag[];
}

interface WebColumn {
  readonly scene: Scene;
  /** The middle. */
  readonly x: number;
}

export interface Web {
  readonly columns: readonly WebColumn[];
  readonly unplaced: readonly WebColumn[];
  /** In story order. */
  readonly dots: readonly WebDot[];
  /** Tags with at least two placed scenes. */
  readonly lines: readonly { readonly tag: Tag; readonly path: string }[];
  readonly width: number;
  readonly height: number;
}

/** Where the scenes of the story and the lines of these tags are. */
export function layOutWeb(threads: readonly Thread[], story: Story): Web {
  const scenes = storyOrder(story);
  const isPlaced = placedIn(story);
  const tagsOf = new Map<string, { readonly level: number; readonly own: WebTag }[]>();
  threads.forEach(({ tag, scenes: own }, level) => {
    for (const { scene, link, name } of own) {
      const found = tagsOf.get(scene.id) ?? [];
      tagsOf.set(scene.id, [...found, { level, own: { tag, link, name } }]);
    }
  });
  const columns = scenes.filter(isPlaced).map((scene, i) => ({ scene, x: (i + 0.5) * COLUMN }));
  const end = columns.length * COLUMN;
  const start = columns.length === 0 ? 0 : end + APART;
  const unplaced = scenes
    .filter((scene) => !isPlaced(scene) && tagsOf.has(scene.id))
    .map((scene, i) => ({ scene, x: start + (i + 0.5) * COLUMN }));
  const dots = [...columns, ...unplaced].flatMap(({ scene, x }): WebDot[] => {
    const tags = tagsOf.get(scene.id);
    if (!tags) return [];
    const y = heightOf(
      tags.map(({ level }) => level),
      threads.length,
    );
    return [{ scene, x, y, tags: tags.map(({ own }) => own) }];
  });
  const places = new Map(dots.map((dot) => [dot.scene.id, dot]));
  const lines = threads.flatMap(({ tag, scenes: own }, level) => {
    const stops = own.flatMap(({ scene }) =>
      !isPlaced(scene) ? [] : (places.get(scene.id) ?? []),
    );
    return stops.length < 2 ? [] : [{ tag, path: pathOf(stops, levelY(level)) }];
  });
  return {
    columns,
    unplaced,
    dots,
    lines,
    width: unplaced.length === 0 ? end : start + unplaced.length * COLUMN,
    height: HEAD + threads.length * LEVEL,
  };
}

function levelY(level: number): number {
  return HEAD + (level + 0.5) * LEVEL;
}

/** Halfway between the levels on average, but not on the line of another tag. */
function heightOf(levels: readonly number[], count: number): number {
  const average = levels.reduce((sum, level) => sum + level, 0) / levels.length;
  const nearest = Math.round(average);
  const off = (average - nearest) * LEVEL;
  if (nearest >= count || levels.includes(nearest) || Math.abs(off) >= CLEAR) {
    return levelY(average);
  }
  return levelY(nearest) + (off < 0 ? -CLEAR : CLEAR);
}

/** Through all the stops, and between them along the level of the tag. */
function pathOf(stops: readonly Pick<WebDot, "x" | "y">[], level: number): string {
  const [first, ...others] = stops;
  let path = `M${first.x} ${first.y}`;
  let before = first;
  for (const stop of others) {
    const [leaves, returns] = [before.x + COLUMN / 2, stop.x - COLUMN / 2];
    path += curve(before, { x: leaves, y: level });
    if (returns > leaves) path += `H${returns}`;
    path += curve({ x: returns, y: level }, stop);
    before = stop;
  }
  return path;
}

type Spot = Pick<WebDot, "x" | "y">;

function curve(from: Spot, to: Spot): string {
  if (from.y === to.y) return `H${to.x}`;
  const middle = (from.x + to.x) / 2;
  return `C${middle} ${from.y} ${middle} ${to.y} ${to.x} ${to.y}`;
}
