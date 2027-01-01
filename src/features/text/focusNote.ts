import { sceneInText } from "../../ui/sceneOnPage.ts";

/**
 * Gives the focus to the button of a note that closed, in the margin or in the list that floats.
 * The text stays where it is, so in the margin the focus goes to what can be seen.
 */
export function focusNote(
  passage: string,
  scene: string,
  /** How much of the window is covered at its top, in pixels. */
  covered: number,
  /** Takes the focus to the passage. */
  toWords: () => void,
): void {
  const id = CSS.escape(passage);
  const button = document.querySelector<HTMLElement>(`[data-opens="${id}"]`);
  if (button?.closest("[data-notes-of]")) {
    button.focus();
    return;
  }
  const words = document.querySelector(`[data-reads] [data-note="${id}"]`);
  if (!isSeen(button, covered) && isSeen(words, covered)) toWords();
  // Without the notes in the margin there is no button.
  else (button ?? sceneInText(scene))?.focus({ preventScroll: true });
}

function isSeen(element: Element | null, covered: number): boolean {
  if (!element) return false;
  const { top, bottom } = element.getBoundingClientRect();
  return top >= covered && bottom <= window.innerHeight;
}
