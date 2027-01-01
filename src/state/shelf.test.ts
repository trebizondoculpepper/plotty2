// @vitest-environment jsdom
import { IDBFactory, IDBObjectStore } from "fake-indexeddb";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";
import { addPicture } from "../model/pictures.ts";
import { newStory, renameStory, type Story } from "../model/story.ts";
import { addTag } from "../model/tags.ts";
import { deleteCopiesOf, keepCopy, readCopies } from "../storage/copies.ts";
import { readStory } from "../storage/readStory.ts";
import { writeStory } from "../storage/writeStory.ts";
import { lastVersion, lastVersions } from "../storage/versions.ts";
import { keepSnapshot } from "../storage/snapshots.ts";
import { openStory, type Autosave } from "./autosave.ts";
import { changeStory, newHistory, replaceStory, undo, type History } from "./history.ts";
import { Pages } from "./pages.ts";

beforeEach(() => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  // Each page has one, and they would hear each other from one test to the next.
  vi.stubGlobal("BroadcastChannel", undefined);
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
});

/** The pages of one browser, which hear each other at once. */
class Channel extends EventTarget {
  private static readonly all = new Set<Channel>();
  constructor() {
    super();
    Channel.all.add(this);
  }
  postMessage(data: unknown) {
    for (const each of Channel.all) {
      if (each !== this) each.dispatchEvent(new MessageEvent("message", { data }));
    }
  }
}

async function pass(time = 1200) {
  await vi.advanceTimersByTimeAsync(time);
  for (let turns = 0; turns < 40; turns++) {
    // oxlint-disable-next-line no-await-in-loop -- one turn after another
    await readCopies();
  }
}

/** Two stories in the browser, of which "Snow" is open. */
async function two() {
  const opened = await openStory();
  const ash = changeStory(opened.steps.history, (now) => renameStory(now, "Ash"), Date.now());
  opened.autosave.follow(ash.story, ash);
  await pass();
  const snow = renameStory(newStory(), "Snow");
  opened.autosave.begin(snow, { isBegun: true });
  await pass();
  const { autosave } = opened;
  const [{ id }] = await autosave.otherCopies();
  return { autosave, ash: id, snow };
}

const shelf = async ({ shelf: look }: Awaited<ReturnType<typeof two>>["autosave"]) =>
  (await look()).books.map(({ title, saved, isOpen }) => ({
    title,
    saved: saved && saved.isNow,
    isOpen,
  }));

/** Opens one as the page does, and gives its history. */
async function openCopy(autosave: Awaited<ReturnType<typeof two>>["autosave"], id: string) {
  const copy = await autosave.copyOf(id);
  if (!copy) throw new Error("It is gone");
  const read = readStory(copy.file, copy.images);
  if (!read.ok) throw new Error(read.message);
  const steps = await autosave.stepsBefore(copy, read.story);
  autosave.begin(steps.history.story, { copy, steps });
  return { history: steps.history, lost: steps.lost };
}

const titlesBack = (history: History) => {
  const titles = [history.story.title];
  for (let now = history; now.past.length > 0;) {
    now = undo(now);
    titles.push(now.story.title);
  }
  return titles;
};

test("the shelf has every story, the last one changed first, and no blank one", async () => {
  const blank = await openStory();
  expect(await blank.autosave.shelf()).toEqual({ books: [], isWhole: true });
  const { autosave } = await two();
  expect(await shelf(autosave)).toEqual([
    { title: "Snow", saved: null, isOpen: true },
    { title: "Ash", saved: null, isOpen: false },
  ]);
});

test("only a version that the browser has counts as saved", async () => {
  const { autosave, ash, snow } = await two();
  await openCopy(autosave, ash);
  const saving = autosave.saveVersion();
  await pass();
  expect(await saving).toMatchObject({ how: "saved" });
  autosave.begin(renameStory(snow, "Rain"), { isBegun: true });
  await pass();
  const savedOf = async () =>
    (await shelf(autosave)).find(({ title }) => title === "Ash")?.saved ?? null;
  expect(await savedOf()).toBe(true);
  // The copy still says so when the versions are gone.
  await new Promise((resolve) => {
    indexedDB.deleteDatabase("plotty-versions").addEventListener("success", resolve);
  });
  expect(await savedOf()).toBeNull();
});

