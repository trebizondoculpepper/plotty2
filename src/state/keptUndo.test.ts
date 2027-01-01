// @vitest-environment jsdom
import { deleteAll } from "../testing/deleteAll.ts";
import * as fc from "fast-check";
import { IDBFactory, IDBObjectStore } from "fake-indexeddb";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { addIdea, addNoteOn } from "../model/ideas.ts";
import { addPicture } from "../model/pictures.ts";
import { linesOf } from "../model/richText.ts";
import { putStamp, stampsOf, stampTags } from "../model/stamps.ts";
import {
  WHOLE_BOOK,
  type Belonging,
  addScene,
  editScene,
  newStory,
  renameStory,
  type Idea,
  type Story,
} from "../model/story.ts";
import { addTag } from "../model/tags.ts";
import { COPIES } from "../storage/copy.ts";
import { keepCopy, readCopies } from "../storage/copies.ts";
import { answer, inStore, type StoreName } from "../storage/database.ts";
import { diff } from "../storage/patch.ts";
import { keepUndo, tidyUndo, undoMarks } from "../storage/undo.ts";
import { writeStory } from "../storage/writeStory.ts";
import { done } from "../testing/done.ts";
import { anyEdit } from "../testing/edits.ts";
import { openStory, type Autosave } from "./autosave.ts";
import { changeStory, redo, replaceStory, undo, type History } from "./history.ts";
import { entriesOf, keepEntries } from "./stepEntries.ts";

const UNDO: StoreName = { database: "plotty-undo", store: "steps", key: "id", group: "story" };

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

/** Lets a copy be kept, and what can be undone after it. */
async function pass() {
  await vi.advanceTimersByTimeAsync(1200);
  await finish();
}

/** Lets what was begun end, and begins nothing that waits. */
async function finish() {
  for (let turns = 0; turns < 100; turns++) {
    // oxlint-disable-next-line no-await-in-loop -- one turn after another
    await readCopies();
  }
}

/** The page as the author has it: a history, and autosave that is told of it. */
class Page {
  history: History;
  readonly autosave: Autosave;
  readonly lost: number;
  constructor({ steps, autosave }: Awaited<ReturnType<typeof openStory>>) {
    this.history = steps.history;
    this.autosave = autosave;
    this.lost = steps.lost;
  }
  become(history: History) {
    this.history = history;
    this.autosave.follow(history.story, history);
  }
  edit(edit: (story: Story) => Story) {
    vi.advanceTimersByTime(800);
    this.become(changeStory(this.history, edit, Date.now()));
  }
  readonly name = (title: string) => this.edit((story) => renameStory(story, title));
  readonly undo = () => this.become(undo(this.history));
  readonly redo = () => this.become(redo(this.history));
  get title() {
    return this.history.story.title;
  }
}

const open = async () => new Page(await openStory());

const all = ({ past, story, future }: History) => [...past, story, ...future];

/** The page closes and another opens. With another tab, the first one stays open. */
async function openAnotherTab() {
  const own = Object.entries(sessionStorage);
  sessionStorage.clear();
  const page = await open();
  const back = () => {
    sessionStorage.clear();
    for (const [key, value] of own) sessionStorage.setItem(key, String(value));
  };
  return { page, back };
}

const rows = () =>
  inStore(UNDO, "readonly", (store) => answer<unknown[]>(store.getAll())).then((found) =>
    found.filter(isRow),
  );

const isRow = (row: unknown): row is { id: string; text: string } =>
  typeof row === "object" && row !== null && "id" in row && typeof row.id === "string";

/** The browser has room for this many steps of one story, and says so as it does: afterwards. */
function limitSteps(most: number) {
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const { add, put } = IDBObjectStore.prototype;
  const spy = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(function (
    this: IDBObjectStore,
    row: { id: string },
  ) {
    const request = put.call(this, row);
    if (this.name !== "steps" || !row.id.endsWith(`/${most + 1}`)) return request;
    // It fails like any request does: the thing is there already.
    const refused = add.call(this, row);
    Object.defineProperty(refused, "error", {
      get: () => new DOMException("Full", "QuotaExceededError"),
      // The database writes its own reason there.
      set() {},
    });
    return refused;
  });
  return () => spy.mockRestore();
}

test("150 edits with autosaves between them are undone to the first and redone after the page opened again", async () => {
  const page = await open();
  const first = page.history.story;
  for (let i = 1; i <= 150; i++) {
    page.name(`Night ${i}`);
    // oxlint-disable-next-line no-await-in-loop -- the author waits now and then
    if (i % 7 === 0) await pass();
  }
  await pass();

  const again = await open();
  expect(again.lost).toBe(0);
  expect(all(again.history)).toEqual(all(page.history));
  // What a step didn't change is the same thing, so nobody takes it for a change.
  expect(again.history.past[149].chapters).toBe(again.history.story.chapters);
  again.undo();
  expect(again.title).toBe("Night 149");
  again.redo();
  expect(again.title).toBe("Night 150");
  for (let i = 0; i < 150; i++) again.undo();
  expect(again.history.story).toEqual(first);
  expect(again.history.past).toEqual([]);
  await pass();

  const third = await open();
  expect(third.history.story).toEqual(first);
  for (let i = 0; i < 150; i++) third.redo();
  expect(third.history.story).toEqual(page.history.story);
  expect(third.history.future).toEqual([]);
});

test("whatever was done to a story, each of its versions comes back as it was", async () => {
  await fc.assert(
    fc.asyncProperty(fc.array(anyEdit, { minLength: 1, maxLength: 30 }), async (edits) => {
      vi.stubGlobal("indexedDB", new IDBFactory());
      localStorage.clear();
      sessionStorage.clear();
      const page = await open();
      for (const { run } of edits) page.edit(run);
      page.undo();
      await pass();
      // A blank story has no copy.
      if (page.history.past.length === 0) return;
      const again = await open();
      expect(again.lost).toBe(0);
      expect(all(again.history)).toEqual(all(page.history));
      expect(again.history.past).toHaveLength(page.history.past.length);
    }),
    { numRuns: 40 },
  );
});

