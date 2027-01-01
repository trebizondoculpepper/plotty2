// @vitest-environment jsdom
import { IDBFactory, IDBObjectStore } from "fake-indexeddb";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { addPicture } from "../model/pictures.ts";
import { newStory, renameStory, type Story } from "../model/story.ts";
import { addTag } from "../model/tags.ts";
import { deleteCopiesOf, keepCopy, readCopies } from "../storage/copies.ts";
import { answer, inStore } from "../storage/database.ts";
import { readStory } from "../storage/readStory.ts";
import { lastVersions } from "../storage/versions.ts";
import { writeStory } from "../storage/writeStory.ts";
import { changeStory, undo, type History } from "./history.ts";
import { isUnsaved, openStory, type Autosave } from "./autosave.ts";

const VERSIONS = {
  database: "plotty-versions",
  store: "versions",
  key: "id",
  group: "story",
} as const;
const IMAGE = "data:image/png;base64,AAAA";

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

/** All that the database has, whichever story it is of. */
async function versions(): Promise<readonly { story: string; title: string; savedAt: number }[]> {
  const database = await new Promise<IDBDatabase>((resolve) => {
    const request = indexedDB.open("plotty-versions", 1);
    request.addEventListener("success", () => resolve(request.result));
  });
  const request = database.transaction("versions").objectStore("versions").getAll();
  return new Promise((resolve) => {
    request.addEventListener("success", () => {
      database.close();
      resolve(request.result);
    });
  });
}

const titles = async () => (await versions()).map(({ title }) => title);

/** Opens a story with this title, as the author typed it. */
async function begin(title: string, place: "browser" | "tab" | "off" = "browser") {
  const { story, autosave } = await openStory();
  if (place !== "browser") autosave.choosePlace(place);
  const named = renameStory(story, title);
  autosave.follow(named);
  return { story: named, autosave };
}

/** From now on the browser is full for one kind of thing. */
function fill(store: string) {
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const { put, add } = IDBObjectStore.prototype;
  const refuse = (before: typeof put) =>
    function (this: IDBObjectStore, value: unknown, key?: IDBValidKey) {
      if (this.name === store) throw new DOMException("Full", "QuotaExceededError");
      return before.call(this, value, key);
    };
  vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(refuse(put));
  vi.spyOn(IDBObjectStore.prototype, "add").mockImplementation(refuse(add));
}

function withPicture(story: Story): Story {
  const tagged = addTag(story, "Mara");
  if (!tagged.ok) throw new Error(tagged.problem);
  const drawn = addPicture(tagged.story, tagged.thing.id, { source: "Tall", image: IMAGE });
  if (!drawn.ok) throw new Error(drawn.problem);
  return drawn.story;
}

const versionOf = (autosave: Autosave) => autosave.getState().version;

test("each version stays, whatever is saved, changed and autosaved after it", async () => {
  const { story, autosave } = await begin("Cinder");
  const at = Date.now();
  expect(await autosave.saveVersion()).toEqual({ how: "saved", at, isFirst: true });
  expect(versionOf(autosave)).toEqual({ at, isNow: true });
  await pass();
  // Nothing has changed, so there is no second one.
  expect(await autosave.saveVersion()).toEqual({ how: "same", at, isFirst: false });

  const ash = renameStory(story, "Ash");
  autosave.follow(ash);
  await pass();
  expect(await titles()).toEqual(["Cinder"]);
  expect(versionOf(autosave)).toEqual({ at, isNow: false });
  expect(await autosave.saveVersion()).toMatchObject({ how: "saved", isFirst: false });
  await pass();
  expect(await titles()).toEqual(["Cinder", "Ash"]);
  expect(new Set((await versions()).map((each) => each.story)).size).toBe(1);
  expect((await readCopies()).map(({ title }) => title)).toEqual(["Ash"]);

  const again = await openStory();
  expect(versionOf(again.autosave)).toEqual({ at: at + 2400, isNow: true });
  expect(await again.autosave.saveVersion()).toMatchObject({ how: "same" });
});

test("two saves at the same moment, or with the clock set back, are both kept in order", async () => {
  const { story, autosave } = await begin("Cinder");
  await autosave.saveVersion();
  vi.setSystemTime(Date.now() - 60_000);
  autosave.follow(renameStory(story, "Ash"));
  await autosave.saveVersion();
  expect(await titles()).toEqual(["Cinder", "Ash"]);
});

test("stories with the same title each keep their own", async () => {
  const { autosave } = await begin("Cinder");
  await autosave.saveVersion();
  const other = renameStory(newStory(), "Cinder");
  autosave.begin(other, { isBegun: true });
  expect(versionOf(autosave)).toBeNull();
  expect(await autosave.saveVersion()).toMatchObject({ how: "saved", isFirst: true });
  const kept = await versions();
  expect(new Set(kept.map((each) => each.story)).size).toBe(2);
  await pass();
  expect(await readCopies()).toHaveLength(2);
});

