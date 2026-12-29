import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from "react";
import { isChapterShown } from "../../model/chapters.ts";
import { addSceneAt, stepScenes, storyOrder } from "../../model/sceneOrder.ts";
import { countWords } from "../../model/richText.ts";
import type { Scene, Story } from "../../model/story.ts";
import { chapterTitle, sceneTitle } from "../../model/titles.ts";
import { attempt } from "../../state/attempt.ts";
import { useFolded } from "../../state/useFolded.ts";
import { SceneActions, useSceneActions } from "../../ui/SceneActions.tsx";
import { SceneGrip } from "../../ui/SceneGrip.tsx";
import { SceneMoves } from "../../ui/SceneMoves.tsx";
import { Stamps } from "../../ui/Stamps.tsx";
import { useDropEnd, useMovableScene } from "../../ui/useMovableScene.ts";
import { count } from "../../ui/words.ts";
import type { ViewProps } from "../../view.ts";
import styles from "./Contents.module.css";

interface ContentsProps extends Pick<
  ViewProps,
  "story" | "change" | "undo" | "chosenChapters" | "onOpen"
> {
  readonly id: string;
  /** The scene that is being read. */
  readonly read: string | null;
  readonly onRead: (scene: string) => void;
  readonly onClose: () => void;
}

/** The chapters and scenes beside the text, to find the way and to change the order. */
export function Contents(props: ContentsProps) {
  const { story, change, undo, chosenChapters, onOpen, id, read, onRead, onClose } = props;
  const [folded, fold] = useFolded("folded-contents");
  const chapters = story.chapters.filter((chapter) => isChapterShown(chosenChapters, chapter.id));
  const scenes = storyOrder(story);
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
      scenes={scenes.filter((scene) => scene.chapter === chapter)}
      isFolded={folded.includes(chapter ?? "")}
      read={read}
      onFold={(isFolded) => fold([chapter ?? ""], isFolded)}
      onRead={onRead}
      onAdd={() => add(chapter)}
    />
  );
  return (
    <nav id={id} aria-label="Contents" className={styles.contents}>
      <header>
        <h2>Contents</h2>
        <button
          type="button"
          onClick={() =>
            fold(
              chapters.map((chapter) => chapter.id),
              true,
            )
          }
        >
          Fold all
        </button>
        <button type="button" onClick={() => fold(folded, false)}>
          Unfold all
        </button>
        <button type="button" aria-label="Close the contents" onClick={onClose}>
          ×
        </button>
      </header>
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
            {chapters.map((chapter) => group(chapter.id, chapterTitle(chapter)))}
            {group(null, "Unplaced")}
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
  readonly onRead: (scene: string) => void;
  readonly onAdd: () => void;
}

function Group(props: GroupProps) {
  const { chapter, title, scenes, isFolded, read, onFold, onRead, onAdd } = props;
  const id = useId();
  const { move } = useSceneActions();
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
        <button type="button" aria-label={`+ Add scene to ${title}`} onClick={onAdd}>
          + Add scene
        </button>
      </div>
      {!isFolded && scenes.length > 0 && (
        <ol>
          {scenes.map((scene) => (
            <Row key={scene.id} scene={scene}>
              <button
                type="button"
                data-scene={scene.id}
                aria-current={scene.id === read}
                aria-keyshortcuts={chapter === null ? undefined : "Meta+ArrowLeft Meta+ArrowRight"}
                onClick={() => onRead(scene.id)}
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

function Row({ scene, children }: { readonly scene: Scene; readonly children: ReactNode }) {
  const { moveProps } = useMovableScene(scene.id);
  return (
    <li {...moveProps} className={`${styles.row} ${moveProps.className}`}>
      <SceneGrip />
      {children}
      <Stamps scene={scene} />
    </li>
  );
}
