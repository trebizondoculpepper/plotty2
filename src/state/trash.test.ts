// @vitest-environment jsdom
import { IDBFactory, IDBObjectStore } from "fake-indexeddb";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { addScene, newStory, renameStory, type Story } from "../model/story.ts";
import { keepCopy, readCopies } from "../storage/copies.ts";
import { readStory } from "../storage/readStory.ts";
import { readSaves } from "../storage/saves.ts";
import { readTrash, trashedAs } from "../storage/trash.ts";
import { lastVersion } from "../storage/versions.ts";
import { done } from "../testing/done.ts";
import { openStory, type Autosave } from "./autosave.ts";
import { changeStory, newHistory, undo } from "./history.ts";

/** The pages of one browser, which hear each other at once. */
class Channel extends EventTarget {
  static readonly all = new Set<Channel>();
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

beforeEach(() => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  Channel.all.clear();
  vi.stubGlobal("BroadcastChannel", Channel);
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
  for (let turns = 0; turns < 40; turns++) {
    // oxlint-disable-next-line no-await-in-loop -- one turn after another
    await readCopies();
  }
}

/** Another tab, which opens the newest story. */
async function anotherTab() {
  sessionStorage.clear();
  return openStory();
}

async function begin(autosave: Autosave, title: string): Promise<Story> {
  const story = renameStory(newStory(), title);
  autosave.begin(story, { isBegun: true });
  await pass();
  return story;
}

/** "Ash" and "Snow", of which "Snow" is open. */
async function two() {
  const { autosave } = await openStory();
  await begin(autosave, "Ash");
  const snow = await begin(autosave, "Snow");
  return { autosave, snow, ash: await idOf(autosave, "Ash") };
}

async function idOf(autosave: Autosave, title: string) {
  const { books } = await autosave.shelf();
  return books.find((book) => book.title === title)?.id ?? "none";
}

const shelf = async (autosave: Autosave) =>
  (await autosave.shelf()).books.map(({ title }) => title).toSorted((a, b) => (a < b ? -1 : 1));

const inTrash = async (autosave: Autosave) =>
  (await autosave.inTrash()).books.map(({ title }) => title).toSorted((a, b) => (a < b ? -1 : 1));

test("a story in Trash comes back as it was, with its versions", async () => {
  const { autosave, ash } = await two();
  const before = await autosave.copyOf(ash);
  expect(await autosave.moveToTrash([ash])).toEqual([ash]);
  expect([await shelf(autosave), await inTrash(autosave)]).toEqual([["Snow"], ["Ash"]]);
  expect(await autosave.copyOf(ash)).toBeNull();

  // It is there after a restart too, and doesn't open by itself.
  const later = await anotherTab();
  expect(later.story.title).toBe("Snow");
  expect(await inTrash(later.autosave)).toEqual(["Ash"]);
  expect(await later.autosave.restore(ash)).toEqual({ how: "restored", was: "Ash", title: "Ash" });
  expect(await later.autosave.copyOf(ash)).toEqual(before);
  expect(await inTrash(later.autosave)).toEqual([]);
  expect(await later.autosave.restore(ash)).toEqual({ how: "gone" });
});

test("the story that is open is kept before it goes, and no other opens in its place", async () => {
  const { autosave, snow, ash } = await two();
  autosave.follow(done(addScene(snow, null, { title: "Ice" })).story);
  const id = await idOf(autosave, "Snow");
  expect(await autosave.moveToTrash([id, ash])).toEqual([ash, id]);
  expect(await shelf(autosave)).toEqual([]);
  const copy = (await readCopies()).find((each) => each.id === id);
  expect(copy?.file).toContain("Ice");
  const later = await openStory();
  expect([later.story.title, later.isNew]).toEqual(["", true]);
});

test("nothing moves when the open story can't be kept", async () => {
  const { autosave, snow, ash } = await two();
  const id = await idOf(autosave, "Snow");
  autosave.follow(renameStory(snow, "Snow and ice"));
  const put = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => {
    throw new DOMException("Full", "QuotaExceededError");
  });
  expect(await autosave.moveToTrash([id, ash])).toBeNull();
  put.mockRestore();
  expect(await inTrash(autosave)).toEqual([]);
  expect(await shelf(autosave)).toEqual(["Ash", "Snow and ice"]);
});