test("scenes that a copy lists in another order are no change", async () => {
  const page = await open();
  // The unplaced scene comes first here, and last in the copy.
  page.edit((story) => done(addScene(story, null, { title: "Loose" })).story);
  page.edit((story) => done(addScene(story, story.chapters[0].id, { title: "Ball" })).story);
  page.name("Fog");
  page.name("Ash");
  page.undo();
  await pass();
  const again = await open();
  expect(again.lost).toBe(0);
  expect(all(again.history)).toEqual(all(page.history));
  expect(again.history.future).toHaveLength(1);
  again.redo();
  expect(again.title).toBe("Ash");
});

test("undo and redo go in order, an autosave is no step, and another change ends what could be redone", async () => {
  const page = await open();
  page.name("Fog");
  page.name("A");
  await pass();
  page.name("B");
  await pass();
  page.undo();
  await pass();
  expect(page.title).toBe("A");
  let again = await open();
  again.undo();
  expect(again.title).toBe("Fog");
  again.redo();
  again.redo();
  expect(again.title).toBe("B");
  again.undo();
  again.name("C");
  await pass();
  again = await open();
  again.redo();
  expect(again.title).toBe("C");
  again.undo();
  expect(again.title).toBe("A");
});

test("a change that is undone at once ends what could be redone, though the story is as it was", async () => {
  const page = await open();
  page.name("A");
  page.name("B");
  page.undo();
  await pass();
  page.name("C");
  page.undo();
  await pass();
  const again = await open();
  again.redo();
  expect(again.title).toBe("C");
});

test("only what is new is written", async () => {
  const page = await open();
  for (let i = 0; i < 20; i++) page.name(`Night ${i}`);
  await pass();
  const put = vi.spyOn(IDBObjectStore.prototype, "put");
  page.name("Snow");
  await pass();
  const written = put.mock.contexts.filter(
    (store) => store instanceof IDBObjectStore && store.name === "steps",
  );
  // The step, and where the story is now.
  expect(written).toHaveLength(2);
});

test("a page that closes before the database has the last changes keeps each of them", async () => {
  const page = await open();
  page.name("A");
  await pass();
  page.name("B");
  page.name("C");
  // The page is gone before the database does anything.
  const working = indexedDB;
  vi.stubGlobal("indexedDB", undefined);
  page.autosave.hurry();
  await vi.advanceTimersByTimeAsync(0);
  vi.stubGlobal("indexedDB", working);
  const again = await open();
  expect(again.lost).toBe(0);
  expect(all(again.history).map(({ title }) => title)).toEqual(["", "A", "B", "C"]);
  expect(again.title).toBe("C");
  expect(Object.keys(localStorage).filter((key) => key.includes("last-"))).toEqual([]);
  again.undo();
  await pass();
  expect((await open()).title).toBe("B");
});

test("the same goes for a story that had no copy yet", async () => {
  const page = await open();
  page.name("A");
  const working = indexedDB;
  vi.stubGlobal("indexedDB", undefined);
  page.autosave.hurry();
  await vi.advanceTimersByTimeAsync(0);
  vi.stubGlobal("indexedDB", working);
  const again = await open();
  expect([again.lost, all(again.history).length]).toEqual([0, 2]);
});

test("without room for the last steps in the simpler store, they are one step, and that is said", async () => {
  const page = await open();
  page.name("A");
  await pass();
  page.name("B");
  page.name("C");
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const { setItem } = Storage.prototype;
  const full = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
    this: Storage,
    key: string,
    words: string,
  ) {
    if (key.includes("last-undo")) throw new DOMException("Full", "QuotaExceededError");
    setItem.call(this, key, words);
  });
  const working = indexedDB;
  vi.stubGlobal("indexedDB", undefined);
  page.autosave.hurry();
  await vi.advanceTimersByTimeAsync(0);
  vi.stubGlobal("indexedDB", working);
  full.mockRestore();
  const again = await open();
  expect(again.lost).toBe(1);
  expect(all(again.history).map(({ title }) => title)).toEqual(["", "A", "C"]);
});

/** The page closes before the database has answered. */
async function closeAtOnce(page: Page) {
  const working = indexedDB;
  vi.stubGlobal("indexedDB", undefined);
  page.autosave.hurry();
  await vi.advanceTimersByTimeAsync(0);
  vi.stubGlobal("indexedDB", working);
}

const titles = ({ history }: Page) => all(history).map(({ title }) => title);

test("what was undone just before the page closed, or another story opened, can be redone", async () => {
  const page = await open();
  page.name("A");
  await pass();
  page.name("B");
  page.undo();
  await closeAtOnce(page);
  const again = await open();
  expect([again.title, again.lost, titles(again)]).toEqual(["A", 0, ["", "A", "B"]]);

  again.redo();
  await pass();
  again.name("C");
  again.undo();
  const snow = newStory("Snow");
  again.autosave.begin(snow);
  again.become(replaceStory(again.history, snow));
  await pass();
  const copy = (await readCopies()).find(({ title }) => title === "B");
  if (!copy) throw new Error("No copy");
  const { history } = await again.autosave.stepsBefore(copy, page.history.future[0]);
  expect(all(history).map(({ title }) => title)).toEqual(["", "A", "B", "C"]);
});

test("a copy without steps gets those that were undone at once", async () => {
  const page = await open();
  page.name("A");
  await pass();
  await inStore(UNDO, "readwrite", (store) => answer(store.clear()));
  const later = await open();
  expect([later.lost, titles(later)]).toEqual([1, ["A"]]);
  later.name("B");
  later.undo();
  await closeAtOnce(later);
  expect(titles(await open())).toEqual(["A", "B"]);
});

