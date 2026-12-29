import { expect, test } from "vite-plus/test";
import { storyOrder } from "../../model/sceneOrder.ts";
import { addScene, newStory } from "../../model/story.ts";
import { linkTag } from "../../model/tagLinks.ts";
import { addTag } from "../../model/tags.ts";
import { threads } from "../../model/threads.ts";
import { done } from "../../testing/done.ts";
import { layOutWeb } from "./webLayout.ts";

/** The tags of each placed scene, and those of the unplaced ones. */
function web(placed: readonly string[], unplaced: readonly string[] = [], names = "abc") {
  let story = newStory();
  const ids = new Map<string, string>();
  for (const name of names) {
    const tag = done(addTag(story, name));
    story = tag.story;
    ids.set(name, tag.thing.id);
  }
  const add = (tags: string, chapter: string | null) => {
    const scene = done(addScene(story, chapter, { title: tags }));
    story = scene.story;
    for (const name of tags) {
      story = done(linkTag(story, scene.thing.id, ids.get(name) ?? "")).story;
    }
  };
  for (const tags of placed) add(tags, story.chapters[0].id);
  for (const tags of unplaced) add(tags, null);
  return layOutWeb(threads(story), storyOrder(story));
}

const spots = ({ dots }: ReturnType<typeof web>) =>
  dots.map(({ scene, x, y }) => [scene.title, x, y]);

test("each placed scene has a column, and each tag a level", () => {
  const drawn = web(["a", "", "b", "a", "", ""]);
  expect(drawn.columns.map(({ x }) => x)).toEqual([70, 210, 350, 490, 630, 770]);
  expect(spots(drawn)).toEqual([
    ["a", 70, 84],
    ["b", 350, 148],
    ["a", 490, 84],
  ]);
  // The line stops where the tag is last seen, and two columns after it stay empty.
  expect(drawn.lines).toMatchObject([{ tag: { name: "a" }, path: "M70 84H140H420H490" }]);
  expect(drawn).toMatchObject({ width: 840, height: 244 });
});

test("the lines of several tags run through one dot, halfway between them", () => {
  const drawn = web(["a", "ab", "b"]);
  expect(spots(drawn)[1]).toEqual(["ab", 210, 116]);
  expect(drawn.lines.map(({ path }) => path)).toEqual([
    "M70 84H140C175 84 175 116 210 116",
    "M210 116C245 116 245 148 280 148H350",
  ]);
});

test("a dot isn't on the line of a tag that its scene doesn't have", () => {
  expect(spots(web(["b", "ac", "b"]))[1]).toEqual(["ac", 210, 168]);
  expect(spots(web(["abc"]))).toEqual([["abc", 70, 148]]);
  // A third of a level is already far enough away.
  expect(spots(web(["abd"], [], "abcd"))[0][2]).toBeCloseTo(84 + 64 * (4 / 3));
});

test("unplaced scenes with a chosen tag stand apart, and no line runs to them", () => {
  const drawn = web(["a", "a"], ["", "a"]);
  expect(drawn.unplaced).toMatchObject([{ scene: { title: "a" }, x: 390 }]);
  expect(drawn.lines).toMatchObject([{ path: "M70 84H140H210" }]);
  expect(drawn.width).toBe(460);
  expect(web([], ["a"])).toMatchObject({ unplaced: [{ x: 70 }], lines: [], width: 140 });
});
