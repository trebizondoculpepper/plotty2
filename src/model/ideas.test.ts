// @vitest-environment jsdom
import { describe, expect, test } from "vite-plus/test";
import { deleteChapter, moveChapter } from "./chapters.ts";
import { done } from "../testing/done.ts";
import { FULL, type Stroke } from "./drawing.ts";
import { activeLinks, linkIdeas, linksOf } from "./ideaLinks.ts";
import { addNote, highlightIds, notesOn } from "./passages.ts";
import {
  addIdea,
  countLinks,
  addIdeaToScene,
  addNoteOn,
  addStroke,
  deleteIdea,
  eachIdea,
  editIdea,
  endBelonging,
  eraseStrokes,
  linkToStory,
  mergeIdeas,
  moveIdeas,
  orderIdea,
  promoteToScene,
  promoteToTag,
  resolveIdeas,
  ideaColor,
  isUsed,
  tagIdea,
  tagsOfIdea,
  unlinkFromStory,
  reopenIdea,
  relateParts,
} from "./ideas.ts";
import {
  addChapter,
  addScene,
  deleteScenes,
  editScene,
  newStory,
  type IdeaType,
  type Story,
  WHOLE_BOOK,
} from "./story.ts";
import { addTag, deleteTag, editTag, tagColor } from "./tags.ts";
import { IDEA_TYPE_IDS, TAG_TYPE_IDS } from "./tagTypes.ts";
import { ideaWords } from "./titles.ts";

const MISSING = { ok: false, problem: "missing" };

function withIdea(text: string, type?: IdeaType, from = newStory()): { story: Story; id: string } {
  const { story, thing } = done(addIdea(from, text, type));
  return { story, id: thing.id };
}

test("a new idea is on the board, and an Event unless told otherwise", () => {
  const { story, thing } = done(addIdea(newStory(), " Fog \n"));
  expect(story.ideas).toEqual([thing]);
  expect(thing).toEqual({
    id: thing.id,
    text: "<p>Fog</p>",
    type: "event",
    x: 14,
    y: 14,
    where: "board",
    reason: "",
    tags: [],
    became: [],
    belongsTo: [],
    color: null,
    drawing: "",
    passages: [],
  });
  expect(done(addIdea(story, "The pier", "location")).story.ideas.map(({ type }) => type)).toEqual([
    "event",
    "location",
  ]);
  expect(addIdea(story, " \n ")).toEqual({ ok: false, problem: "blank" });
});

test("an idea can be changed, resolved, reopened and deleted", () => {
  const first = withIdea("Fog");
  const { story, id } = withIdea("Rain", "event", first.story);
  const edited = done(editIdea(story, id, { text: "Snow", type: "theme" }));
  expect(edited.thing).toMatchObject({ id, text: "Snow", type: "theme" });
  expect(edited.story.ideas[0]).toBe(story.ideas[0]);
  const resolved = done(resolveIdeas(edited.story, [id]));
  expect(resolved.thing).toEqual([{ ...edited.thing, where: "retired" }]);
  expect(done(reopenIdea(resolved.story, id)).story).toEqual(edited.story);
  expect(done(reopenIdea(edited.story, id)).story).toBe(edited.story);
  expect(done(deleteIdea(story, id)).story).toEqual(first.story);
});

test("an idea becomes an unplaced scene, and the two stay linked", () => {
  const { story, id } = withIdea("Midnight strikes");
  const { story: now, thing } = done(promoteToScene(story, id));
  expect(now.scenes).toEqual([thing]);
  expect(thing).toMatchObject({ chapter: null, title: "Midnight strikes", precis: "" });
  expect(now.ideas).toEqual([
    {
      ...story.ideas[0],
      where: "board",
      tags: [],
      became: [{ kind: "scene", id: thing.id }],
    },
  ]);
});

test("a title has 80 characters at most, and the précis then has them all", () => {
  const exact = withIdea("x".repeat(80));
  expect(done(promoteToScene(exact.story, exact.id)).thing).toMatchObject({
    title: "x".repeat(80),
    precis: "",
  });
  const long = withIdea("👩‍👧".repeat(81));
  expect(done(promoteToScene(long.story, long.id)).thing).toMatchObject({
    title: "👩‍👧".repeat(80),
    precis: `<p>${"👩‍👧".repeat(81)}</p>`,
  });
});