test("a save that was still going on as the page closed hides nothing that came after it", async () => {
  const page = await open();
  page.name("A");
  await pass();
  page.name("B");
  // The save of B begins, and can't end before the page has left the rest.
  vi.advanceTimersByTime(1200);
  page.name("C");
  page.name("D");
  page.autosave.hurry();
  const left = Object.keys(localStorage).map((key) => [key, localStorage.getItem(key)] as const);
  // The browser ends the page after that save, and before the next.
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const { put } = IDBObjectStore.prototype;
  const spy = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(function (
    this: IDBObjectStore,
    row: { title?: string },
  ) {
    if (row.title === "D") throw new DOMException("Closed", "InvalidStateError");
    return put.call(this, row);
  });
  await finish();
  spy.mockRestore();
  localStorage.clear();
  for (const [key, value] of left) localStorage.setItem(key, value ?? "");
  const again = await open();
  expect([again.lost, titles(again)]).toEqual([0, ["", "A", "B", "C", "D"]]);
});

test("a page that closes at once after another tab wrote its copy has its steps with its own copy", async () => {
  const page = await open();
  page.name("A");
  await pass();
  const { page: other, back } = await openAnotherTab();
  other.name("B");
  await pass();
  back();
  page.name("C");
  page.name("D");
  await closeAtOnce(page);
  const again = await open();
  expect([again.lost, titles(again)]).toEqual([0, ["", "A", "C", "D"]]);
  const { page: third } = await openAnotherTab();
  const b = (await readCopies()).find(({ title }) => title === "B");
  if (!b) throw new Error("No copy");
  const { history } = await third.autosave.stepsBefore(b, other.history.story);
  expect(all(history).map(({ title }) => title)).toEqual(["", "A", "B"]);
});

test("without room for all of them there, the last steps alone wait, and join the others", async () => {
  const page = await open();
  page.name("A");
  await pass();
  page.name("B");
  page.name("C");
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const { setItem } = Storage.prototype;
  const small = vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
    this: Storage,
    key: string,
    words: string,
  ) {
    const isWhole = key.includes("last-undo") && words.includes('"isWhole":true');
    if (isWhole) throw new DOMException("Full", "QuotaExceededError");
    setItem.call(this, key, words);
  });
  await closeAtOnce(page);
  small.mockRestore();
  const again = await open();
  expect([again.lost, titles(again)]).toEqual([0, ["", "A", "B", "C"]]);
});

test("damaged steps that a page left hide none of the others, and go", async () => {
  const page = await open();
  page.name("A");
  await pass();
  page.name("B");
  await closeAtOnce(page);
  localStorage.setItem("plotty.last-undo.0", "{");
  localStorage.setItem("plotty.last-undo.zzz", '{"story":1}');
  const again = await open();
  expect([again.lost, titles(again)]).toEqual([0, ["", "A", "B"]]);
  expect(Object.keys(localStorage).filter((key) => key.includes("last-undo"))).toEqual([]);
});

test("a page that opens leaves the steps alone that another tab has just written", async () => {
  const page = await open();
  page.name("A");
  await pass();
  const marks = await undoMarks();
  const [copy] = await readCopies();
  // It wasn't among the copies that were read, and is written again before the steps would go.
  page.name("B");
  await pass();
  await tidyUndo(marks, []);
  expect((await rows()).length).toBeGreaterThan(0);
  await tidyUndo(await undoMarks(), [copy.id]);
  expect((await rows()).length).toBeGreaterThan(0);
  await tidyUndo(await undoMarks(), []);
  expect(await rows()).toEqual([]);
});

test("each story has its own steps, also when it is opened in place of another", async () => {
  const page = await open();
  page.name("Ash");
  page.name("Ashes");
  await pass();
  const snow = newStory("Snow");
  page.autosave.begin(snow);
  page.become(replaceStory(page.history, snow));
  page.name("Snowfall");
  await pass();

  const again = await open();
  expect(all(again.history).map(({ title }) => title)).toEqual(["Snow", "Snowfall"]);
  const [copy] = await again.autosave.otherCopies();
  const ashes = { ...page.history.past[2] };
  const steps = await again.autosave.stepsBefore(copy, ashes);
  const { story } = steps.history;
  expect(story).toEqual(ashes);
  again.autosave.begin(story, { copy, steps });
  again.become(steps.history);
  again.undo();
  expect(again.title).toBe("Ash");
  await pass();
  expect((await readCopies()).map(({ title }) => title)).toEqual(["Ash", "Snowfall"]);
  // Undo never leads to the story that was open before.
  again.undo();
  again.undo();
  expect(again.title).toBe("");
  again.redo();
  await pass();
  // The copies made on the way there and back end before the last one begins.
  await pass();
  expect((await readCopies()).map(({ title }) => title)).toEqual(["Ash", "Snowfall"]);
  expect(all((await open()).history).map(({ title }) => title)).toEqual(["", "Ash", "Ashes"]);
});

test("two tabs with one story each keep their own steps", async () => {
  const page = await open();
  page.name("A");
  await pass();
  const { page: other, back } = await openAnotherTab();
  other.name("B");
  await pass();
  back();
  page.name("C");
  await pass();
  expect(all((await open()).history).map(({ title }) => title)).toEqual(["", "A", "C"]);
  const { page: third } = await openAnotherTab();
  third.autosave.look({ view: "wheel", tag: null });
  const copies = await readCopies();
  expect(copies.map(({ title }) => title).toSorted()).toEqual(["B", "C"]);
  const b = copies.find(({ title }) => title === "B");
  if (!b) throw new Error("No copy");
  const { history, lost } = await third.autosave.stepsBefore(b, other.history.story);
  expect([lost, all(history).map(({ title }) => title)]).toEqual([0, ["", "A", "B"]]);
});

test("with copies only in this tab, the steps survive a refresh and are nowhere else", async () => {
  const page = await open();
  page.autosave.choosePlace("tab");
  page.name("A");
  page.name("B");
  await pass();
  expect(await rows()).toEqual([]);
  const again = await open();
  again.undo();
  expect(again.title).toBe("A");
  again.autosave.choosePlace("browser");
  await pass();
  expect(Object.keys(sessionStorage)).not.toContain("plotty.tab-undo");
  expect(all((await open()).history).map(({ title }) => title)).toEqual(["", "A", "B"]);
});

