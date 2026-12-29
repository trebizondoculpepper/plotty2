import { expect, test } from "vite-plus/test";
import { addScene, newStory, type Story, type Tag } from "./story.ts";
import { linkTag } from "./tagLinks.ts";
import {
  addTag,
  addType,
  deleteTag,
  editTag,
  labelOf,
  recolorTag,
  removeType,
  renameType,
  TAG_COLORS,
} from "./tags.ts";
import { BUILT_IN } from "./tagTypes.ts";
import { done } from "../testing/done.ts";

/** A tag with something in every field. */
const slippers = {
  name: "Glass slippers",
  type: BUILT_IN.object,
  icon: "👠",
  description: "<p>Made by magic.</p>",
  color: "#7f77dd",
  otherNames: ["the slipper"],
  notes: "They fit only one foot.",
} as const;

function withSlippers(story = newStory()): { story: Story; tag: Tag } {
  const added = done(addTag(story, slippers.name));
  const { story: full, thing: tag } = done(editTag(added.story, added.thing.id, slippers));
  return { story: full, tag };
}

test("a new tag has a name, the type Unknown and a colour, and nothing else", () => {
  const { story, thing } = done(addTag(newStory(), " Mara "));
  expect(thing).toEqual({
    id: thing.id,
    name: "Mara",
    type: "unknown",
    icon: "",
    description: "",
    color: "#d6e4f7",
    otherNames: [],
    notes: "",
  });
  expect(story.tags).toEqual([thing]);
});

test("a tag can start with another type", () => {
  expect(done(addTag(newStory(), "Mara", BUILT_IN.character)).thing.type).toBe("character");
});

test("new tags take the six colours in turn", () => {
  let story = newStory();
  for (let i = 0; i < 7; i++) story = done(addTag(story, `Tag ${i}`)).story;
  expect(story.tags.map(({ color }) => color)).toEqual([...TAG_COLORS, TAG_COLORS[0]]);
});

test("adding a name that exists gives the tag that has it, unchanged", () => {
  const { story, tag } = withSlippers();
  const again = done(addTag(story, "glass SLIPPERS ", BUILT_IN.theme));
  expect(again.thing).toEqual(tag);
  expect(again.story).toBe(story);
});

test("a tag keeps its id and its place through edits", () => {
  const { story, tag } = withSlippers();
  const two = done(addTag(story, "Mara")).story;
  const renamed = done(editTag(two, tag.id, { name: " Shoes " }));
  expect(renamed.story.tags).toEqual([{ ...tag, name: "Shoes" }, two.tags[1]]);
  expect(done(editTag(two, tag.id, { name: "GLASS slippers" })).thing.name).toBe("GLASS slippers");
});

test("changing the type of a tag changes nothing else about it", () => {
  const { story, tag } = withSlippers();
  expect(done(editTag(story, tag.id, { type: BUILT_IN.theme })).thing).toEqual({
    ...tag,
    type: "theme",
  });
});

test("every detail of a tag can be emptied but its name", () => {
  const { story, tag } = withSlippers();
  const empty = { icon: "", description: "", otherNames: [], notes: "" };
  expect(done(editTag(story, tag.id, empty)).thing).toEqual({ ...tag, ...empty });
  expect(editTag(story, tag.id, { name: " " })).toEqual({ ok: false, problem: "blank" });
  expect(addTag(story, "")).toEqual({ ok: false, problem: "blank" });
});

test("two tags can't have the same name", () => {
  const { story, tag } = withSlippers(done(addTag(newStory(), "Mara")).story);
  expect(editTag(story, tag.id, { name: "mara" })).toEqual({ ok: false, problem: "taken" });
});

test("an icon is one symbol, however many characters it takes", () => {
  const { story, tag } = withSlippers();
  const icon = (text: string) => done(editTag(story, tag.id, { icon: text })).thing.icon;
  expect(icon("👩‍👧 and more")).toBe("👩‍👧");
  expect(icon(" ★★")).toBe("★");
});

