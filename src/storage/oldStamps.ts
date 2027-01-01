/*
 * Until a stamp was a link to a tag, each scene had a list of its stamps. Files, copies and kept
 * steps of Undo from then still have it. It is turned into links here, whenever one of those is read,
 * and nothing is written in the old way any more.
 */
import { linkStamp } from "../model/stampLinks.ts";
import { STAMPS, type Stamp } from "../model/stamps.ts";
import type { Story } from "../model/story.ts";

/** The stamps that scenes had, by the ids of the scenes. */
export type OldStamps = ReadonlyMap<string, readonly Stamp[]>;

/**
 * Only kinds that a scene has get a tag, so what the author removed stays away. The same story gives
 * the same each time, as Undo expects of a story that it knows.
 */
export function stampsAsLinks(story: Story, old: OldStamps): Story {
  return STAMPS.reduce((now, kind) => {
    const words = new Map(
      [...old].flatMap(([scene, stamps]) =>
        stamps.filter((stamp) => stamp.kind === kind).map((stamp) => [scene, stamp.words] as const),
      ),
    );
    if (words.size === 0) return now;
    // A scene can have had the tag as well. Then the words of both stay.
    return linkStamp(now, kind, [...words.keys()], (own, scene) =>
      [...new Set([own, words.get(scene) ?? ""])].filter((each) => each !== "").join("; "),
    );
  }, story);
}
