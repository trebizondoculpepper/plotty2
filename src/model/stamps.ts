import { cleanName } from "./names.ts";

/** The kinds of stamps, in the order in which they show everywhere. */
export const STAMPS = ["question", "fix", "keep", "star", "rewrite", "words"] as const;
export type StampKind = (typeof STAMPS)[number];

/** A small mark on a scene. The author decides what each kind means. */
export interface Stamp {
  readonly kind: StampKind;
  /** The author's own, on the kind "words". They can be empty there, and always are elsewhere. */
  readonly words: string;
}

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

export function newStamp(kind: StampKind, words = ""): Stamp {
  return { kind, words: kind === "words" ? cleanName(words) : "" };
}

/** Its name for a screen reader and for the pointer. */
export function stampName({ kind, words }: Stamp): string {
  return words === "" ? STAMP_LOOKS[kind].name : words;
}

/** A title with the stamps, for a drawing where a screen reader gets nothing but one name. */
export function withStamps(title: string, stamps: readonly Stamp[]): string {
  if (stamps.length === 0) return title;
  return `${title}, stamps: ${stamps.map(stampName).join(", ")}`;
}

/** The stamps with another one, in place of one of its kind. */
export function withStamp(stamps: readonly Stamp[], stamp: Stamp): readonly Stamp[] {
  const all = [...stamps.filter(({ kind }) => kind !== stamp.kind), stamp];
  return STAMPS.flatMap((kind) => all.filter((each) => each.kind === kind));
}