test("with autosave off, the open story goes to Trash as a whole", async () => {
  const { autosave } = await openStory();
  autosave.choosePlace("off");
  const story = renameStory(newStory(), "Fog");
  autosave.begin(story, { isBegun: true });
  expect(await readCopies()).toEqual([]);
  expect(await autosave.moveToTrash([await idOf(autosave, "Fog")])).toHaveLength(1);
  expect(await inTrash(autosave)).toEqual(["Fog"]);
});

test.each(["off", "tab"] as const)(
  "with autosave %s, the open story takes what can be undone and redone with it",
  async (place) => {
    const { autosave } = await openStory();
    autosave.choosePlace(place);
    const fog = renameStory(newStory(), "Fog");
    autosave.begin(fog, { isBegun: true });
    await pass();
    const before = changeStory(
      changeStory(newHistory(fog), () => renameStory(fog, "Mist"), 1, true),
      () => renameStory(fog, "Haze"),
      2,
      true,
    );
    const history = undo(before);
    autosave.follow(history.story, history);
    const id = await idOf(autosave, "Mist");
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { put } = IDBObjectStore.prototype;
    const spy = vi.spyOn(IDBObjectStore.prototype, "put");
    spy.mockImplementation(function (this: IDBObjectStore, row: unknown) {
      if (this.name === "steps") throw new DOMException("Full", "QuotaExceededError");
      return put.call(this, row);
    });
    expect(await autosave.moveToTrash([id])).toBeNull();
    expect(await inTrash(autosave)).toEqual([]);
    spy.mockRestore();
    // The last change isn't kept in the tab yet when it goes.
    expect(await autosave.moveToTrash([id])).toEqual([id]);
    // As the page does it: a blank one, which gets no copy that would take its place in the tab.
    autosave.begin(newStory(), { isBlank: true });
    autosave.forgetBehind();
    await pass();
    expect(sessionStorage.getItem("plotty.tab-copy") ?? "").not.toContain("Mist");
    expect(await autosave.restore(id)).toMatchObject({ how: "restored" });
    const copy = await autosave.copyOf(id);
    const read = copy && readStory(copy.file, copy.images);
    if (!copy || !read?.ok) throw new Error("It is gone");
    const steps = await autosave.stepsBefore(copy, read.story);
    expect(steps).toMatchObject({ lost: 0 });
    expect(steps.history.past.map(({ title }) => title)).toEqual(["Fog"]);
    expect(steps.history.story.title).toBe("Mist");
    expect(steps.history.future.map(({ title }) => title)).toEqual(["Haze"]);
  },
);

test("a title that is taken by then gets the next number", async () => {
  const { autosave, ash } = await two();
  await autosave.moveToTrash([ash]);
  await begin(autosave, "Ash");
  await begin(autosave, "ash (2)");
  expect(await autosave.restore(ash)).toEqual({ how: "restored", was: "Ash", title: "Ash (3)" });
  expect(await shelf(autosave)).toEqual(["Ash", "Ash (3)", "Snow", "ash (2)"]);
  const copy = await autosave.copyOf(ash);
  const read = copy && readStory(copy.file, copy.images);
  expect(read?.ok && read.story.title).toBe("Ash (3)");
});

test("those that had one title before they went keep it", async () => {
  const { autosave, ash } = await two();
  const copy = await autosave.copyOf(ash);
  if (!copy) throw new Error("It is gone");
  await keepCopy({ ...copy, id: "twin", mark: "twin" }, null);
  await autosave.moveToTrash([ash, "twin"]);
  await autosave.restore(ash, [ash, "twin"]);
  expect(await autosave.restore("twin", [ash, "twin"])).toMatchObject({ title: "Ash" });
});

test("one that can't be read whole comes back with its title and as it is", async () => {
  const { autosave, ash } = await two();
  const copy = await autosave.copyOf(ash);
  if (!copy) throw new Error("It is gone");
  await keepCopy({ ...copy, id: "torn", mark: "torn", file: "nothing" }, null);
  await autosave.moveToTrash(["torn"]);
  expect(await autosave.restore("torn")).toEqual({ how: "restored", was: "Ash", title: "Ash" });
  expect((await autosave.copyOf("torn"))?.file).toBe("nothing");
});

