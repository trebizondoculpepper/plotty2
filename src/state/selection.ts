/** The scenes that are selected in one view. */
export interface Selection {
  readonly chosen: readonly string[];
  /** Where a range starts: the last scene that was chosen without Shift. */
  readonly anchor: string | null;
  /** Where the next step with the arrow keys starts. */
  readonly last: string | null;
}

export interface HowToChoose {
  /** Adds the scene, or takes it out. */
  readonly toggle?: boolean;
  /** Takes everything from the anchor to the scene. */
  readonly range?: boolean;
}

export const NOTHING: Selection = { chosen: [], anchor: null, last: null };

/** Chooses a scene. The order is that of the view. */
export function choose(
  { chosen, anchor }: Selection,
  id: string,
  order: readonly string[],
  { toggle = false, range = false }: HowToChoose = {},
): Selection {
  if (range && anchor !== null && order.includes(anchor)) {
    const [from, to] = [order.indexOf(anchor), order.indexOf(id)].sort((a, b) => a - b);
    return { chosen: order.slice(from, to + 1), anchor, last: id };
  }
  if (!toggle) return { chosen: [id], anchor: id, last: id };
  const without = chosen.filter((other) => other !== id);
  return {
    chosen: without.length < chosen.length ? without : [...chosen, id],
    anchor: id,
    last: id,
  };
}

/** Takes a scene out. The next step and the next range start at one that is left. */
export function takeOut(selection: Selection, id: string): Selection {
  const chosen = selection.chosen.filter((other) => other !== id);
  const left = (other: string | null) => (other === id ? (chosen.at(-1) ?? null) : other);
  return { chosen, anchor: left(selection.anchor), last: left(selection.last) };
}

/** Chooses the scene after or before the last one, and stops at the ends. */
export function step(
  selection: Selection,
  order: readonly string[],
  direction: 1 | -1,
  range = false,
): Selection {
  const { chosen, last } = selection;
  const at = last !== null && chosen.length > 0 ? order.indexOf(last) : -1;
  const next = at < 0 ? order.at(direction > 0 ? 0 : -1) : order[at + direction];
  return next === undefined ? selection : choose(selection, next, order, { range });
}

/** The selection without scenes that the view no longer shows, in the order of the view. */
export function present(selection: Selection, order: readonly string[]): Selection {
  const chosen = order.filter((id) => selection.chosen.includes(id));
  return { ...selection, chosen };
}
