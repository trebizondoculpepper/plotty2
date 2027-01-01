import { createContext } from "react";
import type { PassageNote } from "../model/passages.ts";
import type { Scene } from "../model/story.ts";
import type { Inspector, NoteChoice } from "../state/inspectors.ts";
import type { NotesPlace } from "../state/noteWindows.ts";

/** What Text does for the windows of its notes while it is open. */
export interface OpenText {
  /** Takes the focus to the passage of a note, here or in the Scene Inspector if it doesn't show. */
  readonly goTo: (scene: Scene, note: PassageNote) => void;
  /** Attaches a note to what is selected in its scene, or says why not. */
  readonly reattach: (scene: Scene, id: string) => string | null;
  /** Puts a note back with `close`, and gives the focus to its button. */
  readonly takeBack: (scene: Scene, note: PassageNote, close: () => void) => void;
  /** Puts all of them back with `close`, and gives the focus to the gear, where they are taken out. */
  readonly takeAllBack: (close: () => void) => void;
  /** A note is gone that was written in. Gets the words for it. */
  readonly onGone: (scene: string, words: string) => void;
}

/** The scenes whose notes the margin has, or had when Text was open last. */
export interface Listed {
  readonly scenes: readonly string[];
  /** Whether those on a précis are among them. */
  readonly hasPrecis: boolean;
}

/** A note whose passage is to have the focus in Text. */
export interface WantedPassage {
  readonly scene: string;
  readonly id: string;
}

/** The notes of Text that have windows, for Text and for these windows. */
export interface TextNotes {
  /** The list of all notes, or of those on one scene, while it is out of the margin. */
  readonly list: Inspector | null;
  /** Where Text puts all its notes then, as they are. */
  readonly listBody: HTMLElement | null;
  /** Whether a note has a window of its own, by the id of its passage. */
  readonly isDetached: (id: string) => boolean;
  /** Takes a note out of the margin. Null without room for a window. */
  readonly onDetach: ((id: string) => void) | null;
  readonly onFocus: (id: string) => void;
  /** Puts all of them there as a list, with this one open if they were in the margin. */
  readonly onPlace: (place: NotesPlace, note: NoteChoice | null) => void;
  /** Opens a note in the list, or closes the one that is open there. */
  readonly onChoose: (note: NoteChoice | null, scene: string | null) => void;
  /** Puts those back that aren't kept in every view, and the list aside. */
  readonly onReturnAll: () => void;
  /** Lets go of the list, also when it is kept. */
  readonly onEndList: () => void;
  /** The list that waits until it can show again. The place that the author chose still counts. */
  readonly aside: Inspector | null;
  readonly onPutAside: () => void;
  /** Brings it back, with this note open. */
  readonly onPutBack: (note: NoteChoice | null) => void;
  readonly onListed: (listed: Listed) => void;
  readonly wanted: WantedPassage | null;
  readonly onWent: () => void;
  /** Text is open, until the function that this gives is called. */
  readonly connect: (text: OpenText) => () => void;
}

const nothing = () => {};

export const TextNotesContext = createContext<TextNotes>({
  list: null,
  listBody: null,
  isDetached: () => false,
  onDetach: null,
  onFocus: nothing,
  onPlace: nothing,
  onChoose: nothing,
  onReturnAll: nothing,
  onEndList: nothing,
  aside: null,
  onPutAside: nothing,
  onPutBack: nothing,
  onListed: nothing,
  wanted: null,
  onWent: nothing,
  connect: () => nothing,
});
