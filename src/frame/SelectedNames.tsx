import { useRef, useState, type ReactNode } from "react";
import { Popover } from "react-aria-components/Popover";
import type { Story } from "../model/story.ts";
import { ideaWords, sceneTitle } from "../model/titles.ts";
import { quarters } from "../model/quarters.ts";
import { ideaPaint, scenePaint, type Paint } from "../ui/paint.ts";
import { PartColor } from "../ui/PartColor.tsx";
import { sceneOnPage } from "../ui/sceneOnPage.ts";
import menu from "../ui/SceneMenu.module.css";
import { SelectedScenes } from "../ui/SelectedScenes.tsx";
import { useSizeOf } from "../ui/useSizeOf.ts";
import { count } from "../ui/words.ts";
import type { ViewProps } from "../view.ts";
import styles from "./SelectedNames.module.css";

interface SelectedNamesProps extends Pick<ViewProps, "story" | "change"> {
  /** The ids of the scenes or ideas that are selected. */
  readonly ids: readonly string[];
  readonly hasIdeas: boolean;
  /**
   * Takes a scene out of the selection. With it, names that don't fit are in a list that opens, and
   * without it they scroll.
   */
  readonly onDeselect?: (id: string) => void;
  /** What stands there while no more than one thing is selected. */
  readonly children: ReactNode;
}

/** Says what a command would change while more than one thing is selected. */
export function SelectedNames(props: SelectedNamesProps) {
  const { story, change, ids, hasIdeas, onDeselect, children } = props;
  const [isOpen, setIsOpen] = useState(false);
  if (isOpen && (!onDeselect || ids.length === 0)) setIsOpen(false);
  // The open list stays with a single scene, so that this one can be taken out too.
  if (ids.length < 2 && !isOpen) return children;
  const things = count(ids.length, hasIdeas ? "idea" : "scene");
  const names = namesOf(story, ids, hasIdeas).map(({ id, name, paint }) => (
    <li key={id}>
      <span {...paint} data-square={hasIdeas} className={styles.dot} />
      {name}
    </li>
  ));
  return (
    <>
      <PartColor {...{ story, change, ids }} part={hasIdeas ? "ideas" : "scenes"}>
        Colour {things}
      </PartColor>
      {onDeselect ? (
        <NamesOrList
          {...{ story, ids, onDeselect, isOpen }}
          onOpen={setIsOpen}
          label={`${things} selected`}
        >
          {names}
        </NamesOrList>
      ) : (
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- so that the arrow keys can scroll it
        <section aria-label={`${things} selected`} tabIndex={0} className={styles.names}>
          <ul>{names}</ul>
        </section>
      )}
    </>
  );
}

interface NamesOrListProps extends Pick<SelectedNamesProps, "story" | "ids" | "children"> {
  readonly onDeselect: (id: string) => void;
  readonly label: string;
  readonly isOpen: boolean;
  readonly onOpen: (isOpen: boolean) => void;
}

/** The names in one line while all of them fit in it, and else a button that opens them as a list. */
function NamesOrList(props: NamesOrListProps) {
  const { story, ids, onDeselect, label, isOpen, onOpen, children } = props;
  const [room, setRoom] = useState<HTMLElement | null>(null);
  const [line, setLine] = useState<HTMLElement | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  /** What was selected last, for when nothing is any more. */
  const lastOut = useRef<string | null>(null);
  const { width } = useSizeOf(room);
  const needed = useSizeOf(line).width;
  const isButton = isOpen || needed > width;

  /** The button goes when the names fit again, or when nothing is selected. */
  function focusAfter(): HTMLElement | null {
    // Measured now, since the size can be known a moment later than the scene is gone.
    const fits = !line || !room || line.clientWidth <= room.clientWidth;
    if (!fits && button.current?.isConnected) return button.current;
    return sceneOnPage(ids.at(-1) ?? lastOut.current);
  }

  return (
    <section ref={setRoom} aria-label={label} className={styles.room}>
      {/* It is measured also while it can't be seen. */}
      <ul ref={setLine} data-hidden={isButton}>
        {children}
      </ul>
      {isButton && (
        <button
          ref={button}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          onClick={() => onOpen(true)}
        >
          {label} <span aria-hidden="true">▾</span>
        </button>
      )}
      <Popover
        isOpen={isOpen}
        onOpenChange={onOpen}
        triggerRef={button}
        placement="bottom start"
        restoreFocus={focusAfter}
        aria-label="Selected scenes"
        className={menu.popover}
      >
        <SelectedScenes
          {...{ story, ids }}
          onDeselect={(id) => {
            lastOut.current = id;
            onDeselect(id);
          }}
        />
      </Popover>
    </section>
  );
}

interface Named {
  readonly id: string;
  readonly name: string;
  readonly paint: Paint;
}

function namesOf(story: Story, ids: readonly string[], hasIdeas: boolean): readonly Named[] {
  if (hasIdeas) {
    // In the order in which they were made, since a board has no first and last.
    return story.ideas
      .filter(({ id }) => ids.includes(id))
      .map((idea) => ({ id: idea.id, name: ideaWords(idea), paint: ideaPaint(idea) }));
  }
  const places = quarters(story);
  const scenes = new Map(story.scenes.map((scene) => [scene.id, scene]));
  // In the order of the view.
  return ids.flatMap((id) => {
    const scene = scenes.get(id);
    if (!scene) return [];
    return { id, name: sceneTitle(scene), paint: scenePaint(scene.color, places.get(id)) };
  });
}