test("emptying takes everything of those stories, and nothing of others", async () => {
  const { autosave, ash } = await two();
  await autosave.saveVersion();
  await begin(autosave, "Rain");
  const snow = await idOf(autosave, "Snow");
  await autosave.moveToTrash([snow]);
  expect(await lastVersion(snow)).not.toBeNull();
  expect(await autosave.emptyTrash([snow])).toBe(true);
  expect(await lastVersion(snow)).toBeNull();
  expect(await readSaves(snow)).toEqual([]);
  expect((await readCopies()).map(({ id }) => id)).not.toContain(snow);
  expect([await shelf(autosave), await inTrash(autosave)]).toEqual([["Ash", "Rain"], []]);
  expect(await autosave.copyOf(ash)).not.toBeNull();
});

test("one that another tab restored in the meantime isn't deleted", async () => {
  const { autosave, ash } = await two();
  await autosave.moveToTrash([ash]);
  const { autosave: other } = await anotherTab();
  await other.restore(ash);
  expect(await autosave.emptyTrash([ash])).toBe(true);
  expect(await shelf(other)).toEqual(["Ash", "Snow"]);
});

test("a tab that has it open keeps its changes and never brings it back by itself", async () => {
  const { autosave: first } = await two();
  const id = await idOf(first, "Snow");
  const stale = await anotherTab();
  expect(stale.story.title).toBe("Snow");
  await first.moveToTrash([id]);
  await pass();
  expect(stale.autosave.getState().gone).toBe("trash");
  const before = (await readCopies()).find((copy) => copy.id === id);

  stale.autosave.follow(done(addScene(stale.story, null, { title: "Late" })).story);
  await pass();
  stale.autosave.hurry();
  await pass();
  await openStory();
  expect((await readCopies()).find((copy) => copy.id === id)).toEqual(before);
  expect(stale.autosave.wouldLose()).toBe(true);
  expect(await shelf(stale.autosave)).toEqual(["Ash"]);

  expect(await stale.autosave.bringBack()).toMatchObject({ how: "restored", title: "Snow" });
  expect(stale.autosave.getState().gone).toBeNull();
  expect((await readCopies()).find((copy) => copy.id === id)?.file).toContain("Late");
  expect(await shelf(first)).toContain("Snow");
});

test("a tab that heard nothing finds out before it writes", async () => {
  const { autosave: first } = await two();
  const id = await idOf(first, "Snow");
  const stale = await anotherTab();
  Channel.all.clear();
  await first.moveToTrash([id]);
  stale.autosave.follow(renameStory(stale.story, "Snow again"));
  await pass();
  expect(stale.autosave.getState().gone).toBe("trash");
  expect(await inTrash(first)).toEqual(["Snow"]);
});

test.each([false, true])(
  "what a tab left in a hurry without knowing of Trash stays there, emptied: %s",
  async (isEmptied) => {
    const { autosave: first } = await two();
    const id = await idOf(first, "Snow");
    const stale = await anotherTab();
    Channel.all.clear();
    // Another tab changes it, and then moves it.
    first.follow(done(addScene(stale.story, null, { title: "Ice" })).story);
    await pass();
    await first.moveToTrash([id]);
    if (isEmptied) await first.emptyTrash([id]);
    stale.autosave.follow(done(addScene(stale.story, null, { title: "Late" })).story);
    stale.autosave.hurry();

    const { autosave: later } = await anotherTab();
    await pass();
    expect(await shelf(later)).toEqual(["Ash"]);
    expect(await inTrash(later)).toEqual(isEmptied ? ["Snow"] : ["Snow", "Snow"]);
    const files = (await readCopies()).map(({ file }) => file);
    expect(files.filter((file) => file.includes("Late"))).toHaveLength(1);
    expect(files.filter((file) => file.includes("Ice"))).toHaveLength(isEmptied ? 0 : 1);
  },
);

test("what a tab left of a deleted story stays until the browser has room for it", async () => {
  const { autosave: first } = await two();
  const id = await idOf(first, "Snow");
  const stale = await anotherTab();
  Channel.all.clear();
  await first.moveToTrash([id]);
  await first.emptyTrash([id]);
  stale.autosave.follow(done(addScene(stale.story, null, { title: "Late" })).story);
  stale.autosave.hurry();
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const { put } = IDBObjectStore.prototype;
  const spy = vi.spyOn(IDBObjectStore.prototype, "put");
  spy.mockImplementation(function (this: IDBObjectStore, row: unknown) {
    if (this.name === "stories") throw new DOMException("Full", "QuotaExceededError");
    return put.call(this, row);
  });
  const { autosave: between } = await anotherTab();
  await pass();
  expect(await shelf(between)).toEqual(["Ash"]);
  spy.mockRestore();
  const { autosave: later } = await anotherTab();
  await pass();
  expect(await inTrash(later)).toEqual(["Snow"]);
  expect((await readCopies()).filter(({ file }) => file.includes("Late"))).toHaveLength(1);
});

