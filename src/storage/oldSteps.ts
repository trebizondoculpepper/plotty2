import { fromLines } from "../model/richText.ts";
import {
  idsIn,
  WHOLE_BOOK,
  type Chapter,
  type Idea,
  type NotedPassage,
  type RichText,
  type Scene,
  type Story,
} from "../model/story.ts";
import { IDEA_TYPE_IDS } from "../model/tagTypes.ts";
import { OLD_IDEA_TYPES } from "./oldIdeaTypes.ts";
import { ideasOfPages, type OldPage } from "./oldPages.ts";
import { stampsAsLinks, type OldStamp } from "./oldStamps.ts";
import { diff, patched } from "./patch.ts";

/** What an idea had while it could be a note on one passage only. */
interface About {
  readonly scene: string;
  readonly passage: string;
  readonly checked?: string;
}

/** Before the words of an idea could have formatting. They are plain text, of one or more lines. */
type PlainIdea = Omit<Idea, "text"> & { readonly text: string };
type FirstIdea = Omit<PlainIdea, "passages"> & { readonly about: About | null };

/** Before a stamp was a link to a tag. */
interface Stamped {
  readonly stamps: readonly OldStamp[];
}
interface WithStamps extends Omit<Story, "scenes"> {
  readonly scenes: readonly (Scene & Stamped)[];
}

/** Before each note in the Jotter was an idea. */
interface Page {
  readonly notes: RichText;
}
interface With<Each>
  extends Omit<Story, "ideas" | "scenes" | "chapters" | "unplacedChapters">, Page {
  readonly ideas: readonly Each[];
  readonly scenes: readonly (Scene & Page & Stamped)[];
  readonly chapters: readonly (Chapter & Page)[];
  readonly unplacedChapters: readonly (Chapter & Page)[];
}

/** Before ideas had the types of tags. */
interface WithOldTypes extends Omit<Story, "ideas"> {
  readonly ideas: readonly (Omit<Idea, "type"> & { readonly type: string })[];
}

/** A version of a story as older steps have it, by the number of their shape. */
export interface OldStories {
  readonly 1: With<FirstIdea>;
  readonly 2: With<PlainIdea>;
  readonly 3: With<Idea>;
  readonly 4: WithStamps;
  readonly 5: WithOldTypes;
}

/** The same versions as they are now, from steps of the first shape. */
export function fromFirstShape(stories: readonly OldStories[1][]): readonly Story[] {
  return converted(stories, (idea) => formatted(withPassages(idea)));
}

/** And from steps of the second one. */
export function fromSecondShape(stories: readonly OldStories[2][]): readonly Story[] {
  return converted(stories, formatted);
}

/** And from steps of the third one. */
export function fromThirdShape(stories: readonly OldStories[3][]): readonly Story[] {
  return converted(stories, (idea) => idea);
}

/** And from steps of the fourth one. */
export function fromFourthShape(stories: readonly OldStories[4][]): readonly Story[] {
  const withoutList = eachOnce(({ stamps: _stamps, ...scene }: Scene & Stamped): Scene => scene);
  const all: Story[] = [];
  for (const old of stories) {
    const stamps = new Map(old.scenes.map((scene) => [scene.id, scene.stamps]));
    const now = stampsAsLinks({ ...old, scenes: withoutList(old.scenes) }, stamps);
    const before = all.at(-1);
    const change = before && diff(before, now);
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- it equals the story
    all.push(change ? (patched(before, change) as Story) : now);
  }
  return fromFifthShape(all);
}

/** And from steps of the fifth one. */
export function fromFifthShape(stories: readonly OldStories[5][]): readonly Story[] {
  const withNewTypes = eachOnce((idea: WithOldTypes["ideas"][number]): Idea => {
    const type = OLD_IDEA_TYPES.get(idea.type) ?? IDEA_TYPE_IDS.find((id) => id === idea.type);
    return { ...idea, type: type ?? "unknown" };
  });
  return stories.map((story) => ({ ...story, ideas: withNewTypes(story.ideas) }));
}

/** What two versions share they go on sharing, as Undo expects. */
function converted<Old>(
  stories: readonly With<Old>[],
  convert: (old: Old) => Idea,
): readonly Story[] {
  const ideas = eachOnce(convert);
  const scenes = eachOnce(withoutPage<Scene & Stamped>);
  const chapters = eachOnce(withoutPage<Chapter>);
  /** The ideas that pages became, by what they are about, their ids and words. */
  const ofPages = new Map<string, Idea>();
  let last: readonly Idea[] = [];
  const withStamps = stories.map((old) => {
    const { notes: _, ...others } = old;
    const story: WithStamps = {
      ...others,
      scenes: scenes(old.scenes),
      chapters: chapters(old.chapters),
      unplacedChapters: chapters(old.unplacedChapters),
      ideas: ideas(old.ideas),
    };
    const made = ideasOfPages(pagesOf(old), idsIn(story)).map((idea) => {
      const key = JSON.stringify([idea.belongsTo, idea.id, idea.text]);
      const now = ofPages.get(key) ?? idea;
      ofPages.set(key, now);
      return now;
    });
    const all = [...story.ideas, ...made];
    if (all.length !== last.length || all.some((idea, i) => idea !== last[i])) last = all;
    return { ...story, ideas: last };
  });
  return fromFourthShape(withStamps);
}

/** Converts the things in lists. The same thing, and the same list, gives the same one each time. */
function eachOnce<Old, Now>(convert: (old: Old) => Now) {
  const known = new Map<Old, Now>();
  const lists = new Map<readonly Old[], readonly Now[]>();
  return (list: readonly Old[]): readonly Now[] => {
    const now =
      lists.get(list) ??
      list.map((old) => {
        const one = known.get(old) ?? convert(old);
        known.set(old, one);
        return one;
      });
    lists.set(list, now);
    return now;
  };
}

/** In the order in which a file gives them, since a story also opens from its copy. */
function pagesOf({ notes, chapters, unplacedChapters, scenes }: With<unknown>) {
  const all = [...chapters, ...unplacedChapters];
  const places = new Map(all.map(({ id }, i) => [id, i]));
  const placeOf = ({ chapter }: Scene) => places.get(chapter ?? "") ?? all.length;
  return [
    { link: WHOLE_BOOK, notes },
    ...all.map((each) => pageOf("chapter", each)),
    ...scenes.toSorted((a, b) => placeOf(a) - placeOf(b)).map((each) => pageOf("scene", each)),
  ];
}

const pageOf = (
  kind: "chapter" | "scene",
  { id, notes }: Page & { readonly id: string },
): OldPage => ({
  link: { kind, id },
  notes,
});

function withoutPage<Thing>({
  notes: _notes,
  ...thing
}: Page & Thing): Omit<Page & Thing, "notes"> {
  return thing;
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
