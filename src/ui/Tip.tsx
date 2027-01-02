import {
  cloneElement,
  type ComponentProps,
  useEffect,
  useId,
  useState,
  type ReactElement,
} from "react";
import { flushSync } from "react-dom";
import { Focusable, Tooltip, TooltipTrigger } from "react-aria-components/Tooltip";
import type { Side } from "../state/inspectors.ts";
import { wentByKey, wentByPointer, wentTo } from "./lastKey.ts";
import styles from "./Tip.module.css";

/** How long the pointer rests on a button before its tip comes, in milliseconds. */
const DELAY = 500;

/** How long the page stands still after scrolling before the tip is there again. */
const STILL = 150;

/** What opens over the page and takes the focus, also with an arrow key. */
const OPENED = "[role=menu], [role=listbox], [role=dialog], dialog[open]";

type Sign = ComponentProps<"button">;

const isPlain = (button: ReactElement<Sign>): button is ReactElement<Sign, string> =>
  typeof button.type === "string";

/** The button with this tip. It can have a ref of its own already, and one of React Aria gives none. */
const buttonOf = (id: string) => document.querySelector<HTMLElement>(`[data-tip-of="${id}"]`);

interface TipProps {
  /** A part of the name of the button. Without it the tip is the whole name. */
  readonly words?: string | undefined;
  /** What the name doesn't say, such as what is chosen now. It is the description of the button too. */
  readonly more?: string | undefined;
  /** The side of the page with a strip in which the buttons stand one below the other, or null. */
  readonly strip?: Side | null;
  /** A button, or one of React Aria. It has a name. */
  readonly children: ReactElement<Sign>;
}

/**
 * Says what a button with only a sign does, for the pointer and for the focus that came by key. A
 * focus that a window gives, as it opens or closes, shows none: Escape is for the window then.
 */
export function Tip({ words, more, strip = null, children }: TipProps) {
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  /** How often what the button is in has slid somewhere else, such as a drawer. */
  const [moves, setMoves] = useState(0);
  /** The dialog that the button is in. Nothing outside an open one can be seen over it. */
  const [dialog, setDialog] = useState<HTMLElement | undefined>();
  // Without null a screen reader would get the words of the tip again as its description.
  const described: object = {
    "aria-describedby": more === undefined ? null : id,
    "data-tip-of": id,
  };
  const sign = cloneElement(children, described);
  const own = words ?? children.props["aria-label"];
  const inward = strip === "left" ? "right" : "left";

  useEffect(() => {
    if (!isOpen) return undefined;
    // A dialog closes with Escape unless this says that the key is used.
    const keep = (event: KeyboardEvent) => {
      if (event.key === "Escape") event.preventDefault();
    };
    // Before the document, where the tip closes and this would be gone already.
    window.addEventListener("keydown", keep, true);
    const follow = ({ target }: Event) => {
      const own = buttonOf(id);
      if (target instanceof Node && target !== own && target.contains(own)) setMoves((n) => n + 1);
    };
    // It stays a moment after the pointer has left, and would take the Escape for what opens now.
    const leave = ({ target }: Event) => {
      if (!(target instanceof Element) || target.closest("[data-tip]")) return;
      if (!buttonOf(id)?.contains(target)) setIsOpen(false);
    };
    document.addEventListener("pointerdown", leave, true);
    // The focus goes to what opens by key. Going on with `Tab` opens nothing, and the tip may stay.
    const before = new Set(document.querySelectorAll(OPENED));
    const opens = (event: FocusEvent) => {
      const opened = event.target instanceof Element ? event.target.closest(OPENED) : null;
      if ((opened && !before.has(opened)) || !wentByKey()) leave(event);
    };
    document.addEventListener("focusin", opens, true);
    const ends = ["transitionend", "animationend"];
    for (const end of ends) document.addEventListener(end, follow);
    return () => {
      window.removeEventListener("keydown", keep, true);
      document.removeEventListener("pointerdown", leave, true);
      document.removeEventListener("focusin", opens, true);
      for (const end of ends) document.removeEventListener(end, follow);
    };
  }, [isOpen, id]);

  return (
    <TooltipTrigger
      delay={DELAY}
      isOpen={isOpen}
      onOpenChange={(next) => {
        if (next && !wentTo(buttonOf(id))) {
          // The library asks once, and can do so before the move that brought the pointer here.
          if (!wentByPointer()) return;
          const over = new AbortController();
          const { signal } = over;
          const own = buttonOf(id);
          const show = () => {
            over.abort();
            setDialog(own?.closest("dialog") ?? undefined);
            setIsOpen(true);
          };
          own?.addEventListener("pointermove", show, { signal });
          for (const end of ["pointerleave", "pointerdown"])
            own?.addEventListener(end, () => over.abort(), { signal });
          return;
        }
        setDialog(buttonOf(id)?.closest("dialog") ?? undefined);
        setIsOpen(next);
        // Scrolling closes it, and the focus often scrolls its button into sight.
        const isReached = () => buttonOf(id)?.matches(":focus-visible") === true && wentByKey();
        // At once, or the focus could go before React has opened it, and then nothing would close it.
        const open = () => {
          if (isReached()) flushSync(() => setIsOpen(true));
        };
        if (!next && isReached()) setTimeout(open, STILL);
      }}
    >
      {isPlain(sign) ? <Focusable>{sign}</Focusable> : sign}
      {/* Else one that closes at once can stay on the page, where nobody sees it. */}
      {isOpen && (
        <Tooltip
          // A new one finds its place again.
          key={moves}
          placement={strip ? inward : "bottom end"}
          offset={4}
          containerPadding={4}
          className={styles.tip}
          data-tip
          UNSTABLE_portalContainer={dialog}
          // A screen reader has the name of the button, and would find the same words again at the end.
          render={(props) => <div {...props} aria-hidden="true" />}
        >
          {more === undefined ? own : `${own}. ${more}`}
        </Tooltip>
      )}
      {more !== undefined && (
        <span id={id} hidden>
          {more}
        </span>
      )}
    </TooltipTrigger>
  );
}
