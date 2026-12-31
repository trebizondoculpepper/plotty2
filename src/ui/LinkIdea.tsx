import { activeIdeas } from "../model/ideas.ts";
import { ideaWords } from "../model/titles.ts";
import { ChooseLink } from "./ChooseLink.tsx";
import { linkDirectly } from "./ideaActions.ts";
import { distinctIdeaNames } from "./ideaNames.ts";
import type { IdeaWindowProps } from "./ideaWindow.ts";
import { count } from "./words.ts";

/** Links an idea that is on the board to a scene or a chapter, without leaving the view. */
export function LinkIdea({ story, change, link, name, onSaid, onClose }: IdeaWindowProps) {
  const ideas = activeIdeas(story);
  const names = distinctIdeaNames(ideas);
  return (
    <ChooseLink
      title={`Link an idea to “${name}”`}
      what="Idea"
      find="Find an idea"
      choices={ideas.map((idea) => ({
        id: idea.id,
        name: names.get(idea.id) ?? "",
        text: ideaWords(idea),
        isLinked: idea.belongsTo.some(({ id }) => id === link.id),
      }))}
      counted={(number) => (number === 0 ? "No ideas on the board yet." : count(number, "idea"))}
      none="No ideas match."
      onLink={(idea) => {
        if (!linkDirectly(story, change, idea.id, link)) return;
        onSaid(`Idea “${idea.name}” linked to “${name}”.`);
        onClose();
      }}
      onClose={onClose}
    />
  );
}
