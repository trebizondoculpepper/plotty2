import { expect, test } from "vite-plus/test";
import { newStamp, putStamp } from "./stamps.ts";
import { linkTagNamed } from "./tagLinks.ts";
import { filterBy } from "./tagFilter.ts";
import { addScene, newStory, type Story } from "./story.ts";
import { deleteTag } from "./tags.ts";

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
  expect(filterBy(story, null)).toEqual({ tag: null, stamp: null, faded: new Set() });
  const without = deleteTag(story, mara.id);
  expect(filterBy(without.ok ? without.story : story, mara.id)).toEqual({
    tag: null,
    stamp: null,
    faded: new Set(),
  });
});

test("with a stamp as well, a scene must have both", () => {
  const stamped = putStamp(story, [second.id], newStamp("star"));
  const both = stamped.ok ? stamped.story : story;
  expect([...filterBy(both, null, "star").faded]).toEqual([first.id]);
  expect([...filterBy(both, mara.id, "star").faded]).toEqual([first.id, second.id]);
});
