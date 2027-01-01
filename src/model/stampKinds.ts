/*
 * The six stamps that every new story has. Each is a tag of the type Utility, which keeps its kind
 * whatever the author calls it or makes of it.
 */

/** In the order in which a story gets them. */
export const STAMPS = ["question", "fix", "keep", "star", "rewrite", "words"] as const;
export type StampKind = (typeof STAMPS)[number];

/** What each kind is called, and the sign on it. */
export const STAMP_LOOKS: Readonly<
  Record<StampKind, { readonly name: string; readonly sign: string }>
> = {
  question: { name: "Question", sign: "?" },
  fix: { name: "Fix", sign: "!" },
  keep: { name: "Keep", sign: "✓" },
  star: { name: "Star", sign: "★" },
  rewrite: { name: "Rewrite", sign: "↻" },
  words: { name: "Text", sign: "Aa" },
};
