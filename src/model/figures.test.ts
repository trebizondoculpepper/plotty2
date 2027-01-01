import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { figuresOf, figuresOfStory } from "./figures.ts";
import { addChapter, addScene, newStory } from "./story.ts";

const TEXT = "<p>Snow <strong>fell</strong> &amp; fell.</p><p>Not e\u0301te\u0301 yet</p>";

test("words and characters are those of the main text, with spaces and without markup", () => {
  const own = { words: 7, characters: "Snow fell & fell.".length + "Not été yet".length };
  expect(figuresOf([{ text: TEXT }])).toEqual({ scenes: 1, ...own });
  expect(figuresOf([{ text: TEXT }, { text: "<p></p>" }])).toEqual({ scenes: 2, ...own });
  expect(figuresOf([])).toEqual({ scenes: 0, words: 0, characters: 0 });
});

test("a story has the scenes of the book, and only the number of the others", () => {
  const { story: book, thing: inside } = addChapter(newStory(), {});
  const { story: both, thing: outside } = addChapter(book, {}, "unplacedChapters");
  const words = { title: "Seven words that nobody reads here", precis: "<p>Nor this.</p>" };
  const placed = done(addScene(both, inside.id, { ...words, text: "<p>One two.</p>" })).story;
  const waiting = done(addScene(placed, outside.id, { text: "<p>Three.</p>" })).story;
  const all = done(addScene(waiting, null, { text: "<p>Four.</p>" })).story;
  expect(figuresOfStory(all)).toEqual({ scenes: 1, words: 2, characters: 8, unplaced: 2 });
});
