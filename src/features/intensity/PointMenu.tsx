import { useSceneActions, type Later } from "../../ui/SceneActions.tsx";
import { SceneMenu } from "../../ui/SceneMenu.tsx";
import { count } from "../../ui/words.ts";
import { scenesOf } from "./pointKeys.ts";

interface PointMenuProps {
  readonly keys: readonly string[];
  readonly x: number;
  readonly y: number;
  readonly later: Later;
  readonly onUntag: () => void;
  readonly onClose: () => void;
  readonly focusAfter: () => HTMLElement | SVGElement | null;
}

/** What the menu of their scenes has, but with "Untag" for the points in place of "Delete". */
export function PointMenu(props: PointMenuProps) {
  const { keys, x, y, later, onUntag, onClose, focusAfter } = props;
  const { itemsFor } = useSceneActions();
  return (
    <SceneMenu
      of="Point"
      x={x}
      y={y}
      items={{
        actions: itemsFor(scenesOf(keys), later),
        remove: {
          label: keys.length === 1 ? "Untag" : `Untag ${count(scenesOf(keys).length, "scene")}`,
          run: onUntag,
        },
      }}
      onClose={onClose}
      focusAfter={focusAfter}
    />
  );
}
