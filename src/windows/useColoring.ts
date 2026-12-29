import { useRef, useState } from "react";
import type { ColoredField, TextColoring } from "../editor/coloring.ts";
import { useSwitch } from "../state/useSwitch.ts";

export type ColorTab = "scene" | "chapter" | "text" | "highlight";

interface ColoringOptions {
  /** The scene that was last clicked. */
  readonly current: string | null;
  readonly chosenChapters: readonly string[];
  /** Whether the open view selects ideas rather than scenes. */
  readonly hasIdeas: boolean;
  /** Moves the focus when what opened the window is gone. */
  readonly focusElsewhere: () => void;
}

/** What the Colours window changes, which follows what the author clicks on the page. */
export function useColoring(options: ColoringOptions) {
  const { current, chosenChapters, hasIdeas, focusElsewhere } = options;
  const [isOpen, turn] = useSwitch("colours-open", false);
  const [tab, setTab] = useState<ColorTab>("scene");
  const [selected, setSelected] = useState<readonly string[]>([]);
  /** The scene or chapter whose own button was pressed. */
  const [scene, setScene] = useState<string | null>(null);
  const [chapter, setChapter] = useState<string | null>(null);
  /** The note on a passage whose button was pressed, which is an idea. */
  const [note, setNote] = useState<string | null>(null);
  const [field, setField] = useState<ColoredField | null>(null);
  const [focusCount, setFocusCount] = useState(0);
  const from = useRef<Element | null>(null);

  function open(withFocus = true) {
    if (!isOpen) {
      from.current = document.activeElement;
      turn();
    }
    if (withFocus) setFocusCount((count) => count + 1);
  }

  function close() {
    const back = from.current;
    const isThere = back instanceof HTMLElement && back.isConnected && back !== document.body;
    if (isThere) back.focus();
    else focusElsewhere();
    turn();
  }

  const text: TextColoring = {
    onSelect: (next, hasWords) => {
      setField((old) => (old?.editor === next.editor ? old : next));
      if (hasWords) setTab((now) => (now === "scene" ? "text" : now));
    },
    onGone: (editor) => setField((old) => (old?.editor === editor ? null : old)),
    onOpen: (next, withKeys) => {
      setField(next);
      setTab("text");
      open(withKeys);
    },
  };

  const isAboutIdeas = note !== null || (hasIdeas && scene === null);
  const one = scene ?? current;
  const scenes =
    selected.length > 0 && (scene === null || selected.includes(scene))
      ? selected
      : one === null
        ? []
        : [one];
  return {
    isOpen,
    tab,
    setTab,
    focusCount,
    close,
    text,
    field,
    isAboutIdeas,
    /** The ids of the scenes or ideas, and of the chapters, that a click would change. */
    things: note !== null ? [note] : isAboutIdeas ? selected : scenes,
    chapters: chapter === null ? chosenChapters : [chapter],
    /** Called with the scenes or ideas that a view has selected. */
    select: (ids: readonly string[]) => {
      setSelected(ids);
      setScene(null);
      setNote(null);
      if (ids.length > 0) setTab("scene");
    },
    /** Called when a scene was clicked. */
    follow: (id: string) => {
      if (id !== scene) setScene(null);
      setNote(null);
      setTab("scene");
    },
    chooseChapters: () => setChapter(null),
    openScene: (id: string) => {
      setScene(id);
      setNote(null);
      setTab("scene");
      open();
    },
    openSelected: () => {
      setScene(null);
      setNote(null);
      setTab("scene");
      open();
    },
    openNote: (id: string) => {
      setNote(id);
      setTab("scene");
      open();
    },
    openChosenChapters: () => {
      setChapter(null);
      setTab("chapter");
      open();
    },
    openChapter: (id: string) => {
      setChapter(id);
      setTab("chapter");
      open();
    },
  };
}

export type Coloring = ReturnType<typeof useColoring>;
