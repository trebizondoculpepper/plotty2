import { useEditorState, type Editor } from "@tiptap/react";
import type { MouseEvent, ReactNode } from "react";
import { useSwitch } from "../state/useSwitch.ts";
import { NAMED_TEXT_COLORS } from "../theme/palettes.ts";
import { useHint } from "../ui/useHint.ts";
import styles from "./RichTextEditor.module.css";

const QUICK_COLORS = NAMED_TEXT_COLORS.filter(({ name }) =>
  ["Default", "Red", "Green", "Blue", "Purple", "Grey"].includes(name),
);

interface ToolsProps {
  readonly editor: Editor;
  /** The name of the field that the tools belong to. */
  readonly label: string;
  /** Adds a note on the selected words, or gives a hint. Not every field has notes. */
  readonly onAddNote?: () => string;
  /** Asks where the selected words should go, or gives a hint. Only for the text of a scene. */
  readonly onMove?: () => string;
  /** Asks which idea the selected words go to, or gives a hint. */
  readonly onLinkIdea?: () => string;
  /** Opens the Colours window, and says whether the keyboard asked for it. */
  readonly onColor: ((withKeys: boolean) => void) | null;
  /** The button for the names of tags, in a field where they are found. */
  readonly names?: ReactNode;
  /** Not every field has them. */
  readonly smartQuotes: { readonly on: boolean; readonly turn: () => void } | null;
}

/** The buttons above a field for formatted text. They act on the selected words and keep them. */
export function Tools({
  editor,
  label,
  onAddNote,
  onLinkIdea,
  onMove,
  onColor,
  names,
  smartQuotes,
}: ToolsProps) {
  const [colors, turnColors] = useSwitch("quick-colours", false);
  const [hint, showHint] = useHint();
  const now = useEditorState({
    editor,
    selector: () => {
      const { state } = editor;
      const { from, to } = state.selection;
      const words = state.doc.textBetween(from, to, " ", " ").match(/\S+/g);
      return {
        bold: editor.isActive("bold"),
        italic: editor.isActive("italic"),
        underline: editor.isActive("underline"),
        bullets: editor.isActive("bulletList"),
        numbers: editor.isActive("orderedList"),
        words: words?.length ?? 0,
        color: String(editor.getAttributes("textStyle").color ?? ""),
      };
    },
  });
  const run = () => editor.chain();

  return (
    <div
      role="toolbar"
      tabIndex={-1}
      aria-label={`Format of ${label}`}
      className={styles.tools}
      // Otherwise a click would take the focus from the text.
      onMouseDown={(event: MouseEvent) => event.preventDefault()}
    >
      <Tool name="Bold" on={now.bold} onUse={() => run().toggleBold().run()}>
        <b>B</b>
      </Tool>
      <Tool name="Italic" on={now.italic} onUse={() => run().toggleItalic().run()}>
        <i>I</i>
      </Tool>
      <Tool name="Underline" on={now.underline} onUse={() => run().toggleUnderline().run()}>
        <u>U</u>
      </Tool>
      <Tool name="Bulleted list" on={now.bullets} onUse={() => run().toggleBulletList().run()}>
        •
      </Tool>
      <Tool name="1. Numbered list" on={now.numbers} onUse={() => run().toggleOrderedList().run()}>
        1.
      </Tool>
      {onColor && (
        <button
          type="button"
          aria-label="A, colours"
          title="Colours"
          onClick={({ detail }) => onColor(detail === 0)}
        >
          <span aria-hidden="true">A</span>
        </button>
      )}
      <button type="button" aria-label="Quick colours" aria-expanded={colors} onClick={turnColors}>
        <span aria-hidden="true">{colors ? "◂" : "▸"}</span>
      </button>
      {colors &&
        QUICK_COLORS.map(({ name, color }) => (
          <button
            key={name}
            type="button"
            aria-label={`${name} text`}
            aria-pressed={name === "Default" ? now.color === "" : now.color === color}
            title={name}
            onClick={() => {
              if (name === "Default") run().unsetColor().run();
              else run().setColor(color).run();
            }}
          >
            <span className={styles.color} style={{ background: color }} />
          </button>
        ))}
      <button
        type="button"
        aria-label="Clear the format"
        onClick={() => run().unsetAllMarks().run()}
      >
        Clear
      </button>
      {smartQuotes && (
        <Tool name="Smart quotes" on={smartQuotes.on} onUse={smartQuotes.turn}>
          “”
        </Tool>
      )}
      {onAddNote && (
        <button type="button" onClick={() => showHint(onAddNote())}>
          + Add note
        </button>
      )}
      {onLinkIdea && (
        <button
          type="button"
          // The Scene Inspector has another one, for the whole scene.
          aria-label="Link existing idea… to the selected words"
          aria-haspopup="dialog"
          onClick={() => showHint(onLinkIdea())}
        >
          Link existing idea…
        </button>
      )}
      {onMove && (
        <button type="button" aria-haspopup="dialog" onClick={() => showHint(onMove())}>
          Move to…
        </button>
      )}
      {names}
      <output>{hint}</output>
      {now.words > 0 && <span>{now.words.toLocaleString("en")} selected</span>}
    </div>
  );
}

interface ToolProps {
  readonly name: string;
  readonly on: boolean;
  readonly onUse: () => void;
  readonly children: ReactNode;
}

function Tool({ name, on, onUse, children }: ToolProps) {
  return (
    <button type="button" aria-label={name} title={name} aria-pressed={on} onClick={onUse}>
      <span aria-hidden="true">{children}</span>
    </button>
  );
}
