import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { jotterPages } from "./jotter.ts";
import { addChapter, addScene, editStoryNotes, newStory } from "./story.ts";

const { story: two, thing: second } = addChapter(newStory(), { title: "Second" });
const [first] = two.chapters;
const { story: withPlaced, thing: placed } = done(addScene(two, first.id));
const { story, thing: loose } = done(addScene(withPlaced, null));

const pages = (...args: [string | null, readonly string[], Parameters<typeof jotterPages>[3]?]) => {
  const { scene, chapter, open } = jotterPages(story, args[0], args[1], args[2] ?? null);
  return [scene?.id, chapter?.id, open];
};

test("the Jotter shows the clicked scene, or else the only chosen chapter, or else the book", () => {
  expect(pages(placed.id, [second.id])).toEqual([placed.id, first.id, "scene"]);
  expect(pages(null, [second.id])).toEqual([undefined, second.id, "chapter"]);
  expect(pages(null, [first.id, second.id])).toEqual([undefined, undefined, "book"]);
  expect(pages("gone", [])).toEqual([undefined, undefined, "book"]);
});

test("an unplaced scene has no chapter, so it is the chosen one, if any", () => {
  expect(pages(loose.id, [])).toEqual([loose.id, undefined, "scene"]);
  expect(pages(loose.id, [second.id])).toEqual([loose.id, second.id, "scene"]);
});

test("what the author asked for comes first, as long as it is there", () => {
  expect(pages(placed.id, [], { tab: "book" })[2]).toBe("book");
  expect(pages(placed.id, [], { tab: "chapter" })).toEqual([placed.id, first.id, "chapter"]);
  expect(pages(placed.id, [], { tab: "chapter", chapter: second.id })[1]).toBe(second.id);
  expect(pages(null, [], { tab: "scene" })[2]).toBe("book");
  expect(pages(null, [], { tab: "chapter", chapter: "gone" })[2]).toBe("book");
});

test("notes on the whole book change nothing else", () => {
  expect(editStoryNotes(story, "<p>Slower</p>")).toEqual({ ...story, notes: "<p>Slower</p>" });
});
