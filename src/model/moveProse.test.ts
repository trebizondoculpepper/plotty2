import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { resolveIdeas } from "./ideas.ts";
import { moveProse, type Prose } from "./moveProse.ts";
import { addNote, notesOn } from "./passages.ts";
import { storyOrder } from "./sceneOrder.ts";
import { addScene, editScene, newStory, type Story } from "./story.ts";

const MARK = (id: string) => `<mark data-n="${id}">clock</mark>`;

/** Two scenes. The text of the first has a note on its second paragraph. */
function example() {
  const story = newStory();
  const chapter = story.chapters[0].id;
  const one = done(addScene(story, chapter, { text: "<p>One</p><p>The clock</p>" }));
  const two = done(addScene(one.story, chapter, { text: "<p>Two</p>" }));
  const note = done(
    addNote(two.story, one.thing.id, "text", {
      words: "clock",
      highlighted: (id) => `<p>One</p><p>The ${MARK(id)}</p>`,
    }),
  );
  const id = note.thing.id;
  const from = `<p>One</p><p>The ${MARK(id)}</p>`;
  const last = { hasBefore: true, hasAfter: false };
  const first = { hasBefore: false, hasAfter: true };
  const noted: Prose = {
    ...last,
    from,
    moved: `<p>The ${MARK(id)}</p>`,
    rest: "<p>One</p>",
    notes: [id],
  };
  const plain: Prose = {
    ...first,
    from,
    moved: "<p>One</p>",
    rest: `<p>The ${MARK(id)}</p>`,
    notes: [],
  };
  return { story: note.story, one: one.thing.id, two: two.thing.id, note: id, noted, plain };
}

const textOf = (story: Story, id: string) => story.scenes.find((scene) => scene.id === id)?.text;

test("words go to the start or the end of another scene, with their note", () => {
  const { story, one, two, note, noted } = example();
  const start = done(moveProse(story, one, noted, { scene: two, at: "start" }));
  expect(textOf(start.story, one)).toBe("<p>One</p>");
  expect(start.thing.text).toBe(`${noted.moved}<p>Two</p>`);
  const end = done(moveProse(story, one, noted, { scene: two, at: "end" }));
  expect(textOf(end.story, two)).toBe(`<p>Two</p>${noted.moved}`);

  // It is the same idea, and only its scene is another.
  const old = story.ideas[0];
  expect(end.story.ideas).toEqual([{ ...old, passages: [{ ...old.passages[0], scene: two }] }]);
  const [first, second] = [one, two].map((id) => end.story.scenes.find((each) => each.id === id));
  if (!first || !second) throw new Error("no scene");
  expect(notesOn(end.story, first)).toEqual([]);
  expect(notesOn(end.story, second)[0]).toMatchObject({ idea: { id: note }, place: { number: 1 } });
});

test("a resolved note goes along too", () => {
  const { story, one, two, note, noted } = example();
  const resolved = done(resolveIdeas(story, [note])).story;
  const { ideas } = done(moveProse(resolved, one, noted, { scene: two, at: "end" })).story;
  expect(ideas[0]).toMatchObject({ where: "retired", passages: [{ scene: two }] });
});

test("within a scene words move both ways, and nowhere when they are there already", () => {
  const { story, one, noted, plain } = example();
  const up = done(moveProse(story, one, noted, { scene: one, at: "start" }));
  expect(up.thing.text).toBe(`${noted.moved}<p>One</p>`);
  expect(up.story.ideas).toBe(story.ideas);
  const down = done(moveProse(story, one, plain, { scene: one, at: "end" }));
  expect(down.thing.text).toBe(up.thing.text);
  const there = { ok: false, problem: "there already" };
  expect(moveProse(story, one, noted, { scene: one, at: "end" })).toEqual(there);
  expect(moveProse(story, one, plain, { scene: one, at: "start" })).toEqual(there);
});

test("a new scene gets the words, right after this one or unplaced", () => {
  const { story, one, two, noted } = example();
  const after = done(moveProse(story, one, noted, { newScene: "after" }));
  expect(storyOrder(after.story).map(({ id }) => id)).toEqual([one, after.thing.id, two]);
  expect(after.thing).toMatchObject({ text: noted.moved, title: "New Card" });
  const apart = done(moveProse(story, one, noted, { newScene: "unplaced" }));
  expect(apart.thing).toMatchObject({ text: noted.moved, chapter: null });
  expect(apart.story.ideas[0].passages[0].scene).toBe(apart.thing.id);
  expect(textOf(apart.story, one)).toBe("<p>One</p>");
});

test("the Jotter gets a note of its own on the scene, and takes no note on a passage", () => {
  const { story, one, noted, plain } = example();
  const cut = done(moveProse(story, one, plain, "jotter"));
  expect(cut.thing).toMatchObject({ id: one, text: plain.rest });
  const [before, ...made] = cut.story.ideas;
  expect(before).toBe(story.ideas[0]);
  expect(made).toMatchObject([
    { text: "<p>One</p>", x: null, y: null, belongsTo: [{ kind: "scene", id: one }] },
  ]);
  expect(moveProse(story, one, noted, "jotter")).toEqual({ ok: false, problem: "notes" });
});

test("a text that has changed meanwhile, or is gone, stays as it is", () => {
  const { story, one, two, plain } = example();
  const later = done(editScene(story, one, { text: "<p>New</p>" })).story;
  const to = { scene: two, at: "end" } as const;
  expect(moveProse(later, one, plain, to)).toEqual({ ok: false, problem: "changed" });
  expect(moveProse(story, "x9", plain, to)).toEqual({ ok: false, problem: "missing" });
  expect(moveProse(story, one, plain, { ...to, scene: "x9" })).toEqual({
    ok: false,
    problem: "missing",
  });
});

test("of two words that are alike, moving the second still changes something", () => {
  const { story, one } = example();
  const from = "<p>Echo.</p><p><b>Echo.</b></p>";
  const now = done(editScene({ ...story, ideas: [] }, one, { text: from })).story;
  const echo = { from, moved: "<p><b>Echo.</b></p>", rest: "<p>Echo.</p>", notes: [] };
  const prose = { ...echo, hasBefore: true, hasAfter: false };
  expect(done(moveProse(now, one, prose, { scene: one, at: "start" })).thing.text).toBe(
    "<p><b>Echo.</b></p><p>Echo.</p>",
  );
});
