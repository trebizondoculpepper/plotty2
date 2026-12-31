import { expect, test } from "vite-plus/test";
import { addScene, newStory } from "./story.ts";
import {
  addTaggedScene,
  editTagLink,
  INTENSITY,
  linkTag,
  linkTagNamed,
  nearestIntensity,
  unlinkTag,
  unlinkTags,
  writeScene,
} from "./tagLinks.ts";
import { addTag, editTag } from "./tags.ts";
import { done } from "../testing/done.ts";

const MISSING = { ok: false, problem: "missing" };

const ball = done(addScene(newStory(), null));
const home = done(addScene(ball.story, null));
const gun = done(addTag(home.story, "Gun", "thing"));
const mara = done(addTag(gun.story, "Mara"));
/** Two scenes and two tags, with no links between them. */
const story = mara.story;
const [scene, tag] = [ball.thing.id, gun.thing.id];

const linked = done(linkTag(story, scene, tag, { intensity: 3, role: "revealed" })).story;

test("a new link has the intensity 1 and no role", () => {
  const { story: now, thing } = done(linkTag(story, scene, tag));
  expect(thing).toEqual({ tag, intensity: 1, role: "" });
  expect(now.scenes).toEqual([{ ...ball.thing, tags: [thing] }, home.thing]);
  expect(now.tags).toBe(story.tags);
});

test("a scene can have several tags, and a tag several scenes", () => {
  const two = done(linkTag(linked, scene, mara.thing.id)).story;
  const three = done(linkTag(two, home.thing.id, tag, { role: "fired" })).story;
  expect(three.scenes.map(({ tags }) => tags)).toEqual([
    [
      { tag, intensity: 3, role: "revealed" },
      { tag: mara.thing.id, intensity: 1, role: "" },
    ],
    [{ tag, intensity: 1, role: "fired" }],
  ]);
});

test("linking twice keeps the link that is there", () => {
  const again = done(linkTag(linked, scene, tag, { intensity: 5, role: "fired" }));
  expect(again.thing).toEqual({ tag, intensity: 3, role: "revealed" });
  expect(again.story).toBe(linked);
});

test("only the stamp Text has words on a link, whatever its name and its type", () => {
  const tags = story.tags.map((each) =>
    each.id === tag ? { ...each, type: "utility" as const, stamp: "words" as const } : each,
  );
  const link = { tag, intensity: 0, role: "spoken", words: "too slow" };
  const on = done(linkTag({ ...story, tags }, scene, tag, { ...link, words: " too slow " }));
  expect(on.thing).toEqual(link);
  const both = done(linkTag(on.story, home.thing.id, tag, { words: "too long" })).story;
  const renamed = done(editTag(both, tag, { name: "Remark", type: "theme" })).story;
  expect(renamed.tags[0]).toMatchObject({ name: "Remark", type: "theme", stamp: "words" });
  expect(renamed.scenes.map(({ tags: links }) => links[0].words)).toEqual(["too slow", "too long"]);
  const stronger = done(editTagLink(renamed, scene, tag, { intensity: 2 })).thing;
  expect(stronger).toEqual({ ...link, intensity: 2 });
  const emptied = done(editTagLink(renamed, scene, tag, { words: " " })).thing;
  expect(emptied).toEqual({ tag, intensity: 0, role: "spoken" });
  const other = done(linkTag(story, scene, mara.thing.id, { words: "too slow" })).thing;
  expect(other).toEqual({ tag: mara.thing.id, intensity: 1, role: "" });
});

test("a role is one text in any words, without spaces at the ends", () => {
  const edited = done(editTagLink(linked, scene, tag, { role: " drawn and fired " }));
  expect(edited.thing).toEqual({ tag, intensity: 3, role: "drawn and fired" });
  expect(edited.story.scenes[0].tags).toEqual([edited.thing]);
  expect(done(editTagLink(linked, scene, tag, { role: "" })).thing.role).toBe("");
});

test("editing one link leaves the others", () => {
  const two = done(linkTag(linked, scene, mara.thing.id)).story;
  const edited = done(editTagLink(two, scene, mara.thing.id, { intensity: -2 })).story;
  expect(edited.scenes[0].tags).toEqual([
    { tag, intensity: 3, role: "revealed" },
    { tag: mara.thing.id, intensity: -2, role: "" },
  ]);
});

test("a cleared intensity goes back to 1 and keeps the role", () => {
  expect(done(editTagLink(linked, scene, tag, { intensity: null })).thing).toEqual({
    tag,
    intensity: 1,
    role: "revealed",
  });
});

test("an intensity of zero keeps the link", () => {
  const zero = done(editTagLink(linked, scene, tag, { intensity: 0 })).story;
  expect(zero.scenes[0].tags).toEqual([{ tag, intensity: 0, role: "revealed" }]);
  expect(done(linkTag(story, scene, tag, { intensity: -0 })).thing.intensity).toBe(0);
});

test("every half step from -5 to 5 is an intensity", () => {
  const values = Array.from({ length: 21 }, (_, i) => -5 + i / 2);
  expect([values[0], values[20]]).toEqual([INTENSITY.min, INTENSITY.max]);
  for (const intensity of values) {
    expect(done(editTagLink(linked, scene, tag, { intensity })).thing.intensity).toBe(intensity);
  }
});

