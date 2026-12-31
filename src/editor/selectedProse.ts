import { getHTMLFromFragment, type Editor } from "@tiptap/core";
import { Fragment, type Node, type ResolvedPos } from "@tiptap/pm/model";
import type { Transaction } from "@tiptap/pm/state";
import { cleanRichText } from "../model/cleanRichText.ts";
import type { Prose } from "../model/moveProse.ts";
import { rangesIn } from "./passages.ts";

interface Span {
  readonly from: number;
  readonly to: number;
}

/** A paragraph that some of the selection is in. */
interface Part extends Span {
  readonly isWhole: boolean;
}

/** The selected words, or the note whose passage they are only a part of. */
export type SelectedProse =
  | { readonly prose: Prose; readonly words: number }
  | { readonly cutsThrough: string };

/** Cuts the selected words out of a text, which stays as it is. null without any. */
export function selectedProse(
  { state, schema }: Pick<Editor, "state" | "schema">,
  isNote: (id: string) => boolean,
): SelectedProse | null {
  const { doc } = state;
  const chosen = withoutSpaces(doc, state.selection);
  if (!chosen) return null;

  const notes: string[] = [];
  for (const id of new Set(rangesIn(doc).map((range) => range.id))) {
    if (!isNote(id)) continue;
    const own = rangesIn(doc).flatMap((range) =>
      range.id === id ? (withoutSpaces(doc, range) ?? []) : [],
    );
    const inside = own.filter(({ from, to }) => chosen.from <= from && to <= chosen.to);
    if (own.some(({ from, to }) => from < chosen.to && chosen.from < to)) {
      if (inside.length < own.length) return { cutsThrough: id };
      notes.push(id);
    }
  }

  const write = (content: Fragment) =>
    cleanRichText(getHTMLFromFragment(content, schema), {
      passages: (id) => (isNote(id) ? id : null),
    });
  const { tr } = state;
  for (const part of partsOf(doc, chosen).toReversed()) remove(tr, part);
  return {
    words: doc.textBetween(chosen.from, chosen.to, " ", " ").match(/\S+/g)?.length ?? 0,
    prose: {
      from: write(doc.content),
      moved: write(taken(doc, chosen)),
      rest: write(tr.doc.content),
      hasBefore: hasWords(doc, 0, chosen.from),
      hasAfter: hasWords(doc, chosen.to, doc.content.size),
      notes,
    },
  };
}

/** The same without spaces at its ends, or null when nothing else is in it. */
function withoutSpaces(doc: Node, { from, to }: Span): Span | null {
  let [first, last] = [-1, -1];
  doc.nodesBetween(from, to, (node, start) => {
    if (!node.isText) return;
    [...(node.text ?? "").matchAll(/\S/g)].forEach(({ index }) => {
      const at = start + index;
      if (at < from || at >= to) return;
      if (first < 0) first = at;
      last = at + 1;
    });
  });
  return first < 0 ? null : { from: first, to: last };
}

/** The paragraphs of the selection, also the empty ones in it. */
function partsOf(doc: Node, { from, to }: Span): readonly Part[] {
  const parts: Part[] = [];
  doc.nodesBetween(from, to, (node, before) => {
    if (!node.isTextblock) return true;
    const [start, end] = [before + 1, before + 1 + node.content.size];
    const inside = { from: Math.max(from, start), to: Math.min(to, end) };
    // Spaces beside the words are no words that stay.
    const isWhole = !hasWords(doc, start, inside.from) && !hasWords(doc, inside.to, end);
    parts.push(isWhole ? { from: start, to: end, isWhole } : { ...inside, isWhole });
    return false;
  });
  return parts;
}

const hasWords = (doc: Node, from: number, to: number) =>
  doc.textBetween(from, to, " ", " ").trim() !== "";

/** What is moved: whole paragraphs and items of lists, or the words of one in a paragraph. */
function taken(doc: Node, chosen: Span): Fragment {
  const parts = partsOf(doc, chosen);
  const [first, last] = [parts[0], parts[parts.length - 1]];
  // A whole paragraph goes with the line breaks at its ends.
  const from = first.isWhole ? first.from : chosen.from;
  const to = last.isWhole ? last.to : chosen.to;
  const start = doc.resolve(from);
  if (parts.length === 1) {
    const words = start.parent.copy(doc.slice(from, to).content);
    const { depth } = start;
    const item = start.node(depth - 1);
    if (!parts[0].isWhole || item.type.name !== "listItem" || start.index(depth - 1) > 0)
      return Fragment.from(words);
    return Fragment.from(
      start.node(depth - 2).copy(Fragment.from(item.copy(Fragment.from(words)))),
    );
  }
  // The smallest list that has all of it, or the whole text.
  let depth = start.sharedDepth(to);
  if (start.node(depth).type.name === "listItem") depth -= 1;
  const around = start.node(depth);
  const cut = around.cut(from - start.start(depth), to - start.start(depth));
  return depth === 0 ? cut.content : Fragment.from(cut);
}

/** Takes the words of a paragraph away, with all that would be empty without them. */
function remove(tr: Transaction, { from, to, isWhole }: Part) {
  const { doc } = tr;
  const start = doc.resolve(from);
  if (!isWhole) {
    const spare = spareSpaces(start, to);
    tr.delete(from - spare.before, to + spare.after);
    return;
  }
  let { depth } = start;
  while (depth > 1 && start.node(depth - 1).childCount === 1) depth -= 1;
  // An item with a list below its words has to keep a paragraph for them.
  if (start.node(depth - 1).type.name === "listItem" && start.index(depth - 1) === 0)
    tr.delete(from, to);
  else tr.delete(start.before(depth), start.after(depth));
}

/**
 * What goes too, or two spaces would stand between the words on both sides. When the words were
 * all of a line, one of the breaks beside it goes, and any others stay.
 */
function spareSpaces({ parent, parentOffset, pos }: ResolvedPos, to: number) {
  const before = parent.textBetween(0, parentOffset, "\n", "\n");
  const after = parent.textBetween(parentOffset + to - pos, parent.content.size, "\n", "\n");
  const [spacesBefore] = /[^\S\n]*$/.exec(before) ?? [""];
  const [spacesAfter] = /^[^\S\n]*/.exec(after) ?? [""];
  const lineBefore = before.slice(0, before.length - spacesBefore.length);
  const lineAfter = after.slice(spacesAfter.length);
  const startsLine = lineBefore === "" || lineBefore.endsWith("\n");
  if (lineAfter === "" || lineAfter.startsWith("\n")) {
    const breakAfter = startsLine && lineAfter !== "" ? 1 : 0;
    const breakBefore = startsLine && lineAfter === "" && lineBefore !== "" ? 1 : 0;
    return {
      before: spacesBefore.length + breakBefore,
      after: spacesAfter.length + breakAfter,
    };
  }
  const isApart = startsLine || spacesBefore !== "";
  return { before: 0, after: isApart && spacesAfter !== "" ? 1 : 0 };
}
