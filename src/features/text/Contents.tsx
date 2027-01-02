import { placedIn } from "../../model/placement.ts";
import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { isChapterShown } from "../../model/chapters.ts";
import { addSceneAt, stepScenes, storyOrder } from "../../model/sceneOrder.ts";
import { countWords } from "../../model/richText.ts";
import { hasTag } from "../../model/tagFilter.ts";
import type { Scene, Story } from "../../model/story.ts";
import { chapterTitle, sceneTitle } from "../../model/titles.ts";
import { attempt } from "../../state/attempt.ts";
import { useFolded } from "../../state/useFolded.ts";
import { SceneActions, useSceneActions } from "../../ui/SceneActions.tsx";
import { Said } from "../../ui/Said.tsx";
import { placeId } from "../../ui/sceneMoves.ts";
import { useSaid } from "../../ui/useSaid.ts";
import { STEP, WIDTHS } from "./useContentsWidth.ts";
import { divisionOf } from "../../model/storyKind.ts";
import { MoveButton } from "../../ui/SceneGrip.tsx";
import { SceneMoves } from "../../ui/SceneMoves.tsx";
import { IdeaBulb } from "../../ui/IdeaBulb.tsx";
import { Stamps } from "../../ui/Stamps.tsx";
import { useDropEnd, useMovableScene } from "../../ui/useMovableScene.ts";
import { count } from "../../ui/words.ts";
import type { ViewProps } from "../../view.ts";
import styles from "./Contents.module.css";
import { Tip } from "../../ui/Tip.tsx";

interface ContentsProps extends Pick<
  ViewProps,
  "story" | "change" | "undo" | "chosenChapters" | "followed" | "onOpen"
> {
  readonly id: string;
  /** The scene that is being read. */
  readonly read: string | null;
  /** Goes to a scene in the text, and with keys takes the focus there. */
  readonly onRead: (scene: string, withKeys?: boolean) => void;
  readonly onClose: () => void;
  readonly width: number;
  readonly onWidth: (width: number) => void;
}

/** The chapters and scenes beside the text, to find the way and to change the order. */
export function Contents(props: ContentsProps) {
  const { story, change, undo, chosenChapters, followed, onOpen, id, read } = props;
  const { onRead, onClose, width, onWidth } = props;
  const [said, setSaid] = useSaid();
  const [folded, fold] = useFolded("folded-contents");
  const isPlaced = placedIn(story);
  const scenes = storyOrder(story).filter(
    (scene) => !followed || (isPlaced(scene) && hasTag(scene, followed.id)),
  );
  const chapters = story.chapters.filter(
    ({ id: own }) =>
      isChapterShown(chosenChapters, own) &&
      (!followed || scenes.some(({ chapter }) => chapter === own)),
  );
  const list = useRef<HTMLDivElement>(null);

  // Only the list scrolls to it, and not the page.
  useEffect(() => {
    const box = list.current;
    const row = box?.querySelector('[aria-current="true"]');
    if (!box || !row) return;
    const [inside, outside] = [row.getBoundingClientRect(), box.getBoundingClientRect()];
    if (inside.top < outside.top) box.scrollTop += inside.top - outside.top;
    else if (inside.bottom > outside.bottom) box.scrollTop += inside.bottom - outside.bottom;
  }, [read]);

  function add(chapter: string | null) {
    const edit = attempt(story, change, (now) => addSceneAt(now, { endOf: chapter }));
    if (edit.ok) onOpen(edit.thing.id);
  }

  const group = (chapter: string | null, title: string) => (
    <Group
      key={chapter ?? ""}
      story={story}
      chapter={chapter}
      title={title}
      scenes={scenes.filter((scene) =>
        chapter === null ? !isPlaced(scene) : scene.chapter === chapter,
      )}
      isFolded={folded.includes(chapter ?? "")}
      read={read}
      onFold={(isFolded) => fold([chapter ?? ""], isFolded)}
      onRead={onRead}
      // It wouldn’t have the tag, and so not show.
      onAdd={followed ? null : () => add(chapter)}
    />
  );
  return (
    <nav id={id} aria-label="Contents" data-part="panel" className={styles.contents}>
      <header>
        <h2>Contents</h2>
        <button
          type="button"
          onClick={() => {
            fold(
              chapters.map((chapter) => chapter.id),
              true,
            );
            setSaid(`All ${divisionOf(story).many} are folded.`);
          }}
        >
          Fold all
        </button>
        <button
          type="button"
          onClick={() => {
            fold(folded, false);
            setSaid(`All ${divisionOf(story).many} are unfolded.`);
          }}
        >
          Unfold all
        </button>
        <span className={styles.widths}>
          <button
            type="button"
            aria-disabled={width <= WIDTHS.min}
            onClick={() => onWidth(width - 2 * STEP)}
          >
            Narrower
          </button>
          <button
            type="button"
            aria-disabled={width >= WIDTHS.max}
            onClick={() => onWidth(width + 2 * STEP)}
          >
            Wider
          </button>
        </span>
        <Tip>
          <button type="button" aria-label="Close the contents" onClick={onClose}>
            ×
          </button>
        </Tip>
      </header>
      <Said>{said}</Said>
      <SceneActions
        story={story}
        change={change}
        undo={undo}
        // Nothing is selected here, so that no key does anything to a scene but on its row.
        selecting={{ selected: [], select: onRead, open: onOpen, areaProps: {} }}
        hasMenu={false}
        className={styles.list}
      >
        <SceneMoves story={story} selected={[]}>
          <div ref={list} className={styles.groups}>
            {chapters.map((chapter) => group(chapter.id, chapterTitle(chapter, story)))}
            {!followed && group(null, "Unplaced")}
          </div>
        </SceneMoves>
      </SceneActions>
    </nav>
  );
}

