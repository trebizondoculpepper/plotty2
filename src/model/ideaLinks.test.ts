import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { addIdea, deleteIdea, mergeIdeas } from "./ideas.ts";
import {
  addLinkedIdea,
  labelLink,
  linkable,
  linkBetween,
  linkIdeas,
  linksOf,
  unlinkIdeas,
} from "./ideaLinks.ts";
import { newStory, type Story } from "./story.ts";
import { ideaWords } from "./titles.ts";

const MISSING = { ok: false, problem: "missing" };

/** A story with some ideas, and their ids. */
function withIdeas(...texts: string[]): { story: Story; ids: string[] } {
  const story = texts.reduce((now, text) => done(addIdea(now, text)).story, newStory());
  return { story, ids: story.ideas.map(({ id }) => id) };
}

test("two ideas are linked once, with a label or without", () => {
  const { story, ids } = withIdeas("Godmother", "Slippers", "Fog");
  const [a, b, c] = ids;
  const one = done(linkIdeas(story, [a, b], " creates "));
  expect(one.thing).toEqual({ between: [a, b], label: "creates" });
  const two = done(linkIdeas(one.story, [c, a])).story;
  expect(linksOf(two, a).map(({ idea, label }) => [ideaWords(idea), label])).toEqual([
    ["Slippers", "creates"],
    ["Fog", ""],
  ]);
  expect(linkable(two, b).map(({ id }) => id)).toEqual([c]);
  expect(linkBetween(two, [b, a])).toBe(one.thing);
  expect(linkBetween(two, [b, c])).toBeUndefined();

  expect(linkIdeas(two, [b, a])).toEqual({ ok: false, problem: "linked" });
  expect(linkIdeas(two, [a, a])).toEqual({ ok: false, problem: "itself" });
  expect(linkIdeas(two, [a, "x9"])).toEqual(MISSING);
});

test("a label changes and goes, and a link goes without its ideas", () => {
  const { story, ids } = withIdeas("Godmother", "Slippers");
  const [a, b] = ids;
  const linked = done(linkIdeas(story, [a, b])).story;
  const labelled = done(labelLink(linked, [b, a], "makes ")).story;
  expect(labelled.links).toEqual([{ between: [a, b], label: "makes" }]);
  expect(done(labelLink(labelled, [a, b], " makes")).story).toBe(labelled);
  expect(done(labelLink(labelled, [a, b], " ")).story).toEqual(linked);
  expect(done(unlinkIdeas(labelled, [b, a])).story).toEqual(story);
  expect(labelLink(story, [a, b], "makes")).toEqual(MISSING);
  expect(unlinkIdeas(story, [a, b])).toEqual(MISSING);
});

test("a new linked idea lies near the first, clear of other cards", () => {
  const { story, ids } = withIdeas("Godmother");
  const words = { text: "Slippers", type: "object", label: "creates" } as const;
  const one = done(addLinkedIdea(story, ids[0], words));
  expect(one.thing).toMatchObject({ text: "<p>Slippers</p>", type: "object", where: "board" });
  expect(one.story.links).toEqual([{ between: [ids[0], one.thing.id], label: "creates" }]);
  const two = done(addLinkedIdea(one.story, ids[0], words));
  const spots = two.story.ideas.map(({ x, y }) => `${x} ${y}`);
  expect(new Set(spots).size).toBe(3);

  expect(addLinkedIdea(story, ids[0], { ...words, text: " " })).toEqual({
    ok: false,
    problem: "blank",
  });
  expect(addLinkedIdea(story, "x9", words)).toEqual(MISSING);
});

test("deleting an idea deletes its links, and no others", () => {
  const { story, ids } = withIdeas("Godmother", "Slippers", "Fog");
  const [a, b, c] = ids;
  const linked = done(linkIdeas(done(linkIdeas(story, [a, b])).story, [b, c])).story;
  expect(done(deleteIdea(linked, a)).story.links).toEqual([{ between: [b, c], label: "" }]);
  expect(done(deleteIdea(linked, b)).story.links).toEqual([]);
});

test("a merged idea is linked to the others that its ideas were linked to", () => {
  const { story, ids } = withIdeas("Godmother", "Slippers", "Fog", "Clock");
  const [a, b, c, d] = ids;
  let now = done(linkIdeas(story, [a, b], "creates")).story;
  now = done(linkIdeas(now, [a, c])).story;
  now = done(linkIdeas(now, [c, b], "hides")).story;
  now = done(linkIdeas(now, [c, d], "stops")).story;
  const merged = done(mergeIdeas(now, [a, b]));
  expect(linksOf(merged.story, merged.thing.id)).toMatchObject([
    { idea: { id: c }, label: "hides" },
  ]);
  // Those that were merged have none any more.
  expect(merged.story.links).toHaveLength(2);
});
