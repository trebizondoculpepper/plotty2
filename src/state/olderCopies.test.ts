// @vitest-environment jsdom
import { deleteAll } from "../testing/deleteAll.ts";
import { IDBFactory, IDBObjectStore } from "fake-indexeddb";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { toRichText } from "../model/richText.ts";
import { newStory, renameStory } from "../model/story.ts";
import { COPIES } from "../storage/copy.ts";
import { lastMoment, readCopies, type Copy } from "../storage/copies.ts";
import { answer, inStore, type StoreName } from "../storage/database.ts";
import { readStory } from "../storage/readStory.ts";
import { keepScreen, UNTURNED } from "../storage/screens.ts";
import { writeStory } from "../storage/writeStory.ts";
import { openStory } from "./autosave.ts";
import { changeStory, newHistory, undo } from "./history.ts";

/** Where older versions of Plotty keep the copies. */
const OLDER: StoreName = { database: "plotty", store: "copies", key: "id" };

beforeEach(() => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
});

async function pass(time = 1200) {
  await vi.advanceTimersByTimeAsync(time);
  for (let turns = 0; turns < 12; turns++) {
    // oxlint-disable-next-line no-await-in-loop -- one turn after another
    await readCopies();
  }
}

/** A copy as an older version writes it. */
function older(id: string, title: string, savedAt: number, note = ""): Copy {
  const story = { ...newStory(title), synopsis: toRichText(note) };
  return {
    id,
    title,
    savedAt,
    writer: `w${id}`,
    mark: `w${id}-${savedAt}`,
    file: writeStory(story, true),
    images: [],
  };
}

const put = (name: StoreName, ...copies: readonly unknown[]) =>
  inStore(name, "readwrite", (store) => Promise.all(copies.map((copy) => answer(store.put(copy)))));

const all = (name: StoreName) =>
  inStore(name, "readonly", (store) => answer<unknown[]>(store.getAll()));

/** The titles in the list and in the files, which are always the same. */
async function titles() {
  const copies = await readCopies();
  for (const { title, file } of copies) {
    expect(readStory(file)).toMatchObject({ ok: true, mistakes: [], story: { title } });
  }
  return copies.map(({ title }) => title);
}

/** The browser has no more room where the stories are now. Gives a way to make some. */
function fill() {
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const { put: real } = IDBObjectStore.prototype;
  const full = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(function (
    this: IDBObjectStore,
    ...given
  ) {
    if (this.transaction.db.name === COPIES.database) {
      throw new DOMException("No", "QuotaExceededError");
    }
    return real.apply(this, given);
  });
  return () => full.mockRestore();
}

test("every copy of an older version is brought in once, and stays where it was", async () => {
  const copies = [1, 2, 3, 4, 5, 6, 7, 8].map((i) => older(`s${i}`, `Story ${i}`, i));
  await put(OLDER, ...copies);
  const first = await openStory();
  expect(first.story.title).toBe("Story 8");
  expect(first.problems).toEqual([]);
  const found = await readCopies();
  expect(found.map(({ id }) => id)).toEqual(copies.map(({ id }) => id).toReversed());
  expect(await all(COPIES)).toHaveLength(8);
  // A ninth one, and a tenth, take nobody's place.
  first.autosave.begin(renameStory(newStory(), "Story 9"));
  await pass();
  first.autosave.begin(renameStory(newStory(), "Story 10"));
  await pass();
  expect(await titles()).toHaveLength(10);
  await openStory();
  expect(await titles()).toHaveLength(10);
  expect(await all(OLDER)).toEqual(copies);
});

test("what could be undone, and the view, still belong to a story that was brought in", async () => {
  const { story, autosave } = await openStory();
  let history = changeStory(newHistory(story), (each) => renameStory(each, "Fog"), 0);
  history = changeStory(history, (each) => ({ ...each, synopsis: toRichText("Mist") }), 5000);
  autosave.follow(history.story, history);
  autosave.look({ view: "text", tag: null });
  await pass();
  // As if an older version had written it.
  await put(OLDER, ...(await all(COPIES)));
  await inStore(COPIES, "readwrite", (store) => answer(store.clear()));
  sessionStorage.clear();
  const again = await openStory();
  expect(again.screen?.view).toBe("text");
  expect(again.steps.lost).toBe(0);
  expect(undo(again.steps.history).story.synopsis).toBe("");
});

