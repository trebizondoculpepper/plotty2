import { useEffect, useSyncExternalStore } from "react";
import type { Autosave } from "./autosave.ts";
import type { History } from "./history.ts";

/** Has copies of the story kept, also when the page closes, and says how that goes. */
export function useAutosave(
  autosave: Autosave,
  { past, story, future }: Pick<History, "past" | "story" | "future">,
) {
  useEffect(() => autosave.follow(story, { past, story, future }), [autosave, past, story, future]);
  useEffect(() => {
    const onHidden = () => {
      if (document.visibilityState === "hidden") autosave.hurry();
    };
    const onLeaving = (event: BeforeUnloadEvent) => {
      if (autosave.wouldLose()) event.preventDefault();
    };
    document.addEventListener("visibilitychange", onHidden);
    window.addEventListener("pagehide", autosave.hurry);
    window.addEventListener("beforeunload", onLeaving);
    return () => {
      document.removeEventListener("visibilitychange", onHidden);
      window.removeEventListener("pagehide", autosave.hurry);
      window.removeEventListener("beforeunload", onLeaving);
    };
  }, [autosave]);
  return useSyncExternalStore(autosave.subscribe, autosave.getState);
}
