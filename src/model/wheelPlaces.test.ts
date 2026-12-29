import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { moveScenes } from "./sceneOrder.ts";
import { addScene, newStory } from "./story.ts";
import { slots, wedges } from "./wheelPlaces.ts";

test("placed scenes share the circle equally, and unplaced ones have no part of it", () => {
  let story = newStory();
  const chapter = story.chapters[0].id;
  expect(wedges(story)).toEqual([]);
  const ids: string[] = [];
  for (let i = 0; i < 3; i++) {
    const added = done(addScene(story, chapter));
    story = done(addScene(added.story, null)).story;
    ids.push(added.thing.id);
  }
  expect(wedges(story)).toEqual([
    { scene: ids[0], start: 0, width: 120 },
    { scene: ids[1], start: 120, width: 120 },
    { scene: ids[2], start: 240, width: 120 },
  ]);
  const unplaced = done(moveScenes(story, [ids[0]], { endOf: null })).story;
  expect(wedges(unplaced)).toEqual([
    { scene: ids[1], start: 0, width: 180 },
    { scene: ids[2], start: 180, width: 180 },
  ]);
});

test("unplaced scenes wait one after the other, closer together when there are many", () => {
  const start = newStory();
  let story = done(addScene(start, start.chapters[0].id)).story;
  expect(slots(story)).toEqual([]);
  const add = (count: number) => {
    for (let i = 0; i < count; i++) story = done(addScene(story, null)).story;
    return slots(story).map(({ start, width }) => [start, width]);
  };
  expect(add(2)).toEqual([
    [0, 14],
    [14, 14],
  ]);
  const many = add(32);
  expect(many).toHaveLength(34);
  expect(many[33]).toEqual([330, 10]);
});
