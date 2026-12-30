import type { TagLink } from "../../model/story.ts";
import type { ThreadScene, Thread } from "../../model/threads.ts";
import { count } from "../../ui/words.ts";

/** What the box of a scene doesn't show: "2 of 3 in Arrival, intensity 5, no role". */
export function linkWords(place = "", { intensity, role }: TagLink, isLeftOut: boolean): string {
  return [
    place,
    `intensity ${intensity}`,
    role === "" && "no role",
    isLeftOut && "left out by the filter",
  ]
    .filter(Boolean)
    .join(", ");
}

type DotTag = Pick<ThreadScene, "link" | "name"> & Pick<Thread, "tag">;

/**
 * What a dot shows only by where it is, and the précis of its scene: "2 of 3 in Arrival. Shoe: Step 1,
 * lost, intensity 5. Précis: Someone loses a shoe."
 */
export function dotWords(
  place = "",
  tags: readonly DotTag[],
  isLeftOut: boolean,
  precis: string,
): string {
  const each = tags.map(
    ({ tag, link, name }) =>
      `${tag.name}: ${name}, ${link.role || "no role"}, intensity ${link.intensity}`,
  );
  const words = [place, ...each, isLeftOut && "Left out by the filter"].filter(Boolean).join(". ");
  return precis === "" ? `${words}.` : `${words}. Précis: ${precis}`;
}

/** What the line of a tag shows: "3 scenes, not seen in the last 2 scenes". */
export function lineWords({ scenes, goneFor }: Thread): string {
  const gone = goneFor === 1 ? "the last scene" : `the last ${count(goneFor, "scene")}`;
  return [count(scenes.length, "scene"), goneFor > 0 && `not seen in ${gone}`]
    .filter(Boolean)
    .join(", ");
}