test("another title leaves the id, the versions and the steps of a story as they are", async () => {
  const { autosave, ash } = await two();
  await openCopy(autosave, ash);
  const saving = autosave.saveVersion();
  await pass();
  await saving;
  autosave.begin(renameStory(newStory(), "Rain"), { isBegun: true });
  await pass();

  expect(await autosave.rename(ash, "Ashes")).toBe("renamed");
  const copies = await readCopies();
  expect(copies.map(({ title }) => title).toSorted()).toEqual(["Ashes", "Rain", "Snow"]);
  expect(copies.find(({ id }) => id === ash)?.title).toBe("Ashes");
  expect((await lastVersion(ash))?.title).toBe("Ash");
  expect(await shelf(autosave)).toContainEqual({ title: "Ashes", saved: false, isOpen: false });

  const { history, lost } = await openCopy(autosave, ash);
  expect(lost).toBe(0);
  expect(titlesBack(history)).toEqual(["Ashes", "Ash", ""]);
  expect((await autosave.entries()).map((each) => ("words" in each ? each.words : ""))).toContain(
    "The title of the story changed.",
  );
  // It goes on in the same place.
  const next = changeStory(history, (now) => renameStory(now, "Embers"), Date.now() + 5000);
  autosave.follow(next.story, next);
  await pass();
  expect((await readCopies()).find(({ id }) => id === ash)?.title).toBe("Embers");
  expect(await readCopies()).toHaveLength(3);
});

test("a story that is gone, damaged or refused keeps its title, and says why", async () => {
  const { autosave, ash } = await two();
  expect(await autosave.rename("nobody", "Ashes")).toBe("gone");
  const copy = await autosave.copyOf(ash);
  if (!copy) throw new Error("It is gone");
  await keepCopy({ ...copy, id: "bad", mark: "bad", file: "alert(1)" }, null);
  expect(await autosave.rename("bad", "Ashes")).toBe("damaged");
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const { put } = IDBObjectStore.prototype;
  const spy = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => {
    throw new DOMException("Full", "QuotaExceededError");
  });
  expect(await autosave.rename(ash, "Ashes")).toBe("refused");
  // Another tab writes between reading the copy and keeping the new title.
  spy.mockImplementation(function (this: IDBObjectStore, row: unknown) {
    return put.call(this, row);
  });
  // oxlint-disable-next-line typescript/unbound-method -- as above
  const { get } = IDBObjectStore.prototype;
  vi.spyOn(IDBObjectStore.prototype, "get").mockImplementation(function (
    this: IDBObjectStore,
    key: IDBValidKey | IDBKeyRange,
  ) {
    if (this.name === "copies") put.call(this, { ...copy, mark: "later" });
    return get.call(this, key);
  });
  expect(await autosave.rename(ash, "Ashes")).toBe("changed");
  vi.restoreAllMocks();
  expect((await readCopies()).find(({ id }) => id === ash)?.title).toBe("Ash");
});

test("a download from the shelf is known to the story, which stays the same copy", async () => {
  const { autosave, ash } = await two();
  const copy = await autosave.copyOf(ash);
  if (!copy) throw new Error("It is gone");
  const at = Date.now();
  await autosave.copyInFile(copy, "Ash.story.ts");
  expect(await autosave.copyOf(ash)).toEqual({ ...copy, inFile: "Ash.story.ts", downloadedAt: at });
  await openCopy(autosave, ash);
  expect(autosave.getState()).toMatchObject({ inFile: "Ash.story.ts", downloads: { at } });
});

