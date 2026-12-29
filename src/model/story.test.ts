import { expect, test } from "vite-plus/test";
import {
  addChapter,
  addScene,
  chapterTitle,
  editChapter,
  editScene,
  newStory,
  renameStory,
  type Story,
  type StoryEdit,
} from "./story.ts";
import { newTagTypes } from "./tagTypes.ts";

function done<Thing>(edit: StoryEdit<Thing>): { story: Story; thing: Thing } {
  if (!edit.ok) throw new Error(`Refused: ${edit.problem}`);
  return edit;
}

const firstChapter = (story: Story) => story.chapters[0].id;

test("a blank story has one chapter, no scenes and the built-in types", () => {
  const story = newStory("Cinder");
  expect(story).toEqual({
    title: "Cinder",
    chapters: [{ id: story.chapters[0].id, title: "Chapter 1", notes: "" }],
    scenes: [],
    tagTypes: newTagTypes(),
    tags: [],
  });
  expect(firstChapter(story)).toMatch(/^[0-9a-z]{6}$/);
  expect(newStory().title).toBe("");
});

test("a new chapter goes at the end, without scenes", () => {
  const before = done(addScene(newStory(), null)).story;
  const { story, thing } = addChapter(before, { title: "The Ball" });
  expect(thing).toEqual({ id: thing.id, title: "The Ball", notes: "" });
  expect(story.chapters.map(({ title }) => title)).toEqual(["Chapter 1", "The Ball"]);
  expect(story.scenes).toEqual(before.scenes);
  expect(addChapter(before).thing.title).toBe("");
});

test("an empty chapter title shows as Untitled chapter", () => {
  expect(chapterTitle({ title: "" })).toBe("Untitled chapter");
  expect(chapterTitle({ title: "  " })).toBe("Untitled chapter");
  expect(chapterTitle({ title: "The Ball" })).toBe("The Ball");
});

test("a new scene has a title and a prompt, and nothing else", () => {
  const story = newStory();
  const { thing } = done(addScene(story, firstChapter(story)));
  expect(thing).toEqual({
    id: thing.id,
    chapter: firstChapter(story),
    title: "New Card",
    prompt: "What change turns the plot?",
    precis: "",
    text: "",
    notes: "",
    tags: [],
  });
});

test("a placed scene belongs to its chapter, and an unplaced one to none", () => {
  const two = addChapter(newStory());
  const placed = done(addScene(two.story, two.thing.id, { title: "Midnight" }));
  const unplaced = done(addScene(placed.story, null, { title: "The Gift" }));
  expect(unplaced.story.scenes.map(({ title, chapter }) => [title, chapter])).toEqual([
    ["Midnight", two.thing.id],
    ["The Gift", null],
  ]);
});

test("a scene can't be put in a chapter that the story doesn't have", () => {
  expect(addScene(newStory(), firstChapter(newStory()))).toEqual({ ok: false, problem: "missing" });
});

test("editing a scene keeps its id, its chapter, its place and its other words", () => {
  const start = newStory();
  const first = done(addScene(start, firstChapter(start), { title: "The Gift", notes: "early" }));
  const second = done(addScene(first.story, null));
  const written = done(editScene(second.story, first.thing.id, { precis: "<p>Slippers.</p>" }));
  const renamed = done(editScene(written.story, first.thing.id, { title: "", prompt: "Why?" }));
  expect(renamed.story.scenes).toEqual([
    { ...first.thing, title: "", prompt: "Why?", precis: "<p>Slippers.</p>" },
    second.thing,
  ]);
});

test("the précis and the main text are kept apart", () => {
  const { story, thing } = done(addScene(newStory(), null, { precis: "a", text: "b" }));
  expect(done(editScene(story, thing.id, { precis: "c" })).thing).toMatchObject({
    precis: "c",
    text: "b",
  });
  expect(done(editScene(story, thing.id, { text: "" })).thing).toMatchObject({
    precis: "a",
    text: "",
  });
});

test("editing a chapter keeps its id, its place and its scenes", () => {
  const { story } = addChapter(newStory(), { title: "The Ball", notes: "loud" });
  const id = firstChapter(story);
  const withScene = done(addScene(story, id));
  const edited = done(editChapter(withScene.story, id, { title: "At Home" }));
  expect(edited.story.chapters).toEqual([{ id, title: "At Home", notes: "" }, story.chapters[1]]);
  expect(edited.story.scenes).toEqual([withScene.thing]);
  expect(done(editChapter(story, story.chapters[1].id, { notes: "" })).thing.title).toBe(
    "The Ball",
  );
});

test("an edit can't change an id or the chapter of a scene", () => {
  const { story, thing } = done(addScene(newStory(), null));
  const sneaky = { id: "x", chapter: "y", title: "Changed" };
  expect(done(editScene(story, thing.id, sneaky)).thing).toEqual({ ...thing, title: "Changed" });
  const chapter = story.chapters[0];
  expect(done(editChapter(story, chapter.id, sneaky)).thing).toEqual({
    ...chapter,
    title: "Changed",
  });
});

test("a scene or a chapter that isn't in the story can't be edited", () => {
  const refused = { ok: false, problem: "missing" };
  expect(editScene(newStory(), "x9", { title: "A" })).toEqual(refused);
  expect(editChapter(newStory(), "x9", { title: "A" })).toEqual(refused);
});

test("every id in a story is different", () => {
  let story = newStory();
  for (let i = 0; i < 50; i++) {
    story = addChapter(story).story;
    story = done(addScene(story, i % 2 ? firstChapter(story) : null)).story;
  }
  const ids = [...story.chapters, ...story.scenes, ...story.tagTypes].map(({ id }) => id);
  expect(new Set(ids).size).toBe(51 + 50 + 8);
});

test("an edit leaves the story it started from as it was", () => {
  const start = newStory("Cinder");
  const { story, thing } = done(addScene(start, null));
  const copy = structuredClone(story);
  done(editScene(story, thing.id, { title: "Changed" }));
  done(editChapter(story, firstChapter(story), { title: "Changed" }));
  addChapter(story);
  expect(story).toEqual(copy);
  expect(start.scenes).toEqual([]);
});

test("renaming the story changes only its title", () => {
  const { story } = done(addScene(newStory("Slippers"), null));
  expect(renameStory(story, "The Ball")).toEqual({ ...story, title: "The Ball" });
});
