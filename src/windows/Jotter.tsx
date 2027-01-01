import { useState } from "react";
import { jotterPages, type JotterChoice, type JotterTab } from "../model/jotter.ts";
import { WHOLE_BOOK, type Belonging } from "../model/story.ts";
import { chapterTitle, sceneTitle } from "../model/titles.ts";
import { JotterNotes } from "../ui/JotterNotes.tsx";
import { useHint } from "../ui/useHint.ts";
import type { ViewProps } from "../view.ts";
import { FloatingWindow } from "./FloatingWindow.tsx";
import styles from "./Jotter.module.css";
import { divisionOf } from "../model/storyKind.ts";

interface JotterProps extends Pick<ViewProps, "story" | "change" | "current" | "chosenChapters"> {
  /** A page that was asked for elsewhere. Each time it is a new object. */
  readonly wantedPage: JotterChoice | null;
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
  { tab: "chapter", name: One, why: `Choose ${a} or click a scene first` },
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

function Pages({ story, change, current, chosenChapters, wantedPage }: PagesProps) {
  const [choice, setChoice] = useState(wantedPage);
  const [hint, showHint] = useHint();
  // A choice by hand holds until the author goes to another scene or to other chapters.
  const about = `${current} ${chosenChapters.join()}`;
  const [seen, setSeen] = useState({ about, wantedPage });
  if (seen.about !== about || seen.wantedPage !== wantedPage) {
    setSeen({ about, wantedPage });
    setChoice(seen.wantedPage === wantedPage ? null : wantedPage);
  }

  const { scene, chapter, open } = jotterPages(story, current, chosenChapters, choice);
  const isThere = { scene: scene !== null, chapter: chapter !== null, book: true };

  let name = story.title.trim() === "" ? "Whole book" : story.title;
  let link: Belonging = WHOLE_BOOK;
  if (open === "scene" && scene) {
    link = { kind: "scene", id: scene.id };
    name = sceneTitle(scene);
  }
  if (open === "chapter" && chapter) {
    link = { kind: "chapter", id: chapter.id };
    name = chapterTitle(chapter, story);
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
      <JotterNotes
        key={link.id}
        story={story}
        change={change}
        link={link}
        name={name}
        placeholder="Jot something down..."
      />
    </div>
  );
}