test("a tab writes nothing while it can't find out whether its story was deleted", async () => {
  const { autosave: first } = await two();
  const id = await idOf(first, "Snow");
  const stale = await anotherTab();
  await first.moveToTrash([id]);
  await first.emptyTrash([id]);
  await pass();
  expect(stale.autosave.getState().gone).toBe("deleted");
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const { get } = IDBObjectStore.prototype;
  const spy = vi.spyOn(IDBObjectStore.prototype, "get");
  spy.mockImplementation(function (this: IDBObjectStore, key: IDBValidKey | IDBKeyRange) {
    if (this.name === "stories") throw new DOMException("No", "UnknownError");
    return get.call(this, key);
  });
  stale.autosave.follow(renameStory(stale.story, "Snow again"));
  await pass();
  expect(stale.autosave.getState()).toMatchObject({ gone: "deleted", failed: { isFull: false } });
  expect(stale.autosave.wouldLose()).toBe(true);
  expect((await readCopies()).map(({ title }) => title)).toEqual(["Ash"]);
  spy.mockRestore();
  expect(await stale.autosave.bringBack()).toMatchObject({ how: "restored" });
  expect((await readCopies()).map(({ title }) => title)).toContain("Snow again");
});

test("the open story stays when it changes while it is on its way to Trash", async () => {
  const { autosave, snow } = await two();
  const id = await idOf(autosave, "Snow");
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const { put } = IDBObjectStore.prototype;
  const spy = vi.spyOn(IDBObjectStore.prototype, "put");
  spy.mockImplementation(function (this: IDBObjectStore, row: unknown) {
    if (this.name === "stories") autosave.follow(renameStory(snow, "Snowfall"));
    return put.call(this, row);
  });
  expect(await autosave.moveToTrash([id])).toBeNull();
  spy.mockRestore();
  await pass();
  expect(await inTrash(autosave)).toEqual([]);
  expect((await readCopies()).map(({ title }) => title).toSorted()).toEqual(["Ash", "Snowfall"]);
  expect(autosave.getState().gone).toBeNull();
});

test("once it was deleted for good, a tab keeps it only as another story", async () => {
  const { autosave: first } = await two();
  const id = await idOf(first, "Snow");
  const stale = await anotherTab();
  await first.moveToTrash([id]);
  await first.emptyTrash([id]);
  await pass();
  expect(stale.autosave.getState()).toMatchObject({ gone: "deleted", savedAt: null });
  stale.autosave.follow(renameStory(stale.story, "Snow again"));
  await pass();
  expect((await readCopies()).map(({ title }) => title)).toEqual(["Ash"]);

  expect(await stale.autosave.bringBack()).toMatchObject({ how: "restored" });
  const ids = (await readCopies()).map((copy) => copy.id);
  expect(ids).toHaveLength(2);
  expect(ids).not.toContain(id);
});

test.each(["off", "tab"] as const)(
  "with autosave %s, a tab keeps a deleted story in the browser when the author asks",
  async (place) => {
    const { autosave: first } = await two();
    const id = await idOf(first, "Snow");
    const stale = await anotherTab();
    stale.autosave.choosePlace(place);
    await first.moveToTrash([id]);
    await first.emptyTrash([id]);
    await pass();
    await stale.autosave.checkTrash();
    expect(stale.autosave.getState().gone).toBe("deleted");
    const put = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => {
      throw new DOMException("Full", "QuotaExceededError");
    });
    expect(await stale.autosave.bringBack()).toEqual({ how: "refused" });
    expect(stale.autosave.getState().gone).toBe("deleted");
    put.mockRestore();
    expect(await stale.autosave.bringBack()).toMatchObject({ how: "restored" });
    expect(stale.autosave.getState().gone).toBeNull();
    expect((await readCopies()).map(({ title }) => title).toSorted()).toEqual(["Ash", "Snow"]);
  },
);

