import { useEffect, useEffectEvent } from "react";

/** Tells the page what is selected in a view, and that nothing is once the view is gone. */
export function useTellSelected(
  selected: readonly string[],
  onSelected: (ids: readonly string[]) => void,
) {
  const tell = useEffectEvent((isGone: boolean) => onSelected(isGone ? [] : selected));
  const which = selected.join(" ");
  useEffect(() => {
    // It starts with nothing, and most views stay that way.
    if (which === "") return undefined;
    tell(false);
    return () => tell(true);
  }, [which]);
}
