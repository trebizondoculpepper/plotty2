// @vitest-environment jsdom
import { deleteAll } from "../testing/deleteAll.ts";
import { IDBFactory, IDBObjectStore } from "fake-indexeddb";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { addPicture } from "../model/pictures.ts";
import { newStory, renameStory, type Story } from "../model/story.ts";
import { addTag } from "../model/tags.ts";
import {
  deleteSnapshotsOf,
  keepSnapshot,
  snapshotsIn,
  snapshotWith,
} from "../storage/snapshots.ts";
import { readCopies } from "../storage/copies.ts";
import { done } from "../testing/done.ts";
import { openStory, type Autosave } from "./autosave.ts";

const MINUTE = 60_000;
const START = Date.parse("2027-01-31T09:00Z");

beforeEach(() => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"], now: START });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
});

/** Lets what waits be saved, and then so much time go by in all. */
async function pass(time = 1200) {
  await vi.advanceTimersByTimeAsync(1200);
  for (let turns = 0; turns < 40; turns++) {
    // oxlint-disable-next-line no-await-in-loop -- one turn after another
    await readCopies();
  }
  // Only the clock goes on. Otherwise the database would seem to have taken all that time.
  vi.setSystemTime(Date.now() + time - 1200);
}

type Row = Readonly<Record<string, unknown>>;

/** All that a database has. */
async function rows(name: string, store: string): Promise<readonly Row[]> {
  const database = await new Promise<IDBDatabase>((resolve) => {
    const request = indexedDB.open(name, 1);
    request.addEventListener("success", () => resolve(request.result));
  });
  if (!database.objectStoreNames.contains(store)) throw new Error("Nothing was ever kept there");
  const request = database.transaction(store).objectStore(store).getAll();
  const found = await new Promise<readonly Row[]>((resolve) => {
    request.addEventListener("success", () => resolve(request.result));
  });
  database.close();
  return found;
}

const all = () => rows("plotty-snapshots", "snapshots");
const titles = async () =>
  (await all()).filter(({ story }) => story !== undefined).map(({ title }) => title);

/** Changes the title each minute, as often as that. Gives the story as it is then. */
async function write(autosave: Autosave, words: string, times: number, every = MINUTE) {
  let story = autosave.storyNow();
  for (let i = 1; i <= times; i++) {
    story = renameStory(story, `${words} ${i}`);
    autosave.follow(story);
    // oxlint-disable-next-line no-await-in-loop -- one change after another
    await pass(every);
  }
  return story;
}

/** Opens a blank story, in which something is there to look for. */
async function begin() {
  const opened = await openStory();
  // The database is there from the beginning, also when nothing is kept in it.
  await write(opened.autosave, "Begun", 6);
  expect(await titles()).toEqual(["Begun 6"]);
  return opened.autosave;
}

test("after every five minutes of changing there is an earlier state", async () => {
  const autosave = await begin();
  await write(autosave, "On", 4);
  expect(await titles()).toEqual(["Begun 6"]);
  await write(autosave, "Then", 1);
  expect(await titles()).toEqual(["Begun 6", "Then 1"]);
  await write(autosave, "Later", 11);
  expect(await titles()).toEqual(["Begun 6", "Then 1", "Later 5", "Later 10"]);
});

test("a pause doesn’t count, nor does what changes nothing", async () => {
  const autosave = await begin();
  // Two minutes or more between two changes are a pause.
  await write(autosave, "Slow", 20, 2 * MINUTE);
  expect(await titles()).toEqual(["Begun 6"]);
  await pass(60 * MINUTE);
  for (let i = 0; i < 20; i++) {
    autosave.look({ view: i % 2 === 0 ? "text" : "wheel", tag: null });
    autosave.follow(autosave.storyNow());
    // oxlint-disable-next-line no-await-in-loop -- one after another
    await pass(MINUTE);
  }
  expect(await titles()).toEqual(["Begun 6"]);
});

test("a story that came back to what it was gets no second state", async () => {
  const autosave = await begin();
  const before = autosave.storyNow();
  await write(autosave, "Other", 4);
  autosave.follow(before);
  await pass(MINUTE);
  expect(await titles()).toEqual(["Begun 6"]);
});

test("without autosave in this browser none is kept, and none goes", async () => {
  const autosave = await begin();
  for (const place of ["tab", "off"] as const) {
    autosave.choosePlace(place);
    // oxlint-disable-next-line no-await-in-loop -- one after another
    await pass(40 * 24 * 60 * MINUTE);
    // oxlint-disable-next-line no-await-in-loop -- as above
    await write(autosave, place, 12);
    // oxlint-disable-next-line no-await-in-loop -- as above
    expect(await titles()).toEqual(["Begun 6"]);
  }
});

test("those of each story are thinned by themselves, and never what the author saved", async () => {
  const autosave = await begin();
  const saving = autosave.saveVersion();
  await pass();
  await saving;
  await write(autosave, "More", 10);
  expect(await titles()).toEqual(["Begun 6", "More 5", "More 10"]);
  autosave.begin(renameStory(newStory(), "Rain"), { isBegun: true });
  await pass(31 * 24 * 60 * MINUTE);
  await write(autosave, "Rain", 6);
  // The other story was not written in, so none of its states goes.
  expect(await titles()).toEqual(["Begun 6", "More 5", "More 10", "Rain 6"]);
  await pass(2 * 60 * MINUTE);
  await write(autosave, "Rain again", 12);
  expect((await titles()).slice(3)).toEqual(["Rain 6", "Rain again 6", "Rain again 11"]);
  await pass(31 * 24 * 60 * MINUTE);
  await write(autosave, "Rain at last", 6);
  expect((await titles()).slice(3)).toHaveLength(1);
  expect(await rows("plotty-versions", "versions")).toMatchObject([{ title: "Begun 6" }]);
});

