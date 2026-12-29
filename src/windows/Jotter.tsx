import { useState } from "react";
import { RichTextEditor } from "../editor/RichTextEditor.tsx";
import { jotterPages, type JotterChoice, type JotterTab } from "../model/jotter.ts";
import { editChapter, editScene, editStoryNotes, type RichText } from "../model/story.ts";
import { chapterTitle, sceneTitle } from "../model/titles.ts";
import { attempt } from "../state/attempt.ts";
import { useHint } from "../ui/useHint.ts";
import type { ViewProps } from "../view.ts";
import { FloatingWindow } from "./FloatingWindow.tsx";
import styles from "./Jotter.module.css";
import { divisionOf } from "../model/storyKind.ts";

interface JotterProps extends Pick<ViewProps, "story" | "change" | "current" | "chosenChapters"> {
  /** A chapter that was asked for elsewhere. Each time it is a new object. */
  readonly wantedChapter: { readonly id: string } | null;
  readonly focusCount: number;
  readonly collapsing: { readonly isCollapsed: boolean; readonly turn: () => void };
  readonly onClose: () => void;
}

interface PageTab {
  readonly tab: JotterTab;
  readonly name: string;
  readonly why: string;
}

const tabsOf = ({ One, a }: ReturnType<typeof divisionOf>): readonly PageTab[] => [
  { tab: "scene", name: "Scene", why: "Click a scene first" },
  { tab: "chapter", name: One, why: `Select ${a} tab or click a scene first` },
  { tab: "book", name: "Book", why: "" },
];
const SIZE = { width: 310, height: 330 };
const EDGE = 16;

/** A notepad over any view, for notes on a scene, a chapter or the whole book. */
export function Jotter({ focusCount, collapsing, onClose, ...props }: JotterProps) {
  const limits = {
    min: { width: 240, height: 180 },
    max: { width: 720, height: window.innerHeight - 2 * EDGE },
  };
  const start = { x: EDGE, y: window.innerHeight - SIZE.height - EDGE, ...SIZE };
  return (
    <FloatingWindow
      label="Jotter"
      title="JOTTER"
      name="jotter"
      start={start}
      limits={limits}
      focusCount={focusCount}
      onClose={onClose}
      collapsing={collapsing}
    >
      <Pages {...props} />
    </FloatingWindow>
  );
}

type PagesProps = Omit<JotterProps, "focusCount" | "collapsing" | "onClose">;

function Pages({ story, change, current, chosenChapters, wantedChapter }: PagesProps) {
  const [choice, setChoice] = useState<JotterChoice | null>(() => at(wantedChapter));
  const [hint, showHint] = useHint();
  // A choice by hand holds until the author goes to another scene or to other chapters.
  const about = `${current} ${chosenChapters.join()}`;
  const [seen, setSeen] = useState({ about, wantedChapter });
  if (seen.about !== about || seen.wantedChapter !== wantedChapter) {
    setSeen({ about, wantedChapter });
    setChoice(seen.wantedChapter === wantedChapter ? null : at(wantedChapter));
  }

  const { scene, chapter, open } = jotterPages(story, current, chosenChapters, choice);
  const isThere = { scene: scene !== null, chapter: chapter !== null, book: true };

  let name = story.title.trim() === "" ? "Whole book" : story.title;
  let { notes } = story;
  let key = "book";
  let save = (words: RichText) => change((now) => editStoryNotes(now, words));
  if (open === "scene" && scene) {
    ({ notes, id: key } = scene);
    name = sceneTitle(scene);
    save = (words) =>
      void attempt(story, change, (now) => editScene(now, scene.id, { notes: words }));
  }
  if (open === "chapter" && chapter) {
    ({ notes, id: key } = chapter);
    name = chapterTitle(chapter, story);
    save = (words) =>
      void attempt(story, change, (now) => editChapter(now, chapter.id, { notes: words }));
  }

  return (
    <div className={styles.jotter}>
      <fieldset aria-label="Notes on" className={styles.tabs}>
        {tabsOf(divisionOf(story)).map(({ tab, name: words, why }) => (
          <button
            key={tab}
            type="button"
            aria-pressed={tab === open}
            aria-disabled={!isThere[tab]}
            title={isThere[tab] ? undefined : why}
            onClick={() => {
              if (!isThere[tab]) showHint(why);
              // The chapter that was asked for stays while the tabs change.
              else setChoice((old) => ({ ...old, tab }));
            }}
          >
            {words}
          </button>
        ))}
      </fieldset>
      <output className={styles.hint}>{hint}</output>
      <h3>{name}</h3>
      <RichTextEditor
        key={key}
        label="Jotter notes"
        size="note"
        placeholder="Jot something down..."
        value={notes}
        onChange={save}
      />
    </div>
  );
}

function at(chapter: { readonly id: string } | null): JotterChoice | null {
  return chapter && { tab: "chapter", chapter: chapter.id };
}
