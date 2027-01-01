import { getHTMLFromFragment, Mark, type Editor } from "@tiptap/core";
import type { Node } from "@tiptap/pm/model";
import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { cleanRichText } from "../model/cleanRichText.ts";
import { ideaColor } from "../model/ideas.ts";
import type { Passage, PassageNote } from "../model/passages.ts";
import styles from "./RichTextEditor.module.css";

interface Range {
  readonly id: string;
  readonly from: number;
  readonly to: number;
}

interface Shown {
  readonly notes: readonly PassageNote[];
  readonly selected: string | null;
  /** How much stays free below the paragraph of the selected note, in pixels. */
  readonly room: number;
}

const NOTHING: Shown = { notes: [], selected: null, room: 0 };
const key = new PluginKey<{ readonly shown: Shown; readonly drawn: DecorationSet }>("passages");

/** The highlight of a note. Several can lie on the same words. */
export const PassageMark = Mark.create({
  name: "passage",
  excludes: "",
  inclusive: false,
  addAttributes: () => ({
    id: {
      default: "",
      parseHTML: (element) => element.getAttribute("data-n"),
      renderHTML: ({ id }) => ({ "data-n": String(id) }),
    },
  }),
  parseHTML: () => [{ tag: "mark[data-n]" }],
  renderHTML: ({ HTMLAttributes }) => ["mark", HTMLAttributes, 0],
  addProseMirrorPlugins: () => [
    new Plugin({
      key,
      state: {
        init: () => ({ shown: NOTHING, drawn: DecorationSet.empty }),
        apply(change, before) {
          // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- only showNotes sets it
          const shown = (change.getMeta(key) as Shown | undefined) ?? before.shown;
          if (shown === before.shown && !change.docChanged) return before;
          return { shown, drawn: draw(change.doc, shown) };
        },
      },
      props: { decorations: (state) => key.getState(state)?.drawn },
    }),
  ],
});

/** Gives the highlights their numbers and colours. */
export function showNotes(editor: Editor, shown: Shown) {
  editor.view.dispatch(editor.state.tr.setMeta(key, shown));
}

/** The note that shows its passage at a place in the text. Of several, the shortest. */
export function noteAt(state: EditorState, at: number): string | undefined {
  const notes = key.getState(state)?.shown.notes ?? [];
  return rangesIn(state.doc)
    .filter(({ from, to }) => from <= at && at <= to)
    .filter(({ id }) => notes.some(({ passage }) => passage.id === id))
    .sort((a, b) => a.to - a.from - (b.to - b.from))[0]?.id;
}

/** Puts the caret before the words of a note, and says whether they are there. */
export function goToPassage(editor: Editor, id: string): boolean {
  const range = rangesIn(editor.state.doc).find((each) => each.id === id);
  if (!range) return false;
  return editor.chain().setTextSelection(range.from).focus().scrollIntoView().run();
}

/** The selected words as a passage, or a hint when they can't be one. */
export function selectedPassage(
  { state, schema }: Editor,
  isNote: (id: string) => boolean,
): Passage | string {
  const { from, to } = state.selection;
  const parts: { readonly from: number; readonly words: string }[] = [];
  state.doc.nodesBetween(from, to, (node, start) => {
    if (!node.isTextblock) return true;
    const [first, last] = [
      Math.max(from - start - 1, 0),
      Math.min(to - start - 1, node.content.size),
    ];
    // Everything in a paragraph takes one place for each letter, and one for a line break.
    const words = first < last ? node.textBetween(first, last, "", " ") : "";
    if (words.trim() !== "") {
      const spaces = words.length - words.trimStart().length;
      parts.push({ from: start + 1 + first + spaces, words: words.trim() });
    }
    return false;
  });
  if (parts.length === 0) return "Highlight some text first";
  if (parts.length > 1) return "Highlight within one paragraph";
  const [part] = parts;
  return {
    words: part.words,
    highlighted(id) {
      const mark = schema.marks.passage.create({ id });
      const { doc } = state.tr
        .removeMark(0, state.doc.content.size, mark)
        .addMark(part.from, part.from + part.words.length, mark);
      return cleanRichText(getHTMLFromFragment(doc.content, schema), {
        passages: (each) => (each === id || isNote(each) ? each : null),
      });
    },
  };
}

export function rangesIn(doc: Node): readonly Range[] {
  const ranges: Range[] = [];
  doc.descendants((node, from) => {
    if (!node.isInline) return;
    const to = from + node.nodeSize;
    for (const { type, attrs } of node.marks) {
      if (type.name !== "passage") continue;
      const id = String(attrs.id);
      const last = ranges.findIndex((range) => range.id === id && range.to === from);
      if (last < 0) ranges.push({ id, from, to });
      else ranges[last] = { ...ranges[last], to };
    }
  });
  return ranges;
}

function draw(doc: Node, { notes, selected, room }: Shown): DecorationSet {
  const begun = new Set<string>();
  const drawn = rangesIn(doc).flatMap(({ id, from, to }) => {
    const note = notes.find(({ passage }) => passage.id === id);
    if (!note?.place) return [];
    const highlight = Decoration.inline(from, to, {
      nodeName: "span",
      class: styles.passage,
      "data-note": id,
      "data-idea-type": note.idea.type,
      "data-paint": "own",
      style: `--own: ${ideaColor(note.idea)}`,
      "data-selected": String(id === selected),
    });
    if (begun.has(id)) return [highlight];
    begun.add(id);
    const { number } = note.place;
    const label = () => {
      const element = document.createElement("sup");
      element.className = styles.number;
      element.dataset.number = String(number);
      element.dataset.of = id;
      element.style.setProperty("--passage", passageAnchor(id));
      element.ariaHidden = "true";
      return element;
    };
    const widget = Decoration.widget(from, label, { key: `${id} ${number}` });
    if (id !== selected) return [widget, highlight];
    const $from = doc.resolve(from);
    const paragraph = Decoration.node($from.before(), $from.after(), {
      class: styles.noted,
      ...(room > 0 && { style: `margin-bottom: ${room}px` }),
    });
    return [widget, highlight, paragraph];
  });
  return DecorationSet.create(doc, drawn);
}

/** The name by which the style of a note finds the place of its passage. */
export const passageAnchor = (id: string) => `--passage-${id}`;
