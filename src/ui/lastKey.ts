/** The keys that take the focus from one thing to the next. */
const MOVES = ["Tab", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"];

/** The key that was pressed last, or null when the pointer was used since. */
let last: string | null = null;

if (typeof document !== "undefined") {
  document.addEventListener("keydown", ({ key }) => (last = key), true);
  for (const sign of ["pointerdown", "pointermove"])
    document.addEventListener(sign, () => (last = null), true);
}

/** Whether the last thing that the author did was to move the focus with a key. */
export const wentByKey = (): boolean => last !== null && MOVES.includes(last);

/** Whether the author moved to where the focus or the pointer is now, and no window put it there. */
export const wentThere = (): boolean => last === null || wentByKey();