test("the lines of an idea become paragraphs, and signs in it stay signs", () => {
  const { story, id } = withIdea("Fog & <b>rain</b>\r\n\nOn the pier");
  expect(done(promoteToScene(story, id)).thing).toMatchObject({
    title: "Fog & <b>rain</b>",
    precis: "<p>Fog &amp; &lt;b&gt;rain&lt;/b&gt;</p><p></p><p>On the pier</p>",
  });
});

test("an idea without words gets a name", () => {
  const { story, id } = withIdea("Fog");
  const empty = done(editIdea(story, id, { text: "" })).story;
  expect(done(promoteToScene(empty, id)).thing).toMatchObject({ title: "New idea", precis: "" });
  expect(done(promoteToTag(empty, id)).thing).toMatchObject({ name: "New idea", description: "" });
});

test("an idea becomes a tag that no scene has, and the two stay linked", () => {
  const scene = done(addScene(newStory(), null)).story;
  const { story, id } = withIdea("Glass slippers\nThey fit one foot.", "thing", scene);
  const { story: now, thing } = done(promoteToTag(story, id));
  expect(now.tags).toEqual([thing]);
  expect(thing).toMatchObject({
    name: "Glass slippers",
    type: "thing",
    description: "<p>Glass slippers</p><p>They fit one foot.</p>",
  });
  expect(now.scenes).toBe(story.scenes);
  expect(now.ideas[0]).toMatchObject({
    where: "board",
    tags: [],
    became: [{ kind: "tag", id: thing.id }],
  });
});

test.each(IDEA_TYPE_IDS)("an idea of the type %s becomes a tag of it, with its colour", (type) => {
  const { story, id } = withIdea("Fog", type);
  const tag = done(promoteToTag(story, id)).thing;
  expect(tag.type).toBe(type);
  expect(tagColor(tag)).toBe(ideaColor(story.ideas[0]));
  // The author's own colour for the idea says nothing about the tag.
  expect(ideaColor({ type, color: "#102030" })).toBe("#102030");
});

test("no idea can be made into a stamp", () => {
  expect(IDEA_TYPE_IDS).not.toContain("utility");
  expect(IDEA_TYPE_IDS).toHaveLength(TAG_TYPE_IDS.length - 1);
});

test("a tag that has the name already is linked, and stays as it is", () => {
  const mara = done(addTag(newStory(), "Mara", "theme"));
  const described = done(editTag(mara.story, mara.thing.id, { description: "<p>The keeper.</p>" }));
  const { story, id } = withIdea("mara\nA girl", "character", described.story);
  const { story: now, thing } = done(promoteToTag(story, id));
  expect(thing).toEqual(described.thing);
  expect(now.tags).toBe(story.tags);
  expect(now.ideas[0]).toMatchObject({
    where: "board",
    tags: [],
    became: [{ kind: "tag", id: mara.thing.id }],
  });
});

test("the words of an idea go to the end of a précis, whose formatting stays", () => {
  const scene = done(addScene(newStory(), null, { title: "", precis: "<p><b>Dark.</b></p>" }));
  const { story, id } = withIdea("Fog", "event", scene.story);
  const { story: now, thing } = done(addIdeaToScene(story, id, scene.thing.id));
  expect(thing).toEqual({ ...scene.thing, precis: "<p><b>Dark.</b></p><p>Fog</p>" });
  expect(now.ideas[0]).toMatchObject({
    where: "board",
    tags: [],
    became: [{ kind: "scene", id: scene.thing.id }],
  });
});

test("several ideas become scenes in one change, or none does", () => {
  const first = withIdea("Fog");
  const { story, id } = withIdea("Rain", "event", first.story);
  const { story: now, thing } = done(eachIdea(story, [id, first.id], promoteToScene));
  expect(thing.map(({ title }) => title)).toEqual(["Rain", "Fog"]);
  expect(now.scenes).toEqual(thing);
  expect(now.ideas.map(isUsed)).toEqual([true, true]);
  expect(eachIdea(story, [id, "gone"], promoteToScene)).toEqual(MISSING);
});

test("an idea can become more than one thing, and is linked to each thing once", () => {
  const { story, id } = withIdea("Glass slippers", "thing");
  const tag = done(promoteToTag(story, id));
  const scene = done(promoteToScene(tag.story, id));
  const again = done(addIdeaToScene(scene.story, id, scene.thing.id)).story;
  expect(again.ideas[0].became).toEqual([
    { kind: "tag", id: tag.thing.id },
    { kind: "scene", id: scene.thing.id },
  ]);
});

