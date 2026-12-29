import * as fc from "fast-check";
import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { moveScenes } from "./sceneOrder.ts";
import { addScene, newStory, type Story } from "./story.ts";
import { editTagLink, linkTag } from "./tagLinks.ts";
import { addTag } from "./tags.ts";
import { threads } from "./threads.ts";

/** A story with scenes in its chapter, of which the tag "Slippers" is in those with these numbers. */
function story(count: number, tagged: readonly number[]) {
  const tag = done(addTag(newStory(), "Slippers"));
  let now = tag.story;
  const ids = Array.from({ length: count }, (_, i) => {
    const scene = done(addScene(now, now.chapters[0].id, { title: String(i + 1) }));
    now = scene.story;
    return scene.thing.id;
  });
  for (const number of tagged) now = done(linkTag(now, ids[number - 1], tag.thing.id)).story;
  return { story: now, ids, tag: tag.thing.id };
}

const read = (now: Story) =>
  threads(now).map(({ tag, scenes, goneFor }) => [
    tag.name,
    scenes.map(({ scene, name }) => `${name} — ${scene.title}`).join(", "),
    goneFor,
  ]);

test("a thread has one entry for each scene with the tag, named by story order", () => {
  expect(read(story(4, [4, 1, 2]).story)).toEqual([
    ["Slippers", "Introduced — 1, Step 1 — 2, Last seen — 4", 0],
  ]);
  expect(read(story(2, [1]).story)).toEqual([["Slippers", "Introduced — 1", 1]]);
  expect(read(story(2, []).story)).toEqual([]);
});

test("a tag that disappears says for how many scenes it has been gone", () => {
  expect(threads(story(20, [2, 4, 6]).story)[0].goneFor).toBe(14);
});

test("the names follow when scenes move, and an unplaced scene never counts", () => {
  const { story: before, ids } = story(3, [1, 2, 3]);
  const moved = done(moveScenes(before, [ids[2]], { before: ids[0] })).story;
  expect(read(moved)).toEqual([["Slippers", "Introduced — 3, Step 1 — 1, Last seen — 2", 0]]);
  const loose = done(moveScenes(before, [ids[2]], { endOf: null })).story;
  expect(read(loose)).toEqual([["Slippers", "Introduced — 1, Last seen — 2, Unplaced — 3", 0]]);
  const all = done(moveScenes(before, ids, { endOf: null })).story;
  expect(read(all)).toEqual([["Slippers", "Unplaced — 1, Unplaced — 2, Unplaced — 3", 0]]);
});

test("a tag at zero is there, and one that isn't linked is not", () => {
  const { story: before, ids, tag } = story(3, [1, 3]);
  const zero = done(editTagLink(before, ids[0], tag, { intensity: 0, role: "revealed" })).story;
  expect(threads(zero)[0].scenes.map(({ link }) => [link.intensity, link.role])).toEqual([
    [0, "revealed"],
    [1, ""],
  ]);
});

test("threads come by introduction, and those without a placed scene last", () => {
  const { story: start, ids } = story(3, [3]);
  const early = done(addTag(start, "Early"));
  const loose = done(addTag(early.story, "Loose"));
  const none = done(addTag(loose.story, "None"));
  const scene = done(addScene(none.story, null, { title: "Loose one" }));
  const tagged = done(linkTag(scene.story, scene.thing.id, loose.thing.id)).story;
  const both = done(linkTag(tagged, ids[1], early.thing.id)).story;
  expect(threads(both).map(({ tag }) => tag.name)).toEqual(["Early", "Slippers", "Loose"]);
});

test("whatever the tagged scenes, the shape adds up", () => {
  const some = fc.integer({ min: 1, max: 15 }).chain((count) =>
    fc.record({
      count: fc.constant(count),
      tagged: fc.uniqueArray(fc.integer({ min: 1, max: count }), { minLength: 1 }),
    }),
  );
  return fc.assert(
    fc.property(some, ({ count, tagged }) => {
      const [thread] = threads(story(count, tagged).story);
      expect(thread.scenes).toHaveLength(tagged.length);
      expect(thread.scenes[0].name).toBe("Introduced");
      expect(thread.goneFor).toBe(count - Math.max(...tagged));
    }),
  );
});
