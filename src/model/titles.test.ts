import { expect, test } from "vite-plus/test";
import { newStory } from "./story.ts";
import {
  freeTitle,
  chapterPlace,
  chapterTitle,
  distinctTitles,
  sceneTitle,
  storyHeading,
  storyTitle,
} from "./titles.ts";

test("something without a title still has words to show", () => {
  expect(sceneTitle({ title: "The storm" })).toBe("The storm");
  expect(sceneTitle({ title: " " })).toBe("Untitled");
  expect(chapterTitle({ title: "One" }, { kind: "novel" })).toBe("One");
  expect(chapterTitle({ title: "" }, { kind: "novel" })).toBe("Untitled chapter");
  expect(chapterTitle({ title: "  " }, { kind: "play" })).toBe("Untitled act");
  expect(storyTitle({ title: "Cinderella" })).toBe("Cinderella");
  expect(storyTitle({ title: " " })).toBe("Unnamed story");
  expect(storyHeading({ title: "Cinderella", kind: "play" })).toBe("Play — Cinderella");
  expect(storyHeading({ title: "", kind: "novel" })).toBe("Novel — Unnamed story");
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

test("only a title that several chapters have gets its place", () => {
  const [chapter] = newStory().chapters;
  const titled = (titles: readonly string[]) =>
    distinctTitles(
      titles.map((title, i) => ({ ...chapter, id: `c${i}`, title })),
      { kind: "play" },
    );
  expect(titled(["Day", "Cut", "Night", "", "cut "])).toEqual([
    ...["Day", "Cut (2)", "Night", "Untitled act", "cut (5)"],
  ]);
  expect(titled(["Cut", "Day", "Cut"])).toEqual(["Cut (1)", "Day", "Cut (3)"]);
  expect(titled(["", " "])).toEqual(["Untitled act (1)", "Untitled act (2)"]);
  expect(titled([])).toEqual([]);
  // An author can have written such a title.
  expect(titled(["Cut", "Cut", "Cut (1)"])).toEqual(["Cut (1)", "Cut (2)", "Cut (1) (3)"]);
  expect(titled(["Cut", "Cut", "Cut (1)", "Cut (1) (3)"])).toEqual([
    ...["Cut (1)", "Cut (2)", "Cut (1) (3)", "Cut (1) (3) (4)"],
  ]);
});

test("a title that another has gets the first number that is free", () => {
  expect(freeTitle("Cinder", [])).toBe("Cinder");
  expect(freeTitle("Cinder", ["Ash", "cinder "])).toBe("Cinder (2)");
  expect(freeTitle("Cinder", ["Cinder", "Cinder (2)", "Cinder (4)"])).toBe("Cinder (3)");
  expect(freeTitle("Cinder", ["Ash"], ["Cinder"])).toBe("Cinder");
  expect(freeTitle("Cinder", ["Cinder"], ["Cinder", "Cinder (2)"])).toBe("Cinder (3)");
  // It goes on from a number of its own, unless that is a year.
  expect(freeTitle("Cinder (2)", ["Cinder", "Cinder (2)"])).toBe("Cinder (3)");
  expect(freeTitle("Cinder (100)", ["Cinder (100)"])).toBe("Cinder (101)");
  expect(freeTitle("Emma (1815)", ["Emma (1815)"])).toBe("Emma (1815) (2)");
  expect(freeTitle("(2)", ["(2)"])).toBe("(2) (2)");
  expect(freeTitle(" ", [" ", ""])).toBe(" ");
});
