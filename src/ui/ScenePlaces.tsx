import type { Story } from "../model/story.ts";
import { colorWords } from "../theme/palettes.ts";
import { placeId, scenePlaces } from "./sceneMoves.ts";

interface ScenePlacesProps {
  readonly story: Story;
  /** The scenes that a filter leaves out, which otherwise only shows. */
  readonly faded: ReadonlySet<string>;
  /** The scenes whose details stay open on a wheel. */
  readonly detailed?: readonly string[];
}

/**
 * Where the scenes are and which colour the author gave them, for `aria-describedby`. Scenes can
 * have the same title, and their places tell them apart. It is on the page once, beside the scenes,
 * and not in their text.
 */
export function ScenePlaces({ story, faded, detailed = [] }: ScenePlacesProps) {
  const places = scenePlaces(story);
  return (
    <div hidden>
      {story.scenes.map(({ id: scene, color }) => (
        <span key={scene} id={placeId(scene)}>
          {places.get(scene)}
          {color !== null && `. ${colorWords(color)}`}
          {faded.has(scene) && ". Left out by the filter"}
          {detailed.includes(scene) && ". Its details stay open"}
        </span>
      ))}
    </div>
  );
}
