import { Extension, type Editor } from "@tiptap/core";
import { isHistoryTransaction } from "@tiptap/pm/history";
import type { Node } from "@tiptap/pm/model";
import { Plugin, PluginKey, type EditorState, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import { completed, type FoundName, type NameFinder, type Suggestion } from "../model/findNames.ts";
import styles from "./RichTextEditor.module.css";

/** What the editor has to know to find the names of tags in a text. */
interface Known {
  readonly finder: NameFinder;
  /** The tags that the scene has. */
  readonly linked: ReadonlySet<string>;
  /** The id of the list with suggestions on the page. */
  readonly listId: string;
}

interface Place {
  readonly from: number;
  readonly to: number;
}

/** What is open beside the text. */
type Box =
  | (Place & {
      readonly kind: "suggestions";
      readonly options: readonly Suggestion[];
      /** The option that Return takes, or null while there is none. */
      readonly at: number | null;
    })
  | (Place & { readonly kind: "name"; readonly withKeys: boolean });

interface Names {
  readonly known: Known | null;
  readonly box: Box | null;
  readonly drawn: DecorationSet;
}

type Told = Partial<Pick<Names, "known" | "box">> & { readonly accepted?: string };

/** Some words of the text that are the name of a tag, or of several. */
export interface NamedWords extends FoundName {
  readonly words: string;
}

const NONE: Names = { known: null, box: null, drawn: DecorationSet.empty };
const key = new PluginKey<Names>("names");

/** Underlines the names of tags, and suggests them while the author types. */
export const TagNames = Extension.create({
  name: "tagNames",
  // Its keys come before those that make a paragraph.
  priority: 1000,
  addProseMirrorPlugins: () => [
    new Plugin<Names>({
      key,
      state: {
        init: () => NONE,
        apply(change, before, _old, state) {
          const told = toldBy(change);
          const known = told?.known === undefined ? before.known : told.known;
          if (!known) return NONE;
          const box = told?.box === undefined ? boxAfter(change, before, state, known) : told.box;
          const isSame = known === before.known && box === before.box && !change.docChanged;
          return isSame ? before : { known, box, drawn: draw(change.doc, known, box) };
        },
      },
      props: {
        decorations: (state) => key.getState(state)?.drawn,
        attributes(state) {
          const { known, box } = namesOf(state);
          if (!known) return {};
          const isOpen = box?.kind === "suggestions";
          return {
            "aria-autocomplete": "list",
            ...(isOpen && { "aria-controls": known.listId }),
            ...(isOpen &&
              box.at !== null && { "aria-activedescendant": `${known.listId}-${box.at}` }),
          };
        },
        handleKeyDown,
        handleClick(view, at, { target }) {
          if (!(target instanceof Element && target.closest("[data-tag-name]"))) return false;
          const words = nameAt(view.state, at);
          if (words) tell(view, { box: { ...placeOf(words), kind: "name", withKeys: false } });
          return false;
        },
      },
    }),
  ],
});

function handleKeyDown(view: EditorView, event: KeyboardEvent): boolean {
  const { key: pressed, altKey, ctrlKey, metaKey, shiftKey, isComposing } = event;
  if (isComposing || ctrlKey || metaKey || shiftKey) return false;
  const { box } = namesOf(view.state);
  if (altKey) {
    const words = pressed === "Enter" && nameAt(view.state, view.state.selection.head);
    if (!words) return false;
    tell(view, { box: { ...placeOf(words), kind: "name", withKeys: true } });
    return true;
  }
  if (box?.kind !== "suggestions") return false;
  if (pressed === "Enter" && box.at !== null) {
    accept(view, box.options[box.at]);
    return true;
  }
  const step = { ArrowDown: 1, ArrowUp: -1 }[pressed];
  if (step === undefined) return false;
  const many = box.options.length;
  const start = step > 0 ? -1 : many;
  tell(view, { box: { ...box, at: ((box.at ?? start) + step + many) % many } });
  return true;
}

/** Tells the editor which names there are, or null in a field where they have no meaning. */
export function showNames(editor: Editor, known: Known | null) {
  tell(editor.view, { known });
}

/** Closes what is open beside the text, and says whether something was. */
export function closeNames(view: EditorView): boolean {
  if (!namesOf(view.state).box) return false;
  tell(view, { box: null });
  return true;
}

/** Puts a suggested name in the place of the letters that began it. */
export function accept(view: EditorView, { name, tag }: Suggestion) {
  const { box } = namesOf(view.state);
  if (box?.kind !== "suggestions") return;
  const typed = view.state.doc.textBetween(box.from, box.to);
  view.dispatch(
    view.state.tr
      .insertText(completed(typed, name), box.from, box.to)
      .setMeta(key, { box: null, accepted: tag } satisfies Told)
      .scrollIntoView(),
  );
}

export function namesOf(state: EditorState): Names {
  return key.getState(state) ?? NONE;
}

/** The names in the whole text, by where they stand. */
export function namesIn(state: EditorState): readonly NamedWords[] {
  const { known } = namesOf(state);
  return known ? findIn(state.doc, known.finder) : [];
}

export function nameAt(state: EditorState, at: number): NamedWords | undefined {
  return namesIn(state).find(({ from, to }) => from <= at && at <= to);
}

/**
 * The names that the author has finished. While the caret is behind one, it could still become
 * another word or a longer name.
 */
export function finishedNames(state: EditorState): readonly NamedWords[] {
  const { known } = namesOf(state);
  const { $head } = state.selection;
  return namesIn(state).filter(({ from, to }) => {
    if ($head.pos < from || !state.doc.resolve(from).sameParent($head)) return true;
    if ($head.pos <= to) return false;
    return !known?.finder.canGrow(state.doc.textBetween(from, $head.pos, null, "\n"));
  });
}

/** The tag of the suggestion that a change accepted. */
export function acceptedBy(change: Transaction): string | undefined {
  return toldBy(change)?.accepted;
}

function toldBy(change: Transaction): Told | undefined {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- only this file sets it
  return change.getMeta(key) as Told | undefined;
}

function tell(view: EditorView, told: Told) {
  view.dispatch(view.state.tr.setMeta(key, told));
}

/** What is open after a change that says nothing about it itself. */
function boxAfter(
  change: Transaction,
  { box }: Names,
  { selection }: EditorState,
  { finder }: Known,
): Box | null {
  const { $from, from: caret, empty } = selection;
  if (change.docChanged) {
    const isTyped =
      !isHistoryTransaction(change) &&
      change.getMeta("preventUpdate") !== true &&
      change.getMeta("uiEvent") !== "paste";
    const next = $from.nodeAfter?.isText ? ($from.nodeAfter.text ?? "") : "";
    if (!isTyped || !empty || !$from.parent.isTextblock || /^[\p{L}\p{M}\p{N}_]/u.test(next)) {
      return null;
    }
    const found = finder.suggest($from.parent.textBetween(0, $from.parentOffset, null, "\n"));
    if (!found) return null;
    const from = $from.start() + found.from;
    return { kind: "suggestions", from, to: caret, options: found.options, at: null };
  }
  if (!box || !change.selectionSet) return box;
  if (box.kind === "suggestions") return empty && caret === box.to ? box : null;
  return caret >= box.from && selection.to <= box.to ? box : null;
}

const foundBefore = new WeakMap<NameFinder, WeakMap<Node, readonly NamedWords[]>>();

/** Only the paragraphs that changed are searched again. */
function findIn(doc: Node, finder: NameFinder): readonly NamedWords[] {
  const known = foundBefore.get(finder) ?? new WeakMap<Node, readonly NamedWords[]>();
  foundBefore.set(finder, known);
  const all: NamedWords[] = [];
  doc.descendants((node, start) => {
    if (!node.isTextblock) return true;
    let found = known.get(node);
    if (!found) {
      const text = node.textBetween(0, node.content.size, null, "\n");
      found = finder.find(text).map((name) => ({ ...name, words: text.slice(name.from, name.to) }));
      known.set(node, found);
    }
    for (const name of found) {
      all.push({ ...name, from: start + 1 + name.from, to: start + 1 + name.to });
    }
    return false;
  });
  return all;
}

function placeOf({ from, to }: Place): Place {
  return { from, to };
}

function draw(doc: Node, { finder, linked }: Known, box: Box | null): DecorationSet {
  const drawn = findIn(doc, finder).flatMap(({ from, to, tags }) => {
    const isLinked = tags.some((tag) => linked.has(tag));
    const state = isLinked ? "linked" : tags.length > 1 ? "choose" : "free";
    const line = Decoration.inline(from, to, {
      nodeName: "span",
      class: styles.name,
      "data-tag-name": state,
    });
    if (state !== "choose") return [line];
    const sign = () => {
      const element = document.createElement("sup");
      element.className = styles.choose;
      element.ariaHidden = "true";
      return element;
    };
    return [line, Decoration.widget(to, sign, { key: "choose", side: 1 })];
  });
  if (box) {
    drawn.push(Decoration.inline(box.from, box.to, { nodeName: "span", class: styles.anchor }));
  }
  return DecorationSet.create(doc, drawn);
}
