import type { EditorView } from "@tiptap/pm/view";

interface Change {
  /** How many of the characters before the new one go. */
  readonly remove: number;
  readonly insert: string;
}

/** What a typed character becomes, or null when it stays. */
export function smarten(before: string, typed: string): Change | null {
  const opens = /(?:^|[\s([{/\-–—“‘])$/.test(before);
  if (typed === '"') return { remove: 0, insert: opens ? "“" : "”" };
  if (typed === "'") return { remove: 0, insert: opens ? "‘" : "’" };
  if (typed === "-" && before.endsWith("-")) return { remove: 1, insert: "—" };
  if (typed === "." && before.endsWith("..")) return { remove: 2, insert: "…" };
  return null;
}

/** Puts the smart form of a typed character in the editor. Pasted text doesn't come here. */
export function typeSmartly(view: EditorView, from: number, to: number, typed: string): boolean {
  if (view.composing) return false;
  const { state } = view;
  const { parent, parentOffset } = state.doc.resolve(from);
  // A line break counts as space.
  const change = smarten(parent.textBetween(0, parentOffset, null, "\n"), typed);
  if (!change) return false;
  // With everything selected the place isn't in a paragraph, and the character would go missing.
  const next = parent.isTextblock
    ? state.tr.insertText(change.insert, from - change.remove, to)
    : state.tr.deleteSelection().insertText(change.insert);
  view.dispatch(next.scrollIntoView());
  return true;
}