test.each([5.5, -5.5, 0.25, 1.1, NaN, Infinity, -Infinity])(
  "%d is refused as an intensity",
  (intensity) => {
    const refused = { ok: false, problem: "intensity" };
    expect(linkTag(story, scene, tag, { intensity })).toEqual(refused);
    expect(editTagLink(linked, scene, tag, { intensity })).toEqual(refused);
  },
);

test("unlinking takes the tag off that scene only", () => {
  const both = done(linkTag(linked, home.thing.id, tag)).story;
  const { story: now, thing } = done(unlinkTag(both, scene, tag));
  expect(thing).toEqual({ tag, intensity: 3, role: "revealed" });
  expect(now.scenes).toEqual([ball.thing, both.scenes[1]]);
  expect(now.tags).toBe(both.tags);
});

test("several tags are taken off their scenes in one step", () => {
  const all = [
    [scene, tag],
    [scene, mara.thing.id],
    [home.thing.id, tag],
  ] as const;
  const linkedAll = all.reduce((now, [to, what]) => done(linkTag(now, to, what)).story, story);
  const gone = [
    { scene, tag },
    { scene: home.thing.id, tag },
    { scene: "x9", tag },
  ];
  const { story: now } = done(unlinkTags(linkedAll, gone));
  expect(now.scenes.map(({ tags }) => tags.map((link) => link.tag))).toEqual([[mara.thing.id], []]);
  expect(now.tags).toBe(linkedAll.tags);
  expect(unlinkTags(now, gone)).toEqual(MISSING);
});

test("a new scene with a tag is unplaced and comes last", () => {
  const { story: now, thing } = done(addTaggedScene(story, tag, "At the wall"));
  expect(now.scenes.slice(0, -1)).toEqual(story.scenes);
  expect(now.scenes.at(-1)).toMatchObject({
    id: thing.id,
    chapter: null,
    title: "At the wall",
    tags: [{ tag, intensity: 1, role: "" }],
  });
  expect(addTaggedScene(story, "x9", "At the wall")).toEqual(MISSING);
});

test("links stay when their tag gets another type", () => {
  expect(done(editTag(linked, tag, { type: "macguffin" })).story.scenes).toBe(linked.scenes);
});

test("a scene, tag or link that the story doesn't have is refused", () => {
  expect(linkTag(story, "x9", tag)).toEqual(MISSING);
  expect(linkTag(story, scene, "x9")).toEqual(MISSING);
  expect(editTagLink(story, "x9", tag, {})).toEqual(MISSING);
  expect(editTagLink(story, scene, tag, { role: "fired" })).toEqual(MISSING);
  expect(unlinkTag(story, "x9", tag)).toEqual(MISSING);
  expect(unlinkTag(story, scene, tag)).toEqual(MISSING);
});

test("the nearest intensity is within the range and on a step", () => {
  expect([null, 0, -0, 0.3, 0.2, 2.5, 9, -9].map(nearestIntensity)).toEqual([
    1, 0, 0, 0.5, 0, 2.5, 5, -5,
  ]);
});

test("a tag can be linked by its name, and is made if there is none", () => {
  const old = done(linkTagNamed(story, scene, " gun "));
  expect(old.thing.tag).toBe(tag);
  expect(old.story.tags).toBe(story.tags);
  const fresh = done(linkTagNamed(story, scene, "Fog"));
  expect(fresh.story.tags.at(-1)).toMatchObject({ id: fresh.thing.tag, name: "Fog" });
  // A tag that it has keeps what it does there.
  expect(done(linkTagNamed(linked, scene, "Gun")).story).toBe(linked);
  expect(linkTagNamed(story, scene, " ")).toEqual({ ok: false, problem: "blank" });
  expect(linkTagNamed(story, "gone", "Fog")).toEqual(MISSING);
});

test("writing links the tags that the text names, once and with the intensity 1", () => {
  const other = mara.thing.id;
  const words = { precis: "<p>Mara, and Mara’s gun</p>" };
  const now = done(writeScene(story, scene, words, [other, tag, other, "gone"])).thing;
  expect(now.precis).toBe(words.precis);
  expect(now.tags).toEqual([
    { tag: other, intensity: 1, role: "" },
    { tag, intensity: 1, role: "" },
  ]);
  expect(writeScene(story, "gone", words, [tag])).toEqual(MISSING);
});

test("writing keeps the links that are there, also at zero, and takes none away", () => {
  const zero = done(editTagLink(linked, scene, tag, { intensity: 0 })).story;
  const links = done(writeScene(zero, scene, { text: "<p>The gun</p>" }, [tag])).thing.tags;
  expect(links).toEqual([{ tag, intensity: 0, role: "revealed" }]);
  expect(done(writeScene(zero, scene, { text: "" })).thing.tags).toEqual(links);
  // Nothing remembers that a tag was taken off.
  const off = done(unlinkTag(zero, scene, tag)).story;
  expect(done(writeScene(off, scene, { text: "<p>The gun.</p>" }, [tag])).thing.tags).toEqual([
    { tag, intensity: 1, role: "" },
  ]);
});