test("the newest of several with one title keeps it, and the others are numbered", async () => {
  await put(
    OLDER,
    older("a", "Cinder", 1),
    older("b", "cinder ", 2),
    older("c", "Cinder (2)", 3),
    older("d", "Cinder", 4),
    older("e", "", 5),
    older("f", " ", 6),
  );
  await openStory();
  const names = ["", "", "Cinder", "Cinder (2)", "cinder (3)", "Cinder (4)"];
  expect((await titles()).map((title) => title.trim())).toEqual(names);
  await openStory();
  expect((await titles()).map((title) => title.trim())).toEqual(names);
});

test("undo gives a numbered story its title from before", async () => {
  const { story, autosave } = await openStory();
  const history = changeStory(newHistory(story), (each) => renameStory(each, "Fog"), 0);
  autosave.follow(history.story, history);
  await pass();
  const [fog] = await readCopies();
  await put(OLDER, fog, older("new", "Fog", fog.savedAt + 1));
  await inStore(COPIES, "readwrite", (store) => answer(store.clear()));
  const again = await openStory();
  expect(again.story.title).toBe("Fog (2)");
  const before = undo(again.steps.history);
  expect(before.story.title).toBe("Fog");
  expect(undo(before).story.title).toBe("");
});

test("what an older version writes later comes in too, and replaces nothing that changed", async () => {
  await put(OLDER, older("a", "Fog", 1), older("b", "Fog", 2));
  await openStory();
  // It has changed there only, so there is still one of it.
  await put(OLDER, older("a", "Fog", 3, "Later"));
  await openStory();
  expect(await titles()).toEqual(["Fog (2)", "Fog"]);
  expect((await readCopies())[0]).toMatchObject({ id: "a", savedAt: 3 });

  // It changes here and there.
  sessionStorage.setItem("plotty.tab", "a");
  const { story, autosave } = await openStory();
  autosave.follow({ ...story, synopsis: toRichText("Here") });
  await pass();
  await put(OLDER, older("a", "Fog", 4, "There"));
  await openStory();
  await openStory();
  const found = await readCopies();
  expect(found).toHaveLength(3);
  expect(found.filter(({ file }) => /Here|There/.test(file))).toHaveLength(2);
  // Only the one that came last goes on changing there.
  await put(OLDER, older("a", "Fog", 5, "Still there"));
  await openStory();
  const later = await readCopies();
  expect(later).toHaveLength(3);
  expect(later.filter(({ file }) => /Here|Still there/.test(file))).toHaveLength(2);
});

test("the older way that a story went on brings its undo along", async () => {
  const { story, autosave } = await openStory();
  const named = changeStory(newHistory(story), (each) => renameStory(each, "Fog"), 0);
  autosave.follow(named.story, named);
  await pass();
  const [fog] = await readCopies();
  // The steps are those of the tab with an older version, which wrote last. Here it changed too.
  await put(OLDER, fog);
  const from = { id: fog.id, mark: "first" };
  await put(COPIES, { ...older(fog.id, "Here", fog.savedAt - 1), from });

  sessionStorage.clear();
  const opened = await openStory();
  expect([opened.story.title, opened.steps.lost]).toEqual(["Fog", 0]);
  expect(undo(opened.steps.history).story.title).toBe("");
  expect(await titles()).toEqual(["Fog", "Here"]);
});

test("what is written in one that had no room, beside one that changed, isn't replaced", async () => {
  await put(OLDER, older("a", "Fog", 1));
  const first = await openStory();
  first.autosave.follow(renameStory(first.story, "Here"));
  await pass();
  await put(OLDER, older("a", "There", Date.now() + 5000));
  sessionStorage.clear();
  const makeRoom = fill();
  const { story, autosave } = await openStory();
  expect(story.title).toBe("There");
  makeRoom();
  autosave.follow({ ...story, synopsis: toRichText("Written since") });
  await pass();
  await openStory();
  await openStory();
  expect((await titles()).toSorted()).toEqual(["Here", "There"]);
  expect((await readCopies()).some(({ file }) => file.includes("Written since"))).toBe(true);
});

