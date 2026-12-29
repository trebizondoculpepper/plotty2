import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { moveScenes } from "./sceneOrder.ts";
import { addScene, newStory } from "./story.ts";
import { wedges } from "./wheelPlaces.ts";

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