for (const place of ["tab", "off"] as const) {
  test(`with autosave "${place}", what was saved is in the browser, and stays one story`, async () => {
    const { story, autosave } = await begin("Cinder", place);
    expect(await autosave.saveVersion()).toMatchObject({ how: "saved", isFirst: true });
    await pass();
    expect(autosave.wouldLose()).toBe(false);
    expect(isUnsaved(autosave.getState())).toBe(false);
    expect((await readCopies()).map(({ title }) => title)).toEqual(["Cinder"]);
    // Nor is there anything to lose after a refresh, which opens the copy of the tab.
    expect((await openStory()).autosave.wouldLose()).toBe(false);

    autosave.follow(renameStory(story, "Ash"));
    await pass();
    expect(autosave.wouldLose()).toBe(true);
    // No change is kept there by itself.
    expect((await readCopies()).map(({ title }) => title)).toEqual(["Cinder"]);

    const again = await openStory();
    expect(again.story.title).toBe(place === "tab" ? "Ash" : "Cinder");
    expect(again.problems).toEqual([]);
    expect(again.steps.lost).toBe(0);
    again.autosave.follow(renameStory(again.story, "Snow"));
    expect(await again.autosave.saveVersion()).toMatchObject({ how: "saved", isFirst: false });
    await pass();
    expect(new Set((await versions()).map((each) => each.story)).size).toBe(1);
    expect((await readCopies()).map(({ title }) => title)).toEqual(["Snow"]);

    // Autosave goes on in the same place.
    again.autosave.choosePlace("browser");
    await pass();
    expect(await readCopies()).toHaveLength(1);
  });
}

test("what is saved with autosave off opens again, and no older copy that the tab still has", async () => {
  const { story, autosave } = await begin("Cinder", "tab");
  await pass();
  autosave.choosePlace("off");
  autosave.follow(renameStory(story, "Ash"));
  await pass();
  expect((await openStory()).story.title).toBe("Cinder");
  await autosave.saveVersion();
  expect((await openStory()).story.title).toBe("Ash");
});

/** The tab refuses a copy of which this is true. */
function fillTab(isTooMuch: (words: string) => boolean) {
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const { setItem } = Storage.prototype;
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
    this: Storage,
    key: string,
    words: string,
  ) {
    if (key.includes("tab-copy") && isTooMuch(words))
      throw new DOMException("Full", "QuotaExceededError");
    setItem.call(this, key, words);
  });
}

test("what is saved opens again when the tab has no room for its newer copy", async () => {
  const { story, autosave } = await begin("Cinder", "tab");
  await pass();
  autosave.follow(renameStory(story, "Ash"));
  fillTab(() => true);
  expect(await autosave.saveVersion()).toMatchObject({ how: "saved" });
  await pass();
  expect(autosave.wouldLose()).toBe(false);
  expect((await openStory()).story.title).toBe("Ash");
});

test("what is saved opens again with its pictures when the tab has room for the words only", async () => {
  const { story, autosave } = await begin("Cinder", "tab");
  autosave.follow(withPicture(story));
  fillTab((words) => words.includes(IMAGE));
  expect(await autosave.saveVersion()).toMatchObject({ how: "saved" });
  await pass();
  expect(autosave.wouldLose()).toBe(false);
  const again = await openStory();
  expect(again.story.pictures.map(({ image }) => image)).toEqual([IMAGE]);
  expect(again.problems).toEqual([]);
});

for (const place of ["tab", "off"] as const) {
  test(`with autosave "${place}" and the clock set back, the newest save opens again`, async () => {
    const { story, autosave } = await begin("Cinder", place);
    await autosave.saveVersion();
    await pass();
    vi.setSystemTime(Date.now() - 60_000);
    autosave.follow(renameStory(story, "Ash"));
    await autosave.saveVersion();
    await pass();
    expect((await readCopies()).map(({ title }) => title)).toEqual(["Ash"]);
    expect((await openStory()).story.title).toBe("Ash");
  });
}

test("Undo back to what was saved counts as no change, also after the page opened again", async () => {
  const { autosave, steps } = await openStory();
  const name = (now: History, title: string, at: number) =>
    changeStory(now, (story) => renameStory(story, title), at);
  const saved = name(steps.history, "Cinder", 0);
  autosave.follow(saved.story, saved);
  const at = Date.now();
  await autosave.saveVersion();
  const changed = name(name(saved, "Ash", 5000), "Snow", 10_000);
  autosave.follow(changed.story, changed);
  await pass();

  const again = await openStory();
  const once = undo(again.steps.history);
  again.autosave.follow(once.story, once);
  expect(versionOf(again.autosave)).toEqual({ at, isNow: false });
  const twice = undo(once);
  again.autosave.follow(twice.story, twice);
  expect(versionOf(again.autosave)).toEqual({ at, isNow: true });
  await pass();
  expect(versionOf((await openStory()).autosave)).toEqual({ at, isNow: true });
});

