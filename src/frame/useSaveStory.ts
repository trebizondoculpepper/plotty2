import { useEffect, useEffectEvent, useState } from "react";
import { flushSync } from "react-dom";
import { renameStory, type Story } from "../model/story.ts";
import { storyTitle } from "../model/titles.ts";
import { count, note } from "../reports/reports.ts";
import type { Autosave } from "../state/autosave.ts";
import { originOf } from "../state/history.ts";
import type { News } from "../state/notices.ts";
import { isSaveKey } from "../ui/keys.ts";
import { topDialog } from "../ui/openDialog.ts";
import { whenWords } from "../ui/words.ts";

interface SaveStoryOptions {
  readonly story: Story;
  readonly change: (edit: (story: Story) => Story) => void;
  readonly autosave: Autosave;
  readonly onTell: (news: News) => void;
  readonly onSettled: (about: string) => void;
}

/** What errors about saving are told by. */
const ABOUT = "version";

/** Saves the story in My Stories when the author asks for it, after asking for a name if it has none. */
export function useSaveStory({ story, change, autosave, onTell, onSettled }: SaveStoryOptions) {
  const [isNaming, setIsNaming] = useState(false);

  /** Gives whether the browser has it. `words` say so in place of the usual ones. */
  async function saveNamed(title: string, of = story, words: string | null = null) {
    const origin = originOf(of);
    const outcome = await autosave.saveVersion();
    if (outcome.how === "failed") {
      note("A version of a story couldn’t be saved");
      onTell({
        kind: "error",
        about: ABOUT,
        // Its buttons are about the story that is open.
        at: { story: origin },
        title: `“${title}” couldn’t be saved in this browser.`,
        more: [
          outcome.isFull
            ? "The browser has no room left for it."
            : "The browser refuses to keep it, for example in a private window.",
          "Your story is still open, and what you saved before is as it was.",
        ],
        details: outcome.details,
      });
      return false;
    }
    onSettled(ABOUT);
    if (outcome.how === "saved" && words === null) count("version.save");
    onTell({ kind: "notice", about: ABOUT, title: words ?? wordsOf(outcome, title) });
    return true;
  }

  function wordsOf(
    { how, at, isFirst }: { how: string; at: number; isFirst: boolean },
    title: string,
  ) {
    if (how === "same") {
      return `“${title}” is saved already. Nothing has changed since you saved it ${whenWords(at)}.`;
    }
    if (!isFirst) return `Saved “${title}”. What you saved before is kept too.`;
    const { place } = autosave.getState();
    const later = {
      browser: "",
      tab: " It stays there when this tab closes. Later changes don’t, until you save again.",
      off: " Autosave is off, so later changes aren’t kept there until you save again.",
    };
    return `Saved “${title}” in My Stories on this browser.${later[place]}`;
  }

  function save() {
    if (story.title.trim() === "") setIsNaming(true);
    else void saveNamed(storyTitle(story));
  }

  const onKey = useEffectEvent(save);
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!isSaveKey(event)) return;
      // The browser would save the page, which is no use to anybody.
      event.preventDefault();
      if (event.repeat || topDialog()) return;
      // A field can have something to add to the story first.
      setTimeout(() => onKey(), 0);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return {
    save,
    /** For a story that has a name. */
    saveNow: () => saveNamed(storyTitle(story)),
    /** For a story that only just took the place of another, which these words say. */
    saveOther: (other: Story, words: string) => saveNamed(storyTitle(other), other, words),
    isNaming,
    closeNaming: () => setIsNaming(false),
    saveAs: (name: string) => {
      // The story has its name before it is saved.
      flushSync(() => {
        setIsNaming(false);
        change((now) => renameStory(now, name));
      });
      void saveNamed(name);
    },
  };
}
