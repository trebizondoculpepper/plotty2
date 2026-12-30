/**
 * What shows a scene in the open view. It can be a part of a drawing as well. Where a view shows it
 * several times, that is the one in the row that was last used, which has `data-row-used`.
 */
export function sceneOnPage(id: string | null): HTMLElement | null {
  if (id === null) return null;
  const scene = `[data-scene="${CSS.escape(id)}"]`;
  return (
    document.querySelector<HTMLElement>(`[data-row-used="true"] ${scene}`) ??
    document.querySelector<HTMLElement>(scene)
  );
}

/** The title of a scene in the text of the story, which can have the focus. */
export function sceneInText(id: string | null): HTMLElement | null {
  return id === null ? null : document.querySelector(`[data-reads="${CSS.escape(id)}"] h3`);
}
