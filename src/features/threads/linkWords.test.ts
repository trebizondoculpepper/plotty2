import { expect, test } from "vite-plus/test";
import { addChapter, addScene, newStory } from "../../model/story.ts";
import { linkTagNamed } from "../../model/tagLinks.ts";
import { threads } from "../../model/threads.ts";
import { done } from "../../testing/done.ts";
import { dotWords, lineWords, linkWords } from "./linkWords.ts";

const link = { tag: "a", intensity: 5, role: "" } as const;

test("a link says when it has no role, which isn't the same as no link", () => {
  expect(linkWords("1 of 2 in Arrival", link, false)).toBe(
    "1 of 2 in Arrival, intensity 5, no role",
  );
  expect(linkWords("1 of 2 in Arrival", { ...link, role: "lost" }, true)).toBe(
    "1 of 2 in Arrival, intensity 5, left out by the filter",
  );
});

test("a line says how many scenes it has, and since when the tag is gone", () => {
  const { story } = addChapter(newStory());
  const { id } = story.chapters[0];
  const one = done(addScene(story, id, { title: "Ash" }));
  const tagged = done(linkTagNamed(one.story, one.thing.id, "Shoe")).story;
  const later = done(addScene(tagged, id, { title: "Snow" })).story;
  const last = done(addScene(later, id, { title: "Rose" })).story;
  expect([tagged, later, last].map((now) => lineWords(threads(now)[0]))).toEqual([
    "1 scene",
    "1 scene, not seen in the last scene",
    "1 scene, not seen in the last 2 scenes",
  ]);
  const [{ tag, scenes }] = threads(last);
  expect(dotWords("1 of 3 in Arrival", [{ tag, ...scenes[0] }], true, "")).toMatch(
    /^1 of 3 in Arrival\. Shoe: Introduced, no role, intensity .*\. Left out by the filter\.$/,
  );
  expect(dotWords("1 of 3 in Arrival", [], false, "A shoe is lost.")).toBe(
    "1 of 3 in Arrival. Précis: A shoe is lost.",
  );
});