test("one that can't be read stays, is named once, and hides no other", async () => {
  const bad = { ...older("bad", "Rain", 1), file: "export const story: Story = {" };
  await put(OLDER, bad, older("good", "Fog", 2), { id: "odd" });
  const first = await openStory();
  expect(first.story.title).toBe("Fog");
  expect(first.problems).toEqual([
    {
      name: "Rain",
      stays: "browser",
      why: "This isn't a story file. The problem is on line 1.",
    },
  ]);
  expect((await first.autosave.otherCopies()).map(({ title }) => title)).toEqual(["Rain"]);
  expect((await openStory()).problems).toEqual([]);
  expect(await all(OLDER)).toHaveLength(3);
  expect(await all(OLDER)).toContainEqual(bad);
});

test("one with mistakes comes in as it is", async () => {
  const copy = older("a", "Fog", 1);
  const odd = { ...copy, file: copy.file.replace("format: 2", 'format: "x"') };
  await put(OLDER, odd, older("b", "Fog", 2));
  await openStory();
  expect((await readCopies())[1]).toMatchObject({ title: "Fog", file: odd.file });
});

test("without room each story still opens from where it was, and comes in later", async () => {
  const copies = [older("a", "Fog", 1), older("b", "Rain", 2)];
  await put(OLDER, ...copies);
  const makeRoom = fill();
  const full = await openStory();
  expect(full.story.title).toBe("Rain");
  expect(full.problems).toEqual([
    { name: "Rain", stays: "browser", why: null },
    { name: "Fog", stays: "browser", why: null },
  ]);
  expect(await titles()).toEqual(["Rain", "Fog"]);
  expect((await openStory()).problems).toEqual([]);
  expect(await all(COPIES)).toEqual([]);
  expect(await all(OLDER)).toEqual(copies);

  makeRoom();
  // What is kept from it now takes the place of the older one, which doesn't come in beside it.
  full.autosave.follow(renameStory(full.story, "Snow"));
  await pass();
  await openStory();
  expect(await titles()).toEqual(["Snow", "Fog"]);
  expect(await all(OLDER)).toEqual(copies);
});

test("what a page left without its pictures gets those of the copy that couldn't come in", async () => {
  const image = "data:image/webp;base64,AAAA";
  const copy = { ...older("a", "Fog", 1), images: [{ id: "p", image }] };
  await put(OLDER, copy);
  const { images: _, ...left } = { ...copy, savedAt: 2, mark: "wa-2" };
  localStorage.setItem(...lastMoment(left, copy.mark));
  const makeRoom = fill();
  await openStory();
  makeRoom();
  expect(await readCopies()).toMatchObject([{ savedAt: 2, images: [{ id: "p", image }] }]);
});

test("deleting the copies takes the older ones too", async () => {
  await put(OLDER, older("a", "Fog", 1));
  const { autosave } = await openStory();
  await deleteAll(autosave);
  expect([await all(OLDER), await all(COPIES)]).toEqual([[], []]);
  expect((await openStory()).isNew).toBe(true);
});

test("the stories open also when those of the older version can't be read", async () => {
  await put(COPIES, older("a", "Fog", 1));
  await put(OLDER, older("b", "Snow", 2));
  const real = indexedDB.open.bind(indexedDB);
  const refused = vi.spyOn(indexedDB, "open").mockImplementation((name, version) => {
    if (name === OLDER.database) throw new DOMException("No", "UnknownError");
    return real(name, version);
  });
  const { story, autosave } = await openStory();
  expect([story.title, autosave.getState().failed]).toEqual(["Fog", null]);
  refused.mockRestore();
  sessionStorage.clear();
  expect((await openStory()).story.title).toBe("Snow");
  expect(await titles()).toEqual(["Snow", "Fog"]);
});

