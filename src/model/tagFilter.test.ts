import { expect, test } from "vite-plus/test";
import { putStamp } from "./stamps.ts";
import { linkTagNamed } from "./tagLinks.ts";
import { recolor } from "./recolor.ts";
import { filterBy } from "./tagFilter.ts";
import { addScene, newStory, type Story } from "./story.ts";
import { deleteTag, editTag, recolorTag } from "./tags.ts";
import { done } from "../testing/done.ts";
import { withSix } from "../testing/sixStamps.ts";

const [chapter] = newStory().chapters;
const twoScenes = [chapter.id, null].reduce<Story>(
  (story, place) => {
    const edit = addScene(story, place);
    return edit.ok ? edit.story : story;
  },
  { ...newStory(), chapters: [chapter] },
);
const [first, second] = twoScenes.scenes;
const edit = linkTagNamed(twoScenes, first.id, "Mara");
const story = edit.ok ? edit.story : twoScenes;
const [mara] = story.tags;

test("a filter leaves out the scenes without its tag, placed or not", () => {
  const { tag, faded } = filterBy(story, mara.id);
  expect(tag).toBe(mara);
  expect([...faded]).toEqual([second.id]);
});

test("without a tag, or with one that is gone, nothing is left out", () => {
  expect(filterBy(story, null)).toEqual({ tag: null, stamp: null, color: null, faded: new Set() });
  const without = deleteTag(story, mara.id);
  expect(filterBy(without.ok ? without.story : story, mara.id)).toEqual({
    tag: null,
    stamp: null,
    color: null,
    faded: new Set(),
  });
});

test("with a stamp as well, a scene must have both", () => {
  const both = done(putStamp(withSix(story), [second.id], "star")).story;
  expect([...filterBy(both, null, "star").faded]).toEqual([first.id]);
  expect([...filterBy(both, mara.id, "star").faded]).toEqual([first.id, second.id]);
  // It ends when the tag is no stamp any more.
  const typed = done(editTag(both, "star", { type: "theme" })).story;
  expect(filterBy(typed, null, "star")).toMatchObject({ stamp: null, faded: new Set() });
});

test("a colour matches only the scenes that the author gave it", () => {
  const red = "#f4bdbd";
  const { story: scene } = done(recolor(story, "scenes", [second.id], red));
  const { story: both } = done(recolorTag(scene, mara.id, red));
  // The first scene has only a red tag, and a colour that comes by itself.
  expect([...filterBy(both, null, null, red).faded]).toEqual([first.id]);
  expect([...filterBy(both, mara.id, null, red).faded]).toEqual([first.id, second.id]);
  expect([...filterBy(both, null, null, "#bdf4e7").faded]).toEqual([first.id, second.id]);
});
