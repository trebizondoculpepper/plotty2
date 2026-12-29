import { placeId } from "./sceneMoves.ts";

interface ScenePlacesProps {
  readonly places: ReadonlyMap<string, string>;
  /** The scenes that a filter leaves out, which otherwise only shows. */
  readonly faded: ReadonlySet<string>;
  /** The scenes whose details stay open on a wheel. */
  readonly detailed?: readonly string[];
}

/**
 * Where the scenes are, for `aria-describedby`. Scenes can have the same title, and this tells
 * them apart. It is on the page once, beside the scenes, and not in their text.
 */
export function ScenePlaces({ places, faded, detailed = [] }: ScenePlacesProps) {
  return (
    <div hidden>
      {[...places].map(([scene, words]) => (
        <span key={scene} id={placeId(scene)}>
          {words}
          {faded.has(scene) && ". Left out by the filter"}
          {detailed.includes(scene) && ". Its details stay open"}
        </span>
      ))}
    </div>
  );
}