interface GroupProps {
  readonly story: Story;
  readonly chapter: string | null;
  readonly title: string;
  readonly scenes: readonly Scene[];
  readonly isFolded: boolean;
  readonly read: string | null;
  readonly onFold: (isFolded: boolean) => void;
  readonly onRead: (scene: string, withKeys: boolean) => void;
  readonly onAdd: (() => void) | null;
}

function Group(props: GroupProps) {
  const { story, chapter, title, scenes, isFolded, read, onFold, onRead, onAdd } = props;
  const id = useId();
  const { move, place } = useSceneActions();
  const { className, ...drop } = useDropEnd(chapter);

  function onKeyDown(event: KeyboardEvent, scene: string) {
    const direction = { ArrowLeft: "earlier", ArrowRight: "later" }[event.key];
    if ((direction !== "earlier" && direction !== "later") || event.altKey || event.shiftKey)
      return;
    if (!event.metaKey && !event.ctrlKey) return;
    event.preventDefault();
    move([scene], (now) => ({ ok: true, story: stepScenes(now, [scene], direction), thing: null }));
  }

  return (
    <section {...drop} aria-labelledby={id} className={`${styles.group} ${className}`}>
      <div className={styles.heading}>
        <h3 id={id}>
          <button type="button" aria-expanded={!isFolded} onClick={() => onFold(!isFolded)}>
            <span aria-hidden="true">{isFolded ? "▸" : "▾"}</span> {title} ({scenes.length})
          </button>
        </h3>
        {chapter !== null && <IdeaBulb link={{ kind: "chapter", id: chapter }} name={title} />}
        {onAdd && (
          <button type="button" aria-label={`+ Add scene to ${title}`} onClick={onAdd}>
            + Add scene
          </button>
        )}
      </div>
      {!isFolded && scenes.length > 0 && (
        <ol>
          {scenes.map((scene) => (
            <Row key={scene.id} story={story} scene={scene} onMove={() => place([scene.id])}>
              <button
                type="button"
                data-scene={scene.id}
                aria-current={scene.id === read}
                aria-describedby={placeId(scene.id)}
                aria-keyshortcuts={chapter === null ? undefined : "Meta+ArrowLeft Meta+ArrowRight"}
                onClick={({ detail }) => onRead(scene.id, detail === 0)}
                onKeyDown={(event) => onKeyDown(event, scene.id)}
              >
                <span className={styles.title}>{sceneTitle(scene)}</span>{" "}
                <span className={styles.words}>{count(countWords(scene.text), "word")}</span>
              </button>
            </Row>
          ))}
        </ol>
      )}
    </section>
  );
}

interface RowProps {
  readonly story: Story;
  readonly scene: Scene;
  readonly onMove: () => void;
  readonly children: ReactNode;
}

function Row({ story, scene, onMove, children }: RowProps) {
  const { moveProps } = useMovableScene(scene.id);
  return (
    <li {...moveProps} className={`${styles.row} ${moveProps.className}`}>
      <MoveButton title={sceneTitle(scene)} onMove={onMove} />
      {children}
      <Stamps story={story} scene={scene} />
      <IdeaBulb link={{ kind: "scene", id: scene.id }} name={sceneTitle(scene)} />
    </li>
  );
}
