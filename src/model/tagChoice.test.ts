import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { moveScenes } from "./sceneOrder.ts";
import { addScene, newStory, type Story } from "./story.ts";
import { chooseTags, inThreadOrder, isChosen, NEW_CHOICE, type ThreadOrder } from "./tagChoice.ts";
import { linkTag } from "./tagLinks.ts";
import { addTag, deleteTag, editTag } from "./tags.ts";
import { threads } from "./threads.ts";

/** Five scenes in the chapter and one unplaced, and tags in the scenes with these numbers. */
function story(tags: Readonly<Record<string, readonly number[]>>) {
  let now: Story = newStory();
  const scenes = Array.from({ length: 6 }, (_, i) => {
    const scene = done(addScene(now, i < 5 ? now.chapters[0].id : null));
    now = scene.story;
    return scene.thing.id;
  });
  const ids: Record<string, string> = {};
  for (const [name, numbers] of Object.entries(tags)) {
    const tag = done(addTag(now, name));
    now = tag.story;
    ids[name] = tag.thing.id;
    for (const number of numbers) {
      now = done(linkTag(now, scenes[number - 1], tag.thing.id)).story;
    }
  }
  return { story: now, scenes, ids };
}

const chosen = (now: Story, choice = NEW_CHOICE) =>
  threads(now).flatMap((thread) => (isChosen(choice, thread) ? [thread.tag.name] : []));

const ordered = (now: Story, order: ThreadOrder) =>
  inThreadOrder(threads(now), order).map(({ tag }) => tag.name);

test("at first the tags are chosen that a scene has, also once it gets one", () => {
  const { story: now, scenes, ids } = story({ Mara: [1], Storm: [6], Ring: [] });
  expect(chosen(now)).toEqual(["Mara", "Storm"]);
  expect(chosen(done(linkTag(now, scenes[0], ids.Ring)).story)).toEqual(["Mara", "Storm", "Ring"]);
});

test("what the author ticks and unticks stays, whatever happens to the tag", () => {
  const { story: now, scenes, ids } = story({ Mara: [1], Storm: [2], Ring: [] });
  const without = chooseTags(NEW_CHOICE, [ids.Mara], false);
  const choice = chooseTags(without, [ids.Ring], true);
  expect(chosen(now, choice)).toEqual(["Storm", "Ring"]);
  expect(chosen(done(linkTag(now, scenes[4], ids.Mara)).story, choice)).toEqual(["Storm", "Ring"]);
  expect(chosen(done(editTag(now, ids.Ring, { name: "Lamp" })).story, choice)).toEqual([
    "Storm",
    "Lamp",
  ]);
  expect(chosen(done(deleteTag(now, ids.Ring)).story, choice)).toEqual(["Storm"]);
  // As undo brings it back.
  expect(chosen(now, choice)).toEqual(["Storm", "Ring"]);
  expect(chosen(now, chooseTags(choice, Object.values(ids), true))).toHaveLength(3);
  expect(chosen(now, chooseTags(choice, Object.values(ids), false))).toEqual([]);
});

test("tags come by introduction, by where they are last seen, or by name", () => {
  const { story: now, scenes } = story({
    None: [],
    Loose: [6],
    Éa: [2, 5],
    Ash: [1, 3, 6],
    Fog: [2, 3],
  });
  expect(ordered(now, "introduction")).toEqual(["Ash", "Éa", "Fog", "Loose", "None"]);
  expect(ordered(now, "last seen")).toEqual(["Ash", "Fog", "Éa", "Loose", "None"]);
  expect(ordered(now, "name")).toEqual(["Ash", "Éa", "Fog", "Loose", "None"]);
  const moved = done(moveScenes(now, [scenes[4]], { before: scenes[0] })).story;
  expect(ordered(moved, "introduction")).toEqual(["Éa", "Ash", "Fog", "Loose", "None"]);
});
