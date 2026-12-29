import { createNodeFromContent, type Editor } from "@tiptap/core";
import { Node } from "@tiptap/pm/model";
import { EditorContent, useEditor } from "@tiptap/react";
import {
  use,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from "react";
import { cleanRichText } from "../model/cleanRichText.ts";
import type { Passage, PassageNote } from "../model/passages.ts";
import type { RichText } from "../model/story.ts";
import { useSwitch } from "../state/useSwitch.ts";
import { TextColoringContext } from "./coloring.ts";
import { extensions } from "./extensions.ts";
import { typeSmartly } from "./smartQuotes.ts";
import { noteAt, selectedPassage, showNotes } from "./passages.ts";
import styles from "./RichTextEditor.module.css";
import { Tools } from "./Tools.tsx";

/** Finds the words that are selected in a field, or says why they can't be a passage. */
export interface PassageFinder {
  readonly find: () => Passage | string;
}

/** For a field whose passages can have notes. */
interface PassageProps {
  readonly notes: readonly PassageNote[];
  readonly selected: string | null;
  readonly onSelect: (id: string) => void;
  readonly onAdd: (passage: Passage) => void;
  readonly finder: Ref<PassageFinder>;
}

const PARSING = { preserveWhitespace: "full" } as const;

interface RichTextEditorProps {
  readonly label: string;
  readonly value: RichText;
  readonly onChange: (value: RichText) => void;
  /** A page is for the main text of a scene, and has every tool. A note is for all else. */
  readonly size: "page" | "note";
  readonly placeholder?: string;
  readonly passages?: PassageProps;
  readonly onFocus?: () => void;
}

/** A field for formatted text. What it gives is clean, and so is what it shows. */
export function RichTextEditor({
  label,
  value,
  onChange,
  size,
  placeholder = "",
  passages,
  onFocus,
}: RichTextEditorProps) {
  const [smart, turnSmart] = useSwitch("smart-quotes", true);
  const coloring = use(TextColoringContext);
  const [made] = useState(() => extensions(placeholder));
  /** What the story had last, as far as the editor knows. */
  const known = useRef(value);

  const notes = passages?.notes;
  const selected = passages?.selected ?? null;
  const isNote = (id: string) => notes?.some(({ idea }) => idea.id === id) ?? false;
  const clean = (html: string) =>
    cleanRichText(html, { passages: (id) => (isNote(id) ? id : null) });

  const field = (which: Editor) => ({ editor: which, hasHighlights: size === "page" });

  const editor = useEditor({
    extensions: made,
    content: clean(value),
    parseOptions: PARSING,
    onFocus,
    // Only the tools and their keys change the format.
    enableInputRules: false,
    enablePasteRules: false,
    editorProps: {
      handleClick(view, at, { target }) {
        const isOnPassage = target instanceof Element && target.closest("[data-note]");
        const id = isOnPassage ? noteAt(view.state.doc, at) : undefined;
        if (id !== undefined) passages?.onSelect(id);
        return false;
      },
      handleTextInput: size === "page" && smart ? typeSmartly : undefined,
      // The editor would keep this key to itself, for nothing, and then no window closes with it.
      handleDOMEvents: { keydown: (_view, { key }) => key === "Escape" },
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
        spellcheck: "true",
        class: styles.text,
      },
    },
    onSelectionUpdate({ editor: which }) {
      // The Undo button changes a text too, which says nothing about what the author selects.
      if (which.isFocused) coloring?.onSelect(field(which), !which.state.selection.empty);
    },
    onUpdate({ editor: changed }) {
      known.current = clean(changed.getHTML());
      onChange(known.current);
    },
  });

  useEffect(() => {
    if (value === known.current) return;
    // Something else changed the text, such as the Undo button.
    known.current = value;
    showText(editor, value);
  }, [editor, value]);

  useEffect(() => {
    if (notes) showNotes(editor, { notes, selected });
  }, [editor, notes, selected]);

  const onGone = useEffectEvent((which: Editor) => coloring?.onGone(which));
  useEffect(() => () => onGone(editor), [editor]);

  const find = () => selectedPassage(editor, isNote);
  useImperativeHandle(passages?.finder, () => ({ find }));

  return (
    <div className={size === "page" ? styles.page : styles.note}>
      <Tools
        editor={editor}
        label={label}
        onAddNote={
          passages &&
          (() => {
            const passage = find();
            if (typeof passage === "string") return passage;
            passages.onAdd(passage);
            return "";
          })
        }
        onColor={coloring && ((withKeys) => coloring.onOpen(field(editor), withKeys))}
        smartQuotes={size === "page" ? { on: smart, turn: turnSmart } : null}
      />
      <EditorContent editor={editor} />
    </div>
  );
}

/**
 * Shows a text that didn't come from the editor. Only what differs is replaced, so the selection
 * stays, and so does what `Cmd`+`Z` in the editor can take back.
 */
function showText(editor: Editor, text: RichText) {
  const { doc, tr } = editor.state;
  const made = createNodeFromContent(text, editor.schema, { slice: false, parseOptions: PARSING });
  if (!(made instanceof Node)) return;
  const from = doc.content.findDiffStart(made.content);
  const ends = doc.content.findDiffEnd(made.content);
  if (from === null || !ends) return;
  // Letters that repeat can make the end come before the start.
  const overlap = Math.max(from - Math.min(ends.a, ends.b), 0);
  editor.view.dispatch(
    tr
      .replace(from, ends.a + overlap, made.slice(from, ends.b + overlap))
      .setMeta("addToHistory", false)
      .setMeta("preventUpdate", true),
  );
}
