import { expect, test } from "vite-plus/test";
import type { Idea } from "../model/story.ts";
import { addIdea } from "../model/ideas.ts";
import { newStory } from "../model/story.ts";
import { done } from "../testing/done.ts";
import { distinctIdeaNames, ideaNames, notesOf, placeAmong, placeInOrder } from "./ideaNames.ts";

/** Ideas with these words, whose ids are their places. */
function ideas(...words: readonly string[]): readonly Idea[] {
  const { thing } = done(addIdea(newStory("A"), "x", "event", { x: 0, y: 0 }));
  return words.map((text, i) => ({ ...thing, id: String(i), text }));
}

test("ideas with the same words are numbered, and long ones are cut", () => {
  const names = ideaNames(ideas("Fog", "Shoe", "Fog", "One\nTwo", "a".repeat(90)));
  expect([...names.values()]).toEqual([
    "Fog, 1 of 2",
    "Shoe",
    "Fog, 2 of 2",
    "One…",
    `${"a".repeat(80)}…`,
  ]);
});

test("a card is where the nearest other one is", () => {
  const names = new Map([
    ["a", "Fog"],
    ["b", "Shoe"],
    ["c", "Clock"],
  ]);
  const place = (x: number, y: number) =>
    placeAmong(
      "c",
      [
        { id: "a", x: 0, y: 0 },
        { id: "b", x: 900, y: 0 },
        { id: "c", x, y },
      ],
      names,
    );
  expect(place(200, 20)).toBe("right of Fog");
  expect(place(700, 0)).toBe("left of Shoe");
  expect(place(0, 90)).toBe("below Fog");
  expect(place(10, -90)).toBe("above Fog");
  expect(place(0, 0)).toBe("on top of Fog");
  expect(placeAmong("c", [{ id: "c", x: 0, y: 0 }], names)).toBe("");
  expect(placeAmong("d", [], names)).toBe("");
});

test("in the grid a card has a number", () => {
  const all = ideas("Fog", "Shoe");
  const names = ideaNames(all);
  expect(placeInOrder("0", all, names)).toBe("1 of 2");
  expect(placeInOrder("1", all, names)).toBe("2 of 2, after Fog");
});

/** What each is called in a list to choose from. */
const inList = (...words: readonly string[]) => [...distinctIdeaNames(ideas(...words)).values()];

test("in a list, only those that begin alike also have what comes next", () => {
  expect(inList("Fog\nAt the\nharbour", "Fog\nIn the forest", "Rain\nAll day", "Fog")).toEqual([
    "Fog… At the harbour",
    "Fog… In the forest",
    "Rain…",
    "Fog",
  ]);
});

test("in a list, those that are alike for longer than they show are numbered", () => {
  const long = `Fog\n${"grey ".repeat(40)}`;
  // As much as fits in 80 characters.
  const shown = `Fog… ${Array(16).fill("grey").join(" ")}…`;
  expect(inList(`${long}one`, `${long}two`)).toEqual([`${shown}, 1 of 2`, `${shown}, 2 of 2`]);
});

test("in a list, no name is there twice, whatever the ideas say", () => {
  expect(inList("Fog\nA B", "Fog\nA  B", "Fog… A B, 1 of 2")).toEqual([
    "Fog… A B, 1 of 2, 1 of 2",
    "Fog… A B, 2 of 2",
    "Fog… A B, 1 of 2, 2 of 2",
  ]);
});

test("the notes are what comes below the title, or all of it when that is cut", () => {
  expect(notesOf("Fog")).toBe("");
  expect(notesOf(" Fog\n\nAt the harbour\nBefore dawn ")).toBe("At the harbour\nBefore dawn");
  const long = "grey ".repeat(40).trim();
  expect(notesOf(long)).toBe(long);
});
