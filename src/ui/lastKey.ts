/** The keys that take the focus from one thing to the next. */
const MOVES = ["Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"];

/** The key that was pressed last, or null when the pointer was used since. */
let last: string | null = null;

/**
 * What the pointer moved to last, until it left that. Something else can come to lie under it while it
 * rests.
 */
let pointed: EventTarget | null = null;

if (typeof document !== "undefined") {
  document.addEventListener("keydown", ({ key }) => (last = key), true);
  for (const sign of ["pointerdown", "pointermove"])
    document.addEventListener(
      sign,
      ({ target }) => {
        last = null;
        pointed = target;
      },
      true,
    );
  // It can come back under the pointer without a move, as the page scrolls away and back.
  document.addEventListener("pointerout", () => (pointed = null), true);
}

/** Whether the last thing that the author did was to move the focus with a key. */
export const wentByKey = (): boolean => last !== null && MOVES.includes(last);

/** Whether the pointer was used since the last key. */
export const wentByPointer = (): boolean => last === null;

/**
 * Whether the author moved the focus or the pointer to this button. A window can put the focus there,
 * and the button can come to lie under a pointer that rests, as the page scrolls or a window closes.
 */
export const wentTo = (button: Element | null): boolean =>
  wentByKey() || (wentByPointer() && pointed instanceof Node && button?.contains(pointed) === true);
