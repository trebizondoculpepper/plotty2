import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { moveScenes } from "./sceneOrder.ts";
import { placeOf } from "./scenePlace.ts";
import { addChapter, addScene, newStory } from "./story.ts";

test("the scenes are counted from 1 in each chapter, and follow each move", () => {
  const two = addChapter(newStory(), { title: "Two" });
  let { story } = two;
  const [first] = story.chapters;
  for (const [chapter, title] of [
    [two.thing.id, "Rose"],
    [first.id, "Ash"],
    [null, "Fog"],
    [first.id, "Snow"],
  ] as const) {
    story = done(addScene(story, chapter, { title })).story;
  }
  const places = () =>
    Object.fromEntries(
      story.scenes.map((scene) => {
        const place = placeOf(story, scene);
        return [scene.title, place && [place.number, place.chapterNumber]];
      }),
    );
  expect(places()).toEqual({ Ash: [1, 1], Snow: [2, 1], Rose: [1, 2], Fog: null });
  const id = (title: string) => story.scenes.find((scene) => scene.title === title)?.id ?? "";
  story = done(moveScenes(story, [id("Snow")], { before: id("Rose") })).story;
  expect(places()).toEqual({ Ash: [1, 1], Snow: [1, 2], Rose: [2, 2], Fog: null });
});