test.each([
  ["a step is missing", (id: string) => (id.endsWith("/2") ? null : undefined)],
  ["a step was changed", (id: string) => (id.endsWith("/2") ? '{"patch":{"v":1}}' : undefined)],
  ["the first version is no story", (id: string) => (id.endsWith("/0") ? "{" : undefined)],
  ["the start is missing", (id: string) => (id.endsWith("/head") ? null : undefined)],
])("when %s, the story opens whole, and the loss is said once", async (_, harm) => {
  const page = await open();
  for (const title of ["A", "B", "C"]) page.name(title);
  await pass();
  await inStore(UNDO, "readwrite", async (store) => {
    for (const row of (await answer<unknown[]>(store.getAll())).filter(isRow)) {
      const text = harm(row.id);
      if (text === null) store.delete(row.id);
      else if (text !== undefined) store.put({ ...row, text });
    }
  });
  const again = await open();
  expect(again.history.story).toEqual(page.history.story);
  expect([again.lost, all(again.history).length]).toEqual([3, 1]);
  const words = "3 steps from before can’t be undone or redone any more.";
  const said = async (each: Page) =>
    (await each.autosave.entries()).filter((entry) => "words" in entry && entry.words === words);
  expect(await said(again)).toHaveLength(1);
  expect(await said(await open())).toHaveLength(1);
  again.autosave.acceptLoss();
  await pass();
  again.name("D");
  await pass();
  const later = await open();
  expect([later.lost, all(later.history).length]).toEqual([0, 2]);
});

test("a database of steps that doesn't open never keeps the story from being kept or opened", async () => {
  const page = await open();
  page.name("A");
  await pass();
  const real = indexedDB;
  const broken = {
    open: (name: string, version: number) => {
      if (name === "plotty-undo") throw new DOMException("No", "UnknownError");
      return real.open(name, version);
    },
  };
  vi.stubGlobal("indexedDB", broken);
  page.name("B");
  await pass();
  expect(page.autosave.getState()).toMatchObject({ failed: null, isPending: false, unkept: 2 });
  const again = await open();
  expect([again.title, again.lost]).toEqual(["B", 2]);
});

test("without room, the oldest steps go, which is said and written down, and room brings them back", async () => {
  const page = await open();
  for (let i = 0; i < 40; i++) page.name(`Night ${i}`);
  const makeRoom = limitSteps(20);
  await pass();
  const { unkept, failed } = page.autosave.getState();
  expect(failed).toBeNull();
  expect(unkept).toBeGreaterThan(5);
  expect(unkept).toBeLessThan(39);
  const told = async () =>
    (await page.autosave.entries()).flatMap((entry) =>
      "words" in entry && !entry.isDone ? [entry.words] : [],
    );
  const [lost] = (await page.autosave.entries()).filter((entry) => "words" in entry);
  expect(lost.details?.text).toMatch(/^Code: undo-not-kept\nOperation: autosave steps of Undo\n/);
  const words = `The oldest ${unkept} steps can’t be undone once Plotty closes. This browser is full, or refuses to keep it.`;
  expect(await told()).toEqual([words]);
  // On this page all of them can still be undone.
  expect(page.history.past).toHaveLength(40);
  page.name("Day");
  await pass();
  expect(await told()).toEqual([words]);

  const again = await open();
  expect(again.title).toBe("Day");
  expect(again.history.past.length).toBeGreaterThan(1);
  expect(again.lost).toBe(41 - again.history.past.length);
  makeRoom();
  sessionStorage.clear();
  expect(await page.autosave.retry()).toBe(true);
  expect(page.autosave.getState().unkept).toBe(0);
  expect((await open()).history.past).toHaveLength(41);
});

test("the story and its pictures come before what can be undone, here and in other stories", async () => {
  const page = await open();
  page.name("Other");
  await pass();
  const ash = newStory("Ash");
  page.autosave.begin(ash);
  page.become(replaceStory(page.history, ash));
  page.name("Ashes");
  await pass();
  // There is room for the picture only once no steps are there.
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const { put } = IDBObjectStore.prototype;
  let isFull = true;
  vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(function (
    this: IDBObjectStore,
    value: { images?: readonly unknown[] },
  ) {
    if (this.name === "copies" && isFull && value.images?.length === 1) {
      throw new DOMException("Full", "QuotaExceededError");
    }
    return put.call(this, value);
  });
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const remove = IDBObjectStore.prototype.delete;
  vi.spyOn(IDBObjectStore.prototype, "delete").mockImplementation(function (
    this: IDBObjectStore,
    key: IDBKeyRange | IDBValidKey,
  ) {
    if (this.name === "steps" && others.some((each) => each === key)) isFull = false;
    return remove.call(this, key);
  });
  const own = sessionStorage.getItem("plotty.tab") ?? "";
  const others = (await rows()).map(({ id }) => id).filter((id) => !id.startsWith(own));
  expect(others.length).toBeGreaterThan(0);
  page.edit((story) => {
    const mara = done(addTag(story, "Mara", "character"));
    const picture = { name: "", source: "", image: "data:image/webp;base64,AAAA" };
    return done(addPicture(mara.story, mara.thing.id, picture)).story;
  });
  await pass();
  expect(page.autosave.getState()).toMatchObject({ failed: null, leftOut: [], unkept: 0 });
  expect(page.autosave.wouldLose()).toBe(false);
  expect((await open()).history.past).toHaveLength(2);
  const other = (await readCopies()).find(({ title }) => title === "Other");
  if (!other) throw new Error("No copy");
  const { lost } = await page.autosave.stepsBefore(other, renameStory(newStory(), "Other"));
  expect(lost).toBe(1);
});

