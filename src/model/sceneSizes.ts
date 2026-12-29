import { countWords } from "./richText.ts";
import type { Scene } from "./story.ts";

/** What the width of a scene on the wheel can stand for. The order of the scenes is always the same. */
export const SCENE_SIZES = ["equal", "importance", "target", "actual"] as const;
export type SceneSize = (typeof SCENE_SIZES)[number];

/** Of the width that it would have if all were equal. So a scene without words can be seen too. */
const LEAST = 1 / 4;

const counted = new WeakMap<Scene, number>();

/** The words of the scene itself, without its précis and notes. */
export function writtenWords(scene: Scene): number {
  const known = counted.get(scene);
  if (known !== undefined) return known;
  // A long story is drawn again at every key, and only one of its scenes has changed.
  const words = countWords(scene.text);
  counted.set(scene, words);
  return words;
}

function weightOf(scene: Scene, size: SceneSize): number {
  switch (size) {
    case "equal":
      return 1;
    case "importance":
      return scene.importance;
    case "target":
      return scene.target ?? 0;
    case "actual":
      return writtenWords(scene);
  }
}

/** Whether the scenes have anything that this size could show. Without it, they are equally wide. */
export function hasSizes(scenes: readonly Scene[], size: SceneSize): boolean {
  return scenes.some((scene) => weightOf(scene, size) > 0);
}

/** Shares a width out among scenes by their size, in the same order. */
export function shareOut(scenes: readonly Scene[], size: SceneSize, width: number): number[] {
  const equal = width / scenes.length;
  if (size === "equal" || !hasSizes(scenes, size)) return scenes.map(() => equal);
  const weights = scenes.map((scene) => weightOf(scene, size));
  const least = size === "importance" ? 0 : equal * LEAST;
  // Those that would be too narrow get the least width, and the others share what is left. That can
  // make more of them too narrow, so it goes on until it doesn't.
  const narrow = new Set<number>();
  for (;;) {
    const total = weights.reduce((sum, weight, i) => (narrow.has(i) ? sum : sum + weight), 0);
    const each = (width - narrow.size * least) / total;
    const more = weights.flatMap((weight, i) =>
      !narrow.has(i) && weight * each < least ? [i] : [],
    );
    if (more.length === 0)
      return weights.map((weight, i) => (narrow.has(i) ? least : weight * each));
    for (const i of more) narrow.add(i);
  }
}
