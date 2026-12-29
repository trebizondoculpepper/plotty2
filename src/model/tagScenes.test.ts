import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { moveScenes } from "./sceneOrder.ts";
import { addChapter, addScene, newStory } from "./story.ts";
import { linkTag } from "./tagLinks.ts";
import { scenesWithTag } from "./tagScenes.ts";
import { addTag } from "./tags.ts";

test("the scenes of a tag come in story order, each with its place and its link", () => {
  const start = newStory();
  const two = addChapter(start, { title: "Two" });
  const tag = done(addTag(two.story, "Mara"));
  let story = tag.story;
  const add = (chapter: string | null, title: string) => {
    const added = done(addScene(story, chapter, { title }));
    story = added.story;
    return added.thing.id;
  };
  const loose = add(null, "Loose");
  const late = add(two.thing.id, "Late");
  add(two.thing.id, "Without");
  const last = add(two.thing.id, "Last");
  const early = add(start.chapters[0].id, "Early");
  for (const id of [loose, late, last, early]) {
    story = done(linkTag(story, id, tag.thing.id, { intensity: 0 })).story;
  }

  const places = () =>
    scenesWithTag(story, tag.thing.id).map(({ scene, place, link }) => [
      scene.title,
      place && place.chapter.title,
      place && place.number,
      link.intensity,
    ]);
  expect(places()).toEqual([
    ["Early", start.chapters[0].title, 1, 0],
    ["Late", "Two", 1, 0],
    ["Last", "Two", 3, 0],
    ["Loose", null, null, 0],
  ]);
  story = done(moveScenes(story, [last], { before: late })).story;
  expect(places().map(([title, , number]) => `${title} ${number}`)).toEqual([
    "Early 1",
    "Last 1",
    "Late 2",
    "Loose null",
  ]);
  expect(scenesWithTag(story, "gone")).toEqual([]);
});
