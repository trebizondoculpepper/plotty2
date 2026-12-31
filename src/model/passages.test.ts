// @vitest-environment jsdom
import { expect, test } from "vite-plus/test";
import { done } from "../testing/done.ts";
import { cleanRichText } from "./cleanRichText.ts";
import { deleteIdea, editIdea, mergeIdeas, promoteToTag, resolveIdeas } from "./ideas.ts";
import {
  addNote,
  isLinkedTo,
  linkPassage,
  markChecked,
  moveNote,
  notesOn,
  passagesOf,
  setSource,
  unlinkPassage,
  type Passage,
} from "./passages.ts";
import { toPlainText } from "./richText.ts";
import { addScene, deleteScenes, editScene, newStory, type Story } from "./story.ts";
import { ideaWords } from "./titles.ts";

const MISSING = { ok: false, problem: "missing" };
const PRECIS = "<p>She <b>runs</b> from the ball at midnight.</p>";

const start = () => {
  const blank = newStory();
  const { story, thing } = done(
    addScene(blank, blank.chapters[0].id, { precis: PRECIS, text: "<p>The clock struck.</p>" }),
  );
  return { story, id: thing.id };
};

/** Highlights words, which stand in plain text, in a text that may have other highlights. */
function passage(text: string, words: string): Passage {
  return {
    words,
    highlighted: (id) =>
      cleanRichText(text.replace(words, `<mark data-n="${id}">${words}</mark>`), {
        passages: (each) => each,
      }),
  };
}

const sceneOf = (story: Story) => story.scenes[0];
const show = (story: Story) =>
  notesOn(story, sceneOf(story)).map(
    ({ idea, place }) => `${place ? `${place.number} ${place.field}` : "gone"}: ${ideaWords(idea)}`,
  );

/** With notes on "midnight", "ball" and "clock", made in that order. */
function withNotes() {
  const { story, id } = start();
  const one = done(addNote(story, id, "precis", passage(PRECIS, "midnight")));
  const { precis } = sceneOf(one.story);
  const two = done(addNote(one.story, id, "precis", passage(precis, "ball")));
  const three = done(addNote(two.story, id, "text", passage(sceneOf(two.story).text, "clock")));
  return { story: three.story, id, notes: [one.thing.id, two.thing.id, three.thing.id] };
}

test("a note highlights its passage, and is an event on the board without words", () => {
  const { story, id, notes } = withNotes();
  expect(sceneOf(story).precis).toBe(
    `<p>She <b>runs</b> from the <mark data-n="${notes[1]}">ball</mark> at <mark data-n="${notes[0]}">midnight</mark>.</p>`,
  );
  expect(story.ideas[0]).toMatchObject({
    text: "",
    type: "event",
    where: "board",
    passages: [{ id: notes[0], scene: id, words: "midnight" }],
  });
  const spots = story.ideas.map(({ x, y }) => `${x} ${y}`);
  expect(new Set(spots).size).toBe(3);
});

test("notes are numbered by the places of their passages, first in the précis", () => {
  const { story, notes } = withNotes();
  expect(show(story)).toEqual(["1 precis: “ball”", "2 precis: “midnight”", "3 text: “clock”"]);
  const named = done(editIdea(story, notes[1], { text: "Too short" })).story;
  expect(show(named)[0]).toBe("1 precis: Too short");
});

test("deleting a note takes off only its own highlight, and leaves every word", () => {
  const { story, id, notes } = withNotes();
  const inside = done(
    addNote(story, id, "precis", {
      words: "from the ball",
      highlighted: (note) =>
        cleanRichText(
          sceneOf(story).precis.replace(
            /from the (<mark.*?>ball<\/mark>)/,
            `<mark data-n="${note}">from the $1</mark>`,
          ),
          { passages: (each) => each },
        ),
    }),
  );
  const left = done(deleteIdea(inside.story, inside.thing.id)).story;
  expect(left).toEqual(story);
  const other = done(deleteIdea(inside.story, notes[1])).story;
  expect(show(other)).toEqual([
    "1 precis: “from the ball”",
    "2 precis: “midnight”",
    "3 text: “clock”",
  ]);
  expect(toPlainText(sceneOf(other).precis)).toBe(toPlainText(PRECIS));
});

test("a note stays when its passage goes, and can get another one", () => {
  const { story, id, notes } = withNotes();
  const edited = done(editScene(story, id, { precis: "<p>She stays.</p>" })).story;
  expect(show(edited)).toEqual(["1 text: “clock”", "gone: “midnight”", "gone: “ball”"]);
  const again = done(moveNote(edited, notes[0], "precis", passage("<p>She stays.</p>", "stays")));
  expect(show(again.story)).toEqual(["1 precis: “stays”", "2 text: “clock”", "gone: “ball”"]);
  // It can also go from one text to the other.
  const { precis } = sceneOf(again.story);
  const moved = done(moveNote(again.story, notes[2], "precis", passage(precis, "She")));
  expect(show(moved.story)[0]).toBe("1 precis: “She”");
  expect(sceneOf(moved.story).text).toBe("<p>The clock struck.</p>");
});

