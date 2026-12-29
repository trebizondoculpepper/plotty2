import { expect, test } from "vite-plus/test";
import { moveScenes } from "../model/sceneOrder.ts";
import { addScene, newStory, type Story } from "../model/story.ts";
import { movingWith, moveWords } from "./sceneMoves.ts";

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
