import { tagColor } from "../../model/tags.ts";
import { TagName } from "../../ui/TagName.tsx";
import { useState } from "react";
import { hasSizes, SCENE_SIZES, type SceneSize } from "../../model/sceneSizes.ts";
import { useChoice } from "../../state/useChoice.ts";
import type { ViewProps } from "../../view.ts";
import { BookWheel } from "./BookWheel.tsx";
import { ChapterWheels } from "./ChapterWheels.tsx";
import { EditHub } from "./EditHub.tsx";
import { onCircle } from "./geometry.ts";
import { Turning } from "./Turning.tsx";
import { useFollowedTags } from "./useFollowedTags.ts";
import styles from "./Wheel.module.css";
import { divisionOf } from "../../model/storyKind.ts";

const SIZE_NAMES: Readonly<Record<SceneSize, string>> = {
  equal: "Equal",
  importance: "Importance",
  target: "Target words",
  actual: "Actual words",
};

/** Said when there is nothing yet that a size could show. */
const NOTHING_YET: Partial<Record<SceneSize, string>> = {
  target: "No placed scene has a target yet, so all are equally wide.",
  actual: "No placed scene has any text yet, so all are equally wide.",
};

/** The story as one circle, or each chapter as one. */
export function Wheel(props: ViewProps) {
  const { story, change, onPickTags, onOpenTag } = props;
  const [isByChapter, setIsByChapter] = useState(false);
  const [isInLine, setIsInLine] = useState(false);
  const [hasThreads, setHasThreads] = useState(false);
  const [turn, setTurn] = useState(0);
  const [size, setSize] = useChoice("scene-size", SCENE_SIZES, "equal");
  const division = divisionOf(story);
  const placed = story.scenes.filter(({ chapter }) => chapter !== null);
  const news = placed.length > 0 && !hasSizes(placed, size) ? NOTHING_YET[size] : undefined;
  const following = useFollowedTags(props, hasThreads);
  const { followed, picked, toggle } = following;
  return (
    <>
      <div className={styles.bar}>
        <label className={styles.choice}>
          Layout
          <select
            value={isByChapter ? "chapters" : "book"}
            onChange={({ target }) => setIsByChapter(target.value === "chapters")}
          >
            <option value="book">Book</option>
            <option value="chapters">By {division.one}</option>
          </select>
        </label>
        {!isByChapter && (
          <label className={styles.choice}>
            Show
            <select
              value={hasThreads ? "threads" : "story"}
              onChange={({ target }) => setHasThreads(target.value === "threads")}
            >
              <option value="story">Story</option>
              <option value="threads">Threads</option>
            </select>
          </label>
        )}
        <label className={styles.choice}>
          Scene size
          <select
            value={size}
            onChange={({ target }) =>
              setSize(SCENE_SIZES.find((each) => each === target.value) ?? "equal")
            }
          >
            {SCENE_SIZES.map((each) => (
              <option key={each} value={each}>
                {SIZE_NAMES[each]}
              </option>
            ))}
          </select>
        </label>
        {isByChapter ? (
          <fieldset aria-label="Arrangement">
            <button type="button" aria-pressed={!isInLine} onClick={() => setIsInLine(false)}>
              Wrap
            </button>
            <button type="button" aria-pressed={isInLine} onClick={() => setIsInLine(true)}>
              Continuum
            </button>
          </fieldset>
        ) : (
          <>
            {hasThreads && (
              <fieldset aria-label="Tags to follow">
                {followed.length > 0 && (
                  <button
                    type="button"
                    aria-pressed={picked.length === 0}
                    onClick={() => onPickTags([])}
                  >
                    All tags
                  </button>
                )}
                {followed.map(({ tag }) => (
                  <button
                    key={tag.id}
                    type="button"
                    aria-pressed={picked.includes(tag.id)}
                    onClick={() => {
                      if (!picked.includes(tag.id)) toggle([tag.id]);
                      onOpenTag(tag.id);
                    }}
                  >
                    <span className={styles.swatch} style={{ background: tagColor(tag) }} />
                    <TagName tag={tag} />
                  </button>
                ))}
              </fieldset>
            )}
            <Turning {...props} size={size} turn={turn} onTurn={setTurn} />
            <EditHub story={story} change={change} />
          </>
        )}
      </div>
      <output>{news !== undefined && <p>{news}</p>}</output>
      {isByChapter ? (
        <ChapterWheels {...props} size={size} isInLine={isInLine} />
      ) : (
        <BookWheel
          {...props}
          size={size}
          turn={turn}
          onTurn={(by) => setTurn((now) => onCircle(now + by))}
          onTurnTo={setTurn}
          hasThreads={hasThreads}
          following={following}
        />
      )}
    </>
  );
}