test("a story that only Undo leads to is known to be lost, until Undo goes there", async () => {
  const { autosave, snow } = await two();
  const edited = renameStory(snow, "Snowfall");
  // What is kept in the browser is safe.
  autosave.follow(edited);
  await pass();
  autosave.begin(renameStory(newStory(), "Rain"), { isBegun: true });
  await pass();
  expect(autosave.leftBehind()).toEqual([]);
  autosave.choosePlace("off");
  const rain: Story = renameStory(newStory(), "Rainfall");
  autosave.follow(rain);
  expect(await autosave.secure()).toBe(false);
  autosave.begin(renameStory(newStory(), "Fog"), { isBegun: true });
  expect(autosave.leftBehind()).toEqual(["Rainfall"]);
  autosave.follow(rain);
  expect(autosave.leftBehind()).toEqual(["Fog"]);
  autosave.forgetBehind();
  expect(autosave.leftBehind()).toEqual([]);
});

test("of the stories that would be lost, it knows which ones only Redo leads to", async () => {
  const { autosave, snow } = await two();
  autosave.choosePlace("off");
  const edited = renameStory(snow, "Snowfall");
  autosave.follow(
    edited,
    changeStory(newHistory(snow), () => edited, Date.now(), true),
  );
  const rain = renameStory(newStory(), "Rain");
  autosave.begin(rain, { isBegun: true });
  const history = replaceStory({ ...newHistory(edited), past: [snow] }, rain);
  autosave.follow(rain, history);
  expect(autosave.leftBehind()).toEqual(["Snowfall"]);
  expect(autosave.leftAhead()).toEqual([]);
  const before = undo(history);
  autosave.follow(before.story, before);
  expect(autosave.leftBehind()).toEqual(["Rain"]);
  expect(autosave.leftAhead()).toEqual(["Rain"]);
});

test("a story left behind without room for its picture is known to be lost", async () => {
  const { autosave, snow } = await two();
  const tagged = addTag(snow, "Mara");
  if (!tagged.ok) throw new Error(tagged.problem);
  const image = "data:image/png;base64,iVBORw0KGgo=";
  const edit = addPicture(tagged.story, tagged.thing.id, { source: "Tall", image });
  if (!edit.ok) throw new Error(edit.problem);
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const { put } = IDBObjectStore.prototype;
  vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(function (
    this: IDBObjectStore,
    copy: { readonly images?: readonly unknown[] },
  ) {
    if (copy.images?.length) throw new DOMException("Full", "QuotaExceededError");
    return put.call(this, copy);
  });
  // The other one opens while this one is still being saved.
  autosave.follow(edit.story);
  autosave.begin(renameStory(newStory(), "Rain"), { isBegun: true });
  await pass();
  expect(autosave.leftBehind()).toEqual(["Snow"]);
  // And when it was known already.
  autosave.follow(edit.story);
  expect(autosave.leftBehind()).toEqual([]);
  await pass();
  autosave.begin(renameStory(newStory(), "Fog"), { isBegun: true });
  await pass();
  expect(autosave.leftBehind()).toEqual(["Snow"]);
  // With room it is kept after all.
  vi.restoreAllMocks();
  autosave.follow(edit.story);
  expect(await autosave.secure()).toBe(true);
  autosave.begin(renameStory(newStory(), "Hail"), { isBegun: true });
  await pass();
  expect(autosave.leftBehind()).toEqual([]);
});

test("a story whose last save fails after another opened is known to be lost", async () => {
  const { autosave, snow } = await two();
  const spy = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => {
    throw new DOMException("Full", "QuotaExceededError");
  });
  const edited = renameStory(snow, "Snowfall");
  autosave.follow(edited);
  const rain = renameStory(newStory(), "Rain");
  autosave.begin(rain, { isBegun: true });
  await pass();
  expect(autosave.leftBehind()).toEqual(["Snowfall"]);
  autosave.inFile(rain, "Rain.story.ts");
  await pass();
  // The one that is open is in a file, and the other still isn't.
  expect(await autosave.secure()).toBe(true);
  expect(autosave.leftBehind()).toEqual(["Snowfall"]);
  // Once Undo went there and it is kept, it is safe.
  spy.mockRestore();
  autosave.follow(edited);
  await pass();
  autosave.follow(rain);
  await pass();
  expect(autosave.leftBehind()).toEqual([]);
});