test("an image is kept once, and goes with the last state that shows it", async () => {
  const { autosave, story } = await openStory();
  const mara = done(addTag(story, "Mara"));
  const image = "data:image/png;base64,AAAA";
  const pictured = done(
    addPicture(mara.story, mara.thing.id, { source: "upload", image, name: "" }),
  ).story;
  autosave.follow(pictured);
  await pass(MINUTE);
  await write(autosave, "With", 11);
  const images = async () => (await all()).filter((row) => row.story === undefined);
  expect(await images()).toMatchObject([{ image }]);
  expect(await titles()).toHaveLength(2);

  const without: Story = { ...autosave.storyNow(), pictures: [] };
  autosave.follow(without);
  await pass(31 * 24 * 60 * MINUTE);
  await write(autosave, "Without", 6);
  expect(await titles()).toEqual(["Without 4"]);
  expect(await images()).toEqual([]);
});

test("when the browser refuses one, nothing goes, that is said once, and it is tried again", async () => {
  const autosave = await begin();
  await pass(40 * 24 * 60 * MINUTE);
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const { put } = IDBObjectStore.prototype;
  const spy = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(function (
    this: IDBObjectStore,
    row: unknown,
  ) {
    if (this.name === "snapshots") throw new DOMException("Full", "QuotaExceededError");
    return put.call(this, row);
  });
  const story = await write(autosave, "Full", 8);
  expect(await titles()).toEqual(["Begun 6"]);
  expect(autosave.getState()).toMatchObject({ failed: null, noSnapshot: { isFull: true } });
  expect((await readCopies())[0].title).toBe("Full 8");
  const said = async () =>
    (await autosave.entries()).filter(
      (each) => "words" in each && each.words.startsWith("An earlier state"),
    );
  expect(await said()).toHaveLength(1);
  const still = autosave.retry();
  await pass();
  expect(await still).toBe(false);

  spy.mockRestore();
  const again = autosave.retry();
  await pass();
  expect(await again).toBe(true);
  expect(autosave.storyNow()).toBe(story);
  expect(autosave.getState().noSnapshot).toBeNull();
  expect(await titles()).toEqual(["Full 8"]);
  expect(await said()).toHaveLength(1);
});

test("the warning is about the story that is open, and not about the next", async () => {
  const autosave = await begin();
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const { put } = IDBObjectStore.prototype;
  vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(function (
    this: IDBObjectStore,
    row: unknown,
  ) {
    if (this.name === "snapshots") throw new DOMException("Full", "QuotaExceededError");
    return put.call(this, row);
  });
  const ash = await write(autosave, "Ash", 7);
  expect(autosave.getState().noSnapshot).not.toBeNull();
  const snow = renameStory(newStory(), "Snow");
  autosave.begin(snow, { isBegun: true });
  expect(autosave.getState().noSnapshot).toBeNull();
  await pass();
  // Undo leads back to the other one. It says so again once it fails again.
  autosave.follow(ash);
  expect(autosave.getState().noSnapshot).toBeNull();
});

test("one that the browser kept wrongly is no state, and no other goes for it", async () => {
  const autosave = await begin();
  await pass(40 * 24 * 60 * MINUTE);
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const { put } = IDBObjectStore.prototype;
  vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(function (
    this: IDBObjectStore,
    row: unknown,
  ) {
    return put.call(this, this.name === "snapshots" ? { ...Object(row), file: "half" } : row);
  });
  await write(autosave, "Half", 6);
  expect(await titles()).toContain("Begun 6");
  expect(autosave.getState().noSnapshot).toMatchObject({ isFull: false });
});

test("a second tab keeps no state twice, and has its own once the story goes two ways", async () => {
  const autosave = await begin();
  const own = Object.entries(sessionStorage);
  sessionStorage.clear();
  const second = await openStory();
  await write(second.autosave, "Second", 6);
  expect(await titles()).toEqual(["Begun 6", "Second 6"]);
  sessionStorage.clear();
  for (const [key, value] of own) sessionStorage.setItem(key, String(value));
  await write(autosave, "First", 6);
  const states = (await all()).filter(({ story }) => story !== undefined);
  expect(states.map(({ title }) => title)).toEqual(["Begun 6", "Second 6", "First 6"]);
  expect(states[1].story).toBe(states[0].story);
  expect(states[2].story).not.toBe(states[0].story);
});

test("deleting a story for good deletes them too", async () => {
  const autosave = await begin();
  expect(await deleteAll(autosave)).toBe(true);
  expect(await all()).toEqual([]);
});

test("deleting a story leaves the images of another whose id begins with the same", async () => {
  const keep = (id: string) =>
    keepSnapshot(
      {
        ...{ id, mark: `m${id}`, title: id, savedAt: 1000, file: id, writer: "w" },
        images: [{ id: "p1", image: "data:," }],
      },
      1000,
    );
  await keep("a");
  await keep("a-b");
  await deleteSnapshotsOf(["a"]);
  expect(await snapshotsIn("a")).toEqual([]);
  const [{ key }] = await snapshotsIn("a-b");
  expect((await snapshotWith(key))?.images).toHaveLength(1);
});
