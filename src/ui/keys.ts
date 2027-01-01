const NOT_TYPED = "button, checkbox, color, file, image, radio, range, reset, submit".split(", ");

/** Whether keys belong to a text that someone is typing, or to a dialog or menu, and not to the page. */
export function keysAreTaken(target: EventTarget | null): boolean {
  if (document.querySelector('dialog[open], :popover-open, [role="menu"]')) return true;
  if (!(target instanceof HTMLElement)) return false;
  if (target instanceof HTMLInputElement) return !NOT_TYPED.includes(target.type);
  return target.isContentEditable || target.matches("textarea, select");
}

/**
 * Whether the keys of Undo in a field are those of the whole story. They are while its Inspector is
 * one of several about the same thing, since a field knows nothing of what was typed in the other.
 * Only a formatted text and a field with `data-in-story` are in the story with each key. Any other
 * field holds what isn't in it yet, and a text that waits is inside `data-draft`.
 */
export function undoesStory(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    target.closest("[data-view-of-several]") !== null &&
    (target.isContentEditable || target.matches("[data-in-story]")) &&
    target.closest("dialog, [data-draft]") === null
  );
}

/** The keys that save, in Plotty as elsewhere. */
export const isSaveKey = (
  event: Pick<KeyboardEvent, "key" | "altKey" | "ctrlKey" | "metaKey" | "shiftKey">,
) =>
  (event.metaKey || event.ctrlKey) &&
  !event.altKey &&
  !event.shiftKey &&
  event.key.toLowerCase() === "s";

/** Whether the arrow keys already scroll what has the focus sideways, such as a row of names. */
export function scrollsSideways(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement) || target.scrollWidth <= target.clientWidth) return false;
  return ["auto", "scroll"].includes(getComputedStyle(target).overflowX);
}

/**
 * Whether a press of the pointer belongs to a field, and not to the scene around it. The title on a
 * small card belongs to its scene until the author writes in it, which `data-idle` says.
 */
export function pressIsTaken(target: EventTarget | null): boolean {
  return keysAreTaken(target) && !(target instanceof Element && target.matches("[data-idle]"));
}
