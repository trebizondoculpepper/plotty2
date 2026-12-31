import { useLayoutEffect, useRef } from "react";
import { canHaveFocus } from "../ui/canHaveFocus.ts";
import { SceneMenu } from "../ui/SceneMenu.tsx";
import { tagAt } from "../ui/tagAt.ts";
import { useAfterClosing } from "../ui/useAfterClosing.ts";

/** The menu of a tag at a point of the window. */
export interface TagTask {
  readonly id: string;
  readonly x: number;
  readonly y: number;
}

interface TagMenuProps {
  readonly task: TagTask | null;
  readonly onClose: () => void;
  readonly onInspect: (id: string) => void;
}

/** The menu of a tag, which any list of tags opens. */
export function TagMenu({ task, onClose, onInspect }: TagMenuProps) {
  const isOpen = task !== null;
  const afterMenu = useAfterClosing(isOpen);
  const from = useRef<Element | null>(null);
  useLayoutEffect(() => {
    if (isOpen) from.current = document.activeElement;
  }, [isOpen]);
  if (!task) return null;
  const { id, x, y } = task;

  /** What the menu was opened from. A finger that holds a name doesn't give it the focus. */
  function opener() {
    if (canHaveFocus(from.current) && tagAt(from.current) === id) return from.current;
    return document.querySelector<HTMLElement>(`[data-tag-menu="${CSS.escape(id)}"]`);
  }

  return (
    <SceneMenu
      of="Tag"
      x={x}
      y={y}
      items={{
        actions: [
          {
            label: "Tag Inspector",
            run: () =>
              afterMenu(() => {
                opener()?.focus();
                onInspect(id);
              }),
          },
        ],
      }}
      onClose={onClose}
      focusAfter={opener}
    />
  );
}