test("changing either side leaves the other, and the link", () => {
  const { story, id } = withIdea("Glass slippers");
  const { story: now, thing } = done(promoteToTag(story, id));
  const edited = done(editIdea(now, id, { text: "Shoes" })).story;
  expect(edited.tags).toBe(now.tags);
  expect(edited.ideas[0].became).toEqual([{ kind: "tag", id: thing.id }]);
  expect(done(editTag(now, thing.id, { name: "Shoes" })).story.ideas).toBe(now.ideas);
});

test("deleting either side ends the link and leaves the other side", () => {
  const { story, id } = withIdea("Glass slippers");
  const tag = done(promoteToTag(story, id));
  const { story: both, thing: scene } = done(promoteToScene(tag.story, id));
  const [idea] = both.ideas;

  const noIdea = done(deleteIdea(both, id)).story;
  expect([noIdea.tags, noIdea.scenes, noIdea.ideas]).toEqual([both.tags, both.scenes, []]);
  expect(done(deleteTag(both, tag.thing.id)).story.ideas).toEqual([
    { ...idea, became: [{ kind: "scene", id: scene.id }] },
  ]);
  const noScene = done(deleteScenes(both, [scene.id]));
  expect(noScene.thing).toEqual([scene]);
  expect(noScene.story).toEqual({
    ...both,
    scenes: [],
    ideas: [{ ...idea, became: [{ kind: "tag", id: tag.thing.id }] }],
  });
});

test("an idea or scene that the story doesn't have is refused", () => {
  const { story, id } = withIdea("Fog");
  expect(editIdea(story, "x9", { text: "A" })).toEqual(MISSING);
  expect(resolveIdeas(story, [id, "x9"])).toEqual(MISSING);
  expect(reopenIdea(story, "x9")).toEqual(MISSING);
  expect(deleteIdea(story, "x9")).toEqual(MISSING);
  expect(promoteToScene(story, "x9")).toEqual(MISSING);
  expect(promoteToTag(story, "x9")).toEqual(MISSING);
  expect(addIdeaToScene(story, id, "x9")).toEqual(MISSING);
  expect(deleteScenes(story, ["x9"])).toEqual(MISSING);
});

test("moving ideas is one change, in whole pixels, and leaves the rest", () => {
  const { story, id } = withIdea("Fog");
  const more = withIdea("Rain", "event", story);
  expect(more.story.ideas[1]).toMatchObject({ x: 160, y: 14 });
  const moved = done(moveIdeas(more.story, [{ id, x: -0.4, y: 99.6 }]));
  expect(moved.story.ideas).toEqual([{ ...story.ideas[0], x: 0, y: 100 }, more.story.ideas[1]]);
  expect(done(moveIdeas(moved.story, [{ id, x: 0, y: 100 }])).story).toBe(moved.story);
  expect(moveIdeas(story, [{ id: "x9", x: 0, y: 0 }])).toEqual(MISSING);
});

test("an idea takes the place of another in the list, before or after it", () => {
  const a = withIdea("a");
  const b = withIdea("b", "event", a.story);
  const c = withIdea("c", "event", b.story);
  const words = (story: Story) => story.ideas.map(ideaWords).join("");
  expect(words(done(orderIdea(c.story, a.id, c.id)).story)).toBe("bca");
  expect(words(done(orderIdea(c.story, c.id, a.id)).story)).toBe("cab");
  expect(done(orderIdea(c.story, b.id, b.id)).story).toBe(c.story);
  expect(orderIdea(c.story, "x9", b.id)).toEqual(MISSING);
});

const DOT: Stroke = { tool: "pen", ink: 1, width: 3, points: [{ x: 1, y: 1 }] };

test("strokes are added to a sketch and taken back, and the words stay", () => {
  const { story, id } = withIdea("Fog");
  const one = done(addStroke(story, id, DOT));
  const two = done(addStroke(one.story, id, { ...DOT, tool: "eraser" }));
  expect(two.thing).toEqual({ ...story.ideas[0], drawing: "p1:u:1.1/e1:u:1.1" });
  expect(done(eraseStrokes(two.story, id, "last")).thing.drawing).toBe("p1:u:1.1");
  expect(done(eraseStrokes(two.story, id, "all")).thing).toEqual(story.ideas[0]);
  expect(done(eraseStrokes(story, id, "last")).story).toBe(story);
  expect(addStroke(story, "x9", DOT)).toEqual(MISSING);
  expect(eraseStrokes(story, "x9", "all")).toEqual(MISSING);
});

