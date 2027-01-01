import { useHeight } from "../ui/useHeight.ts";
import { createNodeFromContent, type Editor } from "@tiptap/core";
import { Node } from "@tiptap/pm/model";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import {
  use,
  useEffect,
  useEffectEvent,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type Ref,
} from "react";
import { cleanRichText } from "../model/cleanRichText.ts";
import type { Passage, PassageNote } from "../model/passages.ts";
import type { NameFinder, Suggestion } from "../model/findNames.ts";
import type { RichText } from "../model/story.ts";
import { useSwitch } from "../state/useSwitch.ts";
import { TextColoringContext } from "./coloring.ts";
import { extensions } from "./extensions.ts";
import { NameBox, NameSwitches, Suggestions, type NamedTag } from "./NameBox.tsx";
import {
  accept,
  acceptedBy,
  closeNames,
  finishedNames,
  nameAt,
  namesIn,
  namesOf,
  showNames,
} from "./names.ts";
import { selectedProse, type SelectedProse } from "./selectedProse.ts";
import { typeSmartly } from "./smartQuotes.ts";
import { goToPassage, noteAt, selectedPassage, showNotes } from "./passages.ts";
import { ENDS, isPressed } from "./pressing.ts";
import styles from "./RichTextEditor.module.css";
import { Tools } from "./Tools.tsx";

/** Finds the words that are selected in a field, or says why they can't be a passage. */
export interface PassageFinder {
  readonly find: () => Passage | string;
  /** Takes the focus to the words of a note, and says whether they are there. */
  readonly goTo: (id: string) => boolean;
}

/** For a field whose passages can have notes. */
interface PassageProps {
  /** Those that are marked in the text. */
  readonly notes: readonly PassageNote[];
  /** The ideas whose highlights stay when the text changes, also those that aren't marked. */
  readonly known: readonly string[];
  readonly selected: string | null;
  /** How much stays free below the paragraph of the selected note, in pixels. */
  readonly room?: number;
  /** With the keyboard, the author wants to go to the note. */
  readonly onSelect: (id: string, withKeys: boolean) => void;
  readonly onAdd: (passage: Passage) => void;
  /** Asks for an idea that is there already, to link to it. */
  readonly onLinkIdea: (passage: Passage) => void;
  /** Moves the selected words somewhere else. */
  readonly onMove?: (chosen: SelectedProse) => void;
  readonly finder: Ref<PassageFinder>;
}

/** For a field where the names of tags are found, which is about one scene. */
export interface NameProps {
  readonly finder: NameFinder;
  readonly tags: readonly NamedTag[];
  /** The tags that the scene has. */
  readonly linked: ReadonlySet<string>;
  readonly onTurn: (tag: string, on: boolean) => void;
}

const NO_NAMES: Omit<NameProps, "finder"> = { tags: [], linked: new Set(), onTurn() {} };

const PARSING = { preserveWhitespace: "full" } as const;

interface RichTextEditorProps {
  readonly label: string;
  readonly value: RichText;
  /** Also gets the tags that the text names, in a field where they are found. */
  readonly onChange: (value: RichText, named: readonly string[]) => void;
  /**
   * A page is for the main text of a scene, and has every tool. A note is for all else. Paper is a
   * page that is itself a part of a longer one. Its tools show only while it has the focus, below
   * the top of the window.
   */
  readonly size: "page" | "note" | "paper";
  /** Whether quotes and dashes can be turned as they are typed. Without it, all but notes have that. */
  readonly hasSmartQuotes?: boolean;
  /** The id of what else a screen reader says about it. */
  readonly describedBy?: string;
  /** What is wrong with it, by the id of the words that say so. */
  readonly problem?: string;
  /** Gets the focus when its window does, see `FloatingWindow` and `Dialog`. */
  readonly isFirst?: boolean;
  /**
   * Where the tools are. "late" is for one of many below each other: they come below the text once
   * it has had the focus. They stay then, so that nothing moves away under a press.
   */
  readonly tools?: "above" | "below" | "late";
  /** How much of the window is covered above the text, in pixels. The caret stays clear of it. */
  readonly covered?: number;
  /** Takes the focus as soon as it is there. */
  readonly startsWriting?: boolean;
  readonly placeholder?: string;
  readonly passages?: PassageProps;
  readonly names?: NameProps;
  readonly onFocus?: () => void;
}

