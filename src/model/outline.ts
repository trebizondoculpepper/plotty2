import { activeIdeas } from "./ideas.ts";
import { storyOrder } from "./sceneOrder.ts";
import { placedIn } from "./placement.ts";
import { lineToMarkdown, linesToMarkdown, toMarkdown } from "./markdown.ts";
import { notesOn } from "./passages.ts";
import { linesOf } from "./richText.ts";
import { WHOLE_BOOK, type RichText, type Scene, type Story, type Tag } from "./story.ts";
import { chapterTitle, sceneTitle, storyTitle } from "./titles.ts";

/** What the outline can show, in the order in which the choices are listed. */
export const OUTLINE_PARTS = [
  "title",
  "chapters",
  "scenes",
  "precis",
  "text",
  "tags",
  "notes",
  "jotter",
  "unplaced",
] as const;
export type OutlinePart = (typeof OUTLINE_PARTS)[number];

/** What is chosen until the author chooses something else. */
export const FIRST_PARTS: readonly OutlinePart[] = ["title", "chapters", "scenes", "precis"];

/** The story as a readable outline in Markdown. Empty when there is nothing to show. */
export function outlineOf(story: Story, parts: readonly OutlinePart[]): string {
  const has = (part: OutlinePart) => parts.includes(part);
  const isPlaced = placedIn(story);
  const unplaced = has("unplaced") ? storyOrder(story).filter((scene) => !isPlaced(scene)) : [];
  const placed = story.chapters.flatMap((chapter) => {
    const scenes = story.scenes.filter((scene) => scene.chapter === chapter.id);
    return [
      ...(has("chapters") ? [`## ${heading(chapterTitle(chapter, story))}`] : []),
      ...(has("jotter") ? jotterList(story, chapter.id) : []),
      ...scenes.flatMap((scene) => sceneBlocks(story, scene, has)),
    ];
  });
  const shown = new Set(
    [...story.scenes.filter(isPlaced), ...unplaced].flatMap(({ tags }) =>
      tags.map(({ tag }) => tag),
    ),
  );
  const synopsis = has("precis") ? toMarkdown(story.synopsis) : "";
  const blocks = [
    ...(has("title") ? [`# ${heading(storyTitle(story))}`] : []),
    ...(synopsis === "" ? [] : [synopsis]),
    ...(has("jotter") ? jotterList(story, WHOLE_BOOK.id) : []),
    ...placed,
    ...(has("tags") ? glossary(story.tags.filter(({ id }) => shown.has(id))) : []),
    ...(unplaced.length > 0 ? ["## Unplaced scenes"] : []),
    ...unplaced.flatMap((scene) => sceneBlocks(story, scene, has)),
  ];
  return blocks.length === 0 ? "" : `${blocks.join("\n\n")}\n`;
}

function sceneBlocks(
  story: Story,
  scene: Scene,
  has: (part: OutlinePart) => boolean,
): readonly string[] {
  const precis = has("precis") ? toMarkdown(scene.precis) : "";
  return [
    ...(has("scenes") ? [`### ${heading(sceneTitle(scene))}`] : []),
    ...(precis === "" ? [] : [precis]),
    ...(has("tags") ? tagList(story, scene) : []),
    ...(has("notes") ? noteList(story, scene) : []),
    ...(has("jotter") ? jotterList(story, scene.id) : []),
    ...(has("text") ? labelled("Text", scene.text) : []),
  ];
}

function tagList(story: Story, scene: Scene): readonly string[] {
  const lines = scene.tags.flatMap(({ tag: id, intensity, role }) => {
    const tag = story.tags.find((each) => each.id === id);
    if (!tag) return [];
    const does = role === "" ? "" : `: ${lineToMarkdown(role)}`;
    return [`- ${lineToMarkdown(tag.name)}, intensity ${intensity}${does}`];
  });
  return lines.length === 0 ? [] : ["**Tags**", lines.join("\n")];
}

function noteList(story: Story, scene: Scene): readonly string[] {
  const lines = notesOn(story, scene).map(({ idea, passage: { words } }) => {
    const passage = `“${lineToMarkdown(words)}”`;
    return `- ${passage}${idea.text === "" ? "" : `:${inList(idea.text)}`}`;
  });
  return lines.length === 0 ? [] : ["**Notes on passages**", lines.join("\n")];
}

/** What the Jotter has on a scene, a chapter or the book, without what is resolved. */
function jotterList(story: Story, id: string): readonly string[] {
  const lines = activeIdeas(story)
    .filter(({ text, belongsTo }) => text !== "" && belongsTo.some((link) => link.id === id))
    .map(({ text }) => `-${inList(text)}`);
  return lines.length === 0 ? [] : ["**Notes**", lines.join("\n")];
}

/** The words of an idea as what follows the sign of a list, or the words before it there. */
function inList(text: RichText): string {
  const note = ideaToMarkdown(text).replace(/\n(?=.)/g, "\n  ");
  // A list only counts as one at the start of a line.
  return `${/^<[ou]l\b/.test(text) ? "\n  " : " "}${note}`;
}

/** Lines without formatting stay close together. */
function ideaToMarkdown(text: RichText): string {
  const plain = linesOf(text);
  return plain === null ? toMarkdown(text) : linesToMarkdown(plain);
}

/** What each tag means. One that says nothing about itself isn't there. */
function glossary(tags: readonly Tag[]): readonly string[] {
  const entries = tags.flatMap(({ name, description }) => {
    const text = toMarkdown(description);
    return text === "" ? [] : [`### ${heading(name)}`, text];
  });
  return entries.length === 0 ? [] : ["## Tags", ...entries];
}

/** A text under a line that says what it is, or nothing without one. */
function labelled(label: string, rich: RichText): readonly string[] {
  const text = toMarkdown(rich);
  return text === "" ? [] : [`**${label}**`, text];
}

/** Signs at the end of a heading would be taken for a part of its format. */
function heading(title: string): string {
  return lineToMarkdown(title).replace(/(?<=^|\s)(#+)$/, "\\$1");
}