/** Holds back every copy until `go`, and then keeps or refuses it. */
function slowCopies() {
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const { put } = IDBObjectStore.prototype;
  let isHeld = true;
  const spy = vi.spyOn(IDBObjectStore.prototype, "put");
  spy.mockImplementation(function (this: IDBObjectStore, row: unknown) {
    const request = put.call(this, row);
    if (this.name !== "copies") return request;
    // The transaction stays open as long as it is asked something.
    const wait = () => {
      if (isHeld) this.count().addEventListener("success", wait);
    };
    wait();
    return request;
  });
  return { go: () => (isHeld = false), end: () => spy.mockRestore() };
}

/** Turns of the browser that don't need the store of the copies. */
const turns = async () => {
  for (let turn = 0; turn < 100; turn++) {
    // oxlint-disable-next-line no-await-in-loop -- one turn after another
    await readTrash();
  }
};

test.each(["trash", "deleted"] as const)(
  "a story that is gone (%s) counts as gone until the browser has it again",
  async (gone) => {
    const { autosave: first } = await two();
    const id = await idOf(first, "Snow");
    const stale = await anotherTab();
    await first.moveToTrash([id]);
    if (gone === "deleted") await first.emptyTrash([id]);
    await pass();
    stale.autosave.follow(done(addScene(stale.story, null, { title: "Late" })).story);
    await pass();
    const slow = slowCopies();
    const coming = stale.autosave.bringBack();
    // Twice is once.
    const again = stale.autosave.bringBack();
    await turns();
    await stale.autosave.checkTrash();
    expect(stale.autosave.getState().gone).toBe(gone);
    expect(stale.autosave.wouldLose()).toBe(true);
    slow.go();
    expect(await coming).toMatchObject({ how: "restored", title: "Snow" });
    expect(await again).toEqual(await coming);
    slow.end();
    expect(stale.autosave.getState().gone).toBeNull();
    expect(stale.autosave.wouldLose()).toBe(false);
    expect(await shelf(first)).toEqual(["Ash", "Snow"]);
  },
);

test.each(["trash", "deleted"] as const)(
  "a story that is gone (%s) stays as it was when the browser refuses it",
  async (gone) => {
    const { autosave: first } = await two();
    const id = await idOf(first, "Snow");
    const stale = await anotherTab();
    await first.moveToTrash([id]);
    if (gone === "deleted") await first.emptyTrash([id]);
    await pass();
    const before = await trashedAs(id);
    // Its title is taken by now, so it would get a number.
    const renaming = first.rename(await idOf(first, "Ash"), "Snow");
    await pass();
    expect(await renaming).toBe("renamed");
    let story = done(addScene(stale.story, null, { title: "Late" })).story;
    stale.autosave.follow(story);
    stale.autosave.renameWith({
      rename: (title) => stale.autosave.follow((story = renameStory(story, title))),
      takeBack: () => stale.autosave.follow((story = renameStory(story, "Snow"))),
    });
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { put } = IDBObjectStore.prototype;
    const spy = vi.spyOn(IDBObjectStore.prototype, "put");
    spy.mockImplementation(function (this: IDBObjectStore, row: unknown) {
      if (this.name === "copies") throw new DOMException("Full", "QuotaExceededError");
      return put.call(this, row);
    });
    expect(await stale.autosave.bringBack()).toEqual({ how: "refused" });
    spy.mockRestore();
    await pass();
    await stale.autosave.checkTrash();
    expect(stale.autosave.getState().gone).toBe(gone);
    expect(stale.autosave.wouldLose()).toBe(true);
    expect(stale.autosave.storyNow().title).toBe("Snow");
    expect(await trashedAs(id)).toEqual(before);
    expect(await shelf(first)).toEqual(["Snow"]);

    expect(await stale.autosave.bringBack()).toMatchObject({ how: "restored", title: "Snow (2)" });
    expect(stale.autosave.getState()).toMatchObject({ gone: null, failed: null });
    expect(await shelf(stale.autosave)).toEqual(["Snow", "Snow (2)"]);
  },
);

test("the changes of a tab are kept once another one restores the story", async () => {
  const { autosave: first } = await two();
  const id = await idOf(first, "Snow");
  const stale = await anotherTab();
  await first.moveToTrash([id]);
  await begin(first, "Rain");
  await pass();
  stale.autosave.follow(done(addScene(stale.story, null, { title: "Late" })).story);
  await pass();
  await first.restore(id);
  await pass();
  // It waits as after any other change.
  await pass();
  expect(stale.autosave.getState().gone).toBeNull();
  expect((await readCopies()).find((copy) => copy.id === id)?.file).toContain("Late");
});
