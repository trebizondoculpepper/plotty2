import { EditorContent, useEditor } from "@tiptap/react";
import { useEffect, useRef, useState } from "react";
import { cleanRichText } from "../model/cleanRichText.ts";
import type { RichText } from "../model/story.ts";
import { useSwitch } from "../state/useSwitch.ts";
import { extensions } from "./extensions.ts";
import { typeSmartly } from "./smartQuotes.ts";
import styles from "./RichTextEditor.module.css";
import { Tools } from "./Tools.tsx";

interface RichTextEditorProps {
  readonly label: string;
  readonly value: RichText;
  readonly onChange: (value: RichText) => void;
  /** A page is for the main text of a scene, and has every tool. A note is for all else. */
  readonly size: "page" | "note";
  readonly placeholder?: string;
}

/** A field for formatted text. What it gives is clean, and so is what it shows. */
export function RichTextEditor({
  label,
  value,
  onChange,
  size,
  placeholder = "",
}: RichTextEditorProps) {
  const [smart, turnSmart] = useSwitch("smart-quotes", true);
  const [made] = useState(() => extensions(placeholder));
  /** What the story had last, as far as the editor knows. */
  const known = useRef(value);

  const editor = useEditor({
    extensions: made,
    content: cleanRichText(value),
    parseOptions: { preserveWhitespace: "full" },
    // Only the tools and their keys change the format.
    enableInputRules: false,
    enablePasteRules: false,
    editorProps: {
      handleTextInput: size === "page" && smart ? typeSmartly : undefined,
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-label": label,
        spellcheck: "true",
        class: styles.text,
      },
    },
    onUpdate({ editor: changed }) {
      known.current = cleanRichText(changed.getHTML());
      onChange(known.current);
    },
  });

  useEffect(() => {
    if (value === known.current) return;
    // Something else changed the text, such as the Undo button.
    known.current = value;
    editor.commands.setContent(cleanRichText(value), {
      emitUpdate: false,
      parseOptions: { preserveWhitespace: "full" },
    });
  }, [editor, value]);

  return (
    <div className={size === "page" ? styles.page : styles.note}>
      <Tools
        editor={editor}
        label={label}
        smartQuotes={size === "page" ? { on: smart, turn: turnSmart } : null}
      />
      <EditorContent editor={editor} />
    </div>
  );
}
