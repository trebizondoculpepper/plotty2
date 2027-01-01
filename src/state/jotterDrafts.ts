import { useEffect, useSyncExternalStore } from "react";
import type { RichText, Story } from "../model/story.ts";
import { originOf } from "./history.ts";

/**
 * New notes in the Jotter that aren't saved yet, for each story by the id of what they are about. They
 * wait here while the author looks at something else, and last as long as the page.
 */
const drafts = new Map<Story, ReadonlyMap<string, RichText>>();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The new note on one thing, or null when none was begun. */
export function useJotterDraft(story: Story, id: string) {
  const origin = originOf(story);
  const draft = useSyncExternalStore(subscribe, () => drafts.get(origin)?.get(id) ?? null);
  function set(words: RichText | null) {
    const others = [...(drafts.get(origin) ?? [])].filter(([other]) => other !== id);
    const left = new Map(words === null ? others : [...others, [id, words]]);
    if (left.size === 0) drafts.delete(origin);
    else drafts.set(origin, left);
    for (const listener of listeners) listener();
  }
  return [draft, set] as const;
}

/** Lets go of all of them, which the author agreed to. */
export function dropJotterDrafts(): void {
  drafts.clear();
  for (const listener of listeners) listener();
}

export const hasJotterDrafts = () =>
  [...drafts.values()].some((ofStory) => [...ofStory.values()].some((words) => words !== ""));

/** Has the browser ask before the page closes with such notes in it, also of a story that Undo leads back to. */
export function useJotterDraftsKept() {
  useEffect(() => {
    const onLeaving = (event: BeforeUnloadEvent) => {
      if (hasJotterDrafts()) event.preventDefault();
    };
    window.addEventListener("beforeunload", onLeaving);
    return () => window.removeEventListener("beforeunload", onLeaving);
  }, []);
}
