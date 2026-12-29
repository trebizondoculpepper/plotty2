import type { Editor } from "@tiptap/core";
import { createContext } from "react";

/** The field in which words were selected last. */
export interface ColoredField {
  readonly editor: Editor;
  /** Only a main text can have highlights. */
  readonly hasHighlights: boolean;
}

/** What the fields for formatted text tell the Colours window, wherever on the page they are. */
export interface TextColoring {
  /** Called whenever words are selected, or no longer are. */
  readonly onSelect: (field: ColoredField, hasWords: boolean) => void;
  readonly onGone: (editor: Editor) => void;
  /** Opens the window for the words of a field. With the keyboard, the focus goes there. */
  readonly onOpen: (field: ColoredField, withKeys: boolean) => void;
}

export const TextColoringContext = createContext<TextColoring | null>(null);
