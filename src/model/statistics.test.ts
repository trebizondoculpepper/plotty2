import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { addIdea, promoteToScene, promoteToTag, resolveIdeas } from "./ideas.ts";
import { statisticsOf } from "./statistics.ts";
import { addScene, editScene, newStory, type Story } from "./story.ts";
import { addTag } from "./tags.ts";

const typesOf = (story: Story) =>
  statisticsOf(story).tagTypes.map(({ type, tags }) => `${type.name} ${tags}`);

test("a blank story has one chapter, and nothing else", () => {
  expect(statisticsOf(newStory())).toMatchObject({
    chapters: 1,
    placed: 0,
    unplaced: 0,
    words: 0,
    tags: 0,
    usedIdeas: 0,
    unusedIdeas: 0,
  });
  expect(typesOf(newStory())).toEqual(["Location 0", "Character 0"]);
});

test("words are those of the main texts, and not of a précis or a note", () => {
  const blank = newStory();
  const one = done(addScene(blank, blank.chapters[0].id));
  const two = done(addScene(one.story, null));
  let story = done(
    editScene(two.story, one.thing.id, {
      precis: "<p>Not these words.</p>",
      notes: "<p>Nor these.</p>",
      text: "<p>The clock <b>strikes</b>.</p>",
    }),
  ).story;
  story = done(editScene(story, two.thing.id, { text: "<p>She runs.</p>" })).story;
  expect(statisticsOf({ ...story, synopsis: "<p>Nor this.</p>" })).toMatchObject({
    placed: 1,
    unplaced: 1,
    words: 5,
  });
});

test("tags are counted by type, and ideas without the retired ones", () => {
  let story = done(addTag(newStory(), "Mara", "character")).story;
  story = done(addTag(story, "Joy", "emotion")).story;
  for (const words of ["Shoe", "Fog", "Rain", "Dust"]) story = done(addIdea(story, words)).story;
  const [shoe, fog, , dust] = story.ideas.map(({ id }) => id);
  story = done(promoteToTag(story, shoe)).story;
  story = done(promoteToScene(story, fog)).story;
  story = done(resolveIdeas(story, [dust])).story;
  expect(typesOf(story)).toEqual(["Location 0", "Character 1", "Emotion 1", "Unknown 1"]);
  expect(statisticsOf(story)).toMatchObject({ tags: 3, usedIdeas: 2, unusedIdeas: 1, unplaced: 1 });
});