test("with autosave off the story that is open changed when the author changed it", async () => {
  const { autosave, snow } = await two();
  autosave.choosePlace("off");
  autosave.follow(renameStory(snow, "Snowfall"));
  const at = Date.now();
  await pass(60_000);
  const open = async () => (await autosave.shelf()).books.find(({ isOpen }) => isOpen);
  expect(await open()).toMatchObject({ title: "Snowfall", changedAt: at });
});

test("the story that is open is saved only while the browser has its version", async () => {
  const { autosave } = await two();
  const saving = autosave.saveVersion();
  await pass();
  await saving;
  expect((await shelf(autosave))[0]).toEqual({ title: "Snow", saved: true, isOpen: true });
  await new Promise((resolve) => {
    indexedDB.deleteDatabase("plotty-versions").addEventListener("success", resolve);
  });
  expect((await shelf(autosave))[0]).toEqual({ title: "Snow", saved: null, isOpen: true });
});

test("a title that another page asks for goes back when the browser refuses it", async () => {
  vi.stubGlobal("BroadcastChannel", Channel);
  const { autosave, snow } = await two();
  let story: Story = snow;
  const take = (next: Story) => {
    story = next;
    autosave.follow(story);
  };
  const takeBack = vi.fn<() => void>();
  autosave.renameWith({ rename: (title) => take(renameStory(story, title)), takeBack });
  const [{ id }] = (await readCopies()).filter(({ title }) => title === "Snow");
  vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => {
    throw new DOMException("Full", "QuotaExceededError");
  });
  const other = new Pages("other", {
    onTrashed: () => undefined,
    onWritten: () => {},
    holds: () => false,
    rename: () => Promise.resolve(false),
  });
  const ask = async () => {
    const renaming = other.rename(id, "Snowfall");
    await pass(100);
    await pass();
    expect(await renaming).toBe(false);
    expect(story.title).toBe("Snow");
  };
  // Something was done since, which stays, so only the title goes back.
  await ask();
  expect(story).not.toBe(snow);
  // Otherwise all is as it was.
  const before = story;
  takeBack.mockImplementation(() => take(before));
  await ask();
  expect(story).toBe(before);
});

test("a tab that is behind saves no version into the story that went on in another tab", async () => {
  const { autosave, ash } = await two();
  await openCopy(autosave, ash);
  const copy = await autosave.copyOf(ash);
  const there = (await readCopies()).find(({ id }) => id === ash);
  expect(copy).toBeNull();
  if (!there) throw new Error("It is gone");
  await keepCopy({ ...there, title: "Ashes", writer: "other", mark: "later" }, there.mark);

  const told = vi.fn<(title: string) => void>();
  autosave.whenApart(told);
  const saving = autosave.saveVersion();
  await pass();
  expect(await saving).toMatchObject({ how: "saved" });
  expect(told.mock.calls).toEqual([["Ash"]]);
  expect(await lastVersion(ash)).toBeNull();
  const copies = await readCopies();
  expect(copies.find(({ id }) => id === ash)?.title).toBe("Ashes");
  const own = copies.find(({ id, title }) => id !== ash && title === "Ash");
  expect((await lastVersion(own?.id ?? ""))?.title).toBe("Ash");
});

