import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import { areToursOn, endMessages, messagesHad, onToursChange } from "../state/tours.ts";
import { canHaveFocus } from "../ui/canHaveFocus.ts";
import { keysAreTaken } from "../ui/keys.ts";
import { Said } from "../ui/Said.tsx";
import { useSizeOf } from "../ui/useSizeOf.ts";
import styles from "./GuidedTour.module.css";
import { tourNow } from "./tourNow.ts";
import { TOURS, type Tour } from "./tours.ts";
import { useBeside } from "./useBeside.ts";
import { targetOf, usePresent } from "./usePresent.ts";
import { useRoomBelow } from "./useRoomBelow.ts";

const NONE: readonly Tour[] = [];

interface GuidedTourProps {
  /** The open view, by its id. */
  readonly view: string | undefined;
  /** Whether the Inspectors have no room beside the page. */
  readonly isNarrow: boolean;
  /** Gives the focus a place, when what had it before the tour is gone. */
  readonly focusElsewhere: () => void;
}

/**
 * Explains the parts of the page one at a time, each beside what it is about. It floats, so nothing
 * moves and everything else can be used meanwhile.
 */
export function GuidedTour({ view, isNarrow, focusElsewhere }: GuidedTourProps) {
  const had = useSyncExternalStore(onToursChange, messagesHad);
  const tours = useSyncExternalStore(onToursChange, areToursOn) ? TOURS : NONE;
  const present = usePresent(tours);
  // "Previous" and "Next" count only for the view where they were pressed.
  const [wanted, setWanted] = useState<{ id: string | null; view: typeof view }>({
    id: null,
    view,
  });
  const now = tourNow(tours, {
    view,
    present,
    had,
    wanted: wanted.view === view ? wanted.id : null,
  });
  const wordsNow = now ? (isNarrow && now.message.narrowWords) || now.message.words : "";
  // A message is spoken once, in the words that it came with.
  const [spoken, setSpoken] = useState({ id: "", words: "" });
  const id = now?.message.id ?? "";
  if (spoken.id !== id) setSpoken({ id, words: wordsNow });
  const from = useRef<Element | null>(null);
  const region = useRef<HTMLElement>(null);
  const isOn = now !== null;

  function giveBack() {
    if (canHaveFocus(from.current)) from.current.focus({ preventScroll: true });
    else focusElsewhere();
  }

  /** The focus goes back before the buttons go, or else the browser forgets where it was. */
  function leave() {
    if (region.current?.contains(document.activeElement)) giveBack();
  }

  /** Whether a button of the tour has the focus, or had it when the tour went by itself. */
  const holds = useRef(false);
  const onGone = useEffectEvent(() => {
    if (holds.current && document.activeElement === document.body) giveBack();
    holds.current = false;
  });
  useLayoutEffect(() => {
    // What the last message is about can go, as with "Undo", and takes the tour along.
    if (!isOn) onGone();
  }, [isOn]);

  /** Ends messages, and shows the wanted one or else the first that is new. */
  function goOn(ended: readonly string[], id: string | null) {
    const after = tourNow(tours, { view, present, had: [...had, ...ended], wanted: id });
    if (!after || after.tour !== now?.tour) leave();
    setWanted({ id, view });
    if (ended.length > 0) endMessages(ended);
  }

  // Whether a button of the pointer is down, as while dragging, which Escape cancels.
  const isPressed = useRef(false);
  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Escape" || event.isComposing || !now) return;
    const { target } = event;
    if (!(target instanceof Element && region.current?.contains(target))) {
      // An open window closes first, wherever the focus is.
      const hasWindow = document.querySelector("[data-window]:not([hidden])") !== null;
      if (isPressed.current || hasWindow || keysAreTaken(target)) return;
    }
    // One press does one thing: what is selected stays selected.
    event.preventDefault();
    goOn([now.message.id], null);
  });
  useEffect(() => {
    if (!isOn) return undefined;
    const key = (event: KeyboardEvent) => onEscape(event);
    const press = () => {
      isPressed.current = true;
    };
    const release = () => {
      isPressed.current = false;
    };
    window.addEventListener("keydown", key, true);
    window.addEventListener("pointerdown", press, true);
    window.addEventListener("pointerup", release, true);
    window.addEventListener("pointercancel", release, true);
    return () => {
      window.removeEventListener("keydown", key, true);
      window.removeEventListener("pointerdown", press, true);
      window.removeEventListener("pointerup", release, true);
      window.removeEventListener("pointercancel", release, true);
      isPressed.current = false;
    };
  }, [isOn]);

  const [bar, setBar] = useState<HTMLElement | null>(null);
  const { height } = useSizeOf(bar);
  useRoomBelow(isOn ? height : 0, view);
  const message = useRef<HTMLDivElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  const place = `${now?.place} of ${now?.count}`;
  const said = now
    ? `Guided tour, ${now.tour.name}, ${place}. ${spoken.words}${now.tour.view === null ? "" : " Escape dismisses it."} The region “Guided tour” has more.`
    : "";
  return (
    <>
      <Said>{said}</Said>
      {now && (
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- only remembers where the focus came from
        <section
          ref={region}
          aria-label="Guided tour"
          data-part="tour"
          onBlur={() => {
            holds.current = false;
          }}
          onFocus={({ relatedTarget }) => {
            holds.current = true;
            if (relatedTarget && !region.current?.contains(relatedTarget)) {
              from.current = relatedTarget;
            }
          }}
        >
          <TourMessage
            ref={message}
            target={now.message.target}
            words={wordsNow}
            below={height}
            onDismiss={() => goOn([now.message.id], null)}
          />
          <div ref={setBar} className={styles.bar}>
            <p>
              Guided tour · {now.tour.name} · {place}
            </p>
            <button
              type="button"
              onClick={() => {
                const { target } = now.message;
                targetOf(target)?.scrollIntoView({ block: "center" });
                message.current?.focus({ preventScroll: true });
              }}
            >
              Show message
            </button>
            <button
              type="button"
              disabled={now.previous === null}
              onClick={() => {
                // On the first message this button is off, and would lose the focus.
                if (now.place === 2) next.current?.focus();
                goOn([], now.previous);
              }}
            >
              Previous
            </button>
            <button ref={next} type="button" onClick={() => goOn([now.message.id], now.next)}>
              {now.next === null ? "Finish" : "Next"}
            </button>
            <button
              type="button"
              onClick={() =>
                goOn(
                  now.tour.messages.map(({ id }) => id),
                  null,
                )
              }
            >
              Skip all for {now.tour.view === null ? now.tour.name : "this tab"}
            </button>
          </div>
        </section>
      )}
    </>
  );
}

interface TourMessageProps {
  readonly ref: RefObject<HTMLDivElement | null>;
  /** What it is about, as a selector. */
  readonly target: string;
  readonly words: string;
  /** How much of the window the bar takes at the bottom. */
  readonly below: number;
  readonly onDismiss: () => void;
}

function TourMessage({ ref, target, words, below, onDismiss }: TourMessageProps) {
  const arrow = useRef<HTMLSpanElement>(null);
  const own = useId();
  useBeside(target, ref, arrow, below);
  return (
    <div ref={ref} role="note" tabIndex={-1} aria-labelledby={own} className={styles.message}>
      <span ref={arrow} className={styles.arrow} />
      <p id={own}>{words}</p>
      <button type="button" aria-describedby={own} onClick={onDismiss}>
        Dismiss
      </button>
    </div>
  );
}