test("a stroke that a sketch has no room for is refused", () => {
  const { story, id } = withIdea("Fog");
  const points = Array.from({ length: FULL / 4 - 3 }, (_, i) => ({ x: i + 1, y: i + 1 }));
  const nearly = done(addStroke(story, id, { ...DOT, points }));
  const left = FULL - nearly.thing.drawing.length;
  expect(left).toBeGreaterThan(0);
  expect(left).toBeLessThan(9);
  expect(addStroke(nearly.story, id, DOT)).toEqual({ ok: false, problem: "full" });
});

test("merging lays the sketches on top of each other", () => {
  const a = withIdea("Fog");
  const b = withIdea("Rain", "event", done(addStroke(a.story, a.id, DOT)).story);
  const both = done(addStroke(b.story, b.id, { ...DOT, ink: 2 })).story;
  const { story, thing } = done(mergeIdeas(both, [b.id, a.id]));
  expect(thing.drawing).toBe("p2:u:1.1/p1:u:1.1");
  expect(story.ideas.at(-1)).toEqual(thing);
  expect(story.ideas[0].drawing).toBe("p1:u:1.1");
});

test("merging makes one idea in the order of choosing, and resolves the others", () => {
  const a = withIdea("Fog", "location");
  const b = withIdea("Rain\nand wind", "theme", a.story);
  const { story, thing } = done(mergeIdeas(b.story, [b.id, a.id, b.id]));
  expect(thing).toMatchObject({
    text: "<p>Rain</p><p>and wind</p><p>Fog</p>",
    type: "theme",
    where: "board",
  });
  expect(thing).toMatchObject({ x: b.story.ideas[1].x, y: b.story.ideas[1].y });
  expect(story.ideas.map(({ where, reason }) => [where, reason])).toEqual([
    ["retired", "Merged"],
    ["retired", "Merged"],
    ["board", ""],
  ]);
  expect(mergeIdeas(b.story, [a.id, a.id])).toEqual({ ok: false, problem: "too few" });
  expect(mergeIdeas(b.story, [a.id, "x9"])).toEqual(MISSING);
  const empty = done(editIdea(b.story, a.id, { text: "" })).story;
  const none = done(editIdea(empty, b.id, { text: "" })).story;
  expect(mergeIdeas(none, [a.id, b.id])).toEqual({ ok: false, problem: "blank" });
});

/** Two linked ideas. The first is also a scene, a tag and a note on a passage of another scene. */
function joined() {
  const scene = done(addScene(newStory(), null, { precis: "<p>A grey morning</p>" }));
  const note = done(
    addNote(scene.story, scene.thing.id, "precis", {
      words: "grey",
      highlighted: (id) => `<p>A <mark data-n="${id}">grey</mark> morning</p>`,
    }),
  );
  const { id } = note.thing;
  const other = done(addIdea(note.story, "Rain"));
  const link = done(linkIdeas(other.story, [id, other.thing.id], "brings"));
  const tag = done(promoteToTag(done(editIdea(link.story, id, { text: "<p>Fog</p>" })).story, id));
  const { story } = done(promoteToScene(tag.story, id));
  return { story, id, other: other.thing.id, noted: scene.thing.id };
}

test("resolving keeps everything about an idea, and reopening brings it all back", () => {
  const { story, id, other, noted } = joined();
  const resolved = done(resolveIdeas(story, [id])).story;
  expect(resolved.ideas[0]).toEqual({ ...story.ideas[0], where: "retired" });
  // The scenes and links are the same, down to the highlight.
  expect(resolved).toEqual({ ...story, ideas: resolved.ideas });
  const scene = resolved.scenes.find((each) => each.id === noted);
  if (!scene) throw new Error("no scene");
  expect(notesOn(resolved, scene)).toEqual([]);
  expect(notesOn(resolved, scene, "all").map(({ idea }) => idea.id)).toEqual([id]);
  expect(highlightIds(resolved, noted)).toEqual([id]);

  // Its links wait, and lead nowhere meanwhile.
  expect(linksOf(resolved, other)).toEqual([]);
  expect(activeLinks(resolved)).toEqual([]);
  expect(activeLinks(story)).toEqual(story.links);

  // Until it is back, nothing can be linked to it.
  expect(linkIdeas(resolved, [id, other])).toEqual(MISSING);
  expect(promoteToScene(resolved, id)).toEqual(MISSING);
  expect(promoteToTag(resolved, id)).toEqual(MISSING);
  expect(addIdeaToScene(resolved, id, noted)).toEqual(MISSING);
  expect(resolveIdeas(resolved, [id])).toEqual(MISSING);
  expect(mergeIdeas(resolved, [id, other])).toEqual(MISSING);
  expect(done(reopenIdea(resolved, id)).story).toEqual(story);
});

