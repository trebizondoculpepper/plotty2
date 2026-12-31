import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { moveScenes } from "./sceneOrder.ts";
import { placeOf, sceneHeading } from "./scenePlace.ts";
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

test("unplaced scenes with the same title are counted", () => {
  let story = newStory();
  for (const title of ["Fog", "", "Fog ", "Mist", ""]) {
    story = done(addScene(story, null, { title })).story;
  }
  expect(story.scenes.map((scene) => sceneHeading(story, scene))).toEqual([
    "Unplaced — Fog (1)",
    "Unplaced (1)",
    "Unplaced — Fog (2)",
    "Unplaced — Mist",
    "Unplaced (2)",
  ]);
});

test("the heading of a scene has its place and its title, as far as it has them", () => {
  const start = newStory();
  const [chapter] = start.chapters;
  let story = done(addScene(start, chapter.id, { title: "Ash" })).story;
  story = done(addScene(story, chapter.id, { title: " " })).story;
  story = done(addScene(story, null, { title: "Fog" })).story;
  story = done(addScene(story, null, { title: "" })).story;
  const headings = (kind: typeof story.kind) =>
    story.scenes.map((scene) => sceneHeading({ ...story, kind }, scene));
  const [ash, blank, ...unplaced] = ["Ash", " ", "Fog", ""].map((title) =>
    story.scenes.findIndex((scene) => scene.title === title),
  );
  const chapters = headings("novel");
  expect([ash, blank, ...unplaced].map((i) => chapters[i])).toEqual([
    "Chapter 1, Scene 1 — Ash",
    "Chapter 1, Scene 2",
    "Unplaced — Fog",
    "Unplaced",
  ]);
  expect(headings("play")[ash]).toBe("Act 1, Scene 1 — Ash");
});
