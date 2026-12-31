import { cleanRichText } from "./cleanRichText.ts";
import { freeSpot, isPlaced } from "./ideaBoard.ts";
import { toPlainText } from "./richText.ts";
import { storyOrder } from "./sceneOrder.ts";
import {
  freshId,
  replace,
  withoutPassages,
  type Idea,
  type NotedPassage,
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
  /** The whole text, with only these words highlighted by an id. */
  readonly highlighted: (id: string) => RichText;
}

/** A note on a passage, which is an idea. One idea can be the note on several. */
export interface PassageNote {
  readonly idea: Idea;
  readonly passage: NotedPassage;
  /**
   * Its number in the scene, from 1, and the text that has its passage. null when that is gone.
   * Those that aren't asked for have no number.
   */
  readonly place: { readonly number: number; readonly field: PassageField } | null;
  /** For a source: the words of its passage as they are now, if they changed since they were checked. */
  readonly changed: string | null;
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
  const id = freshId(story);
  const thing: Idea = {
    id,
    text: "",
    type: "event",
    ...freeSpot(story.ideas.filter(isPlaced)),
    where: "board",
    reason: "",
    color: null,
    tags: [],
    became: [],
    belongsTo: [],
    drawing: "",
    passages: [{ id, scene: sceneId, words }],
  };
  const scenes = replace(story.scenes, { ...scene, [field]: highlighted(id) });
  return { ok: true, story: { ...story, scenes, ideas: [...story.ideas, thing] }, thing };
}

/** Whether an idea is the note on exactly these words already. The same words elsewhere are others. */
export function isLinkedTo(
  { passages }: Idea,
  scene: Scene,
  field: PassageField,
  { highlighted }: Passage,
): boolean {
  // Highlighting them again would change nothing.
  return passages.some(
    ({ id, scene: own }) =>
      own === scene.id &&
      highlightsIn(scene[field]).includes(id) &&
      onlyHighlight(highlighted(id), id) === onlyHighlight(scene[field], id),
  );
}

/** Makes an idea that is on the board the note on one more passage. */
export function linkPassage(
  story: Story,
  ideaId: string,
  sceneId: string,
  field: PassageField,
  { words, highlighted }: Passage,
): StoryEdit<NotedPassage, "missing" | "linked"> {
  const idea = story.ideas.find(({ id, where }) => id === ideaId && where === "board");
  const scene = story.scenes.find(({ id }) => id === sceneId);
  if (!idea || !scene) return { ok: false, problem: "missing" };
  if (isLinkedTo(idea, scene, field, { words, highlighted })) {
    return { ok: false, problem: "linked" };
  }
  const thing: NotedPassage = { id: freshId(story), scene: sceneId, words };
  const scenes = replace(story.scenes, { ...scene, [field]: highlighted(thing.id) });
  const ideas = replace(story.ideas, { ...idea, passages: [...idea.passages, thing] });
  return { ok: true, story: { ...story, scenes, ideas }, thing };
}

/** An idea is the note on this passage no longer. It stays, and so do the words in the scene. */
export function unlinkPassage(story: Story, id: string): StoryEdit<Idea> {
  const { idea: old, passage } = noted(story, id);
  if (!old || !passage) return { ok: false, problem: "missing" };
  const thing = withoutPassages(old, (each) => each === passage);
  const scene = story.scenes.find((each) => each.id === passage.scene);
  const scenes = scene ? replace(story.scenes, withoutHighlight(scene, id)) : story.scenes;
  return { ok: true, story: { ...story, scenes, ideas: replace(story.ideas, thing) }, thing };
}

/** Gives a note other words in the scene of its passage, usually because that is gone. */
export function moveNote(
  story: Story,
  id: string,
  field: PassageField,
  { words, highlighted }: Passage,
): StoryEdit<Idea> {
  const { idea, passage } = noted(story, id);
  const scene = story.scenes.find((each) => each.id === passage?.scene);
  if (!idea || !passage || !scene) return { ok: false, problem: "missing" };
  const isSource = passage.checked !== undefined;
  const bare = withoutHighlight(scene, id);
  const scenes = replace(story.scenes, { ...bare, [field]: highlighted(id) });
  return withPassage({ ...story, scenes }, idea, {
    ...{ id, scene: scene.id, words },
    ...(isSource && { checked: words }),
  });
}

/** Says whether a passage is a source, which has to stay as it was quoted. */
export function setSource(story: Story, id: string, isSource: boolean): StoryEdit<Idea> {
  const { idea, passage } = noted(story, id);
  if (!idea || !passage) return { ok: false, problem: "missing" };
  const { scene, words, checked = words } = passage;
  return withPassage(story, idea, { id, scene, words, ...(isSource && { checked }) });
}

/** Remembers that the words of a source are right as they are now. What was quoted stays. */
export function markChecked(story: Story, id: string): StoryEdit<Idea> {
  const { idea, passage } = noted(story, id);
  const scene = story.scenes.find((each) => each.id === passage?.scene);
  const checked = scene && passageIn(scene, id);
  if (!idea || passage?.checked === undefined || checked === undefined || checked === null)
    return { ok: false, problem: "missing" };
  return withPassage(story, idea, { ...passage, checked });
}

