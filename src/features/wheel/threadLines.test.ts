import { expect, test } from "vite-plus/test";
import { addScene, newStory, type Story } from "../../model/story.ts";
import { linkTag } from "../../model/tagLinks.ts";
import { addTag } from "../../model/tags.ts";
import { threads } from "../../model/threads.ts";
import { bookCircle, slots, type Wedge } from "../../model/wheelPlaces.ts";
import { done } from "../../testing/done.ts";
import { point, RING, TRACK } from "./geometry.ts";
import { drawThreads } from "./threadLines.ts";

/** Placed scenes with these tags each, and one unplaced scene with the last of them. */
function build(...scenes: readonly (readonly string[])[]): Story {
  let story = newStory();
  scenes.forEach((tags, i) => {
    const chapter = i < scenes.length - 1 ? story.chapters[0].id : null;
    const scene = done(addScene(story, chapter));
    story = scene.story;
    for (const name of tags) {
      const tag = done(addTag(story, name));
      story = done(linkTag(tag.story, scene.thing.id, tag.thing.id)).story;
    }
  });
  return story;
}

function draw(story: Story) {
  const places = (all: readonly Wedge[]) => all.map(({ scene, ...arc }) => ({ scene, arc }));
  return drawThreads(threads(story), places(bookCircle(story).scenes), places(slots(story)));
}

test("lines go to each scene of a tag, and look like its place in the thread", () => {
  const [mara] = draw(build(["Mara"], ["Mara"], ["Mara"], [], ["Mara"]));
  expect(mara).toMatchObject({ x: 0, y: 0 });
  expect(mara.lines.map(({ look, path }) => [look, path])).toEqual([
    ["solid", `M 0 0 L ${point(RING.inner, 45)}`],
    ["dashed", `M 0 0 L ${point(RING.inner, 135)}`],
    ["solid", `M 0 0 L ${point(RING.inner, 225)}`],
    ["dotted", `M 0 0 L ${point(TRACK.inner, 7)}`],
  ]);
});

test("lines of several tags end beside each other", () => {
  const [mara, gun] = draw(build(["Mara", "Gun"], []));
  expect(mara.lines[0].path).toMatch(new RegExp(`L ${point(RING.inner, 179)}$`));
  expect(gun.lines[0].path).toMatch(new RegExp(`L ${point(RING.inner, 181)}$`));
});

test("a scene that doesn't show has no line", () => {
  const story = build(["Mara"], []);
  expect(drawThreads(threads(story), [], [])).toMatchObject([{ lines: [] }]);
});

test("the dots stand in a small grid, and stay in the hub however many there are", () => {
  const dots = (count: number) =>
    draw(
      build(
        Array.from({ length: count }, (_, i) => `Tag ${i}`),
        [],
      ),
    ).map(({ x, y }) => [x, y]);
  expect(dots(2)).toEqual([
    [0, -7.5],
    [0, 7.5],
  ]);
  expect(dots(5)).toEqual([
    [-15, -15],
    [15, -15],
    [-15, 0],
    [15, 0],
    [0, 15],
  ]);
  for (const [x, y] of dots(300)) expect(Math.hypot(x, y)).toBeLessThan(136);
});
