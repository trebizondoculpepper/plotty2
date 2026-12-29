import type { Idea } from "../model/story.ts";
import { ideaWords } from "../model/titles.ts";
import styles from "./IdeaList.module.css";

interface IdeaListProps {
  readonly ideas: readonly Idea[];
  /** Shows an idea in Ideas. */
  readonly onIdea: (id: string) => void;
}

/** The first words of the ideas that a scene or a tag came from, which lead back to them. */
export function IdeaList({ ideas, onIdea }: IdeaListProps) {
  return (
    <ul className={styles.ideas}>
      {ideas.map((idea) => (
        <li key={idea.id}>
          <button type="button" title="Show it in Ideas" onClick={() => onIdea(idea.id)}>
            {ideaWords(idea)}
          </button>
        </li>
      ))}
    </ul>
  );
}