/** The idea that is the note on a passage, by the id of that. */
export function ideaOfPassage(ideas: readonly Idea[], id: string): Idea | undefined {
  return ideas.find(({ passages }) => passages.some((passage) => passage.id === id));
}

function noted({ ideas }: Story, id: string) {
  const idea = ideaOfPassage(ideas, id);
  return { idea, passage: idea?.passages.find((each) => each.id === id) };
}

/** The story with a passage of an idea in place of the one with its id. */
function withPassage(story: Story, idea: Idea, passage: NotedPassage): StoryEdit<Idea> {
  const passages = idea.passages.map((each) => (each.id === passage.id ? passage : each));
  const thing: Idea = { ...idea, passages };
  return { ok: true, story: { ...story, ideas: replace(story.ideas, thing) }, thing };
}

/** The words that a highlight has now, or null when it is gone. */
function passageIn(scene: Scene, highlight: string): string | null {
  const field = PASSAGE_FIELDS.find((each) => highlightsIn(scene[each]).includes(highlight));
  if (field === undefined) return null;
  const open: (string | undefined)[] = [];
  // It can be in several parts, with other highlights around or inside it.
  const parts = [...scene[field].matchAll(/<mark(?: data-n="([\w-]+)")?[^>]*>|<[^>]*>|[^<]+/g)].map(
    ([part, id]) => {
      if (part.startsWith("<mark")) open.push(id);
      else if (part === "</mark>") open.pop();
      else if (part === "<br>" || /^<\/(?:p|li)>$/.test(part)) return " ";
      else if (!part.startsWith("<") && open.includes(highlight)) return part;
      return "";
    },
  );
  return evenly(toPlainText(parts.join("")));
}

/** Words without what only sets them apart. */
const evenly = (words: string) => words.replace(/\s+/g, " ").trim();

/** A text with no other highlight than this one. */
function onlyHighlight(text: RichText, id: string): RichText {
  return cleanRichText(text, { passages: (each) => (each === id ? id : null) });
}

/** The scene without the highlight of a passage. The words stay. */
export function withoutHighlight(scene: Scene, passage: string): Scene {
  const bare = (text: RichText) =>
    highlightsIn(text).includes(passage)
      ? cleanRichText(text, { passages: (id) => (id === passage ? null : id) })
      : text;
  return { ...scene, precis: bare(scene.precis), text: bare(scene.text) };
}

/** The ids of the passages that are highlighted in a text, by where the highlights begin. */
export function highlightsIn(text: RichText): readonly string[] {
  // Clean text has no other "<" than those of its elements.
  return [...new Set([...text.matchAll(/<mark data-n="([\w-]+)">/g)].map(([, id]) => id))];
}

/** The ids of the highlights in a scene, also those of resolved ideas, which don't show. */
export function highlightIds({ ideas }: Pick<Story, "ideas">, scene: string): readonly string[] {
  return ideas.flatMap(({ passages }) =>
    passages.filter((passage) => passage.scene === scene).map(({ id }) => id),
  );
}

/**
 * The notes on a scene by the places of their passages, without the resolved ones unless they are
 * asked for too. An idea with several passages in the scene is there for each. Those whose passage
 * is gone are last.
 */
export function notesOn(
  story: Pick<Story, "ideas">,
  scene: Scene,
  which: "active" | "all" = "active",
): readonly PassageNote[] {
  const own = story.ideas
    .filter(({ where }) => which === "all" || where === "board")
    .flatMap((idea) =>
      idea.passages.flatMap((passage) => (passage.scene === scene.id ? { idea, passage } : [])),
    );
  const ids = new Set(own.map(({ passage }) => passage.id));
  const found = PASSAGE_FIELDS.flatMap((field) =>
    highlightsIn(scene[field]).flatMap((id) => (ids.has(id) ? [{ id, field }] : [])),
  );
  const notes = own.map(({ idea, passage }): PassageNote & { readonly at: number } => {
    const at = found.findIndex(({ id }) => id === passage.id);
    if (at < 0) return { idea, passage, place: null, changed: null, at: Infinity };
    const { checked } = passage;
    const words = checked === undefined ? null : passageIn(scene, passage.id);
    const changed = checked !== undefined && words !== evenly(checked) ? words : null;
    return { idea, passage, place: { number: at + 1, field: found[at].field }, changed, at };
  });
  return notes
    .sort((a, b) => (a.at === b.at ? 0 : a.at - b.at))
    .map(({ idea, passage, place, changed }) => ({ idea, passage, place, changed }));
}

/** The passages of an idea in story order, each as a note with its scene. */
export function passagesOf(
  story: Story,
  idea: Idea,
): readonly (PassageNote & { readonly scene: Scene })[] {
  const own = new Set(idea.passages.map(({ scene }) => scene));
  return storyOrder(story)
    .filter(({ id }) => own.has(id))
    .flatMap((scene) =>
      // With the others, or it would have another number than in the scene.
      notesOn(story, scene).flatMap((note) => (note.idea.id === idea.id ? { ...note, scene } : [])),
    );
}
