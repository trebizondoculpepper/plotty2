import type { GuidePlace } from "../model/guide.ts";

/** What every word of a guide in the hub can tell about itself. */
interface Explained {
  readonly name: string;
  /** In one sentence, what happens there. */
  readonly hint: string;
  /** What it does for the story as a whole. */
  readonly purpose: string;
  /** It in a story that many people know. */
  readonly example?: string;
  /** A page elsewhere about just this, at the right place. */
  readonly link?: string;
  /** Whose page it is, if it isn't one of those that the guide names. */
  readonly source?: string;
}

/** One stage of a guide. */
export interface Stage extends Explained {
  /** The part of the guide that it belongs to, if its stages have parts. */
  readonly part?: string;
}

/** Something broader than a stage. */
export interface Concept extends Explained {
  /** How long its part is beside those of the others. For instance, how many stages it goes with. */
  readonly over?: number;
}

/** What stands along the edge of the hub, clockwise from the top. */
export interface Perimeter {
  readonly concepts: readonly Concept[];
  /**
   * For eight contrasts: the first stands at the top, and every second one at the end of one of two
   * lines that cross in the middle. Without it, the part of the first concept begins at the top.
   */
  readonly isCross?: boolean;
}

/** A way to look at the shape of a story. It only reminds the author of it. */
export interface Guide {
  readonly name: string;
  readonly purpose: string;
  /** Who thought of it, and from what. */
  readonly background: string;
  /** Whose pages the links of the stages go to. */
  readonly source: string;
  /** Clockwise from the top of the wheel. None if the guide has only broader concepts. */
  readonly stages: readonly Stage[];
  /** Only if the guide itself has such concepts. */
  readonly perimeter?: Perimeter;
}

/** The words of one layer of a guide. Either layer can be missing. */
export function wordsOf(guide: Guide, layer: GuidePlace["layer"]) {
  return layer === "stages" ? guide.stages : (guide.perimeter?.concepts ?? []);
}
