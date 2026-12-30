import { expect, test } from "vite-plus/test";
import { moveScenes } from "../model/sceneOrder.ts";
import {
  addChapter,
  addScene,
  deleteScenes,
  editScene,
  newStory,
  renameStory,
  type Story,
} from "../model/story.ts";
import { linkTag } from "../model/tagLinks.ts";
import { addTag, deleteTag } from "../model/tags.ts";
import { done } from "../testing/done.ts";
import { changeWords } from "./changeWords.ts";

/** Arrival has Ash and Snow, and Storm has none. */
function example() {
  const arrival = addChapter(newStory("Cinder"), { title: "Arrival" });
  const storm = addChapter(arrival.story, { title: "Storm" });
  const ash = done(addScene(storm.story, arrival.thing.id, { title: "Ash" }));
  const snow = done(addScene(ash.story, arrival.thing.id, { title: "Snow" }));
  return { story: snow.story, ash: ash.thing.id, snow: snow.thing.id, storm: storm.thing.id };
}

const { story, ash, snow, storm } = example();
const both = (after: Story) => [changeWords(story, after), changeWords(after, story)];

test("what comes or goes is said by its name, and several by their number", () => {
  expect(both(done(deleteScenes(story, [ash])).story)).toEqual([
    "“Ash” is gone.",
    "“Ash” is back.",
  ]);
  expect(both(done(deleteScenes(story, [ash, snow])).story)).toEqual([
    "2 scenes are gone.",
    "2 scenes are back.",
  ]);
});

test("a tag that is gone doesn't name the scenes that had it", () => {
  const tag = done(addTag(story, "Kindness"));
  const linked = done(linkTag(tag.story, ash, tag.thing.id)).story;
  expect(changeWords(linked, done(deleteTag(linked, tag.thing.id)).story)).toBe(
    "“Kindness” is gone.",
  );
  expect(changeWords(tag.story, linked)).toBe("The tags of “Ash” changed.");
});

test("a move says where the scenes are now", () => {
  expect(both(done(moveScenes(story, [ash], { endOf: storm })).story)).toEqual([
    "Ash moved: 1 of 1 in Storm.",
    "Ash moved: 1 of 2 in Arrival. Before Snow.",
  ]);
  const swapped = done(moveScenes(story, [ash], { after: snow })).story;
  expect(changeWords(story, swapped)).toMatch(/^(Ash|Snow) moved: [12] of 2 in Arrival\./);
});

test("other changes say what they are of", () => {
  expect(changeWords(story, done(editScene(story, ash, { title: "Cinders" })).story)).toBe(
    "The title of “Cinders” changed.",
  );
  const one = done(editScene(story, ash, { precis: "Cold.", text: "Long." })).story;
  expect(changeWords(story, one)).toBe("The précis and main text of “Ash” changed.");
  const two = done(editScene(one, snow, { precis: "White." })).story;
  expect(changeWords(story, two)).toBe("2 scenes changed.");
  expect(changeWords(story, renameStory(story, "Ball"))).toBe("The title of the story changed.");
  expect(changeWords(story, { ...story, synopsis: "<p>A ball.</p>" })).toBe(
    "The synopsis of the story changed.",
  );
});

test("another story is said by its title", () => {
  expect(changeWords(story, { ...example().story, title: "Ball" })).toBe(
    "The story “Ball” is open.",
  );
  expect(changeWords(story, { ...example().story, title: " " })).toBe(
    "The story without a title is open.",
  );
});
