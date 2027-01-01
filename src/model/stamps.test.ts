import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { withSix } from "../testing/sixStamps.ts";
import {
  addStamp,
  clearStamps,
  clickStamp,
  countStamps,
  putStamp,
  removeStamp,
  stampName,
  stampSign,
  stampsOf,
  stampTags,
  withStamps,
} from "./stamps.ts";
import { addScene, newStory, type Story } from "./story.ts";
import { editTagLink, linkTag } from "./tagLinks.ts";
import { addTag, deleteTag, editTag } from "./tags.ts";
import { addSix, hasSix } from "./utilityTags.ts";

const one = done(addScene(newStory(), null));
const two = done(addScene(one.story, null));
const [first, second] = [one.thing.id, two.thing.id];
const both = [first, second];
/** The author has a stamp of their own, and a tag that isn't one. */
const own = done(addTag(withSix(two.story), "Check facts", "utility"));
const mara = done(addTag(own.story, "Mara", "character"));
const start = mara.story;
const look = (story: Story) => story.scenes.map((scene) => stampsOf(story, scene).map(stampName));
const signsOf = (story: Story) => stampTags(story).map(stampSign);

test("every Utility tag is a stamp, in the order of the tags, and no other tag is", () => {
  expect(signsOf(start)).toEqual(["?", "!", "✓", "★", "↻", "Aa", "📌"]);
  const typed = done(editTag(start, mara.thing.id, { type: "utility", icon: "" })).story;
  expect(signsOf(typed).at(-1)).toBe("M");
  const less = done(editTag(typed, "fix", { type: "theme" })).story;
  expect(signsOf(less)).not.toContain("!");
});

test("a scene has each stamp once, always in the same order", () => {
  const star = done(putStamp(start, [first], own.thing.id)).story;
  const text = done(putStamp(star, [first], "words", " too slow ")).story;
  const fix = done(putStamp(text, both, "fix")).story;
  expect(look(fix)).toEqual([["Fix", "too slow", "Check facts"], ["Fix"]]);
  const other = done(putStamp(fix, [first], "words", "Too long")).story;
  expect(look(other)[0]).toEqual(["Fix", "Too long", "Check facts"]);
  expect(countStamps(other)).toBe(4);
  expect(putStamp(other, [first], "fix")).toMatchObject({ story: other });
});

test("clearing ends the links to all stamps and leaves the tags and every other link", () => {
  const linked = done(linkTag(start, first, mara.thing.id)).story;
  const some = done(putStamp(linked, both, own.thing.id)).story;
  const all = done(putStamp(some, [second], "star")).story;
  const clear = clearStamps(all);
  expect(clear.tags).toBe(all.tags);
  expect(clear.scenes.map(({ tags }) => tags.map(({ tag }) => tag))).toEqual([[mara.thing.id], []]);
  expect(clearStamps(clear)).toBe(clear);
});

test("adding a stamp to several scenes leaves those that have it", () => {
  const old = done(putStamp(start, [first], "words", "old")).story;
  const added = done(addStamp(old, both, "words", "new")).story;
  expect(look(added)).toEqual([["old"], ["new"]]);
  expect(look(done(removeStamp(added, both, "words")).story)).toEqual([[], []]);
  expect(removeStamp(added, [first], "star")).toMatchObject({ story: added });
});

test("a click puts a stamp on, takes it off again, and changes its words", () => {
  const on = done(clickStamp(start, [first], own.thing.id, "only Text has words"));
  expect([on.thing, look(on.story)[0]]).toEqual(["put", ["Check facts"]]);
  const off = done(clickStamp(on.story, [first], own.thing.id));
  expect([off.thing, look(off.story)[0]]).toEqual(["removed", []]);

  const slow = done(clickStamp(start, [first], "words", "slow")).story;
  const fast = done(clickStamp(slow, [first], "words", "fast"));
  expect([fast.thing, look(fast.story)[0]]).toEqual(["put", ["fast"]]);
  expect(done(clickStamp(fast.story, [first], "words", "fast")).thing).toBe("removed");
  // Without words it can only mean the one that is there.
  expect(done(clickStamp(fast.story, [first], "words")).thing).toBe("removed");
});