test("a note outlives its scene, with the words of its passage if it has none", () => {
  const { story, id, notes } = withNotes();
  const named = done(editIdea(story, notes[0], { text: "Twelve strokes" })).story;
  const { ideas } = done(deleteScenes(named, [id])).story;
  expect(ideas.map(({ text, passages }) => ({ text, passages }))).toEqual([
    { text: "Twelve strokes", passages: [] },
    { text: "<p>“ball”</p>", passages: [] },
    { text: "<p>“clock”</p>", passages: [] },
  ]);
});

test("a note without words is merged and promoted by its passage", () => {
  const { story, notes } = withNotes();
  expect(done(mergeIdeas(story, notes.slice(0, 2))).thing).toMatchObject({
    text: "<p>“midnight”</p><p>“ball”</p>",
    passages: [],
  });
  const tag = done(promoteToTag(story, notes[0]));
  expect(tag.thing.name).toBe("“midnight”");
  expect(tag.story.ideas[0].passages[0].words).toBe("midnight");
});

test("a note needs a scene, and only a note can get another passage", () => {
  const { story, id } = start();
  expect(addNote(story, "gone", "precis", passage(PRECIS, "ball"))).toEqual(MISSING);
  expect(moveNote(story, id, "precis", passage(PRECIS, "ball"))).toEqual(MISSING);
});

test("only a source asks to be checked, whenever its own words change", () => {
  const { story, id, notes } = withNotes();
  const [midnight, ball] = notes;
  const write = (now: Story, from: string, to: string) => {
    const { precis } = sceneOf(now);
    expect(precis).toContain(from);
    return done(editScene(now, id, { precis: precis.replace(from, to) })).story;
  };
  const changed = (now: Story) => notesOn(now, sceneOf(now)).map((note) => note.changed);
  const source = done(setSource(story, midnight, true)).story;
  expect(changed(source)).toEqual([null, null, null]);
  expect(done(markChecked(source, midnight)).story).toEqual(source);

  // The format, the words around it, the same words elsewhere and another note don't count.
  let now = write(source, ">midnight<", ">mid<b>ni<i>gh</i></b>t<");
  now = write(now, "She", "At midnight she");
  now = write(now, ">ball<", ">feast<");
  expect(changed(now)).toEqual([null, null, null]);

  now = write(now, ">mid<", ">Tom &amp; mid<");
  expect(changed(now)).toEqual([null, "Tom & midnight", null]);
  now = done(markChecked(now, midnight)).story;
  expect(changed(now)).toEqual([null, null, null]);
  expect(now.ideas[0].passages).toEqual([
    { id: midnight, scene: id, words: "midnight", checked: "Tom & midnight" },
  ]);
  now = write(now, "Tom", "Ann");
  expect(changed(now)).toEqual([null, "Ann & midnight", null]);

  // Attached again it has a new quotation, and as any other note it has none to check.
  const { precis } = sceneOf(now);
  const again = done(moveNote(now, midnight, "precis", passage(precis, "from"))).story;
  expect(again.ideas[0].passages).toEqual([
    { id: midnight, scene: id, words: "from", checked: "from" },
  ]);
  expect(done(setSource(now, midnight, false)).thing.passages).toEqual([
    { id: midnight, scene: id, words: "midnight" },
  ]);
  expect(markChecked(now, ball)).toEqual(MISSING);
  expect(setSource(now, "gone", true)).toEqual(MISSING);
  const gone = done(editScene(now, id, { precis: "" })).story;
  expect(changed(gone)).toEqual([null, null, null]);
  expect(markChecked(gone, midnight)).toEqual(MISSING);
});

test("a source is found in highlights that lie inside each other, and over a new paragraph", () => {
  const { story, id, notes } = withNotes();
  const source = done(setSource(story, notes[0], true)).story;
  const [midnight, ball] = notes;
  const changed = (precis: string) => {
    const now = done(editScene(source, id, { precis })).story;
    return notesOn(now, sceneOf(now)).find(({ idea }) => idea.id === midnight)?.changed;
  };
  const mark = (note: string, words: string) => `<mark data-n="${note}">${words}</mark>`;
  expect(changed(`<p>${mark(ball, `x ${mark(midnight, "midnight")} y`)}</p>`)).toBeNull();
  expect(changed(`<p>${mark(midnight, `mid${mark(ball, "ni")}ght`)}</p>`)).toBeNull();
  expect(changed(`<p>${mark(midnight, "at")}</p><p>${mark(midnight, "midnight")}</p>`)).toBe(
    "at midnight",
  );
});

