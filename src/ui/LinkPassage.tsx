import { activeIdeas } from "../model/ideas.ts";
import { isLinkedTo, type Passage, type PassageField } from "../model/passages.ts";
import type { Scene } from "../model/story.ts";
import { ideaWords } from "../model/titles.ts";
import type { ViewProps } from "../view.ts";
import { ChooseLink } from "./ChooseLink.tsx";
import { linkToPassage } from "./ideaActions.ts";
import { distinctIdeaNames } from "./ideaNames.ts";
import { count } from "./words.ts";

/** The words that an author selected, to link an idea to. */
export interface SelectedPassage {
  readonly field: PassageField;
  readonly passage: Passage;
}

interface LinkPassageProps extends Pick<ViewProps, "story" | "change"> {
  readonly scene: Scene;
  readonly selected: SelectedPassage;
  /** Gets the id of the passage, and the words that say what was done. */
  readonly onLinked: (id: string, said: string) => void;
  readonly onClose: () => void;
}

/** Makes an idea that is on the board the note on the selected words, besides any others. */
export function LinkPassage(props: LinkPassageProps) {
  const { story, change, scene, selected, onLinked, onClose } = props;
  const { field, passage } = selected;
  const ideas = activeIdeas(story);
  const names = distinctIdeaNames(ideas);
  return (
    <ChooseLink
      title={`Link an idea to “${passage.words}”`}
      what="Idea"
      find="Find an idea"
      choices={ideas.map((idea) => ({
        id: idea.id,
        name: names.get(idea.id) ?? "",
        text: ideaWords(idea),
        isLinked: isLinkedTo(idea, scene, field, passage),
      }))}
      counted={(number) => (number === 0 ? "No ideas on the board yet." : count(number, "idea"))}
      none="No ideas match."
      onLink={({ id, name }) => {
        const linked = linkToPassage(story, change, id, scene.id, field, passage);
        if (linked !== null) onLinked(linked, `Idea “${name}” linked to “${passage.words}”.`);
      }}
      onClose={onClose}
    />
  );
}
