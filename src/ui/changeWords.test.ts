import { expect, test } from "vite-plus/test";
import { setGoal, type GoalOf } from "../model/goal.ts";
import { addIdea, editIdea } from "../model/ideas.ts";
import { addPicture, chooseScenePicture, namePicture } from "../model/pictures.ts";
import { moveScenes } from "../model/sceneOrder.ts";
import { putStamp } from "../model/stamps.ts";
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

test("a target is said with what it is of, in any unit", () => {
  const goal = { unit: "minutes", number: 45 } as const;
  const words = (of: GoalOf) => both(done(setGoal(story, of, goal)).story);
  expect(words({ kind: "story" })[0]).toBe("The target of the story changed.");
  expect(words({ kind: "chapter", id: storm })[1]).toBe("The target of “Storm” changed.");
  expect(words({ kind: "scene", id: ash })[0]).toBe("The target of “Ash” changed.");
});

test("a tag that is gone doesn't name the scenes that had it", () => {
  const tag = done(addTag(story, "Kindness"));
  const linked = done(linkTag(tag.story, ash, tag.thing.id)).story;
  expect(changeWords(linked, done(deleteTag(linked, tag.thing.id)).story)).toBe(
    "“Kindness” is gone.",
  );
  expect(changeWords(tag.story, linked)).toBe("The tags of “Ash” changed.");
});

test("a stamp is called one, although it is a link to a tag", () => {
  const fix = done(addTag(story, "Fix", "utility"));
  const snowy = done(putStamp(fix.story, [snow], fix.thing.id)).story;
  expect(changeWords(fix.story, snowy)).toBe("The stamps of “Snow” changed.");
  const tag = done(addTag(snowy, "Kindness"));
  const linked = done(linkTag(tag.story, snow, tag.thing.id)).story;
  expect(changeWords(tag.story, linked)).toBe("The tags of “Snow” changed.");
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

test("the list of what was done says it as it happened, and has no words of an idea", () => {
  const less = done(deleteScenes(story, [ash])).story;
  expect(changeWords(story, less, "logged")).toBe("The scene “Ash” was deleted.");
  expect(changeWords(less, story, "logged")).toBe("The scene “Ash” was added.");
  expect(changeWords(less, story, "turned")).toBe("“Ash” is back.");
  const none = done(deleteScenes(story, [ash, snow])).story;
  expect(changeWords(none, story, "logged")).toBe("2 scenes were added.");
  const idea = done(addIdea(story, "A secret"));
  const other = done(editIdea(idea.story, idea.thing.id, { text: "Another secret" })).story;
  expect(changeWords(story, idea.story, "logged")).toBe("An idea was added.");
  expect(changeWords(idea.story, other, "logged")).toBe("The words of an idea changed.");
  expect(changeWords(idea.story, story, "turned")).toBe("An idea is gone.");
});

test("another story is said by its title", () => {
  expect(changeWords(story, { ...example().story, title: "Ball" })).toBe(
    "The story “Ball” is open.",
  );
  expect(changeWords(story, { ...example().story, title: " " })).toBe(
    "The story without a title is open.",
  );
});

test("a picture that comes or goes is said by what it is of", () => {
  const image = "data:image/png;base64,iVBORw0KGgo=";
  const drawn = done(addPicture(story, ash, { source: "", image })).story;
  const twice = done(addPicture(drawn, ash, { source: "", image })).story;
  expect(changeWords(drawn, story)).toBe("A picture of “Ash” is gone.");
  expect(changeWords(story, drawn)).toBe("A picture of “Ash” is back.");
  expect(changeWords(story, twice)).toBe("2 pictures of “Ash” are back.");
  const named = done(namePicture(drawn, drawn.pictures[0].id, "older")).story;
  expect(changeWords(named, drawn)).toBe("The name of a picture changed.");
  expect(changeWords(story, twice, "logged")).toBe("2 pictures were added.");
  expect(changeWords(drawn, story, "logged")).toBe("A picture was deleted.");
});

test("the picture that stands for a scene is said by the scene", () => {
  const image = "data:image/png;base64,iVBORw0KGgo=";
  const drawn = done(addPicture(story, ash, { source: "", image }));
  const chosen = done(chooseScenePicture(drawn.story, ash, drawn.thing.id)).story;
  expect(changeWords(drawn.story, chosen)).toBe("The picture for “Ash” changed.");
  expect(changeWords(chosen, drawn.story)).toBe("The picture for “Ash” changed.");
});
