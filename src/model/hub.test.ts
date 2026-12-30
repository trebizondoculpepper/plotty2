import { expect, test } from "vite-plus/test";
import { cleanHub, FIRST_HUB, sameHub } from "./hub.ts";
import { newStory } from "./story.ts";

test("a new story has the words of the Story Circle", () => {
  expect(newStory().hub).toEqual({
    inner: ["You", "Need", "Go", "Search", "Find", "Take", "Return", "Change"],
    middle: ["Familiar", "Unfamiliar", "Death", "Life"],
    outer: ["Order", "Ignorance", "Chaos", "Enlightenment"],
    hidden: [],
  });
});

test("words are trimmed, and an empty one is Untitled", () => {
  const middle = ["  Home ", "", " \n ", "Two\n words"];
  expect(cleanHub({ ...FIRST_HUB, middle, hidden: ["outer", "inner", "outer"] })).toEqual({
    ...FIRST_HUB,
    middle: ["Home", "Untitled", "Untitled", "Two words"],
    hidden: ["inner", "outer"],
  });
});

test("other words, or another circle hidden, make a difference", () => {
  expect(sameHub(FIRST_HUB, { ...FIRST_HUB })).toBe(true);
  expect(sameHub(FIRST_HUB, { ...FIRST_HUB, outer: ["Up", "Right", "Down", "Left"] })).toBe(false);
  expect(sameHub(FIRST_HUB, { ...FIRST_HUB, hidden: ["middle"] })).toBe(false);
});