test("the other notes of a scene are numbered without a resolved one", () => {
  const scene = done(addScene(newStory(), null, { precis: "<p>A grey morning</p>" }));
  const mark = (id: string, words: string) => `<mark data-n="${id}">${words}</mark>`;
  const grey = done(
    addNote(scene.story, scene.thing.id, "precis", {
      words: "grey",
      highlighted: (id) => `<p>A ${mark(id, "grey")} morning</p>`,
    }),
  );
  const both = done(
    addNote(grey.story, scene.thing.id, "precis", {
      words: "morning",
      highlighted: (id) => `<p>A ${mark(grey.thing.id, "grey")} ${mark(id, "morning")}</p>`,
    }),
  );
  const numbers = (story: Story) =>
    notesOn(story, story.scenes[0]).map(({ passage, place }) => [passage.words, place?.number]);
  expect(numbers(both.story)).toEqual([
    ["grey", 1],
    ["morning", 2],
  ]);
  const resolved = done(resolveIdeas(both.story, [grey.thing.id])).story;
  expect(numbers(resolved)).toEqual([["morning", 1]]);
});

test("a merged note keeps the words of its passage, and its highlight goes", () => {
  const { story, id, other, noted } = joined();
  const blank = done(editIdea(story, id, { text: "" })).story;
  const merged = done(mergeIdeas(story, [id, other])).story;
  expect(merged.ideas[0]).toMatchObject({
    text: "<p>Fog</p><p>“grey”</p>",
    passages: [],
    tags: [],
    became: [],
  });
  expect(done(mergeIdeas(blank, [id, other])).story.ideas[0].text).toBe("<p>“grey”</p>");
  expect(merged.scenes.find((scene) => scene.id === noted)?.precis).toBe("<p>A grey morning</p>");
});

test("a merged idea gets the links of the others and what they became, and they have none", () => {
  const { story, id } = joined();
  const mist = done(addIdea(story, "Mist"));
  const { story: now, thing } = done(mergeIdeas(mist.story, [mist.thing.id, id]));
  expect(thing.became).toEqual(story.ideas[0].became);
  expect(thing.became).toHaveLength(2);
  expect(now.links.map(({ label }) => label)).toEqual(["brings"]);
  expect(now.links[0].between).toContain(thing.id);
  // One of the originals can come back alone. The new card lies where it was, so it lies beside that.
  const back = done(reopenIdea(now, mist.thing.id));
  expect(back.thing).toMatchObject({ text: "<p>Mist</p>", where: "board", reason: "", became: [] });
  expect({ x: back.thing.x, y: back.thing.y }).not.toEqual({ x: thing.x, y: thing.y });
  expect(back.story.ideas.find((idea) => idea.id === id)?.where).toBe("retired");
  expect(back.story.ideas.find((idea) => idea.id === thing.id)).toEqual(thing);
});

test("an idea gets tags without being promoted, and loses them without deleting any", () => {
  const { story, id } = withIdea("She leaves a shoe behind");
  const mara = done(addTag(story, "Mara"));
  const shoe = done(addTag(mara.story, "Shoe"));
  const one = done(tagIdea(shoe.story, id, mara.thing.id));
  const two = done(tagIdea(one.story, id, shoe.thing.id));
  expect(two.thing).toEqual({ ...story.ideas[0], tags: [mara.thing.id, shoe.thing.id] });
  expect(done(tagIdea(two.story, id, mara.thing.id)).story).toBe(two.story);
  expect(isUsed(two.thing)).toBe(true);

  const link = { kind: "tag", id: mara.thing.id } as const;
  const less = done(unlinkFromStory(two.story, id, link));
  expect(less.thing.tags).toEqual([shoe.thing.id]);
  expect(isUsed(less.thing)).toBe(true);
  expect(less.story.tags).toBe(two.story.tags);
  const none = done(unlinkFromStory(less.story, id, { kind: "tag", id: shoe.thing.id }));
  expect(none.story).toEqual(shoe.story);
  expect(isUsed(none.thing)).toBe(false);
  expect(done(deleteTag(two.story, mara.thing.id)).story.ideas[0].tags).toEqual([shoe.thing.id]);

  expect(tagIdea(story, id, "x9")).toEqual(MISSING);
  expect(tagIdea(shoe.story, "x9", mara.thing.id)).toEqual(MISSING);
  const resolved = done(resolveIdeas(two.story, [id])).story;
  expect(resolved.ideas[0].tags).toEqual(two.thing.tags);
  expect(tagIdea(resolved, id, mara.thing.id)).toEqual(MISSING);
});

