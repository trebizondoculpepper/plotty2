/** How much a scene matters to the story, whatever its tags and its length say. */
export type Importance = 1 | 2 | 3 | 4;

/** Everything that shows or checks an importance takes it from here. */
export const IMPORTANCES: readonly { readonly value: Importance; readonly name: string }[] = [
  { value: 1, name: "Minor" },
  { value: 2, name: "Standard" },
  { value: 3, name: "Major" },
  { value: 4, name: "Pivotal" },
];

/** That of a new scene. */
export const FIRST_IMPORTANCE: Importance = 2;

/** More than any scene needs, so that a slip of the fingers can't pass for a target. */
export const MOST_WORDS = 1_000_000;

export function importanceOf(value: number): Importance | null {
  return IMPORTANCES.find((each) => each.value === value)?.value ?? null;
}

/** Whether a scene can be meant to have this many words. Zero is a target, and not the same as none. */
export function isTarget(words: number): boolean {
  return Number.isInteger(words) && words >= 0 && words <= MOST_WORDS;
}

/** The target that was typed, such as "1,500". An empty field is no target, and "wrong" is no number of words. */
export function readTarget(typed: string): number | null | "wrong" {
  const digits = typed.replaceAll(/[\s,]/g, "");
  if (digits === "") return null;
  return /^\d+$/.test(digits) && isTarget(Number(digits)) ? Number(digits) : "wrong";
}
