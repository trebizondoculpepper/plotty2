import type { Story } from "../model/story.ts";
import {
  add,
  nextUse,
  setInspector,
  type Inspector,
  type Inspectors,
  type NoteChoice,
  type Side,
} from "./inspectors.ts";

/** Opens the window of a note, which floats at first, or gives the focus to the one that it has. */
export function detachNote(
  all: Inspectors,
  story: Story,
  id: string,
  from: Element | null,
): Inspectors {
  const isOwn = (each: Inspector) => each.kind === "note" && each.id === id;
  const now = all.some(isOwn)
    ? all
    : add(all, story, { kind: "note", id, follows: false }, { floats: true });
  return now.map((each) => (isOwn(each) ? focused(each, now, from) : each));
}

/** Where the list of notes can be, besides the margin. */
export type NotesPlace = Side | "float";

/** Where a list of notes is. */
export const placeOfNotes = ({ floats, side }: Inspector): NotesPlace => (floats ? "float" : side);

/**
 * Puts the list of notes there, and opens it when they are in the margin. `note` is the one that is
 * open then. It leaves the focus to where the author chose the place.
 */
export function placeNotes(
  all: Inspectors,
  story: Story,
  place: NotesPlace,
  note: NoteChoice | null,
): Inspectors {
  const isOpen = all.some(({ kind }) => kind === "notes");
  const now = isOpen ? all : add(all, story, { kind: "notes", id: null, follows: false }, {});
  return now.map((each) =>
    each.kind === "notes"
      ? {
          ...each,
          isCollapsed: false,
          floats: place === "float",
          side: place === "float" ? each.side : place,
          used: nextUse(all),
          ...(!isOpen && { note }),
        }
      : each,
  );
}

/** Opens a list again that was put aside, as it was, apart from the note that is open now. */
export function putBack(all: Inspectors, list: Inspector, note: NoteChoice | null): Inspectors {
  if (all.some(({ kind }) => kind === "notes")) return all;
  const key = Math.max(0, ...all.map((each) => each.key)) + 1;
  const used = nextUse(all);
  return [...all, { ...list, key, used, note, isComing: true, focusCount: 0, from: null }];
}

const focused = (one: Inspector, all: Inspectors, from: Element | null): Inspector => ({
  ...one,
  from: one.from ?? from,
  isComing: true,
  isCollapsed: false,
  focusCount: one.focusCount + 1,
  used: nextUse(all),
});

/** The list that follows shows the notes of the scene that was selected. */
export function followScene(all: Inspectors, scene: string): Inspectors {
  const isBehind = ({ kind, follows, id }: Inspector) =>
    kind === "notes" && follows && id !== scene;
  // The note that was open doesn't take the focus when its scene comes back.
  return all.some(isBehind)
    ? all.map((each) => (isBehind(each) ? { ...each, id: scene, note: atRest(each.note) } : each))
    : all;
}

/**
 * Opens or closes a note in the list. A list that follows goes to the scene of the note, and one that
 * stays with another scene has all notes again.
 */
export function chooseNote(
  all: Inspectors,
  note: NoteChoice | null,
  scene: string | null,
): Inspectors {
  const list = all.find(({ kind }) => kind === "notes");
  if (!list) return all;
  const isAsked = note !== null && scene !== null;
  const now = isAsked ? followScene(all, scene) : all;
  const isOther = isAsked && !list.follows && list.id !== null && list.id !== scene;
  // What was put aside comes back for a note that the author asks for.
  return setInspector(now, list.key, {
    note,
    ...(note && { isCollapsed: false }),
    ...(isOther && { id: null }),
  });
}

/** The list has all notes again, and not those of one scene. It takes the focus, as its button goes. */
export function showAllNotes(all: Inspectors): Inspectors {
  return all.map((each) =>
    each.kind === "notes"
      ? {
          ...each,
          id: null,
          follows: false,
          note: atRest(each.note),
          focusCount: each.focusCount + 1,
        }
      : each,
  );
}

/** The same choice, for a list that is drawn anew and mustn't take the focus. */
export const atRest = (note: NoteChoice | null): NoteChoice | null =>
  note && { ...note, why: "passage" };

/**
 * Notes are back in the margin as soon as another view than Text is open, unless the author keeps
 * them in every view. A list of one scene that is gone has all notes again.
 */
export function backInMargin(all: Inspectors, story: Story, view: string | undefined): Inspectors {
  const isBack = ({ kind, isKept, isComing, views }: Inspector) =>
    (kind === "note" || kind === "notes") &&
    !isKept &&
    !isComing &&
    view !== undefined &&
    !views.includes(view);
  const isAstray = ({ kind, id }: Inspector) =>
    kind === "notes" && id !== null && !story.scenes.some((scene) => scene.id === id);
  if (!all.some((each) => isBack(each) || isAstray(each))) return all;
  return all
    .filter((each) => !isBack(each))
    .map((each) => (isAstray(each) ? { ...each, id: null } : each));
}
