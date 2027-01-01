import { GUIDES } from "../../guides.ts";
import { placedIn } from "../../model/placement.ts";
import { useContext, useRef, useState, useSyncExternalStore } from "react";
import { hasSizes, SCENE_SIZES, type SceneSize } from "../../model/sceneSizes.ts";
import { useChoice } from "../../state/useChoice.ts";
import { count } from "../../reports/reports.ts";
import { useSwitch } from "../../state/useSwitch.ts";
import { Switch } from "../../ui/Switch.tsx";
import { useSaid } from "../../ui/useSaid.ts";
import { ToolsContext } from "../../ui/barContext.ts";
import type { ViewProps } from "../../view.ts";
import { BookWheel } from "./BookWheel.tsx";
import { ChapterWheels } from "./ChapterWheels.tsx";
import { GuideChoice } from "./GuideChoice.tsx";
import { Turning } from "./Turning.tsx";
import { useReset } from "./useReset.ts";
import { turnBoth, turnPart } from "./turns.ts";
import { ViewOptions } from "../../ui/ViewOptions.tsx";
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
  target: "No placed scene has a target in words yet, so all are equally wide.",
  actual: "No placed scene has any text yet, so all are equally wide.",
};

/** The story as one circle, or each chapter as one. */
export function Wheel(props: ViewProps) {
  const { story, change, wheelTurns } = props;
  // Whether the settings are open, and which list has the focus first.
  const [settings, setSettings] = useState<"layout" | "guidance" | null>(null);
  const [isByChapter, setIsByChapter] = useState(false);
  const [isInLine, setIsInLine] = useState(false);
  const turns = useSyncExternalStore(wheelTurns.subscribe, wheelTurns.get);
  const reset = useReset(story);
  const display = reset.display ?? turns;
  function turn(to: typeof turns) {
    reset.cancel();
    wheelTurns.set(to);
  }
  const tools = useContext(ToolsContext);
  const [size, setSize] = useChoice("scene-size", SCENE_SIZES, "equal");
  const [hasTurning, switchTurning] = useSwitch("wheel-rotation", true);
  const [hasUnplaced, switchUnplaced] = useSwitch("wheel-unplaced", true);
  const [said, say] = useSaid();
  const turnControls = (words: string) => {
    switchTurning();
    count("wheel.controls");
    say(words);
  };
  const gear = useRef<HTMLButtonElement>(null);
  const byChapter = `By ${divisionOf(story).one}`;
  const layout = isByChapter
    ? `${byChapter}. Arrangement: ${isInLine ? "Continuum" : "Wrap"}`
    : "Book";
  const placed = story.scenes.filter(placedIn(story));
  const news = placed.length > 0 && !hasSizes(placed, size) ? NOTHING_YET[size] : undefined;
  return (
    <>
      <div className={styles.bar} data-over={!isByChapter}>
        <ViewOptions
          label="Wheel settings"
          now={`Layout: ${layout}. Scene size: ${SIZE_NAMES[size]}. Story structure guidance: ${story.guide ? GUIDES[story.guide].name : "Off"}${isByChapter || hasTurning ? "" : ". Rotation controls: Hidden"}${isByChapter || hasUnplaced ? "" : ". Unplaced ring: Hidden"}`}
          gear={gear}
          isOpen={settings !== null}
          onOpen={() => setSettings("layout")}
          onClose={() => setSettings(null)}
        >
          <div className={styles.options}>
            <label className={styles.choice}>
              Layout
              <select
                data-focus-first={settings === "layout" || undefined}
                value={isByChapter ? "chapters" : "book"}
                onChange={({ target }) => {
                  reset.cancel();
                  setIsByChapter(target.value === "chapters");
                }}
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
            {!isByChapter && (
              <Switch
                label="Show rotation controls"
                isOn={hasTurning}
                onTurn={() => turnControls("")}
              >
                The box at the bottom right that turns the wheel. Its rings can be dragged without
                it too.
              </Switch>
            )}
            {!isByChapter && (
              <Switch
                label="Show unplaced ring"
                isOn={hasUnplaced}
                onTurn={() => {
                  // A reset that is under way ends at once.
                  reset.cancel();
                  switchUnplaced();
                  count("wheel.unplaced");
                }}
              >
                The outer ring, with the scenes that have no place in the book yet. Without it the
                story is larger, and they are still in Scenes.
              </Switch>
            )}
            {/* The status below the bar is hidden from screen readers while the settings are open. */}
            <output className={styles.news}>{news}</output>
            <GuideChoice story={story} change={change} isFirst={settings === "guidance"} />
          </div>
        </ViewOptions>
      </div>
      {/* An edit can bring this too, such as when the last target is removed. */}
      <output className={isByChapter ? undefined : styles.beside}>
        {news !== undefined && <p>{news}</p>}
      </output>
      <output className={styles.said}>{said}</output>
      {isByChapter ? (
        <ChapterWheels {...props} size={size} isInLine={isInLine} />
      ) : (
        <BookWheel
          {...props}
          size={size}
          turns={display}
          hasUnplaced={hasUnplaced}
          onTurn={(by) => {
            const now = reset.display ?? wheelTurns.get();
            turn(hasUnplaced ? turnBoth(now, by) : turnPart(now, "story", by));
          }}
          onTurnTo={(change) => turn(change(reset.display ?? wheelTurns.get()))}
          onInterrupt={reset.display ? () => turn(display) : undefined}
          onGuidance={() => setSettings("guidance")}
        />
      )}
      <div data-beside={!isByChapter} className={styles.foot}>
        <fieldset data-corner aria-label="Scene tools" className={styles.tools}>
          {tools}
        </fieldset>
        {!isByChapter && (
          <Turning
            {...props}
            isHidden={!hasTurning}
            hasUnplaced={hasUnplaced}
            size={size}
            turns={turns}
            display={display}
            onTurn={turn}
            onReset={() => {
              reset.start(display, hasUnplaced);
              wheelTurns.set({ story: 0, unplaced: hasUnplaced ? 0 : display.unplaced });
            }}
            onHide={(withPointer) => {
              // The focus can't stay in what goes, and the gear is where it comes back.
              gear.current?.focus({ preventScroll: withPointer });
              turnControls("Rotation controls are hidden. Show them again in View options.");
            }}
          />
        )}
      </div>
    </>
  );
}
