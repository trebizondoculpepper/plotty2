import { expect, test } from "vite-plus/test";
import { addSceneAt, moveScenes, stepScenes, storyOrder, type SceneSpot } from "./sceneOrder.ts";
import { deleteScenes, newStory, type Scene, type Story } from "./story.ts";

const MISSING = { ok: false, problem: "missing" };

function scene(id: string, chapter: string | null): Scene {
  return {
    id,
    chapter,
    title: `Title of ${id}`,
    prompt: `Prompt of ${id}`,
    color: null,
    precis: `<p>Précis of ${id}</p>`,
    text: `<p>Text of ${id}</p>`,
    notes: `<p>Notes on ${id}</p>`,
    tags: [{ tag: "t", intensity: 0, role: `Role in ${id}` }],
    stamps: [{ kind: "words", words: `Words on ${id}` }],
    importance: 4,
    target: 1200,
    angle: null,
  };
}

/** Three chapters, the last one empty, and two unplaced scenes. The list isn't in story order. */
const story: Story = {
  ...newStory(),
  chapters: ["one", "two", "three"].map((id) => ({ id, title: "", color: null, notes: "" })),
  scenes: [
    scene("d", "two"),
    scene("a", "one"),
    scene("x", null),
    scene("b", "one"),
    scene("e", "two"),
    scene("c", "one"),
    scene("y", null),
  ],
};

/** The scenes in story order, such as "one: a b | two: d | none: x". */
function show(now: Story): string {
  const groups: string[] = [];
  let last: string | null | undefined;
  for (const { id, chapter } of storyOrder(now)) {
    if (chapter === last) groups[groups.length - 1] += ` ${id}`;
    else groups.push(`${chapter ?? "none"}: ${id}`);
    last = chapter;
  }
  return groups.join(" | ");
}

function moved(ids: readonly string[], spot: SceneSpot, from = story): Story {
  const edit = moveScenes(from, ids, spot);
  if (!edit.ok) throw new Error(`Refused: ${edit.problem}`);
  expect(edit.thing).toEqual(storyOrder(edit.story).filter(({ id }) => ids.includes(id)));
  return edit.story;
}

/** Whatever moves, the story keeps every scene, and all that is written in it. */
function expectNothingLost(now: Story): void {
  const words = ({ scenes }: Story) =>
    scenes
      .map((each) => ({ ...each, chapter: "", angle: null }))
      .sort((one, other) => one.id.localeCompare(other.id));
  expect(words(now)).toEqual(words(story));
}

test("story order goes chapter by chapter, and ends with the unplaced scenes", () => {
  expect(show(story)).toBe("one: a b c | two: d e | none: x y");
  const { chapters } = story;
  expect(show({ ...story, chapters: chapters.toReversed() })).toBe(
    "two: d e | one: a b c | none: x y",
  );
});

test.each<[string, string[], SceneSpot, string]>([
  ["within its chapter", ["a"], { after: "b" }, "one: b a c | two: d e | none: x y"],
  ["to the start of its chapter", ["c"], { before: "a" }, "one: c a b | two: d e | none: x y"],
  ["to the end of its chapter", ["a"], { endOf: "one" }, "one: b c a | two: d e | none: x y"],
  ["into another chapter", ["a"], { before: "e" }, "one: b c | two: d a e | none: x y"],
  ["to another chapter's end", ["a"], { endOf: "two" }, "one: b c | two: d e a | none: x y"],
  [
    "into an empty chapter",
    ["a"],
    { endOf: "three" },
    "one: b c | two: d e | three: a | none: x y",
  ],
  ["from the unplaced scenes", ["y"], { after: "a" }, "one: a y b c | two: d e | none: x"],
  ["to the unplaced scenes", ["b"], { endOf: null }, "one: a c | two: d e | none: x y b"],
  ["next to an unplaced scene", ["b"], { before: "x" }, "one: a c | two: d e | none: b x y"],
])("a scene moves %s", (_, ids, spot, expected) => {
  const now = moved(ids, spot);
  expect(show(now)).toBe(expected);
  expectNothingLost(now);
});

test("several scenes move together and follow each other in story order", () => {
  const now = moved(["y", "e", "a"], { after: "b" });
  expect(show(now)).toBe("one: b a e y c | two: d | none: x");
  expectNothingLost(now);
});

test("several scenes can be unplaced at once", () => {
  expect(show(moved(["d", "a", "x"], { endOf: null }))).toBe("one: b c | two: e | none: y a d x");
  const all = moved(["a", "b", "c", "d", "e"], { endOf: null });
  expect(show(all)).toBe("none: x y a b c d e");
  expectNothingLost(all);
});

