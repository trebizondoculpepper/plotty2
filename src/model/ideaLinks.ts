import { freeSpot, isPlaced, spotBeside, type Board } from "./ideaBoard.ts";
import { activeIdea, activeIdeas, addIdea } from "./ideas.ts";
import { cleanName } from "./names.ts";
import type { Idea, IdeaLink, IdeaType, Story, StoryEdit } from "./story.ts";

/** The two ideas of a link, by their ids, in any order. */
export type Pair = readonly [string, string];

type LinkProblem =
  | "missing"
  /** An idea can't be linked to itself. */
  | "itself"
  /** Two ideas have one link at most. */
  | "linked";

/** The link between two ideas. */
export function linkBetween(story: Story, [one, other]: Pair): IdeaLink | undefined {
  return story.links.find(({ between }) => between.includes(one) && between.includes(other));
}

/** What an idea is linked to, in the order in which the links were made. Resolved ideas are left out. */
export function linksOf(
  story: Story,
  id: string,
): { readonly idea: Idea; readonly label: string }[] {
  return story.links.flatMap(({ between, label }) => {
    if (!between.includes(id)) return [];
    const other = between.find((each) => each !== id);
    const idea = other === undefined ? undefined : activeIdea(story, other);
    return idea ? [{ idea, label }] : [];
  });
}

/** The other ideas on the board that an idea could still be linked to. */
export function linkable(story: Story, id: string): readonly Idea[] {
  return activeIdeas(story).filter((idea) => idea.id !== id && !linkBetween(story, [id, idea.id]));
}

/** The links between ideas on the board. Those of a resolved one wait until it is reopened. */
export function activeLinks(story: Story): readonly IdeaLink[] {
  const ids = new Set(activeIdeas(story).map(({ id }) => id));
  return story.links.filter(({ between }) => between.every((id) => ids.has(id)));
}

/** Joins two ideas with a line, which can have a few words on it. */
export function linkIdeas(
  story: Story,
  between: Pair,
  label = "",
): StoryEdit<IdeaLink, LinkProblem> {
  const [one, other] = between;
  if (one === other) return { ok: false, problem: "itself" };
  if (!between.every((id) => activeIdea(story, id))) {
    return { ok: false, problem: "missing" };
  }
  if (linkBetween(story, between)) return { ok: false, problem: "linked" };
  const thing: IdeaLink = { between, label: cleanName(label) };
  return { ok: true, story: { ...story, links: [...story.links, thing] }, thing };
}

/** Changes the words on a link. Without any it is a plain line. */
export function labelLink(story: Story, between: Pair, label: string): StoryEdit<IdeaLink> {
  const old = linkBetween(story, between);
  if (!old) return { ok: false, problem: "missing" };
  const thing: IdeaLink = { ...old, label: cleanName(label) };
  if (thing.label === old.label) return { ok: true, story, thing: old };
  const links = story.links.map((link) => (link === old ? thing : link));
  return { ok: true, story: { ...story, links }, thing };
}

/** Takes a link away. Both ideas stay. */
export function unlinkIdeas(story: Story, between: Pair): StoryEdit<IdeaLink> {
  const thing = linkBetween(story, between);
  if (!thing) return { ok: false, problem: "missing" };
  return {
    ok: true,
    story: { ...story, links: story.links.filter((link) => link !== thing) },
    thing,
  };
}

/** Writes down an idea on a card near another one, and links the two. `seen` is what shows now. */
export function addLinkedIdea(
  story: Story,
  id: string,
  words: { readonly text: string; readonly type: IdeaType; readonly label: string },
  seen?: Board,
): StoryEdit<Idea, "missing" | "blank"> {
  const from = activeIdea(story, id);
  if (!from) return { ok: false, problem: "missing" };
  const others = activeIdeas(story).filter(isPlaced);
  const spot = isPlaced(from) ? spotBeside(from, others, seen) : freeSpot(others);
  const made = addIdea(story, words.text, words.type, spot);
  if (!made.ok) return made;
  const linked = linkIdeas(made.story, [id, made.thing.id], words.label);
  return linked.ok ? { ...made, story: linked.story } : { ok: false, problem: "missing" };
}
