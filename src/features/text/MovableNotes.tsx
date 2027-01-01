import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

interface MovableNotesProps {
  /** The id of the scene. */
  readonly scene: string;
  /** Whether they stand in the list that floats, and not after the text of the scene. */
  readonly isFloating: boolean;
  readonly children: ReactNode;
}

/**
 * The notes of a scene, which go to the floating list and back as they are. So whoever writes in one
 * keeps the caret, and what Undo takes back in its field.
 */
export function MovableNotes({ scene, isFloating, children }: MovableNotesProps) {
  const [host] = useState(() => document.createElement("div"));
  const focused = useRef<EventTarget | null>(null);

  /** The list can be gone from the page by now, and the focus with it. */
  function onMoved() {
    const had = focused.current;
    if (had instanceof HTMLElement && had.isConnected && document.activeElement === document.body)
      had.focus({ preventScroll: true });
  }

  return (
    <>
      <Place host={host} scene={scene} isFloating={isFloating} onMoved={onMoved} />
      {createPortal(
        // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- it only notices the focus
        <div
          onFocus={({ target }) => {
            focused.current = target;
          }}
          onBlur={() => {
            focused.current = null;
          }}
        >
          {children}
        </div>,
        host,
      )}
    </>
  );
}

interface PlaceProps extends Omit<MovableNotesProps, "children"> {
  readonly host: HTMLElement;
  readonly onMoved: () => void;
}

/** Comes before the notes, so that they are on the page when they measure themselves. */
function Place({ host, scene, isFloating, onMoved }: PlaceProps) {
  const inText = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const place = isFloating
      ? document.querySelector(`[data-notes-of="${CSS.escape(scene)}"]`)
      : inText.current;
    if (!place || host.parentElement === place) return;
    place.append(host);
    onMoved();
  });
  return <div ref={inText} />;
}
