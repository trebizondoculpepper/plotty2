// @vitest-environment jsdom
import { expect, test } from "vite-plus/test";
import { EXAMPLES } from "./examples.ts";
import { readStory } from "./storage/readStory.ts";
import { writeStory } from "./storage/writeStory.ts";
import { TEMPLATES } from "./templates.ts";
import { brokenContracts } from "./testing/contracts.ts";
import { done } from "./testing/done.ts";
import { nameFinder } from "./model/findNames.ts";
import { newStory } from "./model/story.ts";
import { addTag, deleteTag, editTag } from "./model/tags.ts";
import { storyFrom } from "./model/template.ts";
import { withUtilityTags } from "./model/utilityTags.ts";

const NAMES = ["Question", "Fix", "Keep", "Star", "Rewrite", "Text"];

test("every start has the six, after its own tags, and keeps them in a file", () => {
  const starts = [
    newStory(),
    ...TEMPLATES.map((template) => storyFrom(template, "")),
    ...EXAMPLES.map(({ read }) => read()),
  ];
  for (const start of starts) {
    const story = withUtilityTags(start);
    expect(story.tags.slice(0, start.tags.length)).toEqual(start.tags);
    const six = story.tags.slice(start.tags.length);
    expect(six.map(({ name }) => name)).toEqual(NAMES);
    expect(six.map(({ icon }) => icon)).toEqual(["?", "!", "✓", "★", "↻", "Aa"]);
    expect(six.every(({ type, description }) => type === "utility" && description !== "")).toBe(
      true,
    );
    expect(story.scenes).toBe(start.scenes);
    expect(brokenContracts(story)).toEqual([]);
    expect(readStory(writeStory(story))).toEqual({ ok: true, story, mistakes: [] });
  }
});

test("a tag that has the name stays as it is, in any capitals and of any type", () => {
  const { story, thing } = done(addTag(newStory(), "sTAR", "character"));
  const { tags } = withUtilityTags(story);
  expect(tags[0]).toBe(thing);
  expect(tags.map(({ name }) => name)).toEqual(["sTAR", ...NAMES.filter((n) => n !== "Star")]);
});

test("each story has its own, and one that is opened again gets none back", () => {
  const one = withUtilityTags(newStory());
  const other = withUtilityTags(newStory());
  const [question, fix] = one.tags;
  const without = done(deleteTag(one, question.id)).story;
  const changed = done(editTag(without, fix.id, { name: "Mend", type: "theme" })).story;
  const again = readStory(writeStory(changed));
  expect(again).toEqual({ ok: true, story: changed, mistakes: [] });
  expect(other.tags.map(({ name }) => name)).toEqual(NAMES);
});

test("their names are never found in a text, and never offered", () => {
  const { story } = done(addTag(withUtilityTags(newStory()), "Starling", "character"));
  const finder = nameFinder(story.tags);
  expect(finder.find("Keep the star. Fix the text? Rewrite the question.")).toEqual([]);
  expect(finder.suggest("sta")?.options.map(({ name }) => name)).toEqual(["Starling"]);
  const star = story.tags.find(({ name }) => name === "Star");
  const person = done(editTag(story, star?.id ?? "", { type: "character" })).story;
  expect(nameFinder(person.tags).find("The star")).toHaveLength(1);
});
