/**
 * For what is about to leave a list: gives the focus to the button of the one after it, or before
 * it. Says whether there is one.
 */
export function focusBeside(list: Element | null, at: number, preferred?: string): boolean {
  const button = [list?.children[at + 1], list?.children[at - 1]]
    .map(
      (item) =>
        (preferred && item?.querySelector<HTMLButtonElement>(preferred)) ||
        item?.querySelector("button"),
    )
    .find(Boolean);
  button?.focus();
  return button !== undefined && button !== null;
}
