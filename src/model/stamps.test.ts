import { expect, test } from "vite-plus/test";
import {
  addStamp,
  clearStamps,
  clickStamp,
  countStamps,
  newStamp,
  putStamp,
  removeStamp,
  stampName,
  withStamps,
} from "./stamps.ts";
import { addScene, newStory, type Story, type StoryEdit } from "./story.ts";

const done = <Thing, Problem>(edit: StoryEdit<Thing, Problem>) => {
  if (!edit.ok) throw new Error("It was refused");
  return edit;
};
const one = done(addScene(newStory(), null));
const two = done(addScene(one.story, null));
const [first, second] = [one.thing.id, two.thing.id];
const start = two.story;
const look = (story: Story) =>
  story.scenes.map(({ stamps }) =>
    stamps.map(({ kind, words }) => `${kind}${words && `:${words}`}`),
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
