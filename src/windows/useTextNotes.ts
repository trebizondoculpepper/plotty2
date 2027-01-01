import { useCallback, useRef, useState } from "react";
import type { PassageNote } from "../model/passages.ts";
import type { Scene } from "../model/story.ts";
import { count } from "../reports/reports.ts";
import type { Inspector } from "../state/inspectors.ts";
import type { Story } from "../model/story.ts";
import { originOf } from "../state/history.ts";
import type { Listed, OpenText, TextNotes, WantedPassage } from "./textNotes.ts";
import { useDockRoom } from "./useDockRoom.ts";
import type { useInspectors } from "./useInspectors.ts";

interface TextNotesParts {
  readonly story: Story;
  /** Whether Text is open. */
  readonly isReading: boolean;
  readonly inspectors: ReturnType<typeof useInspectors>;
  /** Opens Text at a scene. */
  readonly onText: (scene: string) => void;
  /** Closes a window where Text isn't open, and gives the focus to something. */
  readonly onClose: (one: Inspector) => void;
  /** Tells what became of a note, and gives the focus to something, where Text isn't open. */
  readonly onGone: (words: string) => void;
}

/** What the windows with notes of Text do. The notes of a single window stay with their passages. */
export interface NoteWindowActions {
  readonly onPassage: (scene: Scene, note: PassageNote) => void;
  readonly onReattach: (scene: Scene, id: string) => string | null;
  readonly onReturn: (one: Inspector, scene: Scene, note: PassageNote) => void;
  readonly onReturnList: (one: Inspector) => void;
  readonly onGone: (scene: string, words: string) => void;
}

/** What connects Text with the windows of its notes, which can outlive it. */
export function useTextNotes(parts: TextNotesParts) {
  const { story, isReading, inspectors, onText, onClose, onGone } = parts;
  const text = useRef<OpenText | null>(null);
  const [listBody, setListBody] = useState<HTMLElement | null>(null);
  const [listed, setListed] = useState<Listed>({ scenes: [], hasPrecis: true });
  const [wanted, setWanted] = useState<WantedPassage | null>(null);
  const hasRoom = useDockRoom() > 0;
  const { open } = inspectors;
  const list = open.find(({ kind }) => kind === "notes") ?? null;

  /** The list that can't show now. */
  const [aside, setAside] = useState<Inspector | null>(null);
  // Like the list itself, it ends with Text, unless the author keeps it, and with the story.
  if (aside && ((!isReading && !aside.isKept) || aside.origin !== originOf(story))) setAside(null);

  const connect = useCallback((opened: OpenText) => {
    text.current = opened;
    return () => {
      if (text.current === opened) text.current = null;
    };
  }, []);

  const notes: TextNotes = {
    list,
    listBody,
    isDetached: (id) => open.some((each) => each.kind === "note" && each.id === id),
    onDetach: hasRoom
      ? (id) => {
          inspectors.detachNote(id);
          count("note.detach");
        }
      : null,
    onFocus: (id) => inspectors.detachNote(id),
    onPlace(place, note) {
      setAside(null);
      inspectors.placeNotes(place, note);
      if (!list) count("notes.float");
    },
    onChoose: inspectors.chooseNote,
    onReturnAll() {
      if (list && !list.isKept) setAside(list);
      inspectors.returnNotes();
    },
    onEndList() {
      setAside(null);
      if (list) inspectors.close(list);
    },
    aside,
    onPutAside() {
      if (!list) return;
      setAside(list);
      inspectors.close(list);
    },
    onPutBack(note) {
      if (!aside) return;
      setAside(null);
      inspectors.putNotesBack(aside, note);
    },
    onListed: (next) =>
      setListed((now) =>
        now.hasPrecis === next.hasPrecis && now.scenes.join() === next.scenes.join() ? now : next,
      ),
    wanted,
    onWent: () => setWanted(null),
    connect,
  };

  const actions: NoteWindowActions = {
    onPassage(scene, note) {
      if (text.current) return text.current.goTo(scene, note);
      setWanted({ scene: scene.id, id: note.passage.id });
      onText(scene.id);
    },
    onReattach: (scene, id) =>
      text.current ? text.current.reattach(scene, id) : "Open Text and highlight some text first",
    onReturn(one, scene, note) {
      if (text.current) text.current.takeBack(scene, note, () => inspectors.close(one));
      else onClose(one);
    },
    onReturnList(one) {
      if (text.current) text.current.takeAllBack(() => inspectors.close(one));
      else onClose(one);
    },
    onGone(scene, words) {
      if (text.current) text.current.onGone(scene, words);
      else onGone(words);
    },
  };

  return { notes, actions, listed, onListBody: setListBody };
}
