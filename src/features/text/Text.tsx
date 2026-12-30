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
} from "react";
import { isChapterShown } from "../../model/chapters.ts";
import { readingOf, type ReadScene } from "../../model/reading.ts";
import { addScene, type Tag } from "../../model/story.ts";
import { hasTag } from "../../model/tagFilter.ts";
import { chapterTitle, sceneTitle } from "../../model/titles.ts";
import { attempt } from "../../state/attempt.ts";
import { useSwitch } from "../../state/useSwitch.ts";
import { useHeight } from "../../ui/useHeight.ts";
import { FormattedText } from "../../ui/FormattedText.tsx";
import { useTopHeight } from "../../ui/useTopHeight.ts";
import { ScenePlaces } from "../../ui/ScenePlaces.tsx";
import { placeId } from "../../ui/sceneMoves.ts";
import { sceneInText } from "../../ui/sceneOnPage.ts";
import { count } from "../../ui/words.ts";
import { FOLLOWED_ID } from "../../ui/followedId.ts";
import type { ViewProps } from "../../view.ts";
import { Contents } from "./Contents.tsx";
import { Draft } from "./Draft.tsx";
import { Edge } from "./Edge.tsx";
import styles from "./Text.module.css";
import { useContentsWidth } from "./useContentsWidth.ts";
import { useRead } from "./useRead.ts";
import { useSamePlace } from "./useSamePlace.ts";
import { divisionOf, isImplicit } from "../../model/storyKind.ts";

/** Here the contents lie over the text, as in the styles. */
const OVER_TEXT = "(max-width: 700px)";

/** How high the format tools are at most, in one row of a wide window or two of a phone. */
const TOOLS = 100;

/** The story on one page, to read and to write from beginning to end. */
export function Text(props: ViewProps) {
  const { story, change, undo, chosenChapters, current, onCurrent, onOpen, filter } = props;
  const { followed, onFollow } = props;
  const followedId = followed?.id ?? null;
  const { chapters, words } = useMemo(
    () => readingOf(story, chosenChapters, followedId),
    [story, chosenChapters, followedId],
  );
  const page = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const barHeight = useHeight(bar);
  const [hasContents, switchContents] = useSwitch("contents", false);
  const [width, setWidth] = useContentsWidth();
  const contents = useId();
  const contentsButton = useRef<HTMLButtonElement>(null);
  // Reading starts below it.
  const top = useTopHeight();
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
  // With chapters of the author’s own, each has a button for its first scene.
  const isEmpty =
    (chapters.length === 0 || isImplicit(story)) &&
    chapters.every(({ scenes }) => scenes.length === 0);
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

  function add(chapter = story.chapters.find(({ id }) => isChapterShown(chosenChapters, id))?.id) {
    const edit = attempt(story, change, (now) => addScene(now, chapter ?? null));
    if (edit.ok) onOpen(edit.thing.id);
  }

  const offset: CSSProperties & Record<"--top" | "--tools-top" | "--contents", string> = {
    "--top": `${top}px`,
    // The bar can still be further down than where it stays.
    "--tools-top": isAway ? `${top}px` : "anchor(bottom)",
    "--contents": `${width}px`,
  };
  return (
    <div ref={page} className={styles.view} style={offset}>
      <div ref={bar} className={styles.bar} data-away={isAway}>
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
        <div className={styles.page}>
          {followed && (
            <Followed
              tag={followed}
              scenes={chapters.reduce((sum, { scenes }) => sum + scenes.length, 0)}
              isPart={chosenChapters.length > 0}
              many={divisionOf(story).many}
              onEnd={() => onFollow(null)}
            />
          )}
          {chapters.length === 0 && followed ? null : isEmpty ? (
            <div className={styles.nothing}>
              <p>No scenes to write yet.</p>
              <button type="button" onClick={() => add()}>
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
                  {scenes.map((each) => (
                    <SceneText
                      key={each.scene.id}
                      {...each}
                      story={story}
                      change={change}
                      onOpen={onOpen}
                      onOpenNote={props.onOpenNote}
                      onCurrent={onCurrent}
                      covered={top + barHeight + TOOLS}
                      isDimmed={filter.faded.has(each.scene.id)}
                    />
                  ))}
                  {scenes.length === 0 && (
                    <div className={styles.none}>
                      <p>No scenes yet.</p>
                      <button
                        type="button"
                        aria-label={`+ Add scene to ${chapterTitle(chapter, story)}`}
                        onClick={() => add(chapter.id)}
                      >
                        + Add scene
                      </button>
                    </div>
                  )}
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

interface SceneTextProps
  extends ReadScene, Pick<ViewProps, "story" | "change" | "onOpen" | "onOpenNote" | "onCurrent"> {
  readonly covered: number;
  readonly isDimmed: boolean;
}

/** A scene with its title, its précis and its main text, of which only the last is written here. */
function SceneText(props: SceneTextProps) {
  const { scene, hasPrecis, link, isDimmed, onOpen, onCurrent, ...rest } = props;
  const title = sceneTitle(scene);
  const doing = useId();
  const open = () => onOpen(scene.id);
  return (
    <div data-reads={scene.id} data-dimmed={isDimmed} className={styles.scene}>
      <div className={styles.head}>
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the button beside it does the same */}
        <h3 tabIndex={-1} aria-describedby={placeId(scene.id)} onDoubleClick={open}>
          {title}
        </h3>
        {link && (
          <span id={doing}>
            {[`Intensity ${String(link.intensity).replace("-", "−")}`, link.role]
              .filter((part) => part !== "")
              .join(" · ")}
          </span>
        )}
        <button
          type="button"
          aria-label={`Scene Inspector, ${title}`}
          aria-describedby={link ? `${doing} ${placeId(scene.id)}` : placeId(scene.id)}
          onClick={open}
        >
          Scene Inspector
        </button>
      </div>
      {hasPrecis && (
        <div data-precis className={styles.precis}>
          <h4>Précis</h4>
          <FormattedText text={scene.precis} />
        </div>
      )}
      <Draft {...rest} scene={scene} onWriting={() => onCurrent(scene.id)} />
    </div>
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