test("a promoted idea has its new tag beside the ones it had, and each once", () => {
  const { story, id } = withIdea("Shoe");
  const mara = done(addTag(story, "Mara"));
  const shoe = done(addTag(mara.story, "Shoe"));
  const tagged = done(
    tagIdea(done(tagIdea(shoe.story, id, shoe.thing.id)).story, id, mara.thing.id),
  );
  const { story: now } = done(promoteToTag(tagged.story, id));
  expect(tagsOfIdea(now.ideas[0])).toEqual([mara.thing.id, shoe.thing.id]);
  expect(now.ideas[0].became).toEqual([{ kind: "tag", id: shoe.thing.id }]);
  const { x, y, where } = story.ideas[0];
  expect(now.ideas[0]).toMatchObject({ x, y, where });
});

test("links between ideas don't make them used, and a scene does until it is unlinked", () => {
  const fog = withIdea("Fog");
  const { story, id } = withIdea("Rain", "event", fog.story);
  const linkedIdeas = done(linkIdeas(story, [fog.id, id])).story;
  expect(linkedIdeas.ideas.map(isUsed)).toEqual([false, false]);
  const scene = done(promoteToScene(linkedIdeas, id));
  expect(scene.story.ideas.map(isUsed)).toEqual([false, true]);
  const apart = done(unlinkFromStory(scene.story, id, { kind: "scene", id: scene.thing.id }));
  expect(apart.story.ideas.map(isUsed)).toEqual([false, false]);
  expect(apart.story.scenes).toBe(scene.story.scenes);
});

test("a merged idea has the tags of all of them", () => {
  const { story, id } = withIdea("Mara");
  const rain = done(addIdea(story, "Rain"));
  const shoe = done(addTag(rain.story, "Shoe"));
  const made = done(promoteToTag(shoe.story, id));
  let now = done(tagIdea(made.story, rain.thing.id, shoe.thing.id)).story;
  now = done(tagIdea(now, rain.thing.id, made.thing.id)).story;
  const { thing } = done(mergeIdeas(now, [id, rain.thing.id]));
  expect(thing.tags).toEqual([shoe.thing.id]);
  expect(thing.became).toEqual([{ kind: "tag", id: made.thing.id }]);
});

describe("an idea without a place on the board", () => {
  const unplaced = (story: Story, text: string) => done(addIdea(story, text, "event", null));

  test("it takes no spot from others, and gets one only when it is put there", () => {
    const fog = unplaced(newStory(), "Fog");
    expect(fog.thing).toMatchObject({ x: null, y: null, where: "board" });
    const rain = done(addIdea(fog.story, "Rain"));
    expect(rain.thing).toMatchObject({ x: 14, y: 14 });
    const away = done(resolveIdeas(rain.story, [fog.thing.id])).story;
    expect(done(reopenIdea(away, fog.thing.id)).story).toEqual(rain.story);
    const put = done(moveIdeas(rain.story, [{ id: fog.thing.id, x: 200.4, y: 30 }])).story;
    expect(put.ideas[0]).toEqual({ ...fog.thing, x: 200, y: 30 });
  });

  test("a merged idea lies where the first one with a place was, or nowhere", () => {
    const fog = unplaced(newStory(), "Fog");
    const mist = unplaced(fog.story, "Mist");
    const both = [fog.thing.id, mist.thing.id];
    expect(done(mergeIdeas(mist.story, both)).thing).toMatchObject({ x: null, y: null });
    const rain = done(addIdea(mist.story, "Rain", "event", { x: 300, y: 40 }));
    const merged = done(mergeIdeas(rain.story, [...both, rain.thing.id])).thing;
    expect(merged).toMatchObject({ x: 300, y: 40, text: "<p>Fog</p><p>Mist</p><p>Rain</p>" });
  });

  test("its links to the book and to others leave it there, and so does ending the last", () => {
    const { story, thing } = unplaced(newStory(), "Fog");
    const linked = done(linkToStory(story, thing.id, WHOLE_BOOK));
    expect(linked.thing).toEqual({ ...thing, belongsTo: [WHOLE_BOOK] });
    expect(isUsed(linked.thing)).toBe(true);
    expect(done(linkToStory(linked.story, thing.id, WHOLE_BOOK)).story).toBe(linked.story);
    expect(done(endBelonging(linked.story, thing.id, WHOLE_BOOK.id)).story).toEqual(story);
  });
});

