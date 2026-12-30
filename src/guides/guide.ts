/** One stage of a guide. */
export interface Stage {
  readonly name: string;
  /** The part of the guide that it belongs to, if its stages have parts. */
  readonly part?: string;
  /** In one sentence, what happens in it. */
  readonly hint: string;
  /** What it does for the story as a whole. */
  readonly purpose: string;
  /** The stage in a story that many people know. */
  readonly example?: string;
  /** A page elsewhere about this stage, at the right place. */
  readonly link?: string;
}

/** A way to look at the shape of a story. It only reminds the author of it. */
export interface Guide {
  readonly name: string;
  readonly purpose: string;
  /** Who thought of it, and from what. */
  readonly background: string;
  /** Whose pages the links of the stages go to. */
  readonly source: string;
  /** Clockwise from the top of the wheel. */
  readonly stages: readonly Stage[];
}