test("a move can be reversed", () => {
  const away = moved(["b"], { endOf: "two" });
  expect(show(moved(["b"], { after: "a" }, away))).toBe(show(story));
  const unplaced = moved(["a", "b"], { endOf: null });
  expect(show(moved(["a", "b"], { before: "c" }, unplaced))).toBe(show(story));
});

test("a drop on one of the moving scenes changes nothing", () => {
  expect(moved(["a"], { before: "a" })).toBe(story);
  expect(moved(["a", "e"], { after: "e" })).toBe(story);
});

test("moving nothing changes nothing", () => {
  expect(moved([], { endOf: "two" })).toBe(story);
});

test("a move with a scene or chapter that the story doesn't have is refused", () => {
  expect(moveScenes(story, ["a", "q"], { endOf: "one" })).toEqual(MISSING);
  expect(moveScenes(story, ["a"], { after: "q" })).toEqual(MISSING);
  expect(moveScenes(story, ["a"], { endOf: "q" })).toEqual(MISSING);
});

test.each<[string, string[], "earlier" | "later", string]>([
  ["one scene later", ["a"], "later", "one: b a c | two: d e | none: x y"],
  ["one scene earlier", ["c"], "earlier", "one: a c b | two: d e | none: x y"],
  ["into the next chapter", ["c"], "later", "one: a b | two: d c e | none: x y"],
  ["into the chapter before", ["d"], "earlier", "one: a b d c | two: e | none: x y"],
  ["several that follow each other", ["a", "b"], "later", "one: c a b | two: d e | none: x y"],
  ["several that don't", ["c", "e"], "earlier", "one: a c b | two: e d | none: x y"],
  [
    "what can move, when one is at the start",
    ["a", "c"],
    "earlier",
    "one: a c b | two: d e | none: x y",
  ],
])("a step moves %s", (_, ids, direction, expected) => {
  const now = stepScenes(story, ids, direction);
  expect(show(now)).toBe(expected);
  expectNothingLost(now);
});

test("a step back undoes a step within a chapter", () => {
  const there = stepScenes(story, ["a", "b"], "later");
  expect(show(stepScenes(there, ["a", "b"], "earlier"))).toBe(show(story));
});

test("a step leaves the ends of the story and unplaced scenes as they are", () => {
  expect(stepScenes(story, ["a", "b"], "earlier")).toBe(story);
  expect(stepScenes(story, ["e"], "later")).toBe(story);
  expect(stepScenes(story, ["x", "y"], "earlier")).toBe(story);
});

test.each<[string, SceneSpot]>([
  ["b", { after: "a" }],
  ["b", { before: "c" }],
  ["c", { endOf: "one" }],
  ["y", { endOf: null }],
])("moving %s to where it is already changes nothing", (id, spot) => {
  const edit = moveScenes(story, [id], spot);
  expect(edit.ok && edit.story).toBe(story);
});

test.each([
  ["a", "one"],
  ["c", "one"],
  ["x", null],
])("a new scene comes right after %s, and is in the same chapter or none", (id, chapter) => {
  const edit = addSceneAt(story, { after: id });
  if (!edit.ok) throw new Error(edit.problem);
  const before = storyOrder(story).map((each) => each.id);
  const after = storyOrder(edit.story).map((each) => each.id);
  expect(after).toEqual(before.toSpliced(before.indexOf(id) + 1, 0, edit.thing.id));
  expect(edit.story.scenes.find((each) => each.id === edit.thing.id)).toMatchObject({
    title: "New Card",
    chapter,
  });
});

test("a new scene can come before another, or at the end of a chapter without scenes", () => {
  const before = addSceneAt(story, { before: "a" });
  expect(before.ok && storyOrder(before.story)[0]).toMatchObject({
    title: "New Card",
    chapter: "one",
  });
  const empty = {
    ...story,
    chapters: [...story.chapters, { id: "new", title: "", color: null, notes: "" }],
  };
  const end = addSceneAt(empty, { endOf: "new" });
  expect(end.ok && end.thing.chapter).toBe("new");
});

test("several scenes are deleted at once, and the others stay as they are", () => {
  const edit = deleteScenes(story, ["x", "a"]);
  if (!edit.ok) throw new Error(edit.problem);
  expect(edit.thing.map(({ id }) => id)).toEqual(["a", "x"]);
  expect(edit.story.scenes).toEqual(story.scenes.filter(({ id }) => id !== "a" && id !== "x"));
});

test("a scene that the story doesn't have has nothing after it, and can't be deleted", () => {
  expect(addSceneAt(story, { after: "gone" })).toEqual(MISSING);
  expect(addSceneAt(story, { endOf: "gone" })).toEqual(MISSING);
  expect(deleteScenes(story, ["a", "gone"])).toEqual(MISSING);
});
