import type { Idea, NotedPassage, Story } from "../model/story.ts";

/** What an idea had while it could be a note on one passage only. */
interface About {
  readonly scene: string;
  readonly passage: string;
  readonly checked?: string;
}

type OldIdea = Omit<Idea, "passages"> & { readonly about: About | null };

/** A version of a story as steps of the first shape have it. */
export type OldStory = Omit<Story, "ideas"> & { readonly ideas: readonly OldIdea[] };

/** The same versions as they are now. What two of them share they go on sharing, as Undo expects. */
export function fromFirstShape(stories: readonly OldStory[]): readonly Story[] {
  const known = new Map<OldIdea, Idea>();
  const lists = new Map<readonly OldIdea[], readonly Idea[]>();
  const ideaOf = (old: OldIdea): Idea => {
    const now = known.get(old) ?? withPassages(old);
    known.set(old, now);
    return now;
  };
  return stories.map((story) => {
    const ideas = lists.get(story.ideas) ?? story.ideas.map(ideaOf);
    lists.set(story.ideas, ideas);
    return { ...story, ideas };
  });
}

function withPassages({ about, ...idea }: OldIdea): Idea {
  if (about === null) return { ...idea, passages: [] };
  const { passage: words, ...others } = about;
  // The highlight had the id of the idea.
  const passage: NotedPassage = { id: idea.id, words, ...others };
  return { ...idea, passages: [passage] };
}
