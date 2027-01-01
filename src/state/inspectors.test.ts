import { describe, expect, test } from "vite-plus/test";
import { addChapter, addScene, editChapter, newStory, renameStory } from "../model/story.ts";
import type { Chapter, Story } from "../model/story.ts";
import { adviceId, chooseGuide, type GuidePlace } from "../model/guide.ts";
import { addIdea, reopenIdea, resolveIdeas } from "../model/ideas.ts";
import { done } from "../testing/done.ts";
import { changeStory, newHistory } from "./history.ts";
import {
  arrived,
  awaitedBy,
  bringForward,
  onTop,
  countAbove,
  closeInspector,
  dockedIn,
  float,
  drafted,
  followClick,
  goOn,
  hasTwin,
  inspect,
  inspectClicked,
  isIn,
  isOvertaken,
  isShown,
  isUnsaved,
  openAnother,
  openTool,
  setInspector,
  stillThere,
  turnFollowing,
  turnKept,
  turnTo,
  viewOf,
  type Inspectors,
} from "./inspectors.ts";
import { inspectAlone, keepOnly, onlyOne, onlyOneOpen } from "./singleInspector.ts";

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
    expect(about(inspectClicked(all, story, ids[2], null))).toEqual([ids[0], ids[2]]);
    expect(about(followClick(all, story, "scene", ids[2]))).toEqual([ids[0], ids[2]]);
    expect(followClick(all, story, "scene", ids[0])).toBe(all);
  });

  test("of each kind one follows at most, and goes to nothing of another kind", () => {
    const { story, ids, chapter } = begin();
    let all = inspectClicked([], story, ids[0], null);
    all = inspect(all, story, "scene", ids[1], { from });
    all = inspect(all, story, "chapter", chapter.id, { from });
    all = turnFollowing(turnFollowing(all, all[1].key), all[2].key);
    expect(all.map(({ follows }) => follows)).toEqual([false, true, true]);
    all = followClick(all, story, "scene", ids[2]);
    expect(about(all)).toEqual([ids[0], ids[2], chapter.id]);
    all = turnFollowing(all, all[1].key);
    expect(followClick(all, story, "scene", ids[1])).toBe(all);
    // It stays with that, so opening it again only shows it.
    expect(about(inspect(all, story, "scene", ids[2], { from }))).toEqual(about(all));
    expect(turnFollowing(all, 99)).toBe(all);
  });

  test("one that waits for a scene closes when another is to follow", () => {
    const { story, ids } = begin();
    let all = inspectClicked([], story, null, null);
    all = inspect(all, story, "scene", ids[0], { from });
    all = stillThere(turnFollowing(all, all[1].key), story);
    expect(all).toMatchObject([{ id: ids[0], follows: true }]);
  });

  test("changes that aren’t saved keep one from following until they are saved", () => {
    const { story: first, chapter } = begin();
    const [rose, snow] = ["Rose", "Snow"].map((title) => ({ ...chapter, id: title, title }));
    const story = { ...first, chapters: [...first.chapters, rose, snow] };
    let all = turnFollowing(inspect([], story, "chapter", chapter.id, { from }), 1);
    const draft = drafted({}, chapter, "title", "Thunder");
    all = followClick(setInspector(all, 1, { draft }), story, "chapter", "Rose");
    expect(about(all)).toEqual([chapter.id]);
    expect(awaitedBy(all, story, all[0])).toBe("Rose");
    const gone = goOn(all, story, 1);
    expect(gone).toMatchObject([{ id: "Rose", awaited: null }]);
    expect(gone[0].draft).toEqual({});
    // Back at its own, without changes, or open elsewhere, it waits for none.
    const back = followClick(all, story, "chapter", chapter.id);
    expect(awaitedBy(back, story, back[0])).toBeNull();
    const without = setInspector(all, 1, { draft: {} });
    expect(goOn(without, story, 1)).toBe(without);
    const open = inspect(all, story, "chapter", "Rose", { from });
    expect(awaitedBy(open, story, open[0])).toBeNull();
    // Selected where another view has an Inspector for it, that is what the author wants now.
    const chosen = followClick(open, story, "chapter", "Rose", ({ key }) => key === 1);
    expect(chosen).toMatchObject([
      { id: chapter.id, awaited: null },
      { id: "Rose", isComing: true },
    ]);
    // While it is in another view it goes on waiting for the first.
    expect(followClick(open, story, "chapter", "Rose", ({ key }) => key === 2)).toBe(open);
    // In another story it waits for its own to come back, and nothing there changes it.
    const other = begin().story;
    const kept = stillThere(all, other);
    expect(about(kept)).toEqual([chapter.id]);
    expect(followClick(kept, other, "chapter", chapter.id)).toBe(kept);
    const atSnow = followClick(without, story, "chapter", "Snow");
    expect(about(atSnow)).toEqual(["Snow"]);
    // What was typed can be in the story by another way. It isn’t taken along to another chapter.
    const stale = setInspector(atSnow, 1, { draft: { title: { from: "Frost", to: "Snow" } } });
    const moved = followClick(stale, story, "chapter", "Rose");
    expect(about(moved)).toEqual(["Rose"]);
    expect(moved[0].draft).toEqual({});
    // Opened where it was changed, it shows that, and takes the changes to no other chapter.
    const changed = setInspector(atSnow, 1, { draft: drafted({}, snow, "title", "Ice") });
    const again = inspect(changed, story, "chapter", "Snow", { from });
    expect(again).toMatchObject([{ id: "Snow", draft: changed[0].draft, was: null }]);
  });

  test("a new one opens where it is told, and one that is open stays there", () => {
    const { story, ids } = begin();
    const left = { side: "left", floats: false } as const;
    let all = inspectClicked([], story, ids[0], null, left);
    all = inspect(all, story, "scene", ids[1], { from, side: "right", floats: true });
    expect(all).toMatchObject([left, { side: "right", floats: true }]);
    all = inspect(all, story, "scene", ids[1], { from, ...left });
    all = inspectClicked(all, story, ids[2], from, { floats: true });
    expect(all).toMatchObject([left, { side: "right", floats: true }]);
  });

  test("a click leaves the note behind that was open", () => {
    const { story, ids } = begin();
    let all = inspectClicked([], story, ids[0], null);
    all = setInspector(all, all[0].key, { note: { id: "n", why: "note" } });
    expect(followClick(all, story, "scene", ids[0])[0].note).toEqual({ id: "n", why: "note" });
    expect(followClick(all, story, "scene", ids[1])[0].note).toBeNull();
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

describe("in which view they are", () => {
  const seen = (all: Inspectors, view: string) => about(all.filter((each) => isIn(each, view)));

  test("each stays where it was opened, and opened elsewhere it is there too", () => {
    const { story, ids } = begin();
    let all = arrived(inspect([], story, "scene", ids[0], { from }), "text");
    expect(arrived(all, "wheel")).toBe(all);
    all = arrived(inspect(all, story, "scene", ids[1], { from }), "wheel");
    expect(seen(all, "text")).toEqual([ids[0]]);
    expect(seen(all, "wheel")).toEqual([ids[1]]);
    all = arrived(inspect(all, story, "scene", ids[0], { from }), "wheel");
    expect(all).toHaveLength(2);
    expect(seen(all, "text")).toEqual([ids[0]]);
    expect(seen(all, "wheel")).toEqual([ids[0], ids[1]]);
  });

  test("without a view none has arrived", () => {
    const { story, ids } = begin();
    const all = arrived(inspect([], story, "scene", ids[0], { from }), undefined);
    expect(isIn(all[0], undefined)).toBe(false);
    expect(seen(arrived(all, "text"), "text")).toEqual([ids[0]]);
  });

  test("one that is kept is in all, and then only where it was let go", () => {
    const { story, ids } = begin();
    let all = arrived(inspect([], story, "scene", ids[0], { from }), "text");
    all = arrived(inspect(all, story, "scene", ids[1], { from }), "text");
    all = turnKept(all, all[0].key, "text");
    expect(seen(all, "wheel")).toEqual([ids[0]]);
    all = turnKept(all, all[0].key, "wheel");
    expect(seen(all, "wheel")).toEqual([ids[0]]);
    expect(seen(all, "text")).toEqual([ids[1]]);
  });

  test("a click brings the one that its scene has elsewhere, if one that follows is in sight", () => {
    const { story, ids } = begin();
    const other = arrived(inspect([], story, "scene", ids[0], { from }), "text");
    const onWheel = (each: Inspectors[number]) => isIn(each, "wheel");
    expect(followClick(other, story, "scene", ids[0], onWheel)).toBe(other);
    let all = arrived(inspectClicked(other, story, ids[1], null), "wheel");
    all = arrived(followClick(all, story, "scene", ids[0], onWheel), "wheel");
    expect(seen(all, "wheel")).toEqual([ids[0], ids[1]]);
    expect(followClick(all, story, "scene", ids[0], onWheel)).toBe(all);
  });

  test("one that follows stays as it was left while another view is open", () => {
    const { story, ids } = begin();
    const all = arrived(inspectClicked([], story, ids[0], null), "text");
    expect(about(followClick(all, story, "scene", ids[1], (each) => isIn(each, "wheel")))).toEqual([
      ids[0],
    ]);
    expect(about(followClick(all, story, "scene", ids[1], (each) => isIn(each, "text")))).toEqual([
      ids[1],
    ]);
    expect(about(inspectClicked(all, story, ids[1], null))).toEqual([ids[1]]);
  });

  test("in another story the one that follows isn’t kept, and waits in the view that opens", () => {
    const { story, ids } = begin();
    let all = arrived(inspectClicked([], story, ids[0], null), "text");
    all = turnKept(all, all[0].key, "text");
    all = arrived(stillThere(all, begin().story), "wheel");
    expect(all).toMatchObject([{ id: null, isKept: false, views: ["wheel"] }]);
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

  test("an idea has one while it is on the board", () => {
    const { story, ids } = begin();
    const { story: more, thing: idea } = done(addIdea(story, "Fog"));
    let all = inspect([], more, "scene", ids[0], { from });
    all = inspect(all, more, "idea", idea.id, { from });
    expect(stillThere(all, more)).toBe(all);
    const retired = changed(more, (now) => done(resolveIdeas(now, [idea.id])).story);
    expect(about(stillThere(all, retired))).toEqual([ids[0]]);
  });

  test("a resolved idea can be read in one, which is like the others once it is reopened", () => {
    const { story } = begin();
    const { story: more, thing: idea } = done(addIdea(story, "Fog"));
    const resolved = changed(more, (now) => done(resolveIdeas(now, [idea.id])).story);
    const all = inspect([], resolved, "idea", idea.id, { from });
    expect(stillThere(all, resolved)).toBe(all);
    const reopened = changed(resolved, (now) => done(reopenIdea(now, idea.id)).story);
    const now = stillThere(all, reopened);
    expect(about(now)).toEqual([idea.id]);
    expect(stillThere(now, reopened)).toBe(now);
    const again = changed(reopened, (each) => done(resolveIdeas(each, [idea.id])).story);
    expect(stillThere(now, again)).toEqual([]);
  });

  test("the one that follows waits for a click in another story, even with the same ids", () => {
    const { story, ids } = begin();
    const copy: Story = { ...story };
    const all = stillThere(inspectClicked([], story, ids[0], from), copy);
    expect(about(all)).toEqual([null]);
    expect(stillThere(all, copy)).toBe(all);
    expect(about(inspect(all, copy, "scene", ids[0], { from }))).toEqual([null, ids[0]]);
  });

  test("changes wait while another version of the story is open that has them already", () => {
    const { story, chapter } = begin();
    let all = inspect([], story, "chapter", chapter.id, { from });
    all = setInspector(all, 1, { draft: drafted({}, chapter, "title", "Gale") });
    const other: Story = { ...story, chapters: [{ ...chapter, title: "Gale" }] };
    expect(stillThere(all, other)).toHaveLength(1);
    expect(isUnsaved(stillThere(stillThere(all, other), story)[0], story)).toBe(true);
  });

  test("changes that aren't saved wait for their chapter to come back", () => {
    const { story, chapter } = begin();
    let all = inspect([], story, "chapter", chapter.id, { from });
    all = setInspector(all, all[0].key, { draft: drafted({}, chapter, "title", "Gale") });
    expect(isUnsaved(all[0], story)).toBe(true);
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
  const edited = (story: Story, chapter: Chapter, title: string) => {
    const done = editChapter(story, chapter.id, { title });
    if (!done.ok) throw new Error(String(done.problem));
    return done.thing;
  };

  test("holds only what was changed", () => {
    const { chapter } = begin();
    const draft = drafted(drafted({}, chapter, "title", "Gale"), chapter, "color", "#aa0000");
    expect(Object.keys(draft)).toEqual(["title", "color"]);
    expect(Object.keys(drafted(draft, chapter, "title", "Storm"))).toEqual(["color"]);
  });

  test("says when the same field has changed elsewhere, until that is taken", () => {
    const { story, chapter } = begin();
    const draft = drafted({}, chapter, "title", "Mine");
    expect(isOvertaken(draft, chapter, "title")).toBe(false);
    const now = edited(story, chapter, "Theirs");
    expect(isOvertaken(draft, now, "title")).toBe(true);
    expect(isOvertaken(draft, now, "color")).toBe(false);
    const more = drafted(draft, now, "title", "Mine too");
    expect(isOvertaken(more, now, "title")).toBe(true);
    expect(drafted(more, now, "title", now.title)).toEqual({});
  });
});

test("a scene that is opened while one follows gets its own, and that one goes back", () => {
  const { story, ids } = begin();
  let all = inspectClicked([], story, ids[0], from);
  // The one that follows has it already, and nothing before it.
  expect(about(inspect(all, story, "scene", ids[0], { from }))).toEqual([ids[0]]);
  // A double click clicks first.
  all = inspect(followClick(all, story, "scene", ids[1]), story, "scene", ids[1], { from });
  expect(all.map(({ id, follows }) => [id, follows])).toEqual([
    [ids[0], true],
    [ids[1], false],
  ]);
  expect(about(followClick(all, story, "scene", ids[2]))).toEqual([ids[2], ids[1]]);
});

test("the notes of a new one show as they were chosen last, and a note from a list shows always", () => {
  const { story, ids } = begin();
  let all = inspect([], story, "scene", ids[0], { from, showsNotes: true });
  all = inspect(all, story, "scene", ids[1], { from });
  const shows = () => all.map(({ showsNotes }) => showsNotes);
  expect(shows()).toEqual([true, false]);
  all = setInspector(all, all[0].key, { showsNotes: false });
  all = inspect(all, story, "scene", ids[1], { from, note: { id: "x", why: "list" } });
  expect(shows()).toEqual([false, true]);
});

test("words that were put back are unsaved work when the chapter has others by now", () => {
  const { story, chapter } = begin();
  let draft = drafted({}, chapter, "title", "Wind");
  const later = changed(story, (now) => ({
    ...now,
    chapters: now.chapters.map((each) => ({ ...each, title: "Rain" })),
  }));
  draft = drafted(draft, later.chapters[0], "title", chapter.title);
  const all = setInspector(inspect([], later, "chapter", chapter.id, { from }), 1, { draft });
  expect(isUnsaved(all[0], later)).toBe(true);
  const less = changed(later, (now) => ({ ...now, chapters: [] }));
  expect(stillThere(all, less)).toHaveLength(1);
});

test("each opens at the right in front of the others, and moves to the other side", () => {
  const { story, ids } = begin();
  let all: Inspectors = [];
  for (const id of ids) all = inspect(all, story, "scene", id, { from });
  const places = (room: 0 | 1 | 2) =>
    [...dockedIn(all, room).values()].map(({ side, isFront }) => `${side}${isFront ? "*" : ""}`);
  expect(places(2)).toEqual(["right", "right", "right*"]);
  all = bringForward(all, all[0].key);
  expect(places(2)).toEqual(["right*", "right", "right"]);
  all = bringForward(all, all[1].key, "left");
  expect(places(2)).toEqual(["right*", "left*", "right"]);
  // With room for one, they share the side of the one used last.
  expect(places(1)).toEqual(["left", "left*", "left"]);
  // Without room at the sides they share the one at the bottom.
  expect(places(0)).toEqual(["bottom", "bottom*", "bottom"]);
  // Opening it again shows it, on its side.
  all = inspect(all, story, "scene", ids[2], { from });
  expect(places(2)).toEqual(["right", "left*", "right*"]);
  all = closeInspector(all, all[2].key);
  expect(places(2)).toEqual(["right*", "left*"]);
});

test("a collapsed one opens with whatever shows it, and not with the focus alone", () => {
  const { story, ids } = begin();
  const [first, second] = ids;
  const both = inspect(inspect([], story, "scene", first, { from }), story, "scene", second, {
    from,
  });
  const { key } = both[0];
  const all = setInspector(both, key, { isCollapsed: true });
  const isCollapsed = (now: Inspectors) => now.map((each) => each.isCollapsed);
  expect(isCollapsed(all)).toEqual([true, false]);
  expect(isCollapsed(onTop(all, key))).toEqual([true, false]);
  expect(isCollapsed(bringForward(all, key))).toEqual([false, false]);
  expect(isCollapsed(bringForward(all, key, "left"))).toEqual([false, false]);
  expect(isCollapsed(inspect(all, story, "scene", first, { from }))).toEqual([false, false]);
  // One that follows goes on while it is collapsed.
  const following = turnFollowing(all, key);
  const third = followClick(following, story, "scene", ids[2]);
  expect(third[0]).toMatchObject({ id: ids[2], isCollapsed: true });
  expect(inspectClicked(following, story, null, from)[0].isCollapsed).toBe(false);
});

test("one that floats is in no dock, and goes back to either with all it has", () => {
  const { story, ids } = begin();
  let all: Inspectors = [];
  for (const id of ids) all = inspect(all, story, "scene", id, { from });
  const [first, second, third] = all.map(({ key }) => key);
  all = float(all, third);
  // The one before it shows.
  expect([...dockedIn(all, 2)]).toEqual([
    [first, { side: "right", isFront: false }],
    [second, { side: "right", isFront: true }],
  ]);
  all = float(all, second);
  const above = () => all.map((each) => countAbove(all, dockedIn(all, 2), each));
  expect(above()).toEqual([2, 0, 1]);
  all = bringForward(all, third);
  expect(above()).toEqual([2, 1, 0]);
  expect(all[2].floats).toBe(true);
  // In a small window all are in one dock, and in a wider one those that floated do again.
  expect(dockedIn(all, 0).size).toBe(3);
  expect(dockedIn(all, 0).get(third)).toEqual({ side: "bottom", isFront: true });
  expect(dockedIn(all, 1).size).toBe(1);
  // Opening its scene again leaves it where it is.
  all = inspect(all, story, "scene", ids[1], { from });
  expect(all[1].floats).toBe(true);
  all = bringForward(all, second, "left");
  expect(dockedIn(all, 2).get(second)).toEqual({ side: "left", isFront: true });
  expect(all.map(({ id }) => id)).toEqual(ids);
});

describe("several about the same thing", () => {
  function twins() {
    const { story, ids, chapter } = begin();
    const one = inspect([], story, "chapter", chapter.id, { from });
    const all = openAnother(one, story, one[0].key, { from, side: "left" });
    return { story, ids, chapter, all, first: all[0], second: all[1] };
  }

  test("another one has its own place, and stays with the thing", () => {
    const { story, all, first, second, chapter } = twins();
    expect(about(all)).toEqual([chapter.id, chapter.id]);
    expect([second.side, second.slot, second.follows]).toEqual(["left", 1, false]);
    expect(second.used).toBeGreaterThan(first.used);
    expect(all.map((each) => viewOf(all, each))).toEqual([1, 2]);
    const rest = closeInspector(all, first.key);
    expect(rest.map((each) => viewOf(rest, each))).toEqual([null]);
    expect(hasTwin(rest, second)).toBe(false);
    // One that waits for a scene has nothing to open again.
    const waiting = inspectClicked([], story, null, from);
    expect(openAnother(waiting, story, waiting[0].key, { from })).toBe(waiting);
  });

  test("what isn’t saved is the same in all of them, and closing one keeps it", () => {
    const { story, all, chapter, first, second } = twins();
    const draft = drafted({}, chapter, "title", "Thunder");
    const typed = setInspector(all, second.key, { draft });
    expect(typed.map((each) => each.draft)).toEqual([draft, draft]);
    const more = openAnother(typed, story, first.key, { from });
    expect(more.map((each) => each.draft)).toEqual([draft, draft, draft]);
    expect(closeInspector(typed, second.key)[0].draft).toEqual(draft);
    expect(setInspector(typed, first.key, { draft: {} }).map((each) => each.draft)).toEqual([
      {},
      {},
    ]);
    // Where one is stays its own.
    expect(setInspector(all, first.key, { isCollapsed: true })[1].isCollapsed).toBe(false);
  });

  test("opening the thing again shows one that stays, in sight, and then the last used", () => {
    const { story, all, chapter, first, second } = twins();
    const focused = (now: Inspectors) =>
      now.filter((each, i) => each.focusCount > all[i].focusCount).map(({ key }) => key);
    const open = (now: Inspectors, isHere?: (one: { readonly key: number }) => boolean) =>
      inspect(now, story, "chapter", chapter.id, { from, isHere });
    expect(focused(open(all))).toEqual([second.key]);
    expect(focused(open(onTop(all, first.key)))).toEqual([first.key]);
    expect(focused(open(all, ({ key }) => key === first.key))).toEqual([first.key]);
    expect(focused(open(turnFollowing(all, second.key)))).toEqual([first.key]);
    expect(open(all)).toHaveLength(2);
  });

  test("one of them can follow, and leaves the changes with the other", () => {
    const { story } = begin();
    const second = addChapter(story, { title: "Home" });
    const [storm, home] = second.story.chapters.slice(-2);
    const one = inspect([], second.story, "chapter", storm.id, { from });
    const both = turnFollowing(openAnother(one, second.story, one[0].key, { from }), 2);
    const draft = drafted({}, storm, "title", "Thunder");
    const typed = setInspector(both, 2, { draft });
    expect(followClick(typed, second.story, "chapter", storm.id)).toEqual(typed);
    const gone = followClick(typed, second.story, "chapter", home.id);
    expect(gone.map(({ id, draft: kept }) => [id, kept])).toEqual([
      [storm.id, draft],
      [home.id, {}],
    ]);
  });
});

describe("the Jotter", () => {
  const open = (all: Inspectors, story: Story, side: "left" | null = null) =>
    arrived(openTool(all, story, "jotter", { from, side }), "scenes");

  test("floats, shows in every view, and there is only one", () => {
    const { story } = begin();
    const once = open([], story);
    expect(once).toMatchObject([{ kind: "jotter", floats: true, isKept: true }]);
    expect(isIn(once[0], "text")).toBe(true);
    expect(open(once, story)).toHaveLength(1);
    expect(dockedIn(open([], story, "left"), 2).get(1)).toEqual({ side: "left", isFront: true });
    // In a narrow window it is below the page with the others.
    expect(dockedIn(once, 0).get(1)).toEqual({ side: "bottom", isFront: true });
  });

  test("stays when the story changes or another one opens", () => {
    const { story, ids } = begin();
    const all = open(inspect([], story, "scene", ids[0], { from }), story);
    expect(stillThere(all, newStory("Other")).map(({ kind }) => kind)).toEqual(["jotter"]);
  });

  test("comes to a view that it wasn't in, with what it has", () => {
    const { story } = begin();
    const [jotter] = open([], story);
    const here = turnKept([jotter], jotter.key, "scenes");
    expect(isIn(here[0], "text")).toBe(false);
    const both = arrived(openTool(here, story, "jotter", { from, side: null }), "text");
    expect(both).toMatchObject([{ key: jotter.key, isKept: false, views: ["scenes", "text"] }]);
  });

  test("isn't the one Inspector that may be open", () => {
    const { story, ids } = begin();
    const all = open(inspect([], story, "scene", ids[0], { from }), story);
    expect(onlyOne(all, story)?.id).toBe(ids[0]);
    const other = onlyOneOpen(inspectAlone(all, story, "scene", ids[1], { from }), story);
    expect(other.map(({ kind, id }) => [kind, id])).toEqual([
      ["scene", ids[1]],
      ["jotter", null],
    ]);
    expect(keepOnly(all, story, all[0].key)).toHaveLength(2);
  });

  test("is open beside Stamps, and each has its own place", () => {
    const { story } = begin();
    const both = openTool(open([], story, "left"), story, "stamps", { from, side: null });
    expect(both).toMatchObject([
      { kind: "jotter", floats: false, side: "left" },
      { kind: "stamps", floats: true, isKept: true },
    ]);
    // Opening one again leaves the other alone.
    const again = openTool(both, story, "stamps", { from, side: null });
    expect(again).toHaveLength(2);
    expect(again[0]).toBe(both[0]);
    expect(stillThere(both, newStory("Other"))).toBe(both);
  });
});

describe("advice", () => {
  const at = (place: number, layer: GuidePlace["layer"] = "stages") =>
    adviceId("freytags-pyramid", { layer, at: place });
  const guided = () => chooseGuide(begin().story, "freytags-pyramid");

  test("has one window, which says something else where it is", () => {
    const story = guided();
    const [first] = float(inspect([], story, "guidance", at(0), { from }), 1);
    const all = inspect([first], story, "guidance", at(1, "concepts"), { from });
    expect(all).toMatchObject([{ key: first.key, id: at(1, "concepts"), floats: true }]);
    expect(all[0].focusCount).toBe(first.focusCount + 1);
    expect(turnTo(all, story, first.key, at(2))).toMatchObject([{ key: first.key, id: at(2) }]);
  });

  test("goes with its guide, and with its story", () => {
    const story = guided();
    const all = inspect([], story, "guidance", at(0), { from });
    expect(
      stillThere(
        all,
        changed(story, (now) => renameStory(now, "Ella")),
      ),
    ).toBe(all);
    expect(
      stillThere(
        all,
        changed(story, (now) => chooseGuide(now, "three-acts")),
      ),
    ).toEqual([]);
    expect(
      stillThere(
        all,
        changed(story, (now) => chooseGuide(now, null)),
      ),
    ).toEqual([]);
    // Another story can have the same guide.
    expect(stillThere(all, guided())).toEqual([]);
  });
});
