/** Whether what had the focus is still there to get it back. It can be part of a drawing as well as of the page. */
export function canHaveFocus(from: Element | null): from is HTMLElement | SVGElement {
  const isOnPage = from instanceof HTMLElement || from instanceof SVGElement;
  return isOnPage && from.isConnected && from !== document.body;
}
