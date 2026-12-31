import { fromLines } from "../model/richText.ts";
import type { Idea, NotedPassage, Story } from "../model/story.ts";

/** What an idea had while it could be a note on one passage only. */
interface About {
  readonly scene: string;
  readonly passage: string;
  readonly checked?: string;
}

/** Before the words of an idea could have formatting. They are plain text, of one or more lines. */
type PlainIdea = Omit<Idea, "text"> & { readonly text: string };
type FirstIdea = Omit<PlainIdea, "passages"> & { readonly about: About | null };
type With<Each> = Omit<Story, "ideas"> & { readonly ideas: readonly Each[] };

/** A version of a story as older steps have it, by the number of their shape. */
export interface OldStories {
  readonly 1: With<FirstIdea>;
  readonly 2: With<PlainIdea>;
}

/** The same versions as they are now, from steps of the first shape. */
export function fromFirstShape(stories: readonly OldStories[1][]): readonly Story[] {
  return converted(stories, (idea) => formatted(withPassages(idea)));
}

/** And from steps of the second one. */
export function fromSecondShape(stories: readonly OldStories[2][]): readonly Story[] {
  return converted(stories, formatted);
}

/** What two versions share they go on sharing, as Undo expects. */
function converted<Old>(
  stories: readonly With<Old>[],
  convert: (old: Old) => Idea,
): readonly Story[] {
  const known = new Map<Old, Idea>();
  const lists = new Map<readonly Old[], readonly Idea[]>();
  const ideaOf = (old: Old): Idea => {
    const now = known.get(old) ?? convert(old);
    known.set(old, now);
    return now;
  };
  return stories.map((story) => {
    const ideas = lists.get(story.ideas) ?? story.ideas.map(ideaOf);
    lists.set(story.ideas, ideas);
    return { ...story, ideas };
  });
}

function formatted(idea: PlainIdea): Idea {
  return { ...idea, text: fromLines(idea.text) };
}

function withPassages({ about, ...idea }: FirstIdea): PlainIdea {
  if (about === null) return { ...idea, passages: [] };
  const { passage: words, ...others } = about;
  // The highlight had the id of the idea.
  const passage: NotedPassage = { id: idea.id, words, ...others };
  return { ...idea, passages: [passage] };
}