/** From now on the browser refuses to write or delete any step. */
function refuseSteps() {
  const refuse = (store: IDBObjectStore) => {
    if (store.name === "steps") throw new DOMException("No", "UnknownError");
  };
  // oxlint-disable-next-line typescript/unbound-method -- called with their own store below
  const { put, delete: remove } = IDBObjectStore.prototype;
  const spies = [
    vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(function (
      this: IDBObjectStore,
      value: unknown,
    ) {
      refuse(this);
      return put.call(this, value);
    }),
    vi.spyOn(IDBObjectStore.prototype, "delete").mockImplementation(function (
      this: IDBObjectStore,
      key: IDBKeyRange | IDBValidKey,
    ) {
      refuse(this);
      return remove.call(this, key);
    }),
  ];
  return () => spies.forEach((spy) => spy.mockRestore());
}

test("when Undo or Redo is the last thing before a page is gone, the place comes from the copy", async () => {
  const page = await open();
  for (const name of ["A", "B", "C"]) page.name(name);
  await pass();
  let allow = refuseSteps();
  page.undo();
  page.undo();
  await pass();
  allow();
  localStorage.clear();
  const again = await open();
  expect([again.title, again.lost, titles(again)]).toEqual(["A", 0, ["", "A", "B", "C"]]);
  await pass();
  again.undo();
  await pass();
  allow = refuseSteps();
  again.redo();
  again.redo();
  await pass();
  allow();
  localStorage.clear();
  const last = await open();
  expect([last.title, last.lost, titles(last)]).toEqual(["B", 0, ["", "A", "B", "C"]]);
  last.undo();
  expect(last.title).toBe("A");
});

test("a story that was the same twice comes back at the place that its copy says", async () => {
  const page = await open();
  for (const name of ["A", "B", "A"]) page.name(name);
  await pass();
  const allow = refuseSteps();
  page.undo();
  page.undo();
  await pass();
  allow();
  localStorage.clear();
  const again = await open();
  expect([again.title, again.lost, titles(again)]).toEqual(["A", 0, ["", "A", "B", "A"]]);
  expect(again.history.past).toHaveLength(1);
  again.redo();
  expect(again.title).toBe("B");
});

/** Opens a story again of which the last save got no further than the copy. */
async function openHalfSaved(change: () => void) {
  const allow = refuseSteps();
  change();
  await pass();
  allow();
  localStorage.clear();
  return open();
}

test("a change after Undo ends what could be redone, also when only its copy was kept", async () => {
  const page = await open();
  for (const name of ["A", "B", "C"]) page.name(name);
  await pass();
  const again = await openHalfSaved(() => {
    page.undo();
    page.undo();
    page.name("D");
  });
  expect([again.title, again.lost, titles(again)]).toEqual(["D", 0, ["", "A", "D"]]);
  again.undo();
  expect(again.title).toBe("A");
  await pass();
  expect(titles(await open())).toEqual(["", "A", "D"]);
  // What can be redone from there is gone with it, and nothing else takes its place.
  const last = await openHalfSaved(() => {
    again.undo();
    again.name("E");
    again.undo();
  });
  expect([last.title, last.lost, titles(last)]).toEqual(["", 1, [""]]);
});

test("whatever came before and after the last whole save, only what was kept or opened comes back", async () => {
  // Few names, so that the story is often the same as before.
  const deeds = fc.array(fc.constantFrom("A", "B", "undo", "undo", "redo"), { maxLength: 7 });
  await fc.assert(
    fc.asyncProperty(deeds, deeds, async (before, after) => {
      vi.stubGlobal("indexedDB", new IDBFactory());
      localStorage.clear();
      sessionStorage.clear();
      const page = await open();
      const run = (each: string) => {
        if (each === "undo") page.undo();
        else if (each === "redo") page.redo();
        else page.name(each);
      };
      page.name("Start");
      before.forEach(run);
      // A blank story has no copy.
      fc.pre(page.history.past.length > 0);
      await pass();
      const kept = new Set(all(page.history));
      const isKept = (story: Story) => kept.has(story);
      const again = await openHalfSaved(() => after.forEach(run));
      const { past, story, future } = page.history;
      const names = (stories: readonly Story[]) => stories.map(({ title }) => title);
      expect(names(again.history.past)).toEqual(names(past.filter(isKept)));
      expect(again.title).toBe(story.title);
      expect(names(again.history.future)).toEqual(names(future.filter(isKept)));
    }),
    { numRuns: 60, seed: 242 },
  );
});

test("the place is the right one among the steps that there was room for", async () => {
  const page = await open();
  for (const name of ["X", "A", "B", "A", "C", "A"]) page.name(name);
  const makeRoom = limitSteps(4);
  await pass();
  makeRoom();
  const kept = titles(await open());
  expect(kept).toEqual(["A", "B", "A", "C", "A"].slice(5 - kept.length));
  const again = await openHalfSaved(() => {
    page.undo();
    page.undo();
  });
  expect(titles(again)).toEqual(kept);
  again.redo();
  expect(again.title).toBe("C");
});

test("steps that are late don’t take the place of those from a tab that went on from their copy", async () => {
  const page = await open();
  const allow = refuseSteps();
  page.name("A");
  await pass();
  allow();
  const [copy] = await readCopies();
  localStorage.clear();
  const { page: other } = await openAnotherTab();
  other.name("B");
  await pass();
  other.name("C");
  await pass();
  // The first tab gets to its steps only now.
  const { past, story } = page.history;
  const late = { stories: [...past, story], at: past.length, entries: [[]] };
  expect(await keepUndo(copy, late, null)).toBeNull();
  expect(titles(await open())).toEqual(["A", "B", "C"]);
  // A clock that was set back stops nobody from going on from the newest copy.
  const [newest] = await readCopies();
  const next = { ...copy, mark: "next", before: newest.mark };
  expect(await keepUndo(next, late, null)).not.toBeNull();
});

