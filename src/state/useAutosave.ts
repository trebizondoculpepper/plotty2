import { useEffect, useSyncExternalStore } from "react";
import type { Story } from "../model/story.ts";
import type { Autosave } from "./autosave.ts";

/** Has copies of the story kept, also when the page closes, and says how that goes. */
export function useAutosave(autosave: Autosave, story: Story) {
  useEffect(() => autosave.follow(story), [autosave, story]);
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
