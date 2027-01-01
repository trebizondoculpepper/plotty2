import type { Editor } from "@tiptap/react";
import { useEffect } from "react";
import { HIGHLIGHT_COLORS, NAMED_TEXT_COLORS, TEXT_COLORS } from "../theme/palettes.ts";
import { ColorPicker } from "../ui/ColorPicker.tsx";
import styles from "./RichTextEditor.module.css";

interface TextColorProps {
  readonly editor: Editor;
  /** Called when no words are selected. */
  readonly onHint: (words: string) => void;
}

const TEXT = { none: "Default", table: TEXT_COLORS, named: NAMED_TEXT_COLORS.slice(1) };
const HIGHLIGHT = { none: "No highlight", table: HIGHLIGHT_COLORS };

/** The colours for the words that are selected in a text. */
export function TextColor(props: TextColorProps) {
  return <Words {...props} isHighlight={false} />;
}

/** The colours for what is behind the selected words. Only a main text can have them. */
export function HighlightColor(props: TextColorProps) {
  return <Words {...props} isHighlight />;
}

function Words({
  editor,
  onHint,
  isHighlight,
}: TextColorProps & { readonly isHighlight: boolean }) {
  const name = isHighlight ? "Highlight" : "Text colour";
  return (
    <ColorPicker
      label={name}
      title={name}
      name={() => `${name} of the selected words`}
      palette={() => ({
        ...(isHighlight ? HIGHLIGHT : TEXT),
        color: colorNow(editor, isHighlight ? "backgroundColor" : "color"),
      })}
      onPress={() => {
        const hasWords = !editor.state.selection.empty;
        onHint(hasWords ? "" : "Select some words first");
        return hasWords;
      }}
      onPick={(color) => {
        const { commands } = editor;
        if (isHighlight && color === null) commands.unsetBackgroundColor();
        else if (isHighlight) commands.setBackgroundColor(color ?? "");
        else if (color === null) commands.unsetColor();
        else commands.setColor(color);
      }}
      whileOpen={<SelectedWords editor={editor} />}
      focusAfterPointer={() => {
        // The browser forgets what was selected when the words get a new element around them.
        editor.commands.focus(null, { scrollIntoView: false });
        return editor.view.dom;
      }}
    >
      <span aria-hidden="true" className={isHighlight ? styles.highlight : styles.letter}>
        A
      </span>
    </ColorPicker>
  );
}

/** Marks the selected words, which the browser no longer shows once the focus is in the picker. An older one marks nothing. */
function SelectedWords({ editor }: Pick<TextColorProps, "editor">) {
  useEffect(() => {
    if (!("highlights" in CSS)) return undefined;
    const { from, to } = editor.state.selection;
    const [start, end] = [editor.view.domAtPos(from), editor.view.domAtPos(to)];
    const range = new Range();
    range.setStart(start.node, start.offset);
    range.setEnd(end.node, end.offset);
    CSS.highlights.set("words-to-color", new Highlight(range));
    return () => void CSS.highlights.delete("words-to-color");
  }, [editor]);
  return null;
}

/** Null is no colour, and undefined is several. */
function colorNow(editor: Editor, name: "backgroundColor" | "color"): string | null | undefined {
  const marked: unknown = editor.getAttributes("textStyle")[name];
  const color = typeof marked === "string" && marked !== "" ? marked : null;
  return color === null || editor.isActive("textStyle", { [name]: color }) ? color : undefined;
}