/** A field for formatted text. What it gives is clean, and so is what it shows. */
export function RichTextEditor({
  label,
  value,
  onChange,
  size,
  hasSmartQuotes = size !== "note",
  describedBy,
  problem,
  isFirst = false,
  tools = "above",
  covered,
  startsWriting = false,
  placeholder = "",
  passages,
  names,
  onFocus,
}: RichTextEditorProps) {
  const header = useRef<HTMLDivElement>(null);
  const height = useHeight(header);
  const [smart, turnSmart] = useSwitch("smart-quotes", true);
  const coloring = use(TextColoringContext);
  const [made] = useState(() => extensions(placeholder));
  /** What the story had last, as far as the editor knows. */
  const known = useRef(value);

  const notes = passages?.notes;
  const selected = passages?.selected ?? null;
  const room = passages?.room ?? 0;
  const isNote = (id: string) => passages?.known.includes(id) ?? false;
  const clean = (html: string) =>
    cleanRichText(html, { passages: (id) => (isNote(id) ? id : null) });

  const field = (which: Editor) => ({ editor: which, hasHighlights: size !== "note" });

  const listId = useId();
  const [showsAll, setShowsAll] = useState(false);
  const [showsTools, setShowsTools] = useState(tools !== "late");
  const [said, say] = useState("");
  const { finder, tags, linked, onTurn } = names ?? { ...NO_NAMES, finder: null };
  /** Whether the caret stands behind a name that could go on. */
  const isUnfinished = useRef(false);

  /** Gives the tags that the text names and the scene lacks, and says what became of the names. */
  function tell(which: Editor, found: ReturnType<typeof namesIn>, accepted?: string) {
    const sure = found.filter((name) => name.tags.length === 1).map((name) => name.tags[0]);
    const named = [...new Set(accepted === undefined ? sure : [...sure, accepted])];
    const fresh = named.filter((id) => !linked.has(id));
    const { box } = namesOf(which.state);
    const open = found.filter((name) => name.tags.length > 1 && !name.tags.some(isLinked));
    if (fresh.length > 0) {
      const all = fresh.map((id) => tags.find((tag) => tag.id === id)?.name);
      say(`Tagged: ${all.join(", ")}`);
    } else if (box?.kind === "suggestions") {
      say(box.options.length === 1 ? "1 suggested tag" : `${box.options.length} suggested tags`);
    } else if (open.length > 0) {
      const { words, tags: all } = open[open.length - 1];
      say(`“${words}” can be ${all.length} tags. Choose with Names.`);
    } else say("");
    return named;
  }
  const isLinked = (id: string) => linked.has(id);

  /** Takes all names as they stand, because the author leaves the text. */
  function finish() {
    if (!isUnfinished.current) return;
    isUnfinished.current = false;
    const named = tell(editor, namesIn(editor.state));
    if (!named.every(isLinked)) onChange(known.current, named);
  }

  const editor = useEditor({
    extensions: made,
    content: clean(value),
    parseOptions: PARSING,
    onFocus() {
      setShowsTools(true);
      onFocus?.();
    },
    // Only the tools and their keys change the format.
    enableInputRules: false,
    enablePasteRules: false,
    editorProps: {
      ...(covered !== undefined && roomAround(covered + height)),
      handleClick(view, at, { target }) {
        const on =
          target instanceof Element ? target.closest<HTMLElement>("[data-note], [data-of]") : null;
        const id = on ? (on.dataset.of ?? noteAt(view.state, at)) : undefined;
        if (id !== undefined) passages?.onSelect(id, false);
        return false;
      },
      handleKeyDown({ state }, { key, altKey, ctrlKey, metaKey, shiftKey }) {
        if (key !== "Enter" || !altKey || ctrlKey || metaKey || shiftKey) return false;
        const { head } = state.selection;
        // A name has the same key, and is seldom inside a passage.
        const id = nameAt(state, head) ? undefined : noteAt(state, head);
        if (id === undefined) return false;
        passages?.onSelect(id, true);
        return true;
      },
      handleTextInput: hasSmartQuotes && smart ? typeSmartly : undefined,
      // The editor would keep this key to itself, for nothing, and then no window closes with it.
      handleDOMEvents: {
        keydown(view, event) {
          if (event.key !== "Escape") return false;
          // What is open beside the text closes first.
          if (closeNames(view)) event.preventDefault();
          else finish();
          return true;
        },
      },
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
        ...((problem ?? describedBy) !== undefined && {
          "aria-describedby": problem ?? describedBy,
        }),
        ...(problem !== undefined && { "aria-invalid": "true" }),
        ...(isFirst && { "data-first": "", "data-focus-first": "" }),
        spellcheck: "true",
        class: styles.text,
      },
    },
    onSelectionUpdate({ editor: which }) {
      // The Undo button changes a text too, which says nothing about what the author selects.
      if (which.isFocused) coloring?.onSelect(field(which), !which.state.selection.empty);
    },
    onUpdate({ editor: changed, transaction }) {
      known.current = clean(changed.getHTML());
      const accepted = acceptedBy(transaction);
      const finished = finishedNames(changed.state);
      onChange(known.current, tell(changed, finished, accepted));
      isUnfinished.current = finished.length < namesIn(changed.state).length;
    },
  });

  // Native arrow keys can move the caret without a ProseMirror scroll transaction.
  useLayoutEffect(() => {
    const tools = header.current;
    if (!tools || !height) return undefined;
    let frame = 0;
    const reveal = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const selection = window.getSelection();
        if (
          isPressed() ||
          !selection?.rangeCount ||
          !selection.isCollapsed ||
          editor.isDestroyed ||
          !editor.view.hasFocus() ||
          !editor.view.dom.contains(selection.anchorNode)
        )
          return;
        const caret = selection.getRangeAt(0).getBoundingClientRect();
        const gap =
          caret.top - Math.max(tools.getBoundingClientRect().bottom, (covered ?? 0) + height) - 8;
        if (caret.height > 0 && gap < 0) window.scrollBy(0, Math.floor(gap));
      });
    };
    reveal();
    document.addEventListener("selectionchange", reveal);
    // While the page moves under a press, it ends on something else and is no click.
    for (const end of ENDS) window.addEventListener(end, reveal);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("selectionchange", reveal);
      for (const end of ENDS) window.removeEventListener(end, reveal);
    };
  }, [editor, height, covered]);

  const takeFocus = useEffectEvent(() => {
    if (startsWriting) editor.view.focus();
  });
  // At once, or the first letters would go nowhere.
  useLayoutEffect(() => takeFocus(), []);

  // Before the page is drawn, so that what is around it can keep its place.
  useLayoutEffect(() => {
    if (value === known.current) return;
    // Something else changed the text, such as the Undo button.
    known.current = value;
    showText(editor, value);
  }, [editor, value]);

  useLayoutEffect(() => {
    if (notes) showNotes(editor, { notes, selected, room });
  }, [editor, notes, selected, room]);

  useEffect(() => {
    showNames(editor, finder && { finder, linked, listId });
  }, [editor, finder, linked, listId]);

  const { box, found, clicked } = useEditorState({
    editor,
    selector: () => {
      const { state } = editor;
      const { box: open } = namesOf(state);
      return {
        box: open,
        found: namesIn(state),
        clicked: open?.kind === "name" ? nameAt(state, open.from) : undefined,
      };
    },
  });
  const phrases = found.filter(
    (name, i) =>
      found.findIndex((each) => each.words.toLowerCase() === name.words.toLowerCase()) === i,
  );
  const toChoose = phrases.filter((name) => name.tags.length > 1 && !name.tags.some(isLinked));
  const meant = (ids: readonly string[]) => tags.filter(({ id }) => ids.includes(id));

  const onGone = useEffectEvent((which: Editor) => coloring?.onGone(which));
  useEffect(() => () => onGone(editor), [editor]);

  const find = () => selectedPassage(editor, isNote);
  const goTo = (id: string) => goToPassage(editor, id);
  /** Does something with the selected words, or gives the hint why it can't. */
  const withPassage = (run: (passage: Passage) => void) => {
    const passage = find();
    if (typeof passage === "string") return passage;
    run(passage);
    return "";
  };
  useImperativeHandle(passages?.finder, () => ({ find, goTo }));

  const head = (
    <div className={styles.head} ref={covered === undefined ? undefined : header}>
      <Tools
        editor={editor}
        label={label}
        onAddNote={passages && (() => withPassage(passages.onAdd))}
        onLinkIdea={passages && (() => withPassage(passages.onLinkIdea))}
        onMove={
          passages?.onMove &&
          (() => {
            const chosen = selectedProse(editor, isNote);
            if (!chosen) return "Highlight some text first";
            passages.onMove?.(chosen);
            return "";
          })
        }
        onColor={coloring && ((withKeys) => coloring.onOpen(field(editor), withKeys))}
        names={
          phrases.length > 0 && (
            <button type="button" aria-expanded={showsAll} onClick={() => setShowsAll(!showsAll)}>
              Names ({phrases.length}
              {toChoose.length > 0 && `, ${toChoose.length} to choose`})
            </button>
          )
        }
        smartQuotes={hasSmartQuotes ? { on: smart, turn: turnSmart } : null}
      />
      {showsAll && phrases.length > 0 && (
        <fieldset aria-label={`Names in ${label}`} className={styles.all}>
          {phrases.map(({ from, words, tags: ids }) => (
            <NameSwitches
              key={from}
              words={words}
              tags={meant(ids)}
              linked={linked}
              onTurn={onTurn}
            />
          ))}
        </fieldset>
      )}
    </div>
  );

  return (
    <div
      data-part={size === "page" ? "writing" : undefined}
      className={styles[size]}
      onBlur={({ currentTarget, relatedTarget }) => {
        finish();
        if (!currentTarget.contains(relatedTarget)) closeNames(editor.view);
      }}
    >
      {tools === "above" && head}
      <div className={styles.field}>
        <EditorContent editor={editor} />
        {box?.kind === "suggestions" && (
          <Suggestions
            id={listId}
            options={box.options}
            at={box.at}
            tags={tags}
            onAccept={(option: Suggestion) => accept(editor.view, option)}
          />
        )}
        {box?.kind === "name" && clicked && (
          <NameBox
            name={clicked}
            withKeys={box.withKeys}
            tags={meant(clicked.tags)}
            linked={linked}
            onTurn={onTurn}
            onClose={() => {
              closeNames(editor.view);
              editor.commands.focus();
            }}
          />
        )}
      </div>
      {tools !== "above" && showsTools && head}
      {names && <output className={styles.said}>{said}</output>}
    </div>
  );
}

/** Keeps the caret clear of what covers the window above the text. */
function roomAround(covered: number) {
  const room = { top: covered + 8, right: 0, bottom: 40, left: 0 };
  return { scrollThreshold: room, scrollMargin: room };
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