test("an idea is the note on several passages, in the order of the story", () => {
  const { story, id, notes } = withNotes();
  const [midnight, , clock] = notes;
  const before = done(addScene(story, story.chapters[0].id, { text: "<p>Twelve.</p>" }));
  const other = before.thing;
  const far = done(
    linkPassage(before.story, clock, other.id, "text", passage(other.text, "Twelve")),
  );
  const near = done(
    linkPassage(far.story, clock, id, "precis", passage(sceneOf(far.story).precis, "She")),
  );
  const [, , idea] = near.story.ideas;
  expect(idea.passages.map(({ words }) => words)).toEqual(["clock", "Twelve", "She"]);
  expect(idea.passages[0].id).toBe(clock);
  const listed = passagesOf(near.story, idea).map(
    ({ passage: { words }, place, scene }) => `${scene.id === id} ${words} ${place?.number}`,
  );
  expect(listed).toEqual(["true She 1", "true clock 4", "false Twelve 1"]);

  // One goes, and the others and all words stay.
  const gone = done(editScene(near.story, other.id, { text: "" })).story;
  expect(passagesOf(gone, idea).map(({ place }) => place?.number)).toEqual([1, 4, undefined]);
  const without = done(unlinkPassage(near.story, clock));
  expect(without.thing.passages.map(({ words }) => words)).toEqual(["Twelve", "She"]);
  expect(sceneOf(without.story).text).toBe("<p>The clock struck.</p>");
  expect(show(without.story)).toHaveLength(3);
  expect(unlinkPassage(without.story, clock)).toEqual(MISSING);

  // With its scene only that one goes, and an idea that is deleted takes all highlights along.
  const { ideas } = done(deleteScenes(near.story, [id])).story;
  expect(ideas[2]).toMatchObject({ text: "", passages: [{ words: "Twelve" }] });
  const deleted = done(deleteIdea(near.story, clock)).story;
  expect(deleted.scenes.map(({ text }) => text)).toEqual([
    "<p>The clock struck.</p>",
    "<p>Twelve.</p>",
  ]);
  expect(sceneOf(deleted).precis).toBe(sceneOf(story).precis);
  // Merged it keeps the words of all.
  const merged = done(mergeIdeas(near.story, [midnight, clock])).story;
  expect(merged.ideas.find((each) => each.id === clock)?.text).toBe(
    "<p>“clock”</p><p>“Twelve”</p><p>“She”</p>",
  );
});

test("the same words at the same place are linked once, and elsewhere again", () => {
  const { story, id, notes } = withNotes();
  const [midnight, ball] = notes;
  const twice = done(editScene(story, id, { text: "<p>midnight, midnight</p>" })).story;
  const { precis, text } = sceneOf(twice);
  const same = {
    words: "midnight",
    highlighted: (own: string) =>
      cleanRichText(
        precis.replace(
          new RegExp(`(<mark data-n="${midnight}">)`),
          own === midnight ? "$1" : `<mark data-n="${own}">$1`,
        ),
        { passages: (each) => each },
      ),
  };
  expect(linkPassage(twice, midnight, id, "precis", same)).toEqual({
    ok: false,
    problem: "linked",
  });
  const first = passage(text, "midnight");
  expect(isLinkedTo(twice.ideas[0], sceneOf(twice), "text", first)).toBe(false);
  const one = done(linkPassage(twice, midnight, id, "text", first));
  expect(isLinkedTo(one.story.ideas[0], sceneOf(one.story), "text", first)).toBe(true);
  const second = {
    words: "midnight",
    highlighted: (own: string) =>
      cleanRichText(`<p>midnight, <mark data-n="${own}">midnight</mark></p>`, {
        passages: (each) => each,
      }),
  };
  expect(isLinkedTo(one.story.ideas[0], sceneOf(one.story), "text", second)).toBe(false);
  // Another idea can have them as well.
  expect(isLinkedTo(one.story.ideas[1], sceneOf(one.story), "text", first)).toBe(false);
  const resolved = done(resolveIdeas(twice, [ball])).story;
  expect(linkPassage(resolved, ball, id, "text", first)).toEqual(MISSING);
  expect(linkPassage(twice, midnight, "gone", "text", first)).toEqual(MISSING);
});

test("without its last passage an idea stays, with the words of that if it has none", () => {
  const { story, notes } = withNotes();
  expect(done(unlinkPassage(story, notes[1])).thing).toMatchObject({
    text: "<p>“ball”</p>",
    passages: [],
  });
  const named = done(editIdea(story, notes[1], { text: "Too short" })).story;
  expect(done(unlinkPassage(named, notes[1])).thing.text).toBe("Too short");
});
