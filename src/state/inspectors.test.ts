import { describe, expect, test } from "vite-plus/test";
import { addChapter, addScene, editChapter, newStory, renameStory } from "../model/story.ts";
import type { Chapter, Story } from "../model/story.ts";
import { changeStory, newHistory } from "./history.ts";
import {
  closeInspector,
  drafted,
  followClick,
  inspect,
  inspectClicked,
  isOvertaken,
  isShown,
  isUnsaved,
  setInspector,
  stillThere,
  turnTo,
  type Inspectors,
} from "./inspectors.ts";

const from = null;

function begin() {
  let story: Story = newStory("Cinderella");
  const ids: string[] = [];
  for (const title of ["Ash", "Snow", "Rose"]) {
    const added = addScene(story, null);
    if (!added.ok) throw new Error(String(added.problem));
    story = {
      ...added.story,
      scenes: added.story.scenes.map((each) =>
        each.id === added.thing.id ? { ...each, title } : each,
      ),
    };
    ids.push(added.thing.id);
  }
  const chapter = addChapter(story, { title: "Storm" });
  return { story: chapter.story, ids, chapter: chapter.thing };
}

const about = (all: Inspectors) => all.map(({ id }) => id);

/** As the page does with a change. */
function changed(story: Story, edit: (story: Story) => Story): Story {
  return changeStory(newHistory(story), edit, 0).story;
}

describe("which are open", () => {
  test("each thing has its own, and the same one is never open twice", () => {
    const { story, ids, chapter } = begin();
    let all = inspect([], story, "scene", ids[0], { from });
    all = inspect(all, story, "scene", ids[1], { from });
    all = inspect(all, story, "chapter", chapter.id, { from });
    expect(about(all)).toEqual([ids[0], ids[1], chapter.id]);
    expect(all.map(({ slot }) => slot)).toEqual([0, 1, 0]);
    const again = inspect(all, story, "scene", ids[0], { from });
    expect(about(again)).toEqual(about(all));
    expect(again.map(({ focusCount }) => focusCount)).toEqual([2, 1, 1]);
    // A place is free again once its window is closed.
    const rest = closeInspector(again, again[0].key);
    expect(inspect(rest, story, "scene", ids[2], { from }).at(-1)?.slot).toBe(0);
  });

  test("only the one that follows goes to what is clicked, and never to what has one", () => {
    const { story, ids } = begin();
    let all = inspect([], story, "scene", ids[0], { from });
    all = inspectClicked(all, story, ids[1], null);
    expect(inspectClicked(all, story, ids[2], null)).toBe(all);
    expect(about(followClick(all, story, ids[2]))).toEqual([ids[0], ids[2]]);
    expect(followClick(all, story, ids[0])).toBe(all);
  });

  test("a click leaves the note behind that was open", () => {
    const { story, ids } = begin();
    let all = inspectClicked([], story, ids[0], null);
    all = setInspector(all, all[0].key, { note: { id: "n", why: "note" } });
    expect(followClick(all, story, ids[0])[0].note).toEqual({ id: "n", why: "note" });
    expect(followClick(all, story, ids[1])[0].note).toBeNull();
  });

  test("another thing in one of them changes only that one, or shows where it is open", () => {
    const { story, ids } = begin();
    let all = inspect([], story, "scene", ids[0], { from });
    all = inspect(all, story, "scene", ids[1], { from });
    expect(about(turnTo(all, story, all[0].key, ids[2]))).toEqual([ids[2], ids[1]]);
    const shown = turnTo(all, story, all[0].key, ids[1]);
    expect(about(shown)).toEqual([ids[0], ids[1]]);
    expect(shown[1].focusCount).toBe(2);
    expect(turnTo(all, story, all[0].key, ids[0])).toBe(all);
    expect(turnTo(all, story, 99, ids[0])).toBe(all);
  });
});

describe("when the story changes", () => {
  test("what is deleted closes its own, and the one that follows waits", () => {
    const { story, ids } = begin();
    let all = inspect([], story, "scene", ids[0], { from });
    all = inspectClicked(all, story, ids[1], null);
    const less = changed(story, (now) => ({ ...now, scenes: [] }));
    expect(stillThere(all, less).map(({ follows }) => follows)).toEqual([true]);
    expect(
      stillThere(
        all,
        changed(story, (now) => renameStory(now, "Ash")),
      ),
    ).toBe(all);
  });

  test("another story shows none, even with the same ids", () => {
    const { story, ids } = begin();
    const all = inspect([], story, "scene", ids[0], { from });
    const copy: Story = { ...story };
    expect(
      isShown(
        all[0],
        changed(story, (now) => renameStory(now, "Ash")),
      ),
    ).toBe(true);
    expect(isShown(all[0], copy)).toBe(false);
    expect(stillThere(all, copy)).toEqual([]);
  });

  test("changes that aren't saved wait for their chapter to come back", () => {
    const { story, chapter } = begin();
    let all = inspect([], story, "chapter", chapter.id, { from });
    all = setInspector(all, all[0].key, { draft: drafted({}, chapter, "title", "Gale") });
    expect(isUnsaved(all[0])).toBe(true);
    const less = changed(story, (now) => ({ ...now, chapters: [] }));
    const waiting = stillThere(all, less);
    expect(waiting).toHaveLength(1);
    expect(isShown(waiting[0], less)).toBe(false);
    expect(stillThere(waiting, less)).toBe(waiting);
    // Back with what was typed, and without taking the focus.
    expect(stillThere(waiting, story)).toBe(waiting);
    expect(waiting[0].draft.title?.to).toBe("Gale");
    expect(waiting[0].focusCount).toBe(0);
  });
});

describe("a draft of a chapter", () => {
  const edited = (story: Story, chapter: Chapter, notes: string) => {
    const done = editChapter(story, chapter.id, { notes });
    if (!done.ok) throw new Error(String(done.problem));
    return done.thing;
  };

  test("holds only what was changed", () => {
    const { chapter } = begin();
    const draft = drafted(drafted({}, chapter, "title", "Gale"), chapter, "notes", "<p>Loud</p>");
    expect(Object.keys(draft)).toEqual(["title", "notes"]);
    expect(Object.keys(drafted(draft, chapter, "title", "Storm"))).toEqual(["notes"]);
  });

  test("says when the same field has changed elsewhere, until that is taken", () => {
    const { story, chapter } = begin();
    const draft = drafted({}, chapter, "notes", "<p>Mine</p>");
    expect(isOvertaken(draft, chapter, "notes")).toBe(false);
    const now = edited(story, chapter, "<p>Theirs</p>");
    expect(isOvertaken(draft, now, "notes")).toBe(true);
    expect(isOvertaken(draft, now, "title")).toBe(false);
    const more = drafted(draft, now, "notes", "<p>Mine too</p>");
    expect(isOvertaken(more, now, "notes")).toBe(true);
    expect(drafted(more, now, "notes", now.notes)).toEqual({});
  });
});
