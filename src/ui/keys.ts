const NOT_TYPED = "button, checkbox, color, file, image, radio, range, reset, submit".split(", ");

/** Whether keys belong to a text that someone is typing, or to a dialog or menu, and not to the page. */
export function keysAreTaken(target: EventTarget | null): boolean {
  if (document.querySelector('dialog[open], :popover-open, [role="menu"]')) return true;
  if (!(target instanceof HTMLElement)) return false;
  if (target instanceof HTMLInputElement) return !NOT_TYPED.includes(target.type);
  return target.isContentEditable || target.matches("textarea, select");
}

/**
 * Whether a press of the pointer belongs to a field, and not to the scene around it. The title on a
 * small card belongs to its scene until the author writes in it, which `data-idle` says.
 */
export function pressIsTaken(target: EventTarget | null): boolean {
  return keysAreTaken(target) && !(target instanceof Element && target.matches("[data-idle]"));
}