describe("replacing a story that isn’t open", () => {
  const words = "The story was replaced.";
  const next = renameStory(newStory(), "New Ash");

  async function begin() {
    const { autosave, ash, snow } = await two();
    const copy = await autosave.copyOf(ash);
    if (!copy) throw new Error("It is gone");
    const others = async () => (await readCopies()).filter(({ id }) => id !== ash);
    const title = async () => (await readCopies()).find(({ id }) => id === ash)?.title;
    return { autosave, ash, snow, copy, others, title };
  }

  /** What is there when the story has no other copy any more. */
  async function safetyCopies() {
    return (await lastVersions([])).filter(({ version }) => version === undefined);
  }

  test("keeps what was there, as a step of Undo and as a safety copy", async () => {
    const { autosave, ash, copy, others, title } = await begin();
    const before = await others();
    expect(await autosave.replaceStored(copy, next, words)).toBe("done");
    expect(await title()).toBe("New Ash");
    expect(await others()).toEqual(before);
    expect(await safetyCopies()).toMatchObject([{ id: ash, title: "Ash", file: copy.file }]);
    // The author didn’t save that.
    expect(await lastVersion(ash)).toBeNull();
    expect(await shelf(autosave)).toContainEqual({ title: "New Ash", saved: null, isOpen: false });
    const { history } = await openCopy(autosave, ash);
    expect(titlesBack(history)).toEqual(["New Ash", "Ash", ""]);
  });

  test("keeps a safety copy of each state, also of two from the same moment", async () => {
    const { autosave, ash, copy } = await begin();
    const other = { ...copy, title: "Other", file: writeStory(next), mark: "other" };
    expect(await autosave.replaceStored(copy, next, words)).toBe("done");
    expect(await autosave.replaceStored(other, next, words)).toBe("changed");
    const kept = await new Promise<readonly unknown[]>((resolve) => {
      const request = indexedDB.open("plotty-versions");
      request.addEventListener("success", () => {
        const rows = request.result.transaction("versions").objectStore("versions").getAll();
        rows.addEventListener("success", () => resolve(rows.result));
      });
    });
    expect(kept).toHaveLength(2);
    expect(kept).toContainEqual(expect.objectContaining({ story: ash, file: copy.file }));
  });

  test("changes nothing when it went on since the author decided", async () => {
    const { autosave, ash, copy, title } = await begin();
    expect(await autosave.rename(ash, "Later")).toBe("renamed");
    expect(await autosave.replaceStored(copy, next, words)).toBe("changed");
    expect(await title()).toBe("Later");
  });

  test("changes nothing without the safety copy, and works once there is one", async () => {
    const { autosave, copy, title } = await begin();
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { put } = IDBObjectStore.prototype;
    const spy = vi.spyOn(IDBObjectStore.prototype, "put");
    const only = (refuse: (store: IDBObjectStore) => void) =>
      spy.mockImplementation(function (this: IDBObjectStore, row: unknown) {
        if (this.name !== "versions") return put.call(this, row);
        refuse(this);
        return put.call(this, { ...Object(row), file: "half of it" });
      });
    only(() => {
      throw new DOMException("Full", "QuotaExceededError");
    });
    expect(await autosave.replaceStored(copy, next, words)).toBe("no safety copy");
    // The browser says that it kept it, and has something else.
    only(() => {});
    expect(await autosave.replaceStored(copy, next, words)).toBe("no safety copy");
    expect(await title()).toBe("Ash");
    spy.mockRestore();
    expect(await autosave.replaceStored(copy, next, words)).toBe("done");
  });

  test("changes nothing when the browser refuses the new one, or the old can’t be read", async () => {
    const { autosave, copy, title } = await begin();
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { put } = IDBObjectStore.prototype;
    const spy = vi.spyOn(IDBObjectStore.prototype, "put");
    spy.mockImplementation(function (this: IDBObjectStore, row: unknown) {
      if (this.name === "copies") throw new DOMException("Full", "QuotaExceededError");
      return put.call(this, row);
    });
    expect(await autosave.replaceStored(copy, next, words)).toBe("refused");
    spy.mockRestore();
    expect(await title()).toBe("Ash");
    const damaged = { ...copy, file: "alert(1)" };
    expect(await autosave.replaceStored(damaged, next, words)).toBe("damaged");
  });
});