describe("the scenes and chapters that an idea belongs to", () => {
  /** An idea that belongs to a scene and to both chapters, of which the scene is in the first. */
  function owned() {
    const fog = done(addIdea(newStory(), "Fog"));
    const [first] = fog.story.chapters;
    const ball = done(addScene(fog.story, first.id, { title: "The ball" }));
    const second = addChapter(ball.story);
    const { id } = fog.thing;
    const links = [
      { kind: "scene", id: ball.thing.id },
      { kind: "chapter", id: first.id },
      { kind: "chapter", id: second.thing.id },
    ] as const;
    const story = links.reduce((now, link) => done(linkToStory(now, id, link)).story, second.story);
    return { story, id, links, before: second.story };
  }
  const ownersOf = (story: Story, id: string) =>
    story.ideas.find((idea) => idea.id === id)?.belongsTo;

  test("each is linked once, and nothing else changes", () => {
    const { story, id, links, before } = owned();
    expect(ownersOf(story, id)).toEqual(links);
    expect({ ...story, ideas: [] }).toEqual({ ...before, ideas: [] });
    expect(done(linkToStory(story, id, links[0])).story).toBe(story);
    // A link to a scene is none to its chapter.
    expect(ownersOf(done(linkToStory(before, id, links[0])).story, id)).toEqual([links[0]]);
  });

  test("a note on one of them, or on a tag, is an idea without a place", () => {
    const { before, links } = owned();
    const tagged = done(addTag(before, "Fog", "location"));
    const on = { kind: "tag", id: tagged.thing.id } as const;
    for (const target of [...links, WHOLE_BOOK, on]) {
      const { story, thing } = done(addNoteOn(tagged.story, "<p>Who <b>saw</b> her?</p>", target));
      expect(thing).toMatchObject({
        ...{ text: "<p>Who <b>saw</b> her?</p>", where: "board", x: null, y: null },
        tags: target.kind === "tag" ? [target.id] : [],
        belongsTo: target.kind === "tag" ? [] : [target],
      });
      expect(story).toEqual({ ...tagged.story, ideas: [...before.ideas, thing] });
    }
    expect(addNoteOn(before, "", links[0])).toEqual({ ok: false, problem: "blank" });
    for (const kind of ["scene", "tag"] as const) {
      expect(addNoteOn(before, "<p>Fog</p>", { kind, id: "gone" })).toEqual(MISSING);
    }
  });

  test("several are connected by one idea, which is all or nothing", () => {
    const { before, links } = owned();
    const { story, thing } = done(relateParts(before, "<p>Meanwhile</p>", "relationship", links));
    expect(thing).toMatchObject({
      ...{ text: "<p>Meanwhile</p>", type: "relationship", where: "board", x: null, y: null },
      belongsTo: links,
    });
    expect(story).toEqual({ ...before, ideas: [...before.ideas, thing] });
    const [scene] = links;
    const relate = (words: string, to: Parameters<typeof relateParts>[3]) =>
      relateParts(before, words, "relationship", to);
    expect(relate("", links)).toEqual({ ok: false, problem: "blank" });
    expect(relate("<p>Alone</p>", [scene])).toEqual({ ok: false, problem: "too few" });
    expect(relate("<p>Twice</p>", [scene, scene])).toEqual({ ok: false, problem: "too few" });
    expect(relate("<p>Gone</p>", [...links, { kind: "scene", id: "gone" }])).toEqual(MISSING);
  });

  test("a link needs an idea on the board and a thing of that kind", () => {
    const { before, id, links } = owned();
    const [scene, chapter] = links;
    expect(linkToStory(before, "gone", scene)).toEqual(MISSING);
    expect(linkToStory(before, id, { kind: "scene", id: "gone" })).toEqual(MISSING);
    expect(linkToStory(before, id, { kind: "scene", id: chapter.id })).toEqual(MISSING);
    expect(linkToStory(done(resolveIdeas(before, [id])).story, id, scene)).toEqual(MISSING);
  });

  test("they are used by that, and what an idea became is another matter", () => {
    const { story, id, links, before } = owned();
    expect(before.ideas.map(isUsed)).toEqual([false]);
    expect(story.ideas.map(isUsed)).toEqual([true]);
    const [scene] = links;
    const added = done(addIdeaToScene(story, id, scene.id)).story;
    const ended = done(endBelonging(added, id, scene.id));
    expect(ended.thing).toMatchObject({ became: [scene], belongsTo: links.slice(1) });
    const other = done(unlinkFromStory(added, id, scene));
    expect(other.thing).toMatchObject({ became: [], belongsTo: links });
  });

  test("moving and renaming keep a link, and deleting one end keeps the other links", () => {
    const { story, id, links } = owned();
    const [scene, first, second] = links;
    const moved = done(moveChapter(story, second.id, { before: first.id })).story;
    const renamed = done(editScene(moved, scene.id, { title: "The dance" })).story;
    expect(ownersOf(renamed, id)).toEqual(links);
    expect(ownersOf(done(deleteScenes(renamed, [scene.id])).story, id)).toEqual([first, second]);
    // The scene stays without its chapter.
    expect(ownersOf(done(deleteChapter(renamed, first.id)).story, id)).toEqual([scene, second]);
  });

  test("a resolved idea keeps them, and those of merged ones are the new one’s", () => {
    const { story, id, links } = owned();
    const resolved = done(resolveIdeas(story, [id])).story;
    expect(ownersOf(resolved, id)).toEqual(links);
    expect(done(reopenIdea(resolved, id)).thing.belongsTo).toEqual(links);

    const mist = done(addIdea(story, "Mist"));
    const both = done(linkToStory(mist.story, mist.thing.id, links[1])).story;
    const { story: merged, thing } = done(mergeIdeas(both, [mist.thing.id, id]));
    expect(thing.belongsTo).toEqual([links[1], links[0], links[2]]);
    expect(ownersOf(merged, id)).toEqual([]);
    expect(ownersOf(merged, mist.thing.id)).toEqual([]);
  });
  test("only ideas that aren’t resolved are counted, and a scene doesn’t count for its chapter", () => {
    const { story, id, links } = owned();
    const [scene, first, second] = links;
    const mist = done(addIdea(story, "Mist"));
    const both = done(linkToStory(mist.story, mist.thing.id, scene)).story;
    const counts = (now: Story) => Object.fromEntries(countLinks(now.ideas));
    expect(counts(both)).toEqual({ [scene.id]: 2, [first.id]: 1, [second.id]: 1 });
    const resolved = done(resolveIdeas(both, [id])).story;
    expect(counts(resolved)).toEqual({ [scene.id]: 1 });
    expect(counts(done(reopenIdea(resolved, id)).story)).toEqual(counts(both));
    expect(counts(done(endBelonging(resolved, mist.thing.id, scene.id)).story)).toEqual({});
  });
});

test("the format of the words goes along when an idea is merged, promoted or added to a scene", () => {
  const bold = "<p><b>Fog</b></p><ul><li>grey</li></ul>";
  const fog = withIdea("Fog");
  const rain = withIdea("Rain", "event", done(editIdea(fog.story, fog.id, { text: bold })).story);
  expect(done(mergeIdeas(rain.story, [rain.id, fog.id])).thing.text).toBe(`<p>Rain</p>${bold}`);
  // A name is plain, and all the words are kept beside it.
  expect(done(promoteToScene(rain.story, fog.id)).thing).toMatchObject({
    title: "Fog",
    precis: bold,
  });
  expect(done(promoteToTag(rain.story, fog.id)).thing).toMatchObject({
    name: "Fog",
    description: bold,
  });
  const scene = done(addScene(rain.story, null, { title: "Pier" }));
  const added = done(addIdeaToScene(scene.story, fog.id, scene.thing.id)).story;
  expect(added.scenes[0].precis).toBe(bold);
});
