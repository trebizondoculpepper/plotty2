import { createContext } from "react";
import { count } from "./words.ts";

interface IdeaLights {
  /** How many ideas are linked directly to each scene, without the resolved ones. */
  readonly counts: ReadonlyMap<string, number>;
  /** Opens the Inspector of a scene at its linked ideas. */
  readonly onOpen: (scene: string) => void;
}

/** What lights the bulb on a scene, in whichever view shows it. */
export const IdeaLightsContext = createContext<IdeaLights>({
  counts: new Map(),
  onOpen: () => {},
});

export const linkedWords = (ideas: number) => count(ideas, "linked idea");

/** A title with how many ideas are linked, for a drawing where a screen reader gets nothing but one name. */
export function withIdeas(title: string, ideas: number): string {
  return ideas === 0 ? title : `${title}, ${linkedWords(ideas)}`;
}