describe("replacing the story that is open", () => {
  const next = renameStory(newStory(), "From a file");

  /** As the page does it. Gives what came of it, and whether the page has the new one. */
  async function replace(autosave: Autosave, id: string) {
    let isThere = false;
    const came = await autosave.replaceOpen(id, next, () => {
      isThere = true;
      const before = autosave.storyNow();
      const history = changeStory(newHistory(before), () => next, Date.now(), true);
      autosave.follow(history.story, history);
    });
    return { came, isThere };
  }

  const safetyCopies = async () =>
    (await lastVersions([])).filter(({ version }) => version === undefined);

  test("keeps what is in the page first, also when autosave keeps nothing", async () => {
    const { autosave, ash } = await two();
    await openCopy(autosave, ash);
    await pass();
    autosave.choosePlace("off");
    const later = renameStory(autosave.storyNow(), "Later");
    autosave.follow(later);
    expect(await replace(autosave, ash)).toEqual({ came: "done", isThere: true });
    expect((await readCopies()).find(({ id }) => id === ash)?.title).toBe("Ash");
    const kept = await new Promise<readonly unknown[]>((resolve) => {
      const request = indexedDB.open("plotty-versions");
      request.addEventListener("success", () => {
        const rows = request.result.transaction("versions").objectStore("versions").getAll();
        rows.addEventListener("success", () => resolve(rows.result));
      });
    });
    expect(kept).toMatchObject([{ story: ash, title: "Later", file: writeStory(later) }]);
  });

  test("is there for other tabs at once, and Undo leads back", async () => {
    const { autosave, ash } = await two();
    await openCopy(autosave, ash);
    await pass();
    expect(await replace(autosave, ash)).toEqual({ came: "done", isThere: true });
    expect((await readCopies()).find(({ id }) => id === ash)?.title).toBe("From a file");
    autosave.begin(renameStory(newStory(), "Rain"), { isBegun: true });
    await pass();
    const { history } = await openCopy(autosave, ash);
    expect(titlesBack(history).slice(0, 2)).toEqual(["From a file", "Ash"]);
  });

  test("is refused when another tab saves while the safety copy is made", async () => {
    const { autosave, ash } = await two();
    await openCopy(autosave, ash);
    await pass();
    const there = (await readCopies()).find(({ id }) => id === ash);
    if (!there) throw new Error("It is gone");
    const later = { ...there, title: "Later", writer: "other", mark: "later" };
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { put } = IDBObjectStore.prototype;
    const others: Promise<unknown>[] = [];
    const spy = vi.spyOn(IDBObjectStore.prototype, "put");
    spy.mockImplementation(function (this: IDBObjectStore, row: unknown) {
      if (this.name === "versions" && others.length === 0) others.push(keepCopy(later, there.mark));
      return put.call(this, row);
    });
    expect(await replace(autosave, ash)).toEqual({ came: "changed", isThere: false });
    spy.mockRestore();
    expect(await Promise.all(others)).toMatchObject([{ id: ash, mark: "later" }]);
    // What the other tab has stays, the page too, and so does the safety copy.
    await pass();
    expect((await readCopies()).find(({ id }) => id === ash)?.title).toBe("Later");
    expect(autosave.storyNow().title).toBe("Ash");
    expect(await safetyCopies()).toMatchObject([{ id: ash, title: "Ash" }]);
  });

  test("is refused when another tab saves after it was looked for the last time", async () => {
    const { autosave, ash } = await two();
    await openCopy(autosave, ash);
    await pass();
    const there = (await readCopies()).find(({ id }) => id === ash);
    if (!there) throw new Error("It is gone");
    const later = { ...there, title: "Later", writer: "other", mark: "later" };
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { get } = IDBObjectStore.prototype;
    let looks = 0;
    const others: Promise<unknown>[] = [];
    const spy = vi.spyOn(IDBObjectStore.prototype, "get");
    spy.mockImplementation(function (this: IDBObjectStore, key: IDBValidKey | IDBKeyRange) {
      if (this.name === "copies" && this.transaction.mode === "readonly") {
        looks += 1;
        // The second look is the last one before it is written.
        if (looks === 2) others.push(keepCopy(later, there.mark));
      }
      return get.call(this, key);
    });
    expect(await replace(autosave, ash)).toEqual({ came: "changed", isThere: false });
    spy.mockRestore();
    expect(await Promise.all(others)).toMatchObject([{ id: ash, mark: "later" }]);
    expect((await readCopies()).find(({ id }) => id === ash)?.title).toBe("Later");
  });

  test("is refused when the browser has no room for it", async () => {
    const { autosave, ash } = await two();
    await openCopy(autosave, ash);
    await pass();
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { put } = IDBObjectStore.prototype;
    const spy = vi.spyOn(IDBObjectStore.prototype, "put");
    spy.mockImplementation(function (this: IDBObjectStore, row: unknown) {
      if (this.name === "copies") throw new DOMException("Full", "QuotaExceededError");
      return put.call(this, row);
    });
    expect(await replace(autosave, ash)).toEqual({ came: "refused", isThere: false });
    spy.mockRestore();
    expect((await readCopies()).find(({ id }) => id === ash)?.title).toBe("Ash");
  });

  test("isn’t done when another tab has gone on with it, or without the safety copy", async () => {
    const { autosave, ash } = await two();
    await openCopy(autosave, ash);
    await pass();
    const spy = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => {
      throw new DOMException("Full", "QuotaExceededError");
    });
    expect(await replace(autosave, ash)).toEqual({ came: "no safety copy", isThere: false });
    spy.mockRestore();
    const there = (await readCopies()).find(({ id }) => id === ash);
    if (!there) throw new Error("It is gone");
    await keepCopy({ ...there, writer: "other", mark: "later" }, there.mark);
    expect(await replace(autosave, ash)).toEqual({ came: "changed", isThere: false });
    expect(await replace(autosave, "another")).toEqual({ came: "changed", isThere: false });
    expect(await safetyCopies()).toEqual([]);
  });
});