test("a stamp for several scenes goes on those that lack it, and off when all have it", () => {
  const slow = done(clickStamp(start, [first], "words", "slow")).story;
  // Without words, the author's own on the first stay.
  const all = done(clickStamp(slow, both, "words"));
  expect(all.thing).toBe("put");
  expect(look(all.story)).toEqual([["slow"], ["Text"]]);
  const fast = done(clickStamp(all.story, both, "words", "fast")).story;
  expect(look(fast)).toEqual([["fast"], ["fast"]]);
  expect(done(clickStamp(fast, both, "words")).thing).toBe("removed");
  const none = done(clickStamp(fast, both, "words", "fast"));
  expect(none.thing).toBe("removed");
  expect(look(none.story)).toEqual([[], []]);
});

test("what the author gave a link stays when the stamp is put on again or gets other words", () => {
  const { story } = done(putStamp(start, [first], "words", "slow"));
  const link = { tag: "words", intensity: 1, role: "", words: "slow" };
  expect(story.scenes.map(({ tags }) => tags)).toEqual([[link], []]);
  const changed = { intensity: -3, role: "Act two" };
  const strong = done(editTagLink(story, first, "words", changed)).story;
  const fast = done(clickStamp(strong, both, "words", "fast")).story;
  expect(fast.scenes[0].tags).toEqual([{ ...link, ...changed, words: "fast" }]);
  const again = done(addStamp(fast, both, "words", "late")).story;
  expect(again).toBe(fast);
});

test("a tag that changes its type comes and goes as a stamp, and its links stay", () => {
  const linked = done(linkTag(start, first, mara.thing.id, { intensity: 4, role: "x" })).story;
  expect(look(linked)).toEqual([[], []]);
  const typed = done(editTag(linked, mara.thing.id, { type: "utility" })).story;
  expect(look(typed)).toEqual([["Mara"], []]);
  const back = done(editTag(typed, mara.thing.id, { type: "character" })).story;
  expect(look(back)).toEqual([[], []]);
  expect(back.scenes).toBe(linked.scenes);
});

test("a scene that is gone, or a tag that is no stamp, is refused", () => {
  const missing = { ok: false, problem: "missing" };
  expect(putStamp(start, [first, "gone"], "star")).toEqual(missing);
  expect(clickStamp(start, ["gone"], "star")).toEqual(missing);
  for (const tag of ["gone", mara.thing.id]) {
    expect(putStamp(start, [first], tag)).toEqual(missing);
    expect(clickStamp(start, [first], tag)).toEqual(missing);
    expect(removeStamp(start, [first], tag)).toEqual(missing);
  }
});

test("a title says the stamps by their names or words", () => {
  const { story } = done(putStamp(start, [first], "star"));
  const more = done(putStamp(story, [first], "words", "slow")).story;
  expect(withStamps("Ash", stampsOf(more, more.scenes[0]))).toBe("Ash, stamps: Star, slow");
  expect(withStamps("Ash", [])).toBe("Ash");
});

test("the six can be added to a story without them, whatever the names and types of its tags", () => {
  const typed = done(editTag(start, "words", { type: "theme" })).story;
  const named = done(editTag(typed, "fix", { name: "Mend" })).story;
  const without = ["question", "keep", "star", "rewrite"].reduce(
    (story, id) => done(deleteTag(story, id)).story,
    named,
  );
  const less = done(addTag(without, "star", "theme")).story;
  const story = addSix(less);
  expect([hasSix(less), hasSix(story)]).toEqual([false, true]);
  // Text has another type now, so a new one is made beside it, and the mark goes along.
  expect(story.tags.map(({ name, stamp }) => [name, stamp])).toEqual([
    ["Mend", "fix"],
    ["Text", undefined],
    ["Check facts", undefined],
    ["Mara", undefined],
    ["star", undefined],
    ["Question", "question"],
    ["Keep", "keep"],
    ["Star (stamp)", "star"],
    ["Rewrite", "rewrite"],
    ["Text (stamp)", "words"],
  ]);
  expect(addSix(story)).toBe(story);
});
