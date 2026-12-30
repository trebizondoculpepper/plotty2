import { placedIn } from "../../model/placement.ts";
import { tagWords } from "../../model/tags.ts";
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
import { addScene, type Tag } from "../../model/story.ts";
import { hasTag } from "../../model/tagFilter.ts";
import { chapterTitle, sceneTitle } from "../../model/titles.ts";
import { attempt } from "../../state/attempt.ts";
import { useSwitch } from "../../state/useSwitch.ts";
import { FormattedText } from "../../ui/FormattedText.tsx";
import { useTopHeight } from "../../ui/useTopHeight.ts";
import { ScenePlaces } from "../../ui/ScenePlaces.tsx";
import { placeId } from "../../ui/sceneMoves.ts";
import { sceneInText } from "../../ui/sceneOnPage.ts";
import { count } from "../../ui/words.ts";
import { FOLLOWED_ID } from "../../ui/followedId.ts";
import type { ViewProps } from "../../view.ts";
import { Contents } from "./Contents.tsx";
import { Edge } from "./Edge.tsx";
import styles from "./Text.module.css";
import { useContentsWidth } from "./useContentsWidth.ts";
import { useIsNarrow } from "./useIsNarrow.ts";
import { useRead } from "./useRead.ts";
import { useSamePlace } from "./useSamePlace.ts";
import { divisionOf, isImplicit } from "../../model/storyKind.ts";

/** Here the contents lie over the text, as in the styles. */
const OVER_TEXT = "(max-width: 700px)";

/** The story to read from beginning to end, as close as possible to a book. */
export function Text(props: ViewProps) {
  const { story, change, undo, chosenChapters, current, onCurrent, onOpen, filter } = props;
  const { followed, onFollow } = props;
  const followedId = followed?.id ?? null;
  const { chapters, words } = useMemo(
    () => readingOf(story, chosenChapters, followedId),
    [story, chosenChapters, followedId],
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
  const isPlaced = placedIn(story);
  const unplaced = story.scenes.filter(
    (scene) => !isPlaced(scene) && (followedId === null || hasTag(scene, followedId)),
  ).length;

  // The scenes of a tag are read from the first.
  const start = useRef(followed ? null : current);
  useLayoutEffect(() => {
    const id = start.current;
    // Once, and only when the top has its height.
    if (id === null || top === 0) return;
    start.current = null;
    const scene = page.current?.querySelector(`[data-reads="${CSS.escape(id)}"]`);
    scene?.scrollIntoView({ block: "start", behavior: "instant" });
  }, [top]);

  useSamePlace(page, story, followedId, top);
  const isAway = useAway();
  const [read, go] = useRead(page, top, hasContents, followedId);

  function goTo(id: string, withKeys = false) {
    onCurrent(id);
    // Without a word in the text there is nowhere to go to.
    if (!go(id)) {
      onOpen(id);
      return;
    }
    if (window.matchMedia(OVER_TEXT).matches) closeContents();
    // A mouse leaves the text as it is, since the focus shows the title.
    if (withKeys) sceneInText(id)?.focus({ preventScroll: true });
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
      <ScenePlaces story={story} faded={filter.faded} />
      <div className={styles.columns} data-contents={hasContents}>
        {hasContents && (
          <>
            <Contents
              id={contents}
              story={story}
              change={change}
              undo={undo}
              chosenChapters={chosenChapters}
              followed={followed}
              onOpen={onOpen}
              read={read}
              onRead={goTo}
              onClose={closeContents}
              width={width}
              onWidth={setWidth}
            />
            <Edge width={width} controls={contents} onWidth={setWidth} />
          </>
        )}
        <div ref={setBook} data-narrow={isNarrow} className={styles.page}>
          {followed && (
            <Followed
              tag={followed}
              scenes={chapters.reduce((sum, { scenes }) => sum + scenes.length, 0)}
              isPart={chosenChapters.length > 0}
              many={divisionOf(story).many}
              onEnd={() => onFollow(null)}
            />
          )}
          {chapters.length === 0 && followed ? null : chapters.length === 0 ? (
            <div className={styles.nothing}>
              <p>Nothing to read yet. Write a précis or a main text for a scene.</p>
              <button type="button" onClick={add}>
                + Add scene
              </button>
            </div>
          ) : (
            <article aria-label="The story" data-part="paper" className={styles.book}>
              {chapters.map(({ chapter, scenes }) => (
                <section key={chapter.id} aria-label={chapterTitle(chapter, story)}>
                  {followed || !isImplicit(story) ? (
                    <h2>{chapterTitle(chapter, story)}</h2>
                  ) : (
                    // The titles of scenes are below it for a screen reader.
                    <h2 className={styles.unseen}>The story</h2>
                  )}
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

interface FollowedProps {
  readonly tag: Tag;
  /** How many there are to read. */
  readonly scenes: number;
  /** Whether only some chapters show. */
  readonly isPart: boolean;
  /** The word for chapters. */
  readonly many: string;
  readonly onEnd: () => void;
}

/** Says why most of the story is missing, and again when an edit changes how much. */
function Followed({ tag, scenes, isPart, many, onEnd }: FollowedProps) {
  const name = tagWords(tag);
  return (
    <section
      id={FOLLOWED_ID}
      aria-label="Following a tag"
      tabIndex={-1}
      className={styles.followed}
    >
      <output>
        {scenes > 0
          ? `Only ${count(scenes, "scene")} tagged ${name}, in story order`
          : isPart
            ? `No scene of the chosen ${many} is tagged ${name}.`
            : `No placed scene is tagged ${name} yet.`}
      </output>
      <button type="button" onClick={onEnd}>
        Show the whole story
      </button>
    </section>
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
  const { scene, words, isPrecis, link, isFirst, isDimmed, isNarrow, isTapped, onTap, onEdit } =
    props;
  const title = sceneTitle(scene);
  const doing = useId();
  const edit = (
    <button
      type="button"
      aria-label={`Edit ${title}`}
      aria-describedby={link ? `${doing} ${placeId(scene.id)}` : placeId(scene.id)}
      onClick={onEdit}
    >
      Edit
    </button>
  );

  const heading = (
    <h3 tabIndex={-1} aria-describedby={placeId(scene.id)}>
      {title}
    </h3>
  );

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
        {link && (
          <div className={styles.step}>
            {heading}
            <span id={doing}>
              {[
                `Intensity ${String(link.intensity).replace("-", "−")}`,
                link.role,
                isPrecis ? "précis" : "",
              ]
                .filter((part) => part !== "")
                .join(" · ")}
            </span>
            {edit}
          </div>
        )}
        <div className={styles.margin}>
          {!link && (
            <div className={styles.line}>
              {heading}
              {isPrecis && <span>· précis</span>}
              {edit}
            </div>
          )}
        </div>
        {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions -- the keys have the button in the margin */}
        <div
          className={styles.words}
          data-precis={isPrecis}
          onClick={onClick}
          onDoubleClick={onEdit}
        >
          {words === "" ? (
            <p className={styles.unwritten}>Nothing written yet.</p>
          ) : (
            <FormattedText text={words} />
          )}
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