test("a last moment goes on from its own half of a story that was split, with its pictures", async () => {
  const image = { id: "p1", image: "data:image/png;base64,AAAA" };
  const there = { ...older("a", "There", 5), images: [image] };
  await put(OLDER, there);
  await put(COPIES, { ...older("a", "Here", 9), from: { id: "a", mark: "first" } });
  const { images: _, ...words } = older("a", "Written last", 10);
  localStorage.setItem(...lastMoment({ ...words, writer: "w2", mark: "w2-10" }, there.mark));
  await openStory();
  expect(await titles()).toEqual(["Written last", "Here"]);
  expect((await readCopies())[0].images).toEqual([image]);
  // Nothing comes in a second time.
  await openStory();
  expect(await titles()).toEqual(["Written last", "Here"]);
});

test("one that gets a number isn't as in its file any more", async () => {
  const both = [older("a", "Fog", 2), older("b", "Fog", 1)];
  await put(OLDER, ...both.map((copy) => ({ ...copy, inFile: "Fog.story.ts" })));
  await openStory();
  const named = (await readCopies()).map(({ title, inFile }) => [title, inFile]);
  expect(named).toEqual([
    ["Fog", "Fog.story.ts"],
    ["Fog (2)", undefined],
  ]);
});

test("undo takes a number back also when no steps were kept", async () => {
  await put(OLDER, older("a", "Fog", 1), older("b", "Fog", 2));
  sessionStorage.setItem("plotty.tab", "a");
  const { story, steps } = await openStory();
  expect([story.title, steps.lost]).toEqual(["Fog (2)", 0]);
  expect(undo(steps.history).story.title).toBe("Fog");
});

test("pictures that wait for room go along with the half of a story that has them", async () => {
  const image = { id: "p1", image: "data:image/png;base64,AAAA" };
  await put(OLDER, older("a", "There", 5));
  await put(COPIES, { ...older("a", "Here", 9), from: { id: "a", mark: "first" } });
  localStorage.setItem("plotty.left-out.a", JSON.stringify([image]));
  const makeRoom = fill();
  const there = async () => (await readCopies()).find(({ title }) => title === "There");
  await openStory();
  expect((await there())?.images).toEqual([image]);
  makeRoom();
  await openStory();
  localStorage.removeItem("plotty.left-out.a");
  expect((await there())?.images).toEqual([image]);
});

test("an unreadable one that is the newest is named once too, and isn't a new start", async () => {
  await put(OLDER, { ...older("bad", "Rain", 3), file: "alert(1)" });
  expect((await openStory()).problems).toHaveLength(1);
  expect(await openStory()).toMatchObject({ problems: [], isNew: false });
});

test("without room, what a closing tab left hides no other half of a story", async () => {
  const there = older("a", "There", 5);
  await put(OLDER, there);
  await put(COPIES, { ...older("a", "Here", 9), from: { id: "a", mark: "first" } });
  const last = { ...older("a", "Written last", 10), writer: "w2", mark: "w2-10" };
  localStorage.setItem(...lastMoment(last, there.mark));
  const makeRoom = fill();
  await openStory();
  expect(await titles()).toEqual(["Written last", "Here"]);
  makeRoom();
  await openStory();
  expect(await titles()).toEqual(["Written last", "Here"]);
});

test("the half that gets another id brings the view along", async () => {
  await put(OLDER, older("a", "There", 5));
  await put(COPIES, { ...older("a", "Here", 4), from: { id: "a", mark: "first" } });
  keepScreen("a", { view: "text", tag: null, turns: UNTURNED });
  const { story, screen } = await openStory();
  expect([story.title, screen?.view]).toEqual(["There", "text"]);
});

test("a later one that can't be read doesn't hide the one that came in", async () => {
  await put(OLDER, older("a", "Fog", 1));
  await openStory();
  await put(OLDER, { ...older("a", "Fog", 2), file: "alert(1)" });
  sessionStorage.clear();
  const { story, problems, autosave } = await openStory();
  expect([story.title, problems.length]).toEqual(["Fog", 1]);
  expect(await autosave.otherCopies()).toMatchObject([{ file: "alert(1)" }]);
});