test("Undo back to a version with old notes counts as no change after they became ideas", async () => {
  const { autosave, steps } = await openStory();
  const named = changeStory(steps.history, (story) => renameStory(story, "Cinder"), 0);
  const words = writeStory(named.story, true);
  const old = words.replace('title: "Cinder",', 'title: "Cinder",\n  notes: "<p>Ask Jo</p>",');
  expect(old).not.toBe(words);
  // What the steps of Undo hold once they are converted, as the file of the version isn't.
  const read = readStory(old);
  if (!read.ok) throw new Error(read.message);
  const saved = changeStory(named, () => read.story, 5000);
  expect(saved.story.ideas).toHaveLength(1);
  autosave.follow(saved.story, saved);
  const at = Date.now();
  await autosave.saveVersion();
  const changed = changeStory(saved, (story) => renameStory(story, "Ash"), 10_000);
  autosave.follow(changed.story, changed);
  await pass();
  const [version] = await versions();
  await inStore(VERSIONS, "readwrite", (store) => answer(store.put({ ...version, file: old })));

  const again = await openStory();
  expect(versionOf(again.autosave)).toEqual({ at, isNow: false });
  const back = undo(again.steps.history);
  again.autosave.follow(back.story, back);
  expect(versionOf(again.autosave)).toEqual({ at, isNow: true });
});

test("a story stays saved when a page of notes from an older Plotty becomes an idea", async () => {
  const { autosave } = await begin("Cinder");
  const at = Date.now();
  await autosave.saveVersion();
  await pass();
  const [copy] = await readCopies();
  const file = copy.file.replace('title: "Cinder",', 'title: "Cinder",\n  notes: "<p>Ask Jo</p>",');
  expect(file).not.toBe(copy.file);
  await keepCopy({ ...copy, savedAt: copy.savedAt + 1, file }, copy.mark);
  const again = await openStory();
  expect(again.story.ideas.map(({ text }) => text)).toEqual(["<p>Ask Jo</p>"]);
  expect(versionOf(again.autosave)).toEqual({ at, isNow: true });
});

test("a version counts as saved though its copy doesn't say so yet", async () => {
  const { autosave } = await begin("Cinder", "off");
  const at = Date.now();
  // The copy is kept before the version, and once more after it.
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const { put } = IDBObjectStore.prototype;
  let copies = 0;
  vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(function (
    this: IDBObjectStore,
    value: unknown,
    key?: IDBValidKey,
  ) {
    if (this.name === "copies" && ++copies > 1)
      throw new DOMException("Full", "QuotaExceededError");
    return put.call(this, value, key);
  });
  expect(await autosave.saveVersion()).toMatchObject({ how: "saved" });
  expect(copies).toBe(2);
  expect(versionOf((await openStory()).autosave)).toEqual({ at, isNow: true });
});

test("a version that the browser refuses isn't called saved, and harms nothing", async () => {
  const { story, autosave } = await begin("Cinder");
  const at = Date.now();
  await autosave.saveVersion();
  autosave.follow(renameStory(story, "Ash"));
  await pass();
  fill("versions");
  expect(await autosave.saveVersion()).toMatchObject({ how: "failed", isFull: true });
  expect(versionOf(autosave)).toEqual({ at, isNow: false });
  expect(await titles()).toEqual(["Cinder"]);
  expect((await readCopies()).map(({ title }) => title)).toEqual(["Ash"]);
  expect(await autosave.entries()).toContainEqual(
    expect.objectContaining({ to: "version", outcome: "full" }),
  );
  vi.restoreAllMocks();
  expect(await autosave.saveVersion()).toMatchObject({ how: "saved" });
});

test("without a place for the story there is no version either", async () => {
  for (const place of ["browser", "off"] as const) {
    vi.restoreAllMocks();
    // oxlint-disable-next-line no-await-in-loop -- one after the other
    const { autosave } = await begin("Cinder", place);
    fill("copies");
    // oxlint-disable-next-line no-await-in-loop -- as above
    expect(await autosave.saveVersion()).toMatchObject({ how: "failed", isFull: true });
    expect(versionOf(autosave)).toBeNull();
  }
  expect(await lastVersions([])).toEqual([]);
});

test("what was saved outlives its copy, and opens again", async () => {
  const { story, autosave } = await begin("Cinder");
  autosave.follow(withPicture(story));
  await autosave.saveVersion();
  await pass();
  autosave.begin(renameStory(newStory(), "Other"), { isBegun: true });
  await pass();
  await deleteCopiesOf((await readCopies()).map(({ id }) => id));
  expect(await readCopies()).toEqual([]);
  const [copy, ...rest] = await autosave.otherCopies();
  expect(rest).toEqual([]);
  expect(copy.title).toBe("Cinder");

  const read = readStory(copy.file, copy.images);
  if (!read.ok) throw new Error(read.message);
  expect(read.story.pictures.map(({ image }) => image)).toEqual([IMAGE]);
  autosave.begin(read.story, { copy });
  await pass();
  expect((await readCopies()).map(({ id, title }) => [id, title])).toEqual([[copy.id, "Cinder"]]);
  expect(versionOf(autosave)?.isNow).toBe(true);
  expect(await autosave.saveVersion()).toMatchObject({ how: "same" });
});
