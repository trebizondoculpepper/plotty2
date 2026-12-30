import { expect, test } from "vite-plus/test";
import { chooseGuide } from "./guide.ts";
import { newStory } from "./story.ts";

test("a new story has no guide, and choosing one changes nothing else", () => {
  const story = newStory("Cinder");
  expect(story.guide).toBeNull();
  const guided = chooseGuide(story, "story-circle");
  expect(guided).toEqual({ ...story, guide: "story-circle" });
  expect(chooseGuide(guided, null)).toEqual(story);
});

test("choosing the same again is no change", () => {
  const story = newStory();
  expect(chooseGuide(story, null)).toBe(story);
});
