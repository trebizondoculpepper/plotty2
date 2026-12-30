import { tagColor } from "../../model/tags.ts";
import { TagName } from "../../ui/TagName.tsx";
import { useId, useMemo, useState } from "react";
import { chooseTags, inThreadOrder, isChosen } from "../../model/tagChoice.ts";
import { threads, type Thread, type ThreadScene } from "../../model/threads.ts";
import { sceneTitle } from "../../model/titles.ts";
import { textOn } from "../../theme/colors.ts";
import { scenePlaces } from "../../ui/sceneMoves.ts";
import { WholeStory } from "../../ui/WholeStory.tsx";
import type { ViewProps } from "../../view.ts";
import { TagChoiceList } from "../../ui/TagChoiceList.tsx";
import styles from "./Threads.module.css";
import { linkWords } from "./linkWords.ts";
import { Web } from "./Web.tsx";

/** Every tag over time: where it comes in, what becomes of it, and where it is last seen. */
export function Threads({
  story,
  change,
  chosenChapters,
  current,
  onOpen,
  tagChoice,
  onTagChoice,
  filter,
  pickedTags,
  onPickTags,
  onOpenTag,
}: ViewProps) {
  const [isWeb, setIsWeb] = useState(false);
  const { order } = tagChoice;
  const all = useMemo(() => inThreadOrder(threads(story), order), [story, order]);
  const rows = all.filter((thread) => isChosen(tagChoice, thread));
  const picked = rows.find(({ tag }) => pickedTags.includes(tag.id))?.tag.id ?? null;
  const places = scenePlaces(story);

  function pick(id: string) {
    onPickTags(id === picked ? [] : [id]);
    // A tag that doesn't show can't stand out.
    if (id !== picked) onTagChoice((choice) => chooseTags(choice, [id], true));
  }

  return (
    <>
      <h2>Threads</h2>
      <p className={styles.quiet}>Each tag through the whole story.</p>
      <WholeStory story={story} chosenChapters={chosenChapters} />
      <div className={styles.columns}>
        <TagChoiceList
          story={story}
          change={change}
          threads={all}
          tagChoice={tagChoice}
          onTagChoice={onTagChoice}
          picked={picked}
          onPick={pick}
          onOpenTag={onOpenTag}
          canAdd
        />
        <div className={styles.main}>
          <fieldset aria-label="Layout" className={styles.layout}>
            <button type="button" aria-pressed={!isWeb} onClick={() => setIsWeb(false)}>
              Swimlanes
            </button>
            <button type="button" aria-pressed={isWeb} onClick={() => setIsWeb(true)}>
              Encounters
            </button>
          </fieldset>
          {rows.length === 0 && (
            <p>
              {all.length === 0
                ? "No tags yet. Tag a scene to follow it here."
                : "Choose a tag to see its thread."}
            </p>
          )}
          {isWeb && rows.length > 0 && (
            <Web
              story={story}
              threads={rows}
              picked={picked}
              onPick={pick}
              faded={filter.faded}
              current={current}
              onOpen={onOpen}
              onOpenTag={onOpenTag}
            />
          )}
          {!isWeb &&
            rows.map((thread) => (
              <Lane
                key={thread.tag.id}
                thread={thread}
                isFaded={picked !== null && thread.tag.id !== picked}
                places={places}
                current={current}
                faded={filter.faded}
                onOpen={onOpen}
                onOpenTag={onOpenTag}
              />
            ))}
        </div>
      </div>
    </>
  );
}

interface LaneProps extends Pick<ViewProps, "current" | "onOpen" | "onOpenTag"> {
  readonly thread: Thread;
  /** Another tag is picked out. */
  readonly isFaded: boolean;
  /** Where each scene is, in words. */
  readonly places: ReadonlyMap<string, string>;
  /** The scenes that a filter leaves out. */
  readonly faded: ReadonlySet<string>;
}

function Lane({ thread, isFaded, places, faded, current, onOpen, onOpenTag }: LaneProps) {
  const { tag, scenes, goneFor } = thread;
  const id = useId();
  const box = ({ scene, link, name }: ThreadScene) => (
    <li key={scene.id}>
      <button
        type="button"
        aria-current={scene.id === current}
        data-unplaced={scene.chapter === null}
        data-dimmed={faded.has(scene.id)}
        title={linkWords(places.get(scene.id), link, faded.has(scene.id))}
        style={{ "--tag": tagColor(tag), "--tag-text": textOn(tagColor(tag)) }}
        onClick={() => onOpen(scene.id)}
      >
        <span>
          {name} — {sceneTitle(scene)}
        </span>
        {link.role !== "" && <strong>{link.role}</strong>}
      </button>
    </li>
  );
  const placed = scenes.filter(({ scene }) => scene.chapter !== null);
  return (
    <section aria-labelledby={id} data-part="panel" className={styles.lane} data-faded={isFaded}>
      <h3>
        <button type="button" id={id} title="Open this tag" onClick={() => onOpenTag(tag.id)}>
          <TagName tag={tag} />
        </button>
      </h3>
      {scenes.length === 0 && <p className={styles.quiet}>No scenes yet</p>}
      <ol>
        {placed.map(box)}
        {goneFor > 0 && (
          <li className={styles.quiet}>
            not seen in the last{" "}
            {goneFor === 1 ? "scene" : `${goneFor.toLocaleString("en")} scenes`}
          </li>
        )}
        {scenes.filter(({ scene }) => scene.chapter === null).map(box)}
      </ol>
    </section>
  );
}
