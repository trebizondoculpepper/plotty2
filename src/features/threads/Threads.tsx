import { tagColor } from "../../model/tags.ts";
import { TagName } from "../../ui/TagName.tsx";
import { useId, useMemo, useState } from "react";
import { chooseTags, inThreadOrder, isChosen } from "../../model/tagChoice.ts";
import { storyOrder } from "../../model/sceneOrder.ts";
import { isOfStory, type TagTypeId } from "../../model/tagTypes.ts";
import { threads, type Thread, type ThreadScene } from "../../model/threads.ts";
import { sceneTitle } from "../../model/titles.ts";
import { textOn } from "../../theme/colors.ts";
import { scenePlaces } from "../../ui/sceneMoves.ts";
import { WholeStory } from "../../ui/WholeStory.tsx";
import type { ViewProps } from "../../view.ts";
import { BarContext } from "../../ui/barContext.ts";
import { SceneActions } from "../../ui/SceneActions.tsx";
import { useSelection, type Selecting } from "../../ui/useSelection.ts";
import { TagChoiceList } from "../../ui/TagChoiceList.tsx";
import styles from "./Threads.module.css";
import { linkWords } from "./linkWords.ts";
import { showsKind } from "./showsKind.ts";
import { Selection } from "./Selection.tsx";
import { TagKinds } from "./TagKinds.tsx";
import { Web } from "./Web.tsx";

/**
 * Every tag over time: where it comes in, what becomes of it, and where it is last seen. It is two
 * views, Threads with a lane for each tag and Encounters with a line for each, which share the rest.
 */
export function Threads({
  view,
  story,
  change,
  undo,
  chosenChapters,
  current,
  onCurrent,
  onOpen,
  onSelected,
  onSceneJotter,
  tagChoice,
  onTagChoice,
  filter,
  pickedTags,
  onPickTags,
  onOpenTag,
}: ViewProps) {
  const isWeb = view === "encounters";
  const { order: tagOrder } = tagChoice;
  const all = useMemo(() => inThreadOrder(threads(story), tagOrder), [story, tagOrder]);
  const [kinds, setKinds] = useState<readonly TagTypeId[]>([]);
  const listed = all.filter(({ tag }) => showsKind(kinds, tag.type));
  // A new story has Utility tags that no scene has yet.
  const hasNone =
    all.length === 0 ||
    (kinds.length === 0 &&
      all.every(({ tag, scenes }) => !isOfStory(tag.type) && scenes.length === 0));
  const rows = listed.filter((thread) => isChosen(tagChoice, thread));
  const picked = rows.find(({ tag }) => pickedTags.includes(tag.id))?.tag.id ?? null;
  const places = scenePlaces(story);
  const shown = new Set(rows.flatMap(({ scenes }) => scenes.map(({ scene }) => scene.id)));
  const order = storyOrder(story).flatMap(({ id }) => (shown.has(id) ? [id] : []));
  const selecting = useSelection({ order, current, onCurrent, onOpen, onSelected });
  /** The tag of the lane that was last used, since a scene can be in several. */
  const [used, setUsed] = useState<string | null>(null);
  /** Where "Scene actions" stands. */
  const [bar, setBar] = useState<HTMLElement | null>(null);

  function pick(id: string) {
    onPickTags(id === picked ? [] : [id]);
    // A tag that doesn't show can't stand out.
    if (id !== picked) onTagChoice((choice) => chooseTags(choice, [id], true));
  }

  return (
    <>
      <h2 className={styles.unseen}>{isWeb ? "Encounters" : "Threads"}</h2>
      <WholeStory story={story} chosenChapters={chosenChapters} />
      <div className={styles.columns}>
        <TagChoiceList
          story={story}
          change={change}
          threads={listed}
          tagChoice={tagChoice}
          onTagChoice={onTagChoice}
          picked={picked}
          onPick={pick}
          onOpenTag={onOpenTag}
          onAdded={() => setKinds([])}
          filter={<TagKinds tags={story.tags} chosen={kinds} onChoose={setKinds} />}
        />
        <BarContext value={bar}>
          <SceneActions
            story={story}
            change={change}
            undo={undo}
            selecting={selecting}
            onJotter={onSceneJotter}
            className={styles.main}
          >
            {rows.length === 0 && (
              <p>
                {hasNone && "No tags yet. Tag a scene to follow it here."}
                {!hasNone &&
                  listed.length === 0 &&
                  (kinds.length === 0
                    ? "All tags are of the kind Utility. Choose it in “Tag kind” to see them."
                    : "No tag is of this kind.")}
                {listed.length > 0 && "Choose a tag to see its thread."}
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
                selecting={selecting}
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
                  selecting={selecting}
                  isUsed={thread.tag.id === used}
                  onUse={() => setUsed(thread.tag.id)}
                  onOpenTag={onOpenTag}
                />
              ))}
          </SceneActions>
        </BarContext>
      </div>
      <Selection
        story={story}
        scenes={selecting.selected}
        tags={rows.flatMap(({ tag }) => (tag.id === picked ? [tag] : []))}
        onDeselect={selecting.deselect}
        onUnpick={() => onPickTags([])}
        onClear={() => {
          selecting.clear();
          onPickTags([]);
        }}
        onBar={setBar}
      />
    </>
  );
}

