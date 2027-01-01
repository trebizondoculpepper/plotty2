import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import {
  addStamp,
  clearStamps,
  clickStamp,
  countStamps,
  putStamp,
  removeStamp,
  stampsOf,
} from "./stampLinks.ts";
import { newStamp, stampName, withStamps } from "./stamps.ts";
import { addScene, newStory, type Story } from "./story.ts";
import { editTagLink, linkTag } from "./tagLinks.ts";
import { addTag, deleteTag, editTag } from "./tags.ts";
import { withUtilityTags } from "./utilityTags.ts";

const one = done(addScene(newStory(), null));
const two = done(addScene(one.story, null));
const [first, second] = [one.thing.id, two.thing.id];
const start = two.story;
const look = (story: Story) =>
  story.scenes.map((scene) =>
    stampsOf(story, scene).map(({ kind, words }) => `${kind}${words && `:${words}`}`),
  );

test("a scene has one stamp of each kind at most, always in the same order", () => {
  const star = done(putStamp(start, [first], newStamp("star"))).story;
  const text = done(putStamp(star, [first], newStamp("words", " too slow "))).story;
  const fix = done(putStamp(text, [first, second], newStamp("fix"))).story;
  expect(look(fix)).toEqual([["fix", "star", "words:too slow"], ["fix"]]);
  const other = done(putStamp(fix, [first], newStamp("words", "Too long"))).story;
  expect(look(other)[0]).toEqual(["fix", "star", "words:Too long"]);
  expect(countStamps(other)).toBe(4);
  expect(putStamp(other, [first], newStamp("fix"))).toMatchObject({ story: other });
  expect(look(clearStamps(other))).toEqual([[], []]);
});

test("adding a stamp to several scenes leaves those that have one of its kind", () => {
  const old = done(putStamp(start, [first], newStamp("words", "old"))).story;
  const both = done(addStamp(old, [first, second], newStamp("words", "new"))).story;
  expect(look(both)).toEqual([["words:old"], ["words:new"]]);
  expect(look(done(removeStamp(both, [first, second], "words")).story)).toEqual([[], []]);
  expect(removeStamp(both, [first], "star")).toMatchObject({ story: both });
});

test("a click puts a stamp on, takes it off again, and changes its words", () => {
  const on = done(clickStamp(start, [first], newStamp("star")));
  expect([on.thing, look(on.story)[0]]).toEqual(["put", ["star"]]);
  const off = done(clickStamp(on.story, [first], newStamp("star")));
  expect([off.thing, look(off.story)[0]]).toEqual(["removed", []]);

  const slow = done(clickStamp(start, [first], newStamp("words", "slow"))).story;
  const fast = done(clickStamp(slow, [first], newStamp("words", "fast")));
  expect([fast.thing, look(fast.story)[0]]).toEqual(["put", ["words:fast"]]);
  expect(done(clickStamp(fast.story, [first], newStamp("words", "fast"))).thing).toBe("removed");
  // Without words it can only mean the one that is there.
  expect(done(clickStamp(fast.story, [first], newStamp("words"))).thing).toBe("removed");
});

test("a scene that is gone gets no stamp", () => {
  const missing = { ok: false, problem: "missing" };
  expect(putStamp(start, [first, "gone"], newStamp("star"))).toEqual(missing);
  expect(clickStamp(start, ["gone"], newStamp("star"))).toEqual(missing);
});

test("a stamp is called by its words, or else by its kind", () => {
  expect(stampName(newStamp("words", "slow"))).toBe("slow");
  expect(stampName(newStamp("words"))).toBe("Text");
  expect(withStamps("Ash", [])).toBe("Ash");
  expect(withStamps("Ash", [newStamp("star"), newStamp("words", "slow")])).toBe(
    "Ash, stamps: Star, slow",
  );
  // Only that kind has words.
  expect(newStamp("star", "slow")).toEqual({ kind: "star", words: "" });
});

