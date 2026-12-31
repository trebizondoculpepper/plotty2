import { cleanRichText } from "./cleanRichText.ts";
import { freeSpot } from "./ideaBoard.ts";
import {
  freshId,
  replace,
  type Idea,
  type RichText,
  type Scene,
  type Story,
  type StoryEdit,
} from "./story.ts";

/** The two texts of a scene whose passages can have notes. */
export const PASSAGE_FIELDS = ["precis", "text"] as const;
export type PassageField = (typeof PASSAGE_FIELDS)[number];

/** Some words in a text of a scene. */
export interface Passage {
  /** As they stand there, without their format. */
  readonly words: string;
  /** The whole text, with only these words highlighted for an idea. */
  readonly highlighted: (idea: string) => RichText;
}

/** A note on a passage, which is an idea. */
export interface PassageNote {
  readonly idea: Idea;
  /** Its number in the scene, from 1, and the text that has its passage. null when that is gone. */
  readonly place: { readonly number: number; readonly field: PassageField } | null;
}

/** Highlights a passage, and puts an idea about it on the board that has no words yet. */
export function addNote(
  story: Story,
  sceneId: string,
  field: PassageField,
  { words, highlighted }: Passage,
): StoryEdit<Idea> {
  const scene = story.scenes.find(({ id }) => id === sceneId);
  if (!scene) return { ok: false, problem: "missing" };
  const thing: Idea = {
    id: freshId(story),
    text: "",
    type: "event",
    ...freeSpot(story.ideas),
    where: "board",
    reason: "",
    color: null,
    tags: [],
    became: [],
    belongsTo: [],
    drawing: "",
    about: { scene: sceneId, passage: words },
  };
  const scenes = replace(story.scenes, { ...scene, [field]: highlighted(thing.id) });
  return { ok: true, story: { ...story, scenes, ideas: [...story.ideas, thing] }, thing };
}

/** Gives a note another passage in its scene, usually because the one it had is gone. */
export function moveNote(
  story: Story,
  id: string,
  field: PassageField,
  { words, highlighted }: Passage,
): StoryEdit<Idea> {
  const old = story.ideas.find((idea) => idea.id === id);
  const scene = story.scenes.find((each) => each.id === old?.about?.scene);
  if (!old || !scene) return { ok: false, problem: "missing" };
  const thing: Idea = { ...old, about: { scene: scene.id, passage: words } };
  const bare = withoutHighlight(scene, id);
  const scenes = replace(story.scenes, { ...bare, [field]: highlighted(id) });
  return { ok: true, story: { ...story, scenes, ideas: replace(story.ideas, thing) }, thing };
}

/** The scene without the highlight of an idea. The words stay. */
export function withoutHighlight(scene: Scene, idea: string): Scene {
  const bare = (text: RichText) =>
    highlightsIn(text).includes(idea)
      ? cleanRichText(text, { passages: (id) => (id === idea ? null : id) })
      : text;
  return { ...scene, precis: bare(scene.precis), text: bare(scene.text) };
}

/** The ids of the ideas that have a highlight in a text, by where the highlights begin. */
export function highlightsIn(text: RichText): readonly string[] {
  // Clean text has no other "<" than those of its elements.
  return [...new Set([...text.matchAll(/<mark data-n="([\w-]+)">/g)].map(([, id]) => id))];
}

/** The notes on a scene, by the places of their passages. Those whose passage is gone are last. */
export function notesOn(story: Story, scene: Scene): readonly PassageNote[] {
  const own = story.ideas.filter(({ about }) => about?.scene === scene.id);
  const found = PASSAGE_FIELDS.flatMap((field) =>
    highlightsIn(scene[field]).map((id) => ({ id, field })),
  );
  const notes = own.map((idea): PassageNote & { readonly at: number } => {
    const at = found.findIndex(({ id }) => id === idea.id);
    if (at < 0) return { idea, place: null, at: Infinity };
    return { idea, place: { number: at + 1, field: found[at].field }, at };
  });
  return notes
    .sort((a, b) => (a.at === b.at ? 0 : a.at - b.at))
    .map(({ idea, place }) => ({ idea, place }));
}
