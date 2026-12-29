import { expect, test } from "vite-plus/test";
import { moveScenes } from "../model/sceneOrder.ts";
import { done } from "../testing/done.ts";
import { addChapter, addScene, newStory, type Story } from "../model/story.ts";
import { movingWith, moveWords, scenePlaces } from "./sceneMoves.ts";

test("a selected scene takes the others along", () => {
  expect(movingWith("a", ["b", "a"])).toEqual(["b", "a"]);
  expect(movingWith("c", ["b", "a"])).toEqual(["c"]);
});

test("a move is put in words", () => {
  const { story, ids } = ["Ash", "Snow", ""].reduce<{ story: Story; ids: string[] }>(
    ({ story, ids }, title) => {
      const edit = addScene(story, story.chapters[0].id, { title });
      if (!edit.ok) throw new Error(edit.problem);
      return { story: edit.story, ids: [...ids, edit.thing.id] };
    },
    { story: newStory(), ids: [] },
  );
  const move = (moving: string[], spot: Parameters<typeof moveScenes>[2]) => {
    const edit = moveScenes(story, moving, spot);
    return moveWords(story, edit.ok ? edit.story : story, moving);
  };
  expect(move([ids[0]], { after: ids[1] })).toBe(
    "Ash moved: 2 of 3 in Chapter 1. Between Snow and Untitled.",
  );
  expect(move([ids[2]], { endOf: null })).toBe("Untitled moved: 1 of 1 of the unplaced scenes.");
  expect(move([ids[0], ids[1]], { endOf: null })).toBe("2 scenes moved.");
  expect(move([ids[0]], { before: ids[0] })).toBe("Nothing moved.");
});

test("chapters of the same title are told apart by their numbers", () => {
  const story = [1, 2].reduce((now) => addChapter(now).story, newStory());
  const { story: full } = story.chapters.reduce(
    (now, { id }) => done(addScene(now.story, id, { title: "Ash" })),
    { story },
  );
  expect([...scenePlaces(full).values()]).toEqual([
    "1 of 1 in Chapter 1",
    "1 of 1 in Untitled chapter, chapter 2",
    "1 of 1 in Untitled chapter, chapter 3",
  ]);
});
