/** What shows a scene in the open view. It can be a part of a drawing as well. */
export function sceneOnPage(id: string | null): HTMLElement | null {
  return id === null ? null : document.querySelector(`[data-scene="${CSS.escape(id)}"]`);
}

/** The title of a scene in the text of the story, which can have the focus. */
export function sceneInText(id: string | null): HTMLElement | null {
  return id === null ? null : document.querySelector(`[data-reads="${CSS.escape(id)}"] h3`);
}
