import { useEffect, useEffectEvent, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { shown, type Notice, type Notices } from "../state/notices.ts";
import { canHaveFocus } from "../ui/canHaveFocus.ts";
import { useTopDialog } from "../ui/openDialog.ts";
import styles from "./Messages.module.css";
import { Mistakes } from "./Mistakes.tsx";
import { TechnicalDetails } from "./TechnicalDetails.tsx";
import { Tip } from "../ui/Tip.tsx";

/** How long a notice stays, in milliseconds. */
const STAY = 8000;
/** How far they are from the bottom of the window, as in the style sheet. */
const BELOW = 24;

type Ways = Readonly<Record<string, Readonly<Record<string, () => void>>>>;

interface MessagesProps {
  readonly all: Notices;
  /** Takes that a screen reader was told it. */
  readonly onHeard: (key: number) => void;
  readonly onClose: (key: number) => void;
  /** What can be done about an error or a reminder, by what it is about. */
  readonly ways: Ways;
  /** For when nothing is left that could have the focus. */
  readonly focusElsewhere: () => void;
}

/** What came of something, near the bottom of the page, without taking the focus. */
export function Messages(props: MessagesProps) {
  const { all } = props;
  const dialog = useTopDialog();
  const inDialog = dialog
    ? all.filter((each) => each.dialog === dialog && each.kind === "error")
    : [];
  const onPage = all.filter((each) => !inDialog.includes(each));
  return (
    <>
      {/* Time stands still for what lies behind a dialog. */}
      <List {...props} all={shown(onPage)} isBehind={dialog !== null} />
      {dialog &&
        createPortal(<List {...props} all={shown(inDialog)} isBehind={false} isInDialog />, dialog)}
    </>
  );
}

interface ListProps extends MessagesProps {
  readonly isBehind: boolean;
  readonly isInDialog?: boolean;
}

function List(props: ListProps) {
  const { all, isBehind, isInDialog = false, onHeard, onClose, ways, focusElsewhere } = props;
  const region = useRef<HTMLElement>(null);
  const cameFrom = useRef<Element | null>(null);
  /** Nothing is told when what has the focus is taken off the page, so this stays true then. */
  const holdsFocus = useRef(false);
  const [isPointedAt, setIsPointedAt] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const words = all.map(({ key, times }) => `${key} ${times}`).join();
  useEffect(() => {
    // Below what the dialog has, it could be out of sight.
    if (isInDialog) region.current?.scrollIntoView({ block: "nearest" });
  }, [isInDialog, words]);
  const keepFocus = useEffectEvent(() => {
    // Whatever took the message away, also Undo.
    if (!holdsFocus.current || document.activeElement !== document.body) return;
    holdsFocus.current = false;
    const next = region.current?.querySelector("button");
    const from = cameFrom.current;
    if (next) next.focus();
    else if (canHaveFocus(from)) from.focus();
    else focusElsewhere();
  });
  useLayoutEffect(() => keepFocus(), [words]);
  const isShown = all.length > 0;
  useLayoutEffect(() => {
    const element = region.current;
    if (!element || isInDialog) return undefined;
    // The page leaves room for them at its end, whatever they need. Only this list stands on the page,
    // so nothing else sets it.
    const { style } = document.documentElement;
    const observer = new ResizeObserver(() => {
      style.setProperty("--messages", `${element.offsetHeight + BELOW}px`);
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      style.removeProperty("--messages");
    };
  }, [isShown, isInDialog]);
  if (!isShown) {
    // It isn't told when what is under the pointer goes.
    if (isPointedAt) setIsPointedAt(false);
    if (hasFocus) setHasFocus(false);
    return null;
  }

  return (
    // They only stop the time.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <section
      ref={region}
      aria-label="Messages"
      data-messages
      className={styles.messages}
      onPointerEnter={() => setIsPointedAt(true)}
      onPointerLeave={() => setIsPointedAt(false)}
      onFocus={({ relatedTarget, currentTarget }) => {
        setHasFocus(true);
        holdsFocus.current = true;
        if (relatedTarget && !currentTarget.contains(relatedTarget)) {
          cameFrom.current = relatedTarget;
        }
      }}
      onBlur={({ relatedTarget, currentTarget }) => {
        if (currentTarget.contains(relatedTarget)) return;
        setHasFocus(false);
        holdsFocus.current = false;
      }}
    >
      {all.map((notice) => (
        <Message
          key={notice.key}
          notice={notice}
          isAlone={all.length === 1}
          isWaiting={isBehind || isPointedAt || hasFocus}
          onHeard={() => onHeard(notice.key)}
          onEnd={() => onClose(notice.key)}
          onClose={() => onClose(notice.key)}
          ways={ways}
        />
      ))}
    </section>
  );
}

/** Calls something after a time, which begins again whenever it stood still or something changes. */
function useTimer(time: number | null, change: number, run: () => void) {
  const end = useEffectEvent(run);
  useEffect(() => {
    if (time === null) return undefined;
    const timer = setTimeout(() => end(), time);
    return () => clearTimeout(timer);
  }, [time, change]);
}

interface MessageProps {
  readonly notice: Notice;
  readonly isAlone: boolean;
  /** Its time stands still. */
  readonly isWaiting: boolean;
  readonly onHeard: () => void;
  /** Its time is over. */
  readonly onEnd: () => void;
  readonly onClose: () => void;
  readonly ways: Ways;
}

function Message(props: MessageProps) {
  const { notice, isAlone, isWaiting, onHeard, onEnd, onClose, ways } = props;
  const { kind, about, title, more = [], mistakes = [], details: technical, times } = notice;
  const isError = kind === "error";
  const stays = kind !== "notice";
  const [isOpen, setIsOpen] = useState(false);
  const details = useId();
  // It can come here from a dialog that has closed.
  const [first] = useState(notice);
  const isNew = !first.isHeard || times !== first.times;
  const hear = useEffectEvent(onHeard);
  useEffect(() => hear(), [times]);
  useTimer(stays || isWaiting ? null : STAY, times, onEnd);
  // With several, each button says which one it belongs to.
  const which = isAlone ? "" : `: ${title}`;
  return (
    <div data-kind={kind} className={styles.message}>
      <div className={styles.words}>
        {/* The page says a notice where a screen reader waits for a pause. */}
        <div role={isError && isNew ? "alert" : undefined}>
          {/* Told again, it is read again. */}
          <div key={times}>
            <p>{stays ? <strong>{title}</strong> : title}</p>
            {more.map((words) => (
              <p key={words}>{words}</p>
            ))}
          </div>
        </div>
        {isOpen && <Mistakes id={details} mistakes={mistakes} />}
      </div>
      <div className={styles.buttons}>
        {mistakes.length > 0 && (
          <button
            type="button"
            aria-expanded={isOpen}
            aria-controls={isOpen ? details : undefined}
            onClick={() => setIsOpen(!isOpen)}
          >
            {isOpen ? "Hide details" : "Show details"}
          </button>
        )}
        {stays &&
          about in ways &&
          Object.entries(ways[about]).map(([name, run]) => (
            <button key={name} type="button" aria-label={`${name}${which}`} onClick={run}>
              {name}
            </button>
          ))}
        {stays ? (
          <button type="button" aria-label={`OK${which}`} onClick={onClose}>
            OK
          </button>
        ) : (
          <Tip>
            <button type="button" aria-label={`Close message${which}`} onClick={onClose}>
              ×
            </button>
          </Tip>
        )}
      </div>
      {technical !== undefined && (
        <div className={styles.technical}>
          <TechnicalDetails details={technical} {...(!isAlone && { about: title })} />
        </div>
      )}
    </div>
  );
}