test("other names are clean and differ, and two tags may share one", () => {
  const { story, tag } = withSlippers();
  const otherNames = [" the shoe", "The Shoe", "", "the slipper"];
  expect(done(editTag(story, tag.id, { otherNames })).thing.otherNames).toEqual([
    "the shoe",
    "the slipper",
  ]);
  const mara = done(addTag(story, "Mara"));
  const shared = done(editTag(mara.story, mara.thing.id, { otherNames: ["the slipper"] }));
  expect(shared.thing.otherNames).toEqual(["the slipper"]);
});

test("a tag can't have a type that isn't in its story", () => {
  const refused = { ok: false, problem: "no such type" };
  const other = done(addType(newStory(), "Weapon")).thing.id;
  const { story, tag } = withSlippers();
  expect(addTag(story, "Gun", other)).toEqual(refused);
  expect(editTag(story, tag.id, { type: other })).toEqual(refused);
});

test("removing a type moves all its tags to Unknown, and loses nothing", () => {
  const weapon = done(addType(newStory(), "Weapon"));
  const sword = done(addTag(weapon.story, "Sword", weapon.thing.id));
  const gun = done(addTag(sword.story, "Gun", weapon.thing.id));
  const { story, tag } = withSlippers(gun.story);
  const full = done(
    editTag(story, gun.thing.id, { ...slippers, name: "Gun", type: weapon.thing.id }),
  );

  const removed = done(removeType(full.story, weapon.thing.id));
  expect(removed.thing).toEqual(weapon.thing);
  expect(removed.story.tagTypes).toEqual(newStory().tagTypes);
  expect(removed.story.tags).toEqual([
    { ...sword.thing, type: "unknown" },
    { ...full.thing, type: "unknown" },
    tag,
  ]);
});

test("tags follow their type through a rename", () => {
  const { story, tag } = withSlippers();
  const renamed = done(renameType(story, BUILT_IN.object, "Thing"));
  expect(renamed.thing).toEqual({ id: "object", name: "Thing" });
  expect(renamed.story.tags).toEqual([tag]);
});

test("a refused change to a type changes nothing", () => {
  const { story } = withSlippers();
  expect(removeType(story, BUILT_IN.unknown)).toEqual({ ok: false, problem: "permanent" });
  expect(renameType(story, BUILT_IN.unknown, "A")).toEqual({ ok: false, problem: "permanent" });
  expect(removeType(story, "x9")).toEqual({ ok: false, problem: "missing" });
  expect(addType(story, " ")).toEqual({ ok: false, problem: "blank" });
});

test("deleting a tag takes it out of every scene, and leaves the scenes and the other tags", () => {
  const ball = done(addScene(newStory(), null));
  const home = done(addScene(ball.story, null));
  const mara = done(addTag(home.story, "Mara"));
  const { story, tag } = withSlippers(mara.story);
  const both = done(linkTag(story, ball.thing.id, tag.id)).story;
  const linked = done(linkTag(both, ball.thing.id, mara.thing.id)).story;

  const deleted = done(deleteTag(linked, tag.id));
  expect(deleted.thing).toEqual(tag);
  expect(deleted.story.tags).toEqual([mara.thing]);
  expect(deleted.story.scenes).toEqual([
    { ...ball.thing, tags: [{ tag: mara.thing.id, intensity: 1, role: "" }] },
    home.thing,
  ]);
});

test("a tag that isn't in the story can't be edited or deleted", () => {
  const refused = { ok: false, problem: "missing" };
  expect(editTag(newStory(), "x9", { name: "A" })).toEqual(refused);
  expect(deleteTag(newStory(), "x9")).toEqual(refused);
});

test("a tag has a label only from the author, and can go back to a colour of its own", () => {
  const fog = done(addTag(newStory(), "Fog"));
  expect(labelOf(fog.thing)).toBeNull();
  const { story, thing } = done(addTag(fog.story, "Mara"));
  const teal = done(recolorTag(story, thing.id, "#b1efe0"));
  expect(labelOf(teal.thing)).toBe("#b1efe0");
  expect(teal.story.tags[0]).toBe(story.tags[0]);
  expect(recolorTag(teal.story, thing.id, "#b1efe0")).toMatchObject({ story: teal.story });
  expect(done(recolorTag(teal.story, thing.id, null)).story).toEqual(story);
  expect(done(recolorTag(story, thing.id, null)).story).toBe(story);
  expect(recolorTag(story, "gone", null)).toEqual({ ok: false, problem: "missing" });
});
