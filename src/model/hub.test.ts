import { expect, test } from "vite-plus/test";
import { editHub, FIRST_HUB } from "./hub.ts";
import { newStory } from "./story.ts";

test("a new story has the words of the Story Circle, and shows them all", () => {
  expect(newStory().hub).toEqual({
    inner: ["You", "Need", "Go", "Search", "Find", "Take", "Return", "Change"],
    middle: ["Familiar", "Unfamiliar", "Death", "Life"],
    outer: ["Order", "Ignorance", "Chaos", "Enlightenment"],
    hidden: [],
  });
});

test("words are trimmed, and an empty one is Untitled", () => {
  const story = newStory();
  const middle = ["  Home ", "", " \n ", "Two\n words"];
  const after = editHub(story, { ...FIRST_HUB, middle, hidden: ["outer", "inner", "outer"] });
  expect(after).toEqual({
    ...story,
    hub: {
      ...FIRST_HUB,
      middle: ["Home", "Untitled", "Untitled", "Two words"],
      hidden: ["inner", "outer"],
    },
  });
});

test("without a difference, the story stays the same one", () => {
  const story = newStory();
  expect(editHub(story, { ...FIRST_HUB, inner: FIRST_HUB.inner.map((word) => `${word} `) })).toBe(
    story,
  );
  const hidden = editHub(story, { ...FIRST_HUB, hidden: ["middle"] });
  expect(hidden).not.toBe(story);
  expect(editHub(hidden, FIRST_HUB)).toEqual(story);
});
