import { expect, test } from "vite-plus/test";
import { changeWords } from "./changeWords.ts";
import { moveScenes } from "../model/sceneOrder.ts";
import { moveChapter } from "../model/chapters.ts";
import { done } from "../testing/done.ts";
import { addChapter, addScene, newStory, type Story } from "../model/story.ts";
import { chapterMoveWords, movingWith, moveWords, scenePlaces } from "./sceneMoves.ts";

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

test("places in unplaced chapters say so, and those chapters are counted by themselves", () => {
  const blank = newStory();
  const chapter = (id: string, title: string) => ({ id, title, color: null, notes: "" });
  const story: Story = {
    ...blank,
    unplacedChapters: [chapter("u1", "Drafts"), chapter("u2", "Cut"), chapter("u3", "Cut")],
  };
  const { story: full } = ["u1", "u2", "u3", null].reduce(
    (now, id) => done(addScene(now.story, id)),
    { story },
  );
  expect([...scenePlaces(full).values()]).toEqual([
    "1 of 1 in the unplaced Drafts",
    "1 of 1 in the unplaced Cut, chapter 2",
    "1 of 1 in the unplaced Cut, chapter 3",
    "1 of 1 of the unplaced scenes",
  ]);
  const [first] = blank.chapters;
  const { story: out } = done(moveChapter(full, first.id, { after: "u1" }));
  expect(chapterMoveWords(out, first)).toBe("Chapter 1 moved: unplaced chapter 2 of 4.");
  const { story: placed } = done(moveChapter(full, "u1", { before: first.id }));
  expect(chapterMoveWords(placed, story.unplacedChapters[0])).toBe("Drafts moved: chapter 1 of 2.");
  // Undo and Redo say it with the same words.
  expect(changeWords(full, out)).toContain("unplaced chapter 2 of 4");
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
