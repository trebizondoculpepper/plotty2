import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { frequentCharacters } from "./frequentCharacters.ts";
import { moveScenes } from "./sceneOrder.ts";
import { addScene, newStory, type Story } from "./story.ts";
import { addTag } from "./tags.ts";
import { linkTag } from "./tagLinks.ts";

/** Four placed scenes and an unplaced one. "AB" are the characters in the first. */
function story(...inScenes: string[]): Story {
  let now = newStory();
  for (const name of ["B", "A", "C", "D"]) now = done(addTag(now, name, "character")).story;
  now = done(addTag(now, "X", "location")).story;
  for (const [i, names] of inScenes.entries()) {
    const added = done(addScene(now, i < 4 ? now.chapters[0].id : null));
    now = added.story;
    for (const name of names) {
      const tag = now.tags.find((each) => each.name === name)?.id ?? "";
      now = done(linkTag(now, added.thing.id, tag, { intensity: 0 })).story;
    }
  }
  return now;
}

const words = (now: Story, most = 5) =>
  frequentCharacters(now, most).map(({ tag, scenes, rank }) => `${rank} ${tag.name} ${scenes}`);

test("characters stand by their placed scenes, also with an intensity of zero", () => {
  expect(words(story("AX", "ABX", "AX", "X", "CD"))).toEqual(["1 A 3", "2 B 1"]);
  expect(words(story())).toEqual([]);
});

test("those in as many scenes share a rank, and all of the last rank are there", () => {
  const now = story("ABCD", "ABC", "A", "");
  expect(words(now)).toEqual(["1 A 3", "2 B 2", "2 C 2", "4 D 1"]);
  expect(words(now, 2)).toEqual(["1 A 3", "2 B 2", "2 C 2"]);
});

test("a scene that loses its place doesn't count any more", () => {
  const now = story("AB", "B", "", "");
  const apart = done(moveScenes(now, [now.scenes[1].id], { endOf: null })).story;
  expect(words(apart)).toEqual(["1 A 1", "1 B 1"]);
});