test("what a page left as it closed stays until the browser has the steps", async () => {
  const page = await open();
  page.name("A");
  await pass();
  const allow = refuseSteps();
  page.name("B");
  page.name("C");
  page.autosave.hurry();
  await pass();
  allow();
  const again = await open();
  expect([again.title, again.lost, titles(again)]).toEqual(["C", 0, ["", "A", "B", "C"]]);
});

test("a second save that got no further than the copy has the place, too", async () => {
  const page = await open();
  for (const name of ["A", "B", "A"]) page.name(name);
  await pass();
  const allow = refuseSteps();
  page.undo();
  await pass();
  page.undo();
  await pass();
  allow();
  localStorage.clear();
  const again = await open();
  expect(titles(again)).toEqual(["", "A", "B", "A"]);
  again.redo();
  expect(again.title).toBe("B");
});

test("a story that went back further than the steps that were kept opens without any", async () => {
  const page = await open();
  for (const name of ["X", "A", "B", "C", "D", "E"]) page.name(name);
  const makeRoom = limitSteps(4);
  await pass();
  makeRoom();
  const again = await openHalfSaved(() => {
    for (let i = 0; i < 6; i++) page.undo();
    page.name("F");
  });
  expect([again.title, titles(again)]).toEqual(["F", ["F"]]);
  expect(again.lost).toBe(1);
});

test("a step is kept with what History says about it, also when a copy is made at once", async () => {
  const page = await open();
  page.name("A");
  const [before] = page.history.past;
  page.autosave.settleFirst(() => keepEntries(before, ["one"]));
  page.autosave.inFile(page.history.story, "A.story.ts");
  await pass();
  const again = await open();
  expect(entriesOf(again.history.past[0])).toEqual(["one"]);
});

test("what a page leaves while another opens isn’t deleted with what it left before", async () => {
  const page = await open();
  page.name("A");
  await pass();
  page.name("B");
  await closeAtOnce(page);
  const [key] = Object.keys(localStorage).filter((each) => each.includes("last-undo"));
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const { put } = IDBObjectStore.prototype;
  vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(function (
    this: IDBObjectStore,
    row: unknown,
  ) {
    if (this.name === "steps") localStorage.setItem(key, "newer");
    return put.call(this, row);
  });
  await open();
  expect(localStorage.getItem(key)).toBe("newer");
});

test("steps that go with a damaged copy are written down for the story that was recovered", async () => {
  const page = await open();
  page.name("A");
  page.name("B");
  await pass();
  const [copy] = await readCopies();
  const damaged = { ...copy, file: copy.file.replace("format: 2", 'format: "x"') };
  await keepCopy(damaged, copy.mark);
  const again = await open();
  expect(again.lost).toBe(2);
  expect(await again.autosave.entries()).toContainEqual(
    expect.objectContaining({
      words: "2 steps from before can’t be undone or redone any more.",
      isDone: false,
    }),
  );
});

test("each time that steps go which were kept is news, and trying again to no avail is none", async () => {
  const page = await open();
  for (let i = 0; i < 40; i++) page.name(`Night ${i}`);
  await pass();
  expect(page.autosave.getState().trims).toBe(0);
  const more = limitSteps(40);
  page.name("Day");
  await pass();
  expect(page.autosave.getState().trims).toBe(1);
  expect(await page.autosave.retry()).toBe(false);
  expect(page.autosave.getState().trims).toBe(1);
  more();
  limitSteps(20);
  page.name("Noon");
  await pass();
  expect(page.autosave.getState().trims).toBe(1);
  await page.autosave.retry();
  expect(page.autosave.getState().trims).toBe(2);
});

/** What History says that didn't work. */
const failures = async (page: Page) =>
  (await page.autosave.entries()).flatMap((entry) =>
    "words" in entry && !entry.isDone ? [entry.words] : [],
  );

test("steps that aren’t kept are said again after another story was open", async () => {
  const page = await open();
  for (let i = 0; i < 6; i++) page.name(`Night ${i}`);
  const allow = refuseSteps();
  await pass();
  expect(page.autosave.getState().unkept).toBe(6);
  allow();
  const snow = newStory("Snow");
  page.autosave.begin(snow);
  page.become(replaceStory(page.history, snow));
  expect(page.autosave.getState().unkept).toBe(0);
  page.undo();
  expect(page.autosave.getState().unkept).toBe(6);
  await pass();
  expect(page.autosave.getState().unkept).toBe(0);
});

test("what was done last to a story is kept when Undo leads to the one before it", async () => {
  const page = await open();
  page.name("Ash");
  await pass();
  const snow = newStory("Snow");
  page.autosave.begin(snow);
  page.become(replaceStory(page.history, snow));
  page.name("Snow 1");
  await pass();
  page.undo();
  page.name("Snow 2");
  page.undo();
  page.undo();
  expect(page.title).toBe("Ash");
  await pass();
  const copy = (await readCopies()).find(({ title }) => title === "Snow");
  if (!copy) throw new Error("No copy");
  const { history } = await page.autosave.stepsBefore(copy, snow);
  expect(all(history).map(({ title }) => title)).toEqual(["Snow", "Snow 2"]);
});

test("going back while a copy is made is saved too", async () => {
  const page = await open();
  page.name("A");
  page.name("B");
  await pass();
  page.undo();
  const saved = page.autosave.retry();
  page.redo();
  await saved;
  await pass();
  expect((await readCopies()).map(({ title }) => title)).toEqual(["B"]);
});

test("another place for the copies gets all steps again, and without room for them nothing is news", async () => {
  const page = await open();
  for (let i = 0; i < 40; i++) page.name(`Night ${i}`);
  const makeRoom = limitSteps(20);
  await pass();
  expect(page.autosave.getState()).toMatchObject({ trims: 1 });
  page.autosave.choosePlace("off");
  page.autosave.choosePlace("browser");
  await pass();
  expect(page.autosave.getState().unkept).toBeGreaterThan(0);
  expect(page.autosave.getState().trims).toBe(1);
  expect(await failures(page)).toHaveLength(1);
  makeRoom();
  page.autosave.choosePlace("off");
  page.autosave.choosePlace("browser");
  await pass();
  expect(page.autosave.getState().unkept).toBe(0);
  expect((await open()).history.past).toHaveLength(40);
});

