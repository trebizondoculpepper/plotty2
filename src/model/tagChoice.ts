import type { Thread } from "./threads.ts";

export const THREAD_ORDERS = ["introduction", "last seen", "name"] as const;
export type ThreadOrder = (typeof THREAD_ORDERS)[number];

/** Which tags the author follows. All views that draw tags over time share it. */
export interface TagChoice {
  /** Only what the author ticked or unticked, by the id of the tag. It can be gone by now. */
  readonly set: ReadonlyMap<string, boolean>;
  readonly order: ThreadOrder;
}

export const NEW_CHOICE: TagChoice = { set: new Map(), order: "introduction" };

/** Until the author chooses, a tag is followed as soon as a scene has it. */
export function isChosen({ set }: TagChoice, { tag, scenes }: Thread): boolean {
  return set.get(tag.id) ?? scenes.length > 0;
}

export function chooseTags(choice: TagChoice, ids: readonly string[], on: boolean): TagChoice {
  return { ...choice, set: new Map([...choice.set, ...ids.map((id) => [id, on] as const)]) };
}

/** Tags without a placed scene come last, and those without any scene after that. */
export function inThreadOrder(threads: readonly Thread[], order: ThreadOrder): readonly Thread[] {
  if (order === "name") {
    return threads.toSorted((a, b) => a.tag.name.localeCompare(b.tag.name, "en"));
  }
  const byIntroduction = threads.toSorted((a, b) => compare(a.start, b.start));
  if (order === "introduction") return byIntroduction;
  // Tags that disappear together stay in the order of their introduction.
  return byIntroduction.toSorted((a, b) => compare(lastPlace(a), lastPlace(b)));
}

function lastPlace({ start, end }: Thread): number {
  return end ?? start;
}

/** Two tags without a scene are both at infinity, whose difference is no number. */
function compare(a: number, b: number): number {
  return a === b ? 0 : a - b;
}
