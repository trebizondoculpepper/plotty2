import { expect, test } from "vite-plus/test";
import { addIdea, mergeIdeas } from "./ideas.ts";
import { isColor, recolor, sharedColor } from "./recolor.ts";
import { addChapter, addScene, newStory, type Story } from "./story.ts";
import type { StoryEdit } from "./story.ts";
import { done } from "../testing/done.ts";

const PINK = "#f6c9c9";
const edited = (edit: StoryEdit<unknown, string>) => done(edit).story;

function withTwoScenes(): Story {
  const { story, thing } = addChapter(newStory(), { title: "Storm" });
  return edited(addScene(edited(addScene(story, thing.id, { title: "Ash" })), null));
}

test("several scenes get a colour together, and lose it again", () => {
  const story = withTwoScenes();
  const ids = story.scenes.map(({ id }) => id);
  const pink = edited(recolor(story, "scenes", ids, PINK));
  expect(pink.scenes.map(({ color }) => color)).toEqual([PINK, PINK]);
  expect(pink.scenes[0]).toEqual({ ...story.scenes[0], color: PINK });
  expect(edited(recolor(pink, "scenes", [ids[1]], null)).scenes[1]).toEqual(story.scenes[1]);
});

test("the colour of a chapter leaves its scenes alone", () => {
  const story = withTwoScenes();
  const pink = edited(recolor(story, "chapters", [story.chapters[1].id], PINK));
  expect(pink.chapters.map(({ color }) => color)).toEqual([null, PINK]);
  expect(pink.scenes).toBe(story.scenes);
});

test("a colour that is there already changes nothing, so that Undo has no step for it", () => {
  const story = withTwoScenes();
  expect(edited(recolor(story, "scenes", [story.scenes[0].id], null))).toBe(story);
  expect(edited(recolor(story, "scenes", [], PINK))).toBe(story);
});

test("what is gone gets no colour", () => {
  const story = withTwoScenes();
  expect(recolor(story, "scenes", [story.scenes[0].id, "gone"], PINK)).toEqual({
    ok: false,
    problem: "missing",
  });
});

test("ideas that are merged have the colour of the first", () => {
  const story = edited(addIdea(edited(addIdea(newStory(), "Fog")), "Ash"));
  const [fog, ash] = story.ideas.map(({ id }) => id);
  const pink = edited(recolor(story, "ideas", [ash], PINK));
  expect(edited(mergeIdeas(pink, [ash, fog])).ideas.at(-1)?.color).toBe(PINK);
  expect(edited(mergeIdeas(pink, [fog, ash])).ideas.at(-1)?.color).toBeNull();
});

test("things share a colour only when all of them have it", () => {
  expect(sharedColor([])).toBeUndefined();
  expect(sharedColor([{ color: PINK }, { color: PINK }])).toBe(PINK);
  expect(sharedColor([{ color: null }, { color: null }])).toBeNull();
  expect(sharedColor([{ color: PINK }, { color: null }])).toBeUndefined();
});

test("a colour has six figures", () => {
  expect(["#d8eed8", "#D8EED8", "#fff", "red", ""].map(isColor)).toEqual([
    true,
    false,
    false,
    false,
    false,
  ]);
});
