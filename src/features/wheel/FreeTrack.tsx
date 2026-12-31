import { useState } from "react";
import { useSceneActions } from "../../ui/SceneActions.tsx";
import { SceneMenu, type Item } from "../../ui/SceneMenu.tsx";
import { useAfterClosing } from "../../ui/useAfterClosing.ts";
import { useMenuPress } from "../../ui/useMenuPress.ts";
import { ADD_HERE } from "./addPlaces.ts";
import { bandPath, TRACK } from "./geometry.ts";
import styles from "./Wheel.module.css";

interface FreeTrackProps {
  /** Which place of the story a point of the window is beside, in degrees. */
  readonly angleAt: (x: number, y: number) => number | null;
  /** What adds an unplaced chapter, such as "Add unplaced act". */
  readonly chapterItem: Item;
}

/**
 * The outer track behind the unplaced scenes. A double-click or its menu puts a scene there. The
 * keys choose a place in the menu of a scene, and with "+".
 */
export function FreeTrack({ angleAt, chapterItem }: FreeTrackProps) {
  const { create } = useSceneActions();
  const [menu, setMenu] = useState<{ x: number; y: number } | null>(null);
  const afterMenu = useAfterClosing(menu !== null);
  const pressing = useMenuPress(
    () => "track",
    (_, x, y) => setMenu({ x, y }),
  );
  function addAt(x: number, y: number) {
    const at = angleAt(x, y);
    if (at !== null) create({ at }, "unplaced");
  }
  return (
    <>
      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the keys have the menus of the scenes and "+" */}
      <path
        {...pressing}
        d={bandPath(TRACK)}
        fillRule="evenodd"
        data-part="track"
        className={styles.track}
        onDoubleClick={({ clientX, clientY }) => addAt(clientX, clientY)}
      />
      {menu && (
        <SceneMenu
          of="Outer ring"
          x={menu.x}
          y={menu.y}
          items={{
            actions: [
              { label: ADD_HERE, run: () => afterMenu(() => addAt(menu.x, menu.y)) },
              { label: chapterItem.label, run: () => afterMenu(chapterItem.run) },
            ],
          }}
          onClose={() => setMenu(null)}
          focusAfter={() => null}
        />
      )}
    </>
  );
}
