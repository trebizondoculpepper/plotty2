import { describe, expect, test } from "vite-plus/test";
import { addChapter, addScene, newStory } from "../model/story.ts";
import { done } from "../testing/done.ts";
import {
  arrived,
  drafted,
  inspect,
  openAnother,
  setInspector,
  turnFollowing,
  turnKept,
} from "./inspectors.ts";
import { changeStory, newHistory } from "./history.ts";
import {
  inspectAlone,
  inspectClickedAlone,
  keepOnly,
  onlyOne,
  onlyOneOpen,
  withoutDraft,
  wouldLose,
} from "./singleInspector.ts";

const from = null;

function begin() {
  let { story } = addChapter(newStory("Cinderella"));
  for (const title of ["Ash", "Snow"]) story = done(addScene(story, null, { title })).story;
  const [ash, snow] = story.scenes.map(({ id }) => id);
  return { story, ash, snow, chapter: story.chapters[0] };
}

const changed = (chapter: ReturnType<typeof begin>["chapter"]) => ({
  draft: drafted({}, chapter, "title", "Thunder"),
});

describe("one Inspector at a time", () => {
  test("what is opened takes the place of what was there, also of another kind", () => {
    const { story, ash, snow, chapter } = begin();
    let all = inspectAlone([], story, "scene", ash, { from, side: "left" });
    all = turnKept(arrived(all, "text"), 1, "text");
    all = inspectAlone(all, story, "chapter", chapter.id, { from, side: "right" });
    expect(all).toMatchObject([{ key: 1, kind: "chapter", id: chapter.id, side: "left" }]);
    // It floats where it floated as a Scene Inspector.
    expect(all[0]).toMatchObject({ standsAs: "scene", slot: 0 });
    expect(all[0]).toMatchObject({ isKept: true, focusCount: 2 });
    all = arrived(inspectAlone(turnKept(all, 1, "text"), story, "scene", snow, { from }), "wheel");
    expect(all).toMatchObject([{ id: snow, views: ["wheel"] }]);
    // The same thing in another view shows in both.
    all = arrived(inspectAlone(all, story, "scene", snow, { from }), "text");
    expect(all).toMatchObject([{ id: snow, views: ["wheel", "text"] }]);
  });

  test("it follows on to things of its kind only", () => {
    const { story, ash, snow, chapter } = begin();
    let all = turnFollowing(inspectAlone([], story, "scene", ash, { from }), 1);
    all = inspectAlone(all, story, "scene", snow, { from });
    expect(all).toMatchObject([{ id: snow, follows: true }]);
    all = inspectAlone(all, story, "chapter", chapter.id, { from });
    expect(all).toMatchObject([{ follows: false }]);
    all = inspectClickedAlone(all, story, ash, from, {});
    expect(all).toMatchObject([{ kind: "scene", id: ash, follows: true }]);
    expect(inspectClickedAlone([], story, null, from, {})).toMatchObject([
      { id: null, follows: true },
    ]);
  });

  test("of two about the same thing one closes, since both have the same changes", () => {
    const { story, chapter } = begin();
    const one = inspect([], story, "chapter", chapter.id, { from });
    const both = openAnother(one, story, 1, { from });
    expect(onlyOneOpen(both, story).map(({ key }) => key)).toEqual([2]);
    const typed = setInspector(both, 1, changed(chapter));
    expect(onlyOneOpen(typed, story)).toMatchObject([{ key: 2, ...changed(chapter) }]);
  });

  test("changes that aren’t saved are named before they go", () => {
    const { story, ash, chapter } = begin();
    const all = inspectAlone([], story, "chapter", chapter.id, { from });
    const wanted = { kind: "scene", id: ash } as const;
    expect(wouldLose([], story, wanted)).toBe(false);
    expect(wouldLose(all, story, wanted)).toBe(false);
    const held = setInspector(all, 1, changed(chapter));
    expect(wouldLose(held, story, wanted)).toBe(true);
    expect(wouldLose(held, story, { kind: "chapter", id: chapter.id })).toBe(false);
    expect(wouldLose(withoutDraft(held, held[0]), story, wanted)).toBe(false);
    // Given up, they go to nothing else.
    expect(inspectAlone(held, story, "scene", ash, { from })[0].draft).toEqual({});
  });

  test("one with changes that comes back shows first, and none with changes is closed", () => {
    const { story, ash, snow, chapter } = begin();
    let all = setInspector(
      inspect([], story, "chapter", chapter.id, { from }),
      1,
      changed(chapter),
    );
    all = inspect(all, story, "scene", ash, { from });
    expect(onlyOne(all, story)).toMatchObject({ id: chapter.id });
    expect(onlyOneOpen(all, story)).toMatchObject([{ id: chapter.id }]);
    // Without its chapter it waits, and the scene shows.
    const without = changeStory(newHistory(story), (now) => ({ ...now, chapters: [] }), 0).story;
    expect(onlyOne(all, without)).toMatchObject({ id: ash });
    expect(onlyOneOpen(all, without)).toBe(all);
    expect(keepOnly(all, without, 2)).toHaveLength(2);

    const three = inspect(all, story, "scene", snow, { from });
    expect(keepOnly(three, story, 2)).toMatchObject([{ id: ash, isComing: true }]);
  });
});
