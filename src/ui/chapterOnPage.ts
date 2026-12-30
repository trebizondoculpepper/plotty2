/** What shows a chapter in the open view and can have the focus. It can be a part of a drawing. */
export function chapterOnPage(id: string): HTMLElement | SVGElement | null {
  const mark = `[data-chapter-menu="${CSS.escape(id)}"]`;
  return document.querySelector(`${mark}:is(button, [tabindex]), ${mark} button`);
}

/** The chapter whose heading or label this is a part of. Each has `data-chapter-menu`. */
export function chapterAt(target: EventTarget | null): string | null {
  if (!(target instanceof Element)) return null;
  const mark = target.closest<HTMLElement | SVGElement>("[data-chapter-menu]");
  return mark?.dataset.chapterMenu ?? null;
}
