import { useState } from "react";
import { hasSizes, SCENE_SIZES, type SceneSize } from "../../model/sceneSizes.ts";
import { useChoice } from "../../state/useChoice.ts";
import type { ViewProps } from "../../view.ts";
import { BookWheel } from "./BookWheel.tsx";
import { ChapterWheels } from "./ChapterWheels.tsx";
import { EditHub } from "./EditHub.tsx";
import { onCircle } from "./geometry.ts";
import { Turning } from "./Turning.tsx";
import { ViewOptions } from "./ViewOptions.tsx";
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
  const { story, change } = props;
  const [isByChapter, setIsByChapter] = useState(false);
  const [isInLine, setIsInLine] = useState(false);
  const [turn, setTurn] = useState(0);
  const [size, setSize] = useChoice("scene-size", SCENE_SIZES, "equal");
  const byChapter = `By ${divisionOf(story).one}`;
  const layout = isByChapter
    ? `${byChapter}. Arrangement: ${isInLine ? "Continuum" : "Wrap"}`
    : "Book";
  const placed = story.scenes.filter(({ chapter }) => chapter !== null);
  const news = placed.length > 0 && !hasSizes(placed, size) ? NOTHING_YET[size] : undefined;
  return (
    <>
      <div className={styles.bar} data-alone={isByChapter}>
        <ViewOptions now={`Layout: ${layout}. Scene size: ${SIZE_NAMES[size]}`}>
          <label className={styles.choice}>
            Layout
            <select
              value={isByChapter ? "chapters" : "book"}
              onChange={({ target }) => setIsByChapter(target.value === "chapters")}
            >
              <option value="book">Book</option>
              <option value="chapters">{byChapter}</option>
            </select>
          </label>
          {isByChapter && (
            <label className={styles.choice}>
              Arrangement
              <select
                value={isInLine ? "line" : "rows"}
                onChange={({ target }) => setIsInLine(target.value === "line")}
              >
                <option value="rows">Wrap</option>
                <option value="line">Continuum</option>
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
          {/* The status below the bar is hidden from screen readers while the options are open. */}
          <output className={styles.news}>{news}</output>
        </ViewOptions>
        {!isByChapter && <EditHub story={story} change={change} />}
      </div>
      {/* An edit can bring this too, such as when the last target is removed. */}
      <output>{news !== undefined && <p>{news}</p>}</output>
      {isByChapter ? (
        <ChapterWheels {...props} size={size} isInLine={isInLine} />
      ) : (
        <>
          <BookWheel
            {...props}
            size={size}
            turn={turn}
            onTurn={(by) => setTurn((now) => onCircle(now + by))}
            onTurnTo={setTurn}
          />
          <div data-corner className={styles.corner}>
            <Turning {...props} size={size} turn={turn} onTurn={setTurn} />
          </div>
        </>
      )}
    </>
  );
}
