/** The tag whose name this is a part of. Each name that has a menu has `data-tag-menu`. */
export function tagAt(target: EventTarget | null): string | null {
  if (!(target instanceof Element)) return null;
  return target.closest<HTMLElement>("[data-tag-menu]")?.dataset.tagMenu ?? null;
}