test("it is written down when the steps that were left go as well, and only then", async () => {
  const page = await open();
  for (let i = 0; i < 40; i++) page.name(`Night ${i}`);
  const more = limitSteps(20);
  await pass();
  expect(await failures(page)).toHaveLength(1);
  more();
  // From now on there is no room for even one.
  limitSteps(-1);
  await page.autosave.retry();
  expect(page.autosave.getState()).toMatchObject({ failed: null, unkept: 40, trims: 2 });
  expect(await rows()).toEqual([]);
  expect(await failures(page)).toHaveLength(2);
  page.name("Day");
  await pass();
  expect(page.autosave.getState()).toMatchObject({ unkept: 41, trims: 2 });
  expect(await failures(page)).toHaveLength(2);
});

test("a change before the oldest step that was kept loses no more", async () => {
  const page = await open();
  for (let i = 0; i < 40; i++) page.name(`Night ${i}`);
  limitSteps(20);
  await pass();
  expect(await failures(page)).toHaveLength(1);
  while (page.history.past.length > 2) page.undo();
  page.name("Day");
  await pass();
  expect(page.autosave.getState()).toMatchObject({ unkept: 0, trims: 1 });
  expect(await failures(page)).toHaveLength(1);
  expect((await open()).history.past).toHaveLength(3);
});

test("a copy whose place among the steps is damaged still opens", async () => {
  const page = await open();
  page.name("A");
  page.name("B");
  await pass();
  const [copy] = await readCopies();
  const { mark } = copy;
  for (const follows of [null, { mark, from: 0, more: 0, last: -1 }, { mark, from: "0" }]) {
    const damaged = { ...copy, mark: "other", before: mark, follows };
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    await inStore(COPIES, "readwrite", (store) => answer(store.put(damaged)));
    // oxlint-disable-next-line no-await-in-loop -- as above
    const again = await open();
    expect([again.title, again.lost]).toEqual(["B", 0]);
  }
});

test("it is known when the browser didn’t delete the steps with the copies", async () => {
  const page = await open();
  page.name("A");
  await pass();
  const allow = refuseSteps();
  expect(await deleteAll(page.autosave)).toBe(false);
  // It is in Trash still, and can be deleted again.
  const { books } = await page.autosave.inTrash();
  expect(books.map(({ title }) => title)).toEqual(["A"]);
  allow();
  expect(await page.autosave.emptyTrash(books.map(({ id }) => id))).toBe(true);
  expect(await readCopies()).toEqual([]);
  expect(await rows()).toEqual([]);
});

test("deleting every copy deletes the steps, and a story without a copy has none", async () => {
  const page = await open();
  page.name("A");
  await pass();
  expect((await rows()).length).toBeGreaterThan(0);
  await deleteAll(page.autosave);
  expect(await rows()).toEqual([]);
});

test("a file has nothing of what was undone or came before", async () => {
  const page = await open();
  page.name("Secret draft");
  page.name("Ash");
  page.name("Other plan");
  page.undo();
  await pass();
  const before = await rows();
  const file = writeStory(page.history.story);
  page.autosave.inFile(page.history.story, "Ash.story.ts");
  await pass();
  expect(file).not.toMatch(/Secret|plan/);
  const steps = (found: typeof before) => found.filter(({ id }) => !id.endsWith("/head"));
  expect(steps(await rows())).toEqual(steps(before));
});

/** Before several passages, and with plain words. */
function firstShape({ passages: [first], text, ...idea }: Idea) {
  const about = first ? { scene: first.scene, passage: first.words } : null;
  return { ...idea, text: linesOf(text), about };
}

/** Before the words of an idea could have formatting. */
function secondShape({ text, ...idea }: Idea) {
  return { ...idea, text: linesOf(text) };
}

/** Each idea from a page of notes has an id that says which page it was. */
const PAGE = "_jotter";

const OLD_SHAPES = { 1: firstShape, 2: secondShape, 3: (idea: Idea) => idea };

/** Before ideas had the types of tags. */
const withOldType = (idea: unknown) => {
  if (typeof idea !== "object" || idea === null || !("type" in idea)) return idea;
  const { type, ...others } = idea;
  return { ...others, type: type === "character" ? "person" : type };
};

/** Before a stamp on a scene was a link to a tag. */
function withStampLists(story: Story) {
  const stamps = new Set(stampTags(story).map(({ id }) => id));
  return {
    ...story,
    scenes: story.scenes.map((scene) => ({
      ...scene,
      tags: scene.tags.filter(({ tag }) => !stamps.has(tag)),
      stamps: stampsOf(story, scene).map(({ tag, words }) => ({ kind: tag.stamp, words })),
    })),
  };
}

/** Before each note in the Jotter was an idea. */
function withPages({ ideas, ...story }: ReturnType<typeof withStampLists>) {
  const page = (id: string) => ideas.find((idea) => idea.id === id + PAGE)?.text ?? "";
  const each = <Thing extends { id: string }>(things: readonly Thing[]) =>
    things.map((thing) => ({ ...thing, notes: page(thing.id) }));
  return {
    ...story,
    notes: page("book"),
    chapters: each(story.chapters),
    unplacedChapters: each(story.unplacedChapters),
    scenes: each(story.scenes),
    ideas: ideas.filter(({ id }) => !id.endsWith(PAGE)),
  };
}

