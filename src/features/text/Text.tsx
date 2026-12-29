import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react";
import { isChapterShown } from "../../model/chapters.ts";
import { readingOf, type ReadScene } from "../../model/reading.ts";
import { addScene } from "../../model/story.ts";
import { chapterTitle, sceneTitle } from "../../model/titles.ts";
import { attempt } from "../../state/attempt.ts";
import { useSwitch } from "../../state/useSwitch.ts";
import { FormattedText } from "../../ui/FormattedText.tsx";
import { useTopHeight } from "../../ui/useTopHeight.ts";
import { count } from "../../ui/words.ts";
import type { ViewProps } from "../../view.ts";
import { Contents } from "./Contents.tsx";
import { Edge } from "./Edge.tsx";
import styles from "./Text.module.css";
import { useContentsWidth } from "./useContentsWidth.ts";
import { useIsNarrow } from "./useIsNarrow.ts";
import { useRead } from "./useRead.ts";
import { useSamePlace } from "./useSamePlace.ts";

/** Here the contents lie over the text, as in the styles. */
const OVER_TEXT = "(max-width: 700px)";

/** The story to read from beginning to end, as close as possible to a book. */
export function Text(props: ViewProps) {
  const { story, change, undo, chosenChapters, current, onCurrent, onOpen, filter } = props;
  const { chapters, words } = useMemo(
    () => readingOf(story, chosenChapters),
    [story, chosenChapters],
  );
  const page = useRef<HTMLDivElement>(null);
  const [book, setBook] = useState<HTMLElement | null>(null);
  const isNarrow = useIsNarrow(book);
  const [hasContents, switchContents] = useSwitch("contents", false);
  const [width, setWidth] = useContentsWidth();
  const contents = useId();
  const contentsButton = useRef<HTMLButtonElement>(null);
  // Reading starts below it.
  const top = useTopHeight();
  const [tapped, setTapped] = useState<string | null>(null);
  const unplaced = story.scenes.filter(({ chapter }) => chapter === null).length;

  const start = useRef(current);
  useLayoutEffect(() => {
    const id = start.current;
    // Once, and only when the top has its height.
    if (id === null || top === 0) return;
    start.current = null;
    const scene = page.current?.querySelector(`[data-reads="${CSS.escape(id)}"]`);
    scene?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [top]);

  useSamePlace(page, story, top);
  const isAway = useAway();
  const [read, go] = useRead(page, top, hasContents);

  function goTo(id: string) {
    onCurrent(id);
    // Without a word in the text there is nowhere to go to.
    if (!go(id)) onOpen(id);
    else if (window.matchMedia(OVER_TEXT).matches) closeContents();
  }

  function closeContents() {
    switchContents();
    contentsButton.current?.focus({ preventScroll: true });
  }

  function add() {
    const chapter = story.chapters.find(({ id }) => isChapterShown(chosenChapters, id));
    const edit = attempt(story, change, (now) => addScene(now, chapter?.id ?? null));
    if (edit.ok) onOpen(edit.thing.id);
  }

  const offset: CSSProperties & Record<"--top" | "--contents", string> = {
    "--top": `${top}px`,
    "--contents": `${width}px`,
  };
  return (
    <div ref={page} className={styles.view} style={offset}>
      <div className={styles.bar} data-away={isAway}>
        <button
          ref={contentsButton}
          type="button"
          aria-expanded={hasContents}
          aria-controls={hasContents ? contents : undefined}
          onClick={switchContents}
        >
          Contents
        </button>
        <span>Total {count(words, "word")}</span>
        {unplaced > 0 && (
          <span>
            {count(unplaced, "unplaced scene")} {unplaced === 1 ? "isn’t" : "aren’t"} part of it
          </span>
        )}
      </div>
      <div className={styles.columns} data-contents={hasContents}>
        {hasContents && (
          <>
            <Contents
              id={contents}
              story={story}
              change={change}
              undo={undo}
              chosenChapters={chosenChapters}
              onOpen={onOpen}
              read={read}
              onRead={goTo}
              onClose={closeContents}
            />
            <Edge width={width} controls={contents} onWidth={setWidth} />
          </>
        )}
        <div ref={setBook} data-narrow={isNarrow} className={styles.page}>
          {chapters.length === 0 ? (
            <div className={styles.nothing}>
              <p>Nothing to read yet. Write a précis or a main text for a scene.</p>
              <button type="button" onClick={add}>
                + Add scene
              </button>
            </div>
          ) : (
            <article aria-label="The story" className={styles.book}>
              {chapters.map(({ chapter, scenes }) => (
                <section key={chapter.id} aria-label={chapterTitle(chapter)}>
                  <h2>{chapterTitle(chapter)}</h2>
                  {scenes.map((each, i) => (
                    <SceneText
                      key={each.scene.id}
                      {...each}
                      isFirst={i === 0}
                      isDimmed={filter.faded.has(each.scene.id)}
                      isNarrow={isNarrow}
                      isTapped={each.scene.id === tapped}
                      onTap={() => setTapped(each.scene.id === tapped ? null : each.scene.id)}
                      onEdit={() => onOpen(each.scene.id)}
                    />
                  ))}
                </section>
              ))}
            </article>
          )}
        </div>
      </div>
    </div>
  );
}

interface SceneTextProps extends ReadScene {
  readonly isFirst: boolean;
  readonly isDimmed: boolean;
  readonly isNarrow: boolean;
  readonly isTapped: boolean;
  readonly onTap: () => void;
  readonly onEdit: () => void;
}

function SceneText(props: SceneTextProps) {
  const { scene, words, isPrecis, isFirst, isDimmed, isNarrow, isTapped, onTap, onEdit } = props;
  const title = sceneTitle(scene);

  function onClick({ nativeEvent }: MouseEvent) {
    // A mouse has the margin, if there is one. Marking words isn't a tap.
    const isTouch = nativeEvent instanceof PointerEvent && nativeEvent.pointerType === "touch";
    if (!isTouch && !isNarrow) return;
    if (getSelection()?.isCollapsed ?? true) onTap();
  }

  return (
    <>
      {!isFirst && <hr />}
      <div
        data-reads={scene.id}
        data-dimmed={isDimmed}
        data-tapped={isTapped}
        className={styles.scene}
      >
        <div className={styles.margin}>
          <div className={styles.line}>
            <span>
              {title}
              {isPrecis && " · précis"}
            </span>
            <button type="button" aria-label={`Edit ${title}`} onClick={onEdit}>
              Edit
            </button>
          </div>
        </div>
        {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- the keys have the button in the margin */}
        <div
          className={styles.words}
          data-precis={isPrecis}
          onClick={onClick}
          onDoubleClick={onEdit}
        >
          <FormattedText text={words} />
        </div>
        <div className={styles.margin} />
      </div>
    </>
  );
}

/** Whether the author is reading on, and the bar is only in the way. */
function useAway(): boolean {
  const [isAway, setIsAway] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const now = window.scrollY;
      // A finger is never quite still.
      if (Math.abs(now - last) < 4) return;
      setIsAway(now > last);
      last = now;
    };
    const onKeyDown = ({ key }: KeyboardEvent) => {
      if (key === "Tab") setIsAway(false);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);
  return isAway;
}
