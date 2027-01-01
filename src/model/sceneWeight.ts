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

export function importanceOf(value: number): Importance | null {
  return IMPORTANCES.find((each) => each.value === value)?.value ?? null;
}
