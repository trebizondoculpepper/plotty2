import { expect, test } from "vite-plus/test";
import { intensityGraph, overall, type GraphLine } from "./intensityGraph.ts";
import { moveScenes } from "./sceneOrder.ts";
import { addScene, addChapter, newStory, type Story } from "./story.ts";
import { linkTag } from "./tagLinks.ts";
import { addTag } from "./tags.ts";
import { threads } from "./threads.ts";

type Values = Readonly<Record<string, number | null>>;

/** A story with a chapter for each list of scenes, and then the unplaced ones. */
function build(...groups: readonly (readonly Values[])[]): Story {
  let story: Story = { ...newStory(), chapters: [] };
  groups.forEach((scenes, i) => {
    let chapter: string | null = null;
    if (i < groups.length - 1) {
      const added = addChapter(story, { title: `Chapter ${i + 1}` });
      story = added.story;
      chapter = added.thing.id;
    }
    for (const tags of scenes) {
      const scene = addScene(story, chapter);
      if (!scene.ok) throw new Error(scene.problem);
      story = scene.story;
      for (const [name, intensity] of Object.entries(tags)) {
        const tag = addTag(story, name);
        if (!tag.ok) throw new Error(tag.problem);
        const link = linkTag(tag.story, scene.thing.id, tag.thing.id, { intensity });
        if (!link.ok) throw new Error(link.problem);
        story = link.story;
      }
    }
  });
  return story;
}

const graph = (story: Story, chapters: readonly string[] = []) =>
  intensityGraph(story, threads(story), chapters);

/** Such as "0:4=1:5 1:5-1.5:5", with "=" for solid and "-" for dotted. */
const show = ({ stretches }: GraphLine) =>
  stretches
    .map(({ from, to, isSolid }) =>
      [`${from.x}:${from.intensity}`, `${to.x}:${to.intensity}`].join(isSolid ? "=" : "-"),
    )
    .join(" ");

test("a line is solid between neighbours that have the tag, and crosses zero", () => {
  const [line] = graph(build([{ Mara: -3 }, { Mara: 0.5 }, { Mara: 4 }], [])).lines;
  expect(show(line)).toBe("0:-3=1:0.5 1:0.5=2:4 2:4-2.5:4");
  expect(line.points.map(({ name }) => name)).toEqual(["Introduced", "Step 1", "Last seen"]);
});

test("a scene without the tag has no point, and the line stays level and dotted there", () => {
  const { lines, columns } = graph(build([{}, { Mara: 4 }, {}, { Mara: 5 }, {}], []));
  // Nothing is to the left of the first scene with it.
  expect(show(lines[0])).toBe("1:4-2:4 2:4-3:5 3:5-4:5 4:5-4.5:5");
  expect(lines[0].points.map(({ x }) => x)).toEqual([1, 3]);
  expect(lines[0].assumed).toEqual([
    { x: 2, intensity: 4 },
    { x: 4, intensity: 5 },
  ]);
  expect(columns.map(({ number }) => number)).toEqual([1, 2, 3, 4, 5]);
});

test("zero is a point, and what was never set is at 1", () => {
  const [line] = graph(build([{ Gun: 0 }, { Gun: null }], [])).lines;
  expect(line.points.map(({ intensity }) => intensity)).toEqual([0, 1]);
});

test("unplaced scenes have points and no lines", () => {
  const { lines, unplaced } = graph(build([{ Mara: 2 }], [{}, { Mara: 3, Fog: -1 }]));
  expect(unplaced).toHaveLength(2);
  expect(lines.map(show)).toEqual(["0:2-0.5:2", ""]);
  expect(lines[1].unplaced).toMatchObject([{ x: 1, intensity: -1, name: "Unplaced" }]);
});

test("the chosen chapters show, and lines come in from the others", () => {
  const story = build([{ Mara: 2 }], [{ Mara: 4 }, { Fog: 1 }], [{ Mara: -1 }, { Sea: 1 }], []);
  const [one, two, three] = story.chapters.map(({ id }) => id);
  const second = graph(story, [two]);
  expect(second.columns.map(({ number }) => number)).toEqual([2, 3]);
  expect(second.lines.map(({ tag }) => tag.name)).toEqual(["Mara", "Fog"]);
  expect(show(second.lines[0])).toBe("-0.5:2-0:4 0:4-1:4 1:4-1.5:4");
  // Scenes that only stand beside each other because a chapter is hidden aren't neighbours.
  const others = graph(story, [one, three]).lines;
  expect(show(others[0])).toBe("0:2-1:-1 1:-1-2:-1 2:-1-2.5:-1");
  expect(show(others[1])).toBe("0.5:1-1:1 1:1-2:1 2:1-2.5:1");
});

test("the lines follow when the scenes change places", () => {
  const story = build([{ Mara: 1 }, { Mara: 2 }, { Mara: 3 }], []);
  const [first] = story.scenes;
  const moved = moveScenes(story, [first.id], { after: story.scenes[2].id });
  if (!moved.ok) throw new Error(moved.problem);
  expect(show(graph(moved.story).lines[0])).toBe("0:2=1:3 1:3=2:1 2:1-2.5:1");
  const unplaced = moveScenes(story, [story.scenes[1].id], { endOf: null });
  if (!unplaced.ok) throw new Error(unplaced.problem);
  expect(show(graph(unplaced.story).lines[0])).toBe("0:1=1:3 1:3-1.5:3");
});

test("overall adds up the sizes of what is set in each scene", () => {
  const { lines } = graph(build([{ Mara: 2, Fog: null }, { Mara: -3 }, {}], [{ Mara: 5 }]));
  expect(overall(lines, 3)).toEqual([3, 3, 0]);
});

test("a story without placed scenes has no lines", () => {
  expect(graph(build([], []))).toEqual({ columns: [], unplaced: [], lines: [] });
});