interface LaneProps extends Pick<ViewProps, "current" | "onOpenTag"> {
  readonly thread: Thread;
  /** Another tag is picked out. */
  readonly isFaded: boolean;
  /** Where each scene is, in words. */
  readonly places: ReadonlyMap<string, string>;
  /** The scenes that a filter leaves out. */
  readonly faded: ReadonlySet<string>;
  readonly selecting: Selecting;
  /** Whether it is the lane that was last used. */
  readonly isUsed: boolean;
  readonly onUse: () => void;
}

function Lane(props: LaneProps) {
  const { thread, isFaded, places, faded, current, selecting, isUsed, onUse, onOpenTag } = props;
  const { tag, scenes, goneFor } = thread;
  const { selected, sceneProps } = selecting;
  // The one that Tab reaches. The arrow keys go on from there.
  const entry = (scenes.find(({ scene }) => scene.id === current) ?? scenes.at(0))?.scene.id;
  const id = useId();
  const box = ({ scene, link, name }: ThreadScene) => (
    <li key={scene.id}>
      <button
        type="button"
        {...sceneProps(scene.id)}
        tabIndex={scene.id === entry ? 0 : -1}
        aria-pressed={selected.includes(scene.id)}
        onFocus={onUse}
        onPointerDown={onUse}
        aria-current={scene.id === current}
        data-unplaced={name === "Unplaced"}
        data-dimmed={faded.has(scene.id)}
        title={linkWords(places.get(scene.id), link, faded.has(scene.id))}
        style={{ "--tag": tagColor(tag), "--tag-text": textOn(tagColor(tag)) }}
      >
        <span>
          {name} — {sceneTitle(scene)}
        </span>
        {link.role !== "" && <strong>{link.role}</strong>}
      </button>
    </li>
  );
  const placed = scenes.filter(({ name }) => name !== "Unplaced");
  return (
    <section aria-labelledby={id} data-part="panel" className={styles.lane} data-faded={isFaded}>
      <h3>
        <button
          type="button"
          id={id}
          title="Open this tag"
          data-tag-menu={tag.id}
          onClick={() => onOpenTag(tag.id)}
        >
          <TagName tag={tag} />
        </button>
      </h3>
      {scenes.length === 0 && <p className={styles.quiet}>No scenes yet</p>}
      <ol data-scene-row data-row-used={isUsed}>
        {placed.map(box)}
        {goneFor > 0 && (
          <li className={styles.quiet}>
            not seen in the last{" "}
            {goneFor === 1 ? "scene" : `${goneFor.toLocaleString("en")} scenes`}
          </li>
        )}
        {scenes.filter(({ name }) => name === "Unplaced").map(box)}
      </ol>
    </section>
  );
}
