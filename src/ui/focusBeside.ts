/**
 * For what is about to leave a list: gives the focus to the button of the one after it, or before
 * it. Says whether there is one.
 */
export function focusBeside(list: Element | null, at: number): boolean {
  const button = [list?.children[at + 1], list?.children[at - 1]]
    .map((item) => item?.querySelector("button"))
    .find(Boolean);
  button?.focus();
  return button !== undefined && button !== null;
}