/** Writes what is kept as an older version of the app did. */
async function asInShape(shape: 1 | 2 | 3 | 4 | 5, page: Page) {
  const stories = all(page.history);
  const stamped = stories.map(withStampLists);
  const typed: readonly { readonly ideas: readonly unknown[] }[] =
    shape === 5
      ? stories
      : shape === 4
        ? stamped
        : stamped.map(withPages).map(({ ideas, ...story }) => ({
            ...story,
            ideas: ideas.map((idea): unknown => OLD_SHAPES[shape](idea)),
          }));
  const old = typed.map((story) => ({ ...story, ideas: story.ideas.map(withOldType) }));
  const kept = await rows();
  const changed = kept.map((each) => {
    const value: unknown = JSON.parse(each.text);
    const number = Number(each.id.slice(each.id.lastIndexOf("/") + 1));
    if (each.id.endsWith("/head")) return { ...each, ...textOf({ ...Object(value), shape }) };
    if (number === 0) return { ...each, ...textOf(old[0]) };
    const patch = diff(old[number - 1], old[number]);
    return { ...each, ...textOf({ ...Object(value), patch }) };
  });
  await inStore(UNDO, "readwrite", (store) =>
    Promise.all(changed.map((each) => answer(store.put(each)))),
  );
}

function textOf(value: unknown) {
  const text = JSON.stringify(value);
  const units = Array.from({ length: text.length }, (_, i) => text.charCodeAt(i));
  const sum = units.reduce((now, unit) => Math.imul(now ^ unit, 16777619), 2166136261);
  return { text, sum: sum >>> 0 };
}

/** What a page of notes became. */
function paged(story: Story, link: Belonging, text: string): Story {
  const { story: now, thing } = done(addNoteOn(story, text, link));
  const id = `${link.id || "book"}${PAGE}`;
  const ideas = now.ideas.filter((idea) => idea.id !== id);
  return { ...now, ideas: ideas.map((idea) => (idea === thing ? { ...idea, id } : idea)) };
}

test.each([1, 2, 3, 4, 5] as const)(
  "steps of the older shape %i are undone and redone, and go on",
  async (shape) => {
    const page = await open();
    page.edit((story) => done(addScene(story, null, { title: "Ash" })).story);
    const [scene] = page.history.story.scenes;
    const idOf = (kind: string) =>
      page.history.story.tags.find(({ stamp }) => stamp === kind)?.id ?? "";
    page.edit((story) => done(editScene(story, scene.id, { text: "<p>Glass slipper</p>" })).story);
    page.edit((story) => {
      const { story: now, thing } = done(addIdea(story, "Mine\n\n& yours", "character"));
      const words = "slipper";
      const text = `<p>Glass <mark data-n="${thing.id}">${words}</mark></p>`;
      const passages = [{ id: thing.id, scene: scene.id, words }];
      const marked = done(editScene(now, scene.id, { text })).story;
      return { ...marked, ideas: marked.ideas.map((each) => ({ ...each, passages })) };
    });
    page.edit((story) => paged(story, WHOLE_BOOK, "<p>Slower</p>"));
    page.edit((story) => paged(story, { kind: "scene", id: scene.id }, "<p>Rain</p>"));
    page.edit((story) =>
      paged(story, { kind: "scene", id: scene.id }, "<p>Rain and <i>snow</i></p>"),
    );
    page.edit((story) => done(putStamp(story, [scene.id], idOf("fix"))).story);
    page.edit((story) => done(putStamp(story, [scene.id], idOf("words"), "slow")).story);
    page.edit((story) => done(putStamp(story, [scene.id], idOf("words"), "fast")).story);
    page.name("Written and then undone");
    page.undo();
    await pass();
    await asInShape(shape, page);

    const again = await open();
    expect(again.lost).toBe(0);
    expect(all(again.history)).toEqual(all(page.history));
    expect(again.history.future[0].ideas).toBe(again.history.story.ideas);
    again.redo();
    expect(again.title).toBe("Written and then undone");
    again.name("Later");
    await pass();
    // All of it has the new shape by now, and the third page reads it like any other.
    expect((await rows()).filter(({ text }) => /"(about|stamps|person)"/.test(text))).toEqual([]);
    expect((await rows()).some(({ text }) => text.includes("<p>Mine</p><p></p>"))).toBe(true);
    const third = await open();
    expect(third.lost).toBe(0);
    expect(all(third.history)).toEqual(all(again.history));
  },
);

test("the steps are of the shape that a story has now", async () => {
  const names = new Map<string, Set<string>>();
  const look = (where: string, value: unknown) => {
    if (Array.isArray(value)) value.forEach((each) => look(where, each));
    else if (typeof value === "object" && value !== null) {
      const known = names.get(where) ?? new Set();
      names.set(where, known);
      for (const [name, each] of Object.entries(value)) {
        known.add(name);
        look(`${where}.${name}`, each);
      }
    }
  };
  for (const edits of await fc.sample(fc.array(anyEdit, { minLength: 40, maxLength: 80 }), {
    numRuns: 100,
    seed: 1,
  })) {
    look(
      "story",
      edits.reduce((now, { run }) => run(now), newStory()),
    );
  }
  const shape = [...names].map(([where, fields]) => `${where}: ${[...fields].sort().join(" ")}`);
  // When this changes, raise SHAPE in src/storage/undo.ts, and convert the old
  // steps in src/storage/oldSteps.ts. As they are they would bring back stories
  // without the new field, or with one that means something else. A field that a story may lack, such
  // as "stamp" and "words", needs no new number: the old steps are right as they are.
  expect(shape.sort()).toMatchInlineSnapshot(`
    [
      "story.chapters.goal: number unit",
      "story.chapters: color goal id title",
      "story.goal: number unit",
      "story.hub: hidden inner middle outer",
      "story.ideas.became: id kind",
      "story.ideas.belongsTo: id kind",
      "story.ideas.passages: checked id scene words",
      "story.ideas: became belongsTo color drawing id passages reason tags text type where x y",
      "story.links: between label",
      "story.pictures: id image name of shows source standsForScene",
      "story.scenes.tags: intensity role tag words",
      "story.scenes: angle chapter color id importance minutes precis prompt tags target text title",
      "story.tags: color description icon id name notes otherNames stamp type",
      "story.unplacedChapters.goal: number unit",
      "story.unplacedChapters: color goal id title",
      "story: chapters goal guide hub ideas kind links pictures scenes synopsis tags title unplacedChapters",
    ]
  `);
});
