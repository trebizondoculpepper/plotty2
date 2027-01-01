import { expect, test } from "vite-plus/test";
import { addNote } from "../model/passages.ts";
import { addScene, deleteScenes, newStory, type Story } from "../model/story.ts";
import { done } from "../testing/done.ts";
import { changeStory, newHistory } from "./history.ts";
import { inspect, stillThere, turnKept, type Inspector, type Inspectors } from "./inspectors.ts";
import {
  backInMargin,
  chooseNote,
  detachNote,
  followScene,
  placeNotes,
  placeOfNotes,
  putBack,
  showAllNotes,
} from "./noteWindows.ts";
import { inspectAlone, onlyOne } from "./singleInspector.ts";

/** Two scenes, of which the first has a note. */
function begin() {
  let story = newStory("Cinderella");
  for (const title of ["Ash", "Snow"]) story = done(addScene(story, null, { title })).story;
  const [ash, snow] = story.scenes.map(({ id }) => id);
  const noted = done(
    addNote(story, ash, "text", {
      words: "bell",
      highlighted: (id) => `<p><mark data-n="${id}">bell</mark></p>`,
    }),
  );
  return { story: noted.story, ash, snow, note: noted.thing.id };
}

const change = (all: Inspectors, key: number, changes: Partial<Inspector>): Inspectors =>
  all.map((each) => (each.key === key ? { ...each, ...changes } : each));

/** The same book after a change, which another story isn't. */
const edited = (story: Story, edit: (now: Story) => Story) =>
  changeStory(newHistory(story), edit, 0).story;

const look = (all: Inspectors) => all.map(({ kind, id }) => [kind, id]);

test("a note has one window, which floats at first and takes the focus each time", () => {
  const { story, note } = begin();
  const once = detachNote([], story, note, null);
  expect(once).toMatchObject([{ kind: "note", id: note, floats: true, isKept: false }]);
  const twice = detachNote(once, story, note, null);
  expect(twice).toHaveLength(1);
  expect(twice[0].focusCount).toBeGreaterThan(once[0].focusCount);
  // Undo takes the note away, and its window with it.
  const gone = edited(story, (now) => ({ ...now, ideas: [] }));
  expect(
    stillThere(
      twice,
      edited(story, (now) => ({ ...now })),
    ),
  ).toHaveLength(1);
  expect(stillThere(twice, gone)).toEqual([]);
});

test("the list follows the selected scene, and a single note never does", () => {
  const { story, ash, snow, note } = begin();
  const open = placeNotes(detachNote([], story, note, null), story, "float", null);
  expect(followScene(open, snow)).toBe(open);
  const list = open[1].key;
  const following = followScene(change(open, list, { follows: true }), ash);
  expect(look(following)).toEqual([
    ["note", note],
    ["notes", ash],
  ]);
  expect(look(followScene(following, snow))[1]).toEqual(["notes", snow]);
  expect(look(showAllNotes(following))[1]).toEqual(["notes", null]);
});

test("a note that is asked for shows in the list, whichever scene that has", () => {
  const { story, ash, snow, note } = begin();
  const choice = { id: note, why: "highlight" } as const;
  expect(chooseNote([], choice, ash)).toEqual([]);
  const open = placeNotes([], story, "float", null);
  const at = (follows: boolean) =>
    change(open, open[0].key, { follows, id: snow, isCollapsed: true });
  expect(chooseNote(at(true), choice, ash)).toMatchObject([
    { id: ash, note: choice, isCollapsed: false },
  ]);
  expect(chooseNote(at(false), choice, ash)).toMatchObject([{ id: null, note: choice }]);
  expect(chooseNote(at(false), choice, snow)).toMatchObject([{ id: snow, note: choice }]);
  // Closing it leaves the scene.
  expect(chooseNote(at(false), null, null)).toMatchObject([
    { id: snow, note: null, isCollapsed: true },
  ]);
});

test("another view puts back what isn’t kept, and a scene that is gone leaves all notes", () => {
  const { story, ash, note } = begin();
  const both = placeNotes(detachNote([], story, note, null), story, "float", null);
  const shown = both.map((each) => ({ ...each, isComing: false, views: ["text"] }));
  expect(backInMargin(shown, story, "text")).toBe(shown);
  expect(backInMargin(shown, story, "wheel")).toEqual([]);
  const kept = turnKept(shown, shown[1].key, "text");
  expect(look(backInMargin(kept, story, "wheel"))).toEqual([["notes", null]]);
  const ofAsh = change(kept, shown[1].key, { id: ash });
  const without = edited(story, (now) => done(deleteScenes(now, [ash])).story);
  expect(look(backInMargin(ofAsh, without, "wheel"))).toEqual([["notes", null]]);
});

test("they don’t count as the one Inspector", () => {
  const { story, ash, note } = begin();
  const notes = placeNotes(detachNote([], story, note, null), story, "float", null);
  const all = inspectAlone(
    inspect(notes, story, "scene", ash, { from: null }),
    story,
    "scene",
    ash,
    { from: null },
  );
  expect(look(all).map(([kind]) => kind)).toEqual(["note", "notes", "scene"]);
  expect(onlyOne(all, story)?.kind).toBe("scene");
});

test("a list of one scene, and windows with figures, go with what they are about", () => {
  const { story, ash, snow } = begin();
  const opened = placeNotes([], story, "float", null);
  const ofAsh = change(opened, opened[0].key, { id: ash });
  const withFigures = [ash, snow].reduce(
    (all, id) => inspect(all, story, "scene-info", id, { from: null }),
    ofAsh,
  );
  expect(stillThere(withFigures, story)).toHaveLength(withFigures.length);
  const without = edited(story, (now) => done(deleteScenes(now, [ash])).story);
  const left = look(stillThere(backInMargin(withFigures, without, undefined), without));
  expect(left).toContainEqual(["notes", null]);
  expect(left).toContainEqual(["scene-info", snow]);
  expect(left).not.toContainEqual(["scene-info", ash]);
});

test("the list goes to the place that is chosen, and comes back there after it was put aside", () => {
  const { story, note } = begin();
  const choice = { id: note, why: "passage" } as const;
  const [floating] = placeNotes([], story, "float", choice);
  expect(floating).toMatchObject({ kind: "notes", id: null, note: choice, focusCount: 0 });
  expect(placeOfNotes(floating)).toBe("float");
  const collapsed = change([floating], floating.key, { isCollapsed: true });
  const [docked] = placeNotes(collapsed, story, "left", null);
  // Another place leaves the note open.
  expect(docked).toMatchObject({ key: floating.key, note: choice, isCollapsed: false });
  expect(placeOfNotes(docked)).toBe("left");

  const others = detachNote([], story, note, null);
  const back = putBack(others, { ...docked, isKept: true }, null);
  expect(look(back)).toEqual([
    ["note", note],
    ["notes", null],
  ]);
  expect(back[1]).toMatchObject({ isKept: true, floats: false, side: "left", note: null });
  expect(new Set(back.map(({ key }) => key)).size).toBe(2);
  // There is never more than one.
  expect(putBack(back, docked, null)).toBe(back);
});
