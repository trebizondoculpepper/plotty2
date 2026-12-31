/** The card of an idea on the board, or the box for the next idea when it isn't there. */
export function ideaOnPage(id: string | null): HTMLElement | null {
  const card =
    id === null
      ? null
      : document.querySelector<HTMLElement>(`.react-flow__node[data-id="${CSS.escape(id)}"]`);
  return card ?? document.querySelector<HTMLElement>("[data-new-idea]");
}
