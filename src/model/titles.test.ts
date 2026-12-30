import { expect, test } from "vite-plus/test";
import { newStory } from "./story.ts";
import { chapterPlace, chapterTitle, sceneTitle, storyHeading, storyTitle } from "./titles.ts";

test("something without a title still has words to show", () => {
  expect(sceneTitle({ title: "The storm" })).toBe("The storm");
  expect(sceneTitle({ title: " " })).toBe("Untitled");
  expect(chapterTitle({ title: "One" }, { kind: "novel" })).toBe("One");
  expect(chapterTitle({ title: "" }, { kind: "novel" })).toBe("Untitled chapter");
  expect(chapterTitle({ title: "  " }, { kind: "play" })).toBe("Untitled act");
  expect(storyTitle({ title: "Cinderella" })).toBe("Cinderella");
  expect(storyTitle({ title: " " })).toBe("Untitled plot");
  expect(storyHeading({ title: "Cinderella", kind: "play" })).toBe("Play — Cinderella");
  expect(storyHeading({ title: "", kind: "novel" })).toBe("Novel — Untitled plot");
});

test("the place of a scene tells a chapter outside the book from one in it", () => {
  const [chapter] = newStory().chapters;
  const story = {
    ...newStory(),
    chapters: [{ ...chapter, id: "in", title: "Day" }],
    unplacedChapters: [{ ...chapter, id: "out", title: "Day" }],
  };
  expect(["in", "out", "gone", null].map((id) => chapterPlace(story, id))).toEqual([
    ...["Day", "Unplaced: Day", "Unplaced", "Unplaced"],
  ]);
});
