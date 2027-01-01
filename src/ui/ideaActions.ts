import {
  addIdeaToScene,
  addNoteOn,
  eachIdea,
  endBelonging,
  linkToStory,
  promoteToScene,
  promoteToTag,
  relateParts,
  type NoteTarget,
} from "../model/ideas.ts";
import { linkPassage, unlinkPassage, type Passage, type PassageField } from "../model/passages.ts";
import type { Belonging, Idea, IdeaType, RichText, Story } from "../model/story.ts";
import { tagType } from "../model/tagTypes.ts";
import { sceneTitle } from "../model/titles.ts";
import { count } from "../reports/reports.ts";
import { attempt } from "../state/attempt.ts";
import type { ViewProps } from "../view.ts";

type Change = ViewProps["change"];

/** Makes an unplaced scene of each idea. Like the others, it gives the words that say it. */
export function toScenes(story: Story, change: Change, ids: readonly string[]): string | null {
  const edit = attempt(story, change, (now) => eachIdea(now, ids, promoteToScene));
  if (!edit.ok) return null;
  return ids.length === 1
    ? `New unplaced scene made: ${sceneTitle(edit.thing[0])}`
    : `${ids.length} new unplaced scenes made.`;
}

/** Makes a tag of an idea, or links it to the one that has its name. */
export function toTag(story: Story, change: Change, id: string): string | null {
  const edit = attempt(story, change, (now) => promoteToTag(now, id));
  if (!edit.ok) return null;
  const isNew = edit.story.tags.length > story.tags.length;
  const { name, type } = edit.thing;
  const typeName = tagType(type).name;
  if (isNew) return `New tag made: ${name}. Its type is ${typeName}.`;
  const idea = story.ideas.find((each) => each.id === id);
  const stays = !idea || idea.type === type ? "" : ` The idea stays ${tagType(idea.type).name}.`;
  return `Linked to the tag: ${name}. Its type is ${typeName}.${stays}`;
}

/** Adds the words of ideas to a scene. */
export function addToScene(
  story: Story,
  change: Change,
  scene: string,
  ids: readonly string[],
): string | null {
  const edit = attempt(story, change, (now) =>
    eachIdea(now, ids, (each, id) => addIdeaToScene(each, id, scene)),
  );
  if (!edit.ok) return null;
  const title = sceneTitle(edit.thing[0]);
  return ids.length === 1 ? `Added to ${title}` : `${ids.length} ideas added to ${title}`;
}

/** Saves a note on a scene, a chapter, the book or a tag, wherever it was written. Gives its idea. */
export function addNoteTo(
  story: Story,
  change: Change,
  words: RichText,
  target: NoteTarget,
): Idea | null {
  const edit = attempt(story, change, (now) => addNoteOn(now, words, target));
  if (!edit.ok) return null;
  count("jotter.add");
  return edit.thing;
}

/** Makes one idea that is linked to several scenes and chapters. Says whether it was done. */
export function relate(
  story: Story,
  change: Change,
  words: RichText,
  type: IdeaType,
  links: readonly Belonging[],
): boolean {
  const { ok } = attempt(story, change, (now) => relateParts(now, words, type, links));
  if (ok) count("idea.relate");
  return ok;
}

/** Ends a direct link, from either side. The idea and the scene or chapter stay. Says whether it was done. */
export function unlinkDirectly(story: Story, change: Change, id: string, thing: string): boolean {
  const { ok } = attempt(story, change, (now) => endBelonging(now, id, thing));
  if (ok) count("idea.unlink");
  return ok;
}

/** Links an idea that is there to a scene or chapter, from either side. Says whether it was done. */
export function linkDirectly(story: Story, change: Change, id: string, link: Belonging): boolean {
  const { ok } = attempt(story, change, (now) => linkToStory(now, id, link));
  if (ok) count(`idea.belong.${link.kind}`);
  return ok;
}

/** Makes an idea that is there the note on some words of a scene. Gives the id of the passage. */
export function linkToPassage(
  story: Story,
  change: Change,
  id: string,
  scene: string,
  field: PassageField,
  passage: Passage,
): string | null {
  const edit = attempt(story, change, (now) => linkPassage(now, id, scene, field, passage));
  if (!edit.ok) return null;
  count("note.link");
  return edit.thing.id;
}

/** Ends the link of an idea to a passage. The idea and the words stay. Says whether it was done. */
export function unlinkFromPassage(story: Story, change: Change, passage: string): boolean {
  const { ok } = attempt(story, change, (now) => unlinkPassage(now, passage));
  if (ok) count("note.unlink");
  return ok;
}
