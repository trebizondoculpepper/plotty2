import { expect, test } from "vite-plus/test";
import { moveScenes } from "../model/sceneOrder.ts";
import { addScene, deleteScenes, newStory, renameStory, type Story } from "../model/story.ts";
import { linkTag } from "../model/tagLinks.ts";
import { addTag, deleteTag, editTag } from "../model/tags.ts";
import { attempt } from "./attempt.ts";
import {
  changeStory,
  newHistory,
  ofThisBook,
  redo,
  replaceStory,
  restoredHistory,
  undo,
  type History,
} from "./history.ts";
import { done } from "../testing/done.ts";

const rename = (title: string) => (story: Story) => renameStory(story, title);

/** One change every two seconds. */
function changed(history: History, ...edits: ((story: Story) => Story)[]): History {
  return edits.reduce((now, edit, i) => changeStory(now, edit, (i + 1) * 2000), history);
}

const start = newHistory(newStory("A"));

test("undo and redo go through the changes one by one", () => {
  const three = changed(start, rename("B"), rename("C"));
  const two = undo(three);
  const one = undo(two);
  expect([three, two, one].map(({ story }) => story.title)).toEqual(["C", "B", "A"]);
  expect(one.story).toBe(start.story);
  expect(redo(one).story).toBe(two.story);
  expect(redo(redo(one)).story).toBe(three.story);
});

test("undo and redo with nothing to do change nothing", () => {
  expect(undo(start)).toBe(start);
  expect(redo(start)).toBe(start);
});

test("an edit that changes nothing is no step, and keeps what can be redone", () => {
  const undone = undo(changed(start, rename("B")));
  expect(changeStory(undone, (story) => story, 9000)).toBe(undone);
});

test("a change after undo clears what could be redone", () => {
  const history = changed(undo(changed(start, rename("B"))), rename("C"));
  expect(redo(history)).toBe(history);
  expect(undo(history).story.title).toBe("A");
});

test("changes less than 0.7 seconds apart are one step, however many", () => {
  let history = start;
  for (const [i, title] of ["B", "C", "D"].entries()) {
    history = changeStory(history, rename(title), 1000 + i * 699);
  }
  expect(undo(history).story.title).toBe("A");
  expect(redo(undo(history)).story.title).toBe("D");
});

test("changes 0.7 seconds apart are two steps", () => {
  const history = changeStory(changeStory(start, rename("B"), 1000), rename("C"), 1700);
  expect(undo(history).story.title).toBe("B");
});

test("a change that stands alone is a step of its own, whatever comes right before or after it", () => {
  const alone = changeStory(changeStory(start, rename("B"), 1000), rename("C"), 1001, true);
  const after = changeStory(alone, rename("D"), 1002);
  expect(undo(after).story.title).toBe("C");
  expect(undo(undo(after)).story.title).toBe("B");
});

test("a change right after undo or redo is a step of its own", () => {
  const two = changeStory(changeStory(start, rename("B"), 1000), rename("C"), 3000);
  expect(undo(changeStory(undo(two), rename("D"), 3100)).story.title).toBe("B");
  expect(undo(changeStory(redo(undo(two)), rename("D"), 3100)).story.title).toBe("C");
});

test("every change can be undone and done again, however many there were", () => {
  const names = Array.from({ length: 1500 }, (_, i) => rename(`${i + 1}`));
  let history = changed(start, ...names);
  const last = history.story;
  while (undo(history) !== history) history = undo(history);
  expect(history.story).toBe(start.story);
  expect(history.future).toHaveLength(1500);
  while (redo(history) !== history) history = redo(history);
  expect(history.story).toBe(last);
});

test("only the book that is open counts as its history", () => {
  const first = changed(start, rename("B"));
  const other = replaceStory(first, newStory("Other"));
  const edited = changeStory(other, rename("Other one"), 9000);
  expect(ofThisBook(edited)).toEqual({ stories: [other.story, edited.story], at: 1 });
  expect(ofThisBook(undo(undo(edited)))).toEqual({ stories: [start.story, first.story], at: 1 });
});

test("a story that was open before has its own steps first, and then the story before it", () => {
  const before = changed(start, rename("B"));
  const [one, two, three] = ["1", "2", "3"].map((title) => newStory(title));
  const own = restoredHistory([one, two, three], 1);
  const opened = replaceStory(before, two, own);
  expect(undo(opened).story).toBe(one);
  expect(redo(opened).story).toBe(three);
  expect(ofThisBook(opened)).toEqual({ stories: [one, two, three], at: 1 });
  expect(undo(undo(opened)).story).toBe(before.story);
  expect(redo(undo(undo(opened))).story).toBe(one);
});

test("moving several scenes is one step, and undo restores their order and chapters", () => {
  const one = done(addScene(start.story, start.story.chapters[0].id));
  const two = done(addScene(one.story, start.story.chapters[0].id));
  const { story } = done(addScene(two.story, null));
  const ids = [one.thing.id, two.thing.id];
  const moved = changed(
    newHistory(story),
    (now) => done(moveScenes(now, ids, { endOf: null })).story,
  );
  expect(moved.story.scenes.map(({ chapter }) => chapter)).toEqual([null, null, null]);
  expect(undo(moved).story).toBe(story);
});

test("changing the type of a tag or deleting it is one step, and undo restores every tag and link", () => {
  const scene = done(addScene(start.story, null));
  const gun = done(addTag(scene.story, "Gun", "thing"));
  const { story } = done(linkTag(gun.story, scene.thing.id, gun.thing.id, { role: "fired" }));

  const typed = changed(
    newHistory(story),
    (now) => done(editTag(now, gun.thing.id, { type: "macguffin" })).story,
  );
  expect(typed.story.tags[0].type).toBe("macguffin");
  expect(undo(typed).story).toBe(story);
  expect(redo(undo(typed)).story).toBe(typed.story);

  const deleted = changed(newHistory(story), (now) => done(deleteTag(now, gun.thing.id)).story);
  expect(deleted.story.scenes[0].tags).toEqual([]);
  expect(undo(deleted).story).toBe(story);
});

test("the result of an edit is the very story that the history then holds", () => {
  const { story } = done(addScene(done(addScene(start.story, null)).story, null));
  let history = newHistory(story);
  const change = (edit: (now: Story) => Story) => void (history = changeStory(history, edit, 0));
  const edit = attempt(story, change, (now) => deleteScenes(now, [now.scenes[0].id]));
  expect(edit.ok && edit.story === history.story).toBe(true);
});

test("a deleted unplaced scene leaves its gap on the wheel, and undo brings the arrangement back", () => {
  const { story } = done(addScene(done(addScene(start.story, null)).story, null));
  const [first, second] = story.scenes;
  const deleted = changed(newHistory(story), (now) => done(deleteScenes(now, [first.id])).story);
  expect(deleted.story.scenes).toEqual([{ ...second, angle: 21 }]);
  expect(undo(deleted).story).toBe(story);
});

test("another story is a step of its own, right after a change and right before one", () => {
  const typed = changeStory(start, rename("B"), 1000);
  const loaded = replaceStory(typed, newStory("Other"));
  const edited = changeStory(loaded, rename("Other one"), 1001);
  expect(undo(edited).story).toBe(loaded.story);
  expect(undo(undo(edited)).story).toBe(typed.story);
  expect(undo(undo(undo(edited))).story).toBe(start.story);
  expect(replaceStory(undo(edited), newStory()).future).toEqual([]);
});
