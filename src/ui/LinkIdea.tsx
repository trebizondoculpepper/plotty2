import { useId, useMemo, useState } from "react";
import { activeIdeas, linkToStory } from "../model/ideas.ts";
import { ideaWords } from "../model/titles.ts";
import { isIn } from "../model/words.ts";
import { attempt } from "../state/attempt.ts";
import { Dialog } from "./Dialog.tsx";
import type { IdeaWindowProps } from "./ideaWindow.ts";
import { distinctIdeaNames } from "./ideaNames.ts";
import styles from "./LinkIdea.module.css";
import { count } from "./words.ts";

/** Links an idea that is on the board to a scene or a chapter, without leaving the view. */
export function LinkIdea({ story, change, link, name, onSaid, onClose }: IdeaWindowProps) {
  const form = useId();
  const ideas = activeIdeas(story);
  const names = useMemo(() => distinctIdeaNames(ideas), [ideas]);
  const [words, setWords] = useState("");
  const [wanted, setWanted] = useState<string | null>(null);
  const found = ideas.filter((idea) => isIn(ideaWords(idea), words));
  // One that the words leave out isn't linked unseen.
  const chosen = found.find(({ id }) => id === wanted)?.id;
  return (
    <Dialog
      title={`Link an idea to “${name}”`}
      onClose={onClose}
      buttons={
        <>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={form}>
            Link
          </button>
        </>
      }
    >
      <form
        id={form}
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          if (chosen === undefined) return;
          if (!attempt(story, change, (now) => linkToStory(now, chosen, link)).ok) return;
          onSaid(`Idea “${names.get(chosen)}” linked to “${name}”.`);
          onClose();
        }}
      >
        <label className={styles.find}>
          Find an idea
          <input
            data-focus-first
            type="text"
            autoComplete="off"
            value={words}
            onChange={({ target }) => setWords(target.value)}
          />
        </label>
        <output>
          {ideas.length === 0
            ? "No ideas on the board yet."
            : found.length === 0
              ? "No ideas match."
              : count(found.length, "idea")}
        </output>
        {found.length > 0 && (
          <fieldset aria-label="Idea" className={styles.ideas}>
            {found.map(({ id, belongsTo }) => {
              const isLinked = belongsTo.some((each) => each.id === link.id);
              return (
                <label key={id}>
                  <input
                    type="radio"
                    name="idea"
                    required
                    disabled={isLinked}
                    checked={id === chosen}
                    onChange={() => setWanted(id)}
                  />
                  <span>
                    {names.get(id)}
                    {isLinked && <small> · Linked already</small>}
                  </span>
                </label>
              );
            })}
          </fieldset>
        )}
      </form>
    </Dialog>
  );
}