test("a stamp for several scenes goes on those that lack it, and off when all have it", () => {
  const one = done(clickStamp(start, [first], newStamp("words", "slow"))).story;
  const both = [first, second];
  // Without words, the author's own on the first stay.
  const all = done(clickStamp(one, both, newStamp("words")));
  expect(all.thing).toBe("put");
  expect(look(all.story)).toEqual([["words:slow"], ["words"]]);
  const fast = done(clickStamp(all.story, both, newStamp("words", "fast"))).story;
  expect(look(fast)).toEqual([["words:fast"], ["words:fast"]]);
  expect(done(clickStamp(fast, both, newStamp("words"))).thing).toBe("removed");
  const none = done(clickStamp(fast, both, newStamp("words", "fast")));
  expect(none.thing).toBe("removed");
  expect(look(none.story)).toEqual([[], []]);
});

test("a stamp is a link to the tag that the story has for it, whatever that is called", () => {
  const six = withUtilityTags(start);
  const tag = six.tags.find(({ stamp }) => stamp === "words");
  const named = done(editTag(six, tag?.id ?? "", { name: "Remark" })).story;
  const { story } = done(putStamp(named, [first], newStamp("words", "slow")));
  expect(story.tags).toBe(named.tags);
  const link = { tag: tag?.id, intensity: 1, role: "", words: "slow" };
  expect(story.scenes.map(({ tags }) => tags)).toEqual([[link], []]);
  // Other words leave what the author gave the link.
  const strong = done(
    editTagLink(story, first, tag?.id ?? "", { intensity: -3, role: "Act two" }),
  ).story;
  const fast = done(clickStamp(strong, [first], newStamp("words", "fast"))).story;
  expect(fast.scenes[0].tags).toEqual([{ ...link, intensity: -3, role: "Act two", words: "fast" }]);
});

test("a story without the tag gets it with the first stamp, and only once", () => {
  const { story } = done(putStamp(start, [first], newStamp("fix")));
  expect(story.tags).toMatchObject([{ name: "Fix", type: "utility", stamp: "fix", icon: "!" }]);
  const both = done(addStamp(story, [first, second], newStamp("fix"))).story;
  expect(both.tags).toBe(story.tags);
  // Deleting the tag takes the stamp off, and stamping brings a new one.
  const without = done(deleteTag(both, story.tags[0].id)).story;
  expect([look(without), countStamps(without)]).toEqual([[[], []], 0]);
  expect(look(done(putStamp(without, [second], newStamp("fix"))).story)).toEqual([[], ["fix"]]);
});

test("a tag of the author's that only has the name is never taken for the stamp", () => {
  const own = done(addTag(start, "fix", "utility"));
  const also = done(addTag(own.story, "Fix (stamp)", "theme"));
  const linked = done(linkTag(also.story, second, own.thing.id)).story;
  const { story } = done(putStamp(linked, [first], newStamp("fix")));
  expect(story.tags.slice(0, 2)).toEqual([own.thing, also.thing]);
  expect(story.tags.map(({ name }) => name)).toEqual(["fix", "Fix (stamp)", "Fix (stamp 2)"]);
  expect(look(story)).toEqual([["fix"], []]);
  // Clearing the stamps leaves the author's own.
  expect(clearStamps(story).scenes.map(({ tags }) => tags.length)).toEqual([0, 1]);
});

test("a tag with another type is no stamp, and keeps what it has when a new one is made", () => {
  const { story } = done(putStamp(start, [first], newStamp("words", "slow")));
  const [tag] = story.tags;
  const typed = done(editTag(story, tag.id, { type: "theme" })).story;
  expect(look(typed)).toEqual([[], []]);
  const now = done(putStamp(typed, [first, second], newStamp("words", "fast"))).story;
  expect(look(now)).toEqual([["words:fast"], ["words:fast"]]);
  expect(now.tags.map(({ name, type, stamp }) => [name, type, stamp])).toEqual([
    ["Text", "theme", undefined],
    ["Text (stamp)", "utility", "words"],
  ]);
  expect(now.scenes[0].tags[0]).toEqual({ tag: tag.id, intensity: 1, role: "slow" });
});
