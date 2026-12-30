import type { Pair } from "./ideaLinks.ts";
import type { IdeaLink } from "./story.ts";

/** Two ideas that show, and are joined only by way of some that don't. */
export interface HiddenPath {
  readonly between: Pair;
  /** How many hidden ideas lie on the shortest way. */
  readonly hidden: number;
}

/**
 * The ways between ideas that show through ideas that don't, one for each two of them. A way ends at
 * the first idea that shows. Nothing of this is kept in a story.
 */
export function hiddenPaths(
  links: readonly IdeaLink[],
  shown: ReadonlySet<string>,
): readonly HiddenPath[] {
  const beside = new Map<string, string[]>();
  for (const { between } of links) {
    const [one, other] = between;
    beside.set(one, [...(beside.get(one) ?? []), other]);
    beside.set(other, [...(beside.get(other) ?? []), one]);
  }

  const paths: HiddenPath[] = [];
  const done = new Set<string>();
  for (const start of shown) {
    // Step by step, so that the first way to an idea is the shortest one.
    const seen = new Set([start]);
    let edge = (beside.get(start) ?? []).filter((id) => !shown.has(id));
    for (let hidden = 1; edge.length > 0; hidden++) {
      const next: string[] = [];
      for (const id of edge) seen.add(id);
      for (const id of edge.flatMap((each) => beside.get(each) ?? [])) {
        if (seen.has(id)) continue;
        seen.add(id);
        if (!shown.has(id)) next.push(id);
        // The other way round it has been found already.
        else if (!done.has(id)) paths.push({ between: [start, id], hidden });
      }
      edge = next;
    }
    done.add(start);
  }
  return paths;
}