describe("earlier states", () => {
  test("come from all three places, the newest first, and each can be read", async () => {
    const { autosave, ash } = await two();
    await openCopy(autosave, ash);
    await pass();
    await autosave.saveVersion();
    await pass();
    const now = autosave.storyNow();
    await autosave.replaceOpen(ash, now, () => undefined);
    const copy = (await readCopies()).find(({ id }) => id === ash);
    if (!copy) throw new Error("It is gone");
    await keepSnapshot({ ...copy, title: "Kept", mark: "snapshot" }, Date.now());
    const { all, isWhole } = await autosave.earlier(ash);
    expect(isWhole).toBe(true);
    expect(all.map(({ kind }) => kind).toSorted()).toEqual(["before", "kept", "saved"]);
    expect(all.map(({ at }) => at)).toEqual(all.map(({ at }) => at).toSorted((a, b) => b - a));
    const states = await Promise.all(all.map(autosave.earlierState));
    expect(states.every((state) => state !== null && readStory(state.file).ok)).toBe(true);
    expect(await autosave.earlier("another")).toEqual({ all: [], isWhole: true });
  });

  test("one that was saved can go, and the story is as if it had never been saved", async () => {
    const { autosave, ash } = await two();
    await openCopy(autosave, ash);
    await pass();
    await autosave.saveVersion();
    await pass();
    expect(autosave.getState().version?.isNow).toBe(true);
    const [version] = (await autosave.earlier(ash)).all;
    expect(await autosave.deleteEarlier(ash, version)).toBe("deleted");
    expect(autosave.getState().version).toBeNull();
    expect(await autosave.earlierState(version)).toBeNull();
    expect((await readCopies()).some(({ id }) => id === ash)).toBe(true);
  });

  test("the last thing that the browser has of a story stays", async () => {
    const { autosave, ash } = await two();
    await openCopy(autosave, ash);
    await pass();
    await autosave.saveVersion();
    await pass();
    const [version] = (await autosave.earlier(ash)).all;
    await deleteCopiesOf((await readCopies()).map((each) => each.id));
    expect(await autosave.deleteEarlier(ash, version)).toBe("last");
    expect(await lastVersion(ash)).not.toBeNull();
  });
});
