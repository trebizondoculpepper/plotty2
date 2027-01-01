import { expect, test } from "vite-plus/test";
import { adviceId, chooseGuide, GUIDE_IDS, readAdvice } from "./guide.ts";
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

test("the id of advice says which word of which guide it is about", () => {
  for (const guide of GUIDE_IDS)
    for (const layer of ["stages", "concepts"] as const)
      expect(readAdvice(adviceId(guide, { layer, at: 3 }))).toEqual({ guide, layer, at: 3 });
  for (const other of ["", "scene-1", "story-circle/words/1", "none/stages/1"])
    expect(readAdvice(other)).toBeNull();
});
