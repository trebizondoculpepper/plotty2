import { cleanRichText } from "./cleanRichText.ts";
import { freeSpot } from "./ideaBoard.ts";
import { toPlainText } from "./richText.ts";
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
  const isSource = old.about?.checked !== undefined;
  const about = { scene: scene.id, passage: words, ...(isSource && { checked: words }) };
  const thing: Idea = { ...old, about };
  const bare = withoutHighlight(scene, id);
  const scenes = replace(story.scenes, { ...bare, [field]: highlighted(id) });
  return { ok: true, story: { ...story, scenes, ideas: replace(story.ideas, thing) }, thing };
}

/** Says whether a note is a source, whose passage has to stay as it was quoted. */
export function setSource(story: Story, id: string, isSource: boolean): StoryEdit<Idea> {
  const old = story.ideas.find((idea) => idea.id === id);
  if (!old?.about) return { ok: false, problem: "missing" };
  const { scene, passage } = old.about;
  const thing: Idea = {
    ...old,
    about: { scene, passage, ...(isSource && { checked: old.about.checked ?? passage }) },
  };
  return { ok: true, story: { ...story, ideas: replace(story.ideas, thing) }, thing };
}

/** Remembers that the words of a source are right as they are now. What was quoted stays. */
export function markChecked(story: Story, id: string): StoryEdit<Idea> {
  const old = story.ideas.find((idea) => idea.id === id);
  const scene = story.scenes.find((each) => each.id === old?.about?.scene);
  const checked = scene && passageIn(scene, id);
  if (!old?.about || old.about.checked === undefined || checked === undefined || checked === null)
    return { ok: false, problem: "missing" };
  const thing: Idea = { ...old, about: { ...old.about, checked } };
  return { ok: true, story: { ...story, ideas: replace(story.ideas, thing) }, thing };
}

/** The words that the highlight of an idea has now, or null when it is gone. */
function passageIn(scene: Scene, idea: string): string | null {
  const field = PASSAGE_FIELDS.find((each) => highlightsIn(scene[each]).includes(idea));
  if (field === undefined) return null;
  const open: (string | undefined)[] = [];
  // It can be in several parts, with other highlights around or inside it.
  const parts = [...scene[field].matchAll(/<mark(?: data-n="([\w-]+)")?[^>]*>|<[^>]*>|[^<]+/g)].map(
    ([part, id]) => {
      if (part.startsWith("<mark")) open.push(id);
      else if (part === "</mark>") open.pop();
      else if (part === "<br>" || /^<\/(?:p|li)>$/.test(part)) return " ";
      else if (!part.startsWith("<") && open.includes(idea)) return part;
      return "";
    },
  );
  return evenly(toPlainText(parts.join("")));
}

/** Words without what only sets them apart. */
const evenly = (words: string) => words.replace(/\s+/g, " ").trim();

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

/** The ideas with a highlight in a scene, also the resolved ones, whose highlights don't show. */
export function highlightIds({ ideas }: Pick<Story, "ideas">, scene: string): readonly string[] {
  return ideas.filter(({ about }) => about?.scene === scene).map(({ id }) => id);
}

/**
 * The notes on a scene by the places of their passages, without the resolved ones unless they are
 * asked for too. Those whose passage is gone are last.
 */
export function notesOn(
  story: Pick<Story, "ideas">,
  scene: Scene,
  which: "active" | "all" = "active",
): readonly PassageNote[] {
  const own = story.ideas.filter(
    ({ about, where }) => about?.scene === scene.id && (which === "all" || where === "board"),
  );
  const ids = new Set(own.map(({ id }) => id));
  const found = PASSAGE_FIELDS.flatMap((field) =>
    highlightsIn(scene[field]).flatMap((id) => (ids.has(id) ? [{ id, field }] : [])),
  );
  const notes = own.map((idea): PassageNote & { readonly at: number } => {
    const at = found.findIndex(({ id }) => id === idea.id);
    if (at < 0) return { idea, place: null, changed: null, at: Infinity };
    const checked = idea.about?.checked;
    const words = checked === undefined ? null : passageIn(scene, idea.id);
    const changed = checked !== undefined && words !== evenly(checked) ? words : null;
    return { idea, place: { number: at + 1, field: found[at].field }, changed, at };
  });
  return notes
    .sort((a, b) => (a.at === b.at ? 0 : a.at - b.at))
    .map(({ idea, place, changed }) => ({ idea, place, changed }));
}
