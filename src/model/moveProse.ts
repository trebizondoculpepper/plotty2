import { addNoteOn } from "./ideas.ts";
import { withoutHighlight } from "./passages.ts";
import { addSceneAt } from "./sceneOrder.ts";
import { replace, type RichText, type Scene, type Story, type StoryEdit } from "./story.ts";

/** Some words that are cut out of the main text of a scene. */
export interface Prose {
  /** The whole text as it was, by which it is known whether that is still so. */
  readonly from: RichText;
  readonly moved: RichText;
  readonly rest: RichText;
  /** Whether other words stand before and after them in the text. */
  readonly hasBefore: boolean;
  readonly hasAfter: boolean;
  /** The ideas whose highlights go along, each of them whole. */
  readonly notes: readonly string[];
}

export type ProsePlace =
  | { readonly scene: string; readonly at: "start" | "end" }
  /** A new scene, right after the one that the words are from or unplaced. */
  | { readonly newScene: "after" | "unplaced" }
  /** A new note in the Jotter, on the scene that the words are from. */
  | "jotter";

/** Why words can't go to a place. */
export type ProseProblem = "missing" | "changed" | "there already" | "notes";

/**
 * Moves words out of the main text of a scene, once and with their format. A note on them goes
 * along and stays the same idea. Gives the scene that has the words then.
 */
export function moveProse(
  story: Story,
  sceneId: string,
  { from, moved, rest, notes, hasBefore, hasAfter }: Prose,
  to: ProsePlace,
): StoryEdit<Scene, ProseProblem> {
  const scene = story.scenes.find(({ id }) => id === sceneId);
  if (!scene) return { ok: false, problem: "missing" };
  if (scene.text !== from) return { ok: false, problem: "changed" };
  const cut = notes.reduce(withoutHighlight, { ...scene, text: rest });

  if (to === "jotter") {
    // A note in the Jotter has no passages, so an idea would lose its own.
    if (notes.length > 0) return { ok: false, problem: "notes" };
    const now = { ...story, scenes: replace(story.scenes, cut) };
    const noted = addNoteOn(now, moved, { kind: "scene", id: sceneId });
    return noted.ok ? { ...noted, thing: cut } : { ok: false, problem: "missing" };
  }

  if ("scene" in to && to.scene === sceneId) {
    if (!(to.at === "start" ? hasBefore : hasAfter)) return { ok: false, problem: "there already" };
    const thing = { ...scene, text: to.at === "start" ? moved + rest : rest + moved };
    return { ok: true, story: { ...story, scenes: replace(story.scenes, thing) }, thing };
  }

  const made =
    "newScene" in to
      ? addSceneAt(story, to.newScene === "after" ? { after: sceneId } : { endOf: null })
      : null;
  if (made && !made.ok) return { ok: false, problem: "missing" };
  const now = made?.story ?? story;
  const id = "scene" in to ? to.scene : made?.thing.id;
  const target = now.scenes.find((each) => each.id === id);
  if (!target) return { ok: false, problem: "missing" };
  const isFirst = "scene" in to && to.at === "start";
  const thing = { ...target, text: isFirst ? moved + target.text : target.text + moved };
  const ideas = now.ideas.map((idea) =>
    idea.passages.some((passage) => notes.includes(passage.id))
      ? {
          ...idea,
          passages: idea.passages.map((passage) =>
            notes.includes(passage.id) ? { ...passage, scene: thing.id } : passage,
          ),
        }
      : idea,
  );
  return {
    ok: true,
    story: { ...now, scenes: replace(replace(now.scenes, cut), thing), ideas },
    thing,
  };
}
