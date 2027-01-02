// @vitest-environment jsdom
import { deleteAll } from "../testing/deleteAll.ts";
import { IDBDatabase, IDBFactory, IDBObjectStore } from "fake-indexeddb";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";
import { addPicture } from "../model/pictures.ts";
import { addTag } from "../model/tags.ts";
import { newStory, renameStory, type Story } from "../model/story.ts";
import { keepCopy, readCopies, type Copy } from "../storage/copies.ts";
import { readStory } from "../storage/readStory.ts";
import { detailsOf } from "../reports/details.ts";
import { isUnsaved, openStory } from "./autosave.ts";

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

/** Lets the time pass that a copy waits, and the database do its work. */
async function pass(time = 1200) {
  await vi.advanceTimersByTimeAsync(time);
  // Each of these takes the database a turn, and what can be undone comes after the copy.
  for (let turns = 0; turns < 12; turns++) {
    // oxlint-disable-next-line no-await-in-loop -- one turn after another
    await readCopies();
  }
}

const titles = async () => (await readCopies()).map(({ title }) => title);

/** Opens the page as another tab would, and gives its own tab back later. */
async function openAsNewTab() {
  const own = Object.entries(sessionStorage);
  sessionStorage.clear();
  const opened = await openStory();
  const back = () => {
    sessionStorage.clear();
    for (const [key, value] of own) sessionStorage.setItem(key, String(value));
  };
  return { ...opened, back };
}

test("a change is kept after a pause, and is there when the page opens again", async () => {
  const { story, autosave, problems } = await openStory();
  expect(problems).toEqual([]);
  expect(autosave.getState()).toEqual({
    place: "browser",
    savedAt: null,
    leftOut: [],
    unkept: 0,
    trims: 0,
    noSnapshot: null,
    saves: 0,
    failed: null,
    isPending: false,
    isDeleted: false,
    gone: null,
    isNews: false,
    inFile: null,
    downloads: { at: null, failedAt: null },
    version: null,
  });
  autosave.follow(renameStory(story, "Cin"));
  await pass(1000);
  autosave.follow(renameStory(story, "Cinder"));
  await pass(1000);
  expect(await titles()).toEqual([]);
  await pass(200);
  expect(await titles()).toEqual(["Cinder"]);
  expect(autosave.getState()).toMatchObject({ savedAt: Date.now(), isNews: true });

  const again = await openStory();
  expect(again.story).toEqual(renameStory(story, "Cinder"));
  expect(again.autosave.getState().savedAt).toBe(autosave.getState().savedAt);
  // The same copy goes on, whatever the title is by then.
  again.autosave.follow(renameStory(again.story, "Ash"));
  await pass();
  expect(await titles()).toEqual(["Ash"]);
});

test("a page that closes at once loses nothing, even if the database does nothing more", async () => {
  const { story, autosave } = await openStory();
  autosave.follow(renameStory(story, "Cinder"));
  const working = indexedDB;
  vi.stubGlobal("indexedDB", undefined);
  autosave.hurry();
  await vi.advanceTimersByTimeAsync(0);
  vi.stubGlobal("indexedDB", working);
  expect((await openStory()).story.title).toBe("Cinder");
  expect(await titles()).toEqual(["Cinder"]);
  expect(Object.keys(localStorage).filter((key) => key.includes("moment"))).toEqual([]);
});

test("hurrying leaves one copy and nothing behind", async () => {
  const { story, autosave } = await openStory();
  autosave.hurry();
  await pass();
  expect(await titles()).toEqual([]);
  autosave.follow(renameStory(story, "Cinder"));
  autosave.hurry();
  await pass();
  expect(await titles()).toEqual(["Cinder"]);
  expect(Object.keys(localStorage).filter((key) => key.includes("moment"))).toEqual([]);
});

test("two tabs with the same story don't write over each other", async () => {
  const first = await openStory();
  first.autosave.follow(renameStory(first.story, "Both"));
  await pass();
  const second = await openAsNewTab();
  expect(second.story.title).toBe("Both");
  const told = vi.fn<(title: string) => void>();
  first.autosave.whenApart(told);
  second.autosave.whenApart(told);
  second.autosave.follow(renameStory(second.story, "Second"));
  await pass();
  second.back();
  expect(told).not.toHaveBeenCalled();
  const later = renameStory(first.story, "First");
  first.autosave.follow(later);
  await pass();
  expect(told.mock.calls).toEqual([["First"]]);
  expect(await first.autosave.entries()).toContainEqual(
    expect.objectContaining({
      words: "The story changed in another tab too, and is a story of its own from here on.",
    }),
  );
  expect((await titles()).toSorted()).toEqual(["First", "Second"]);
  // Each goes on with its own.
  first.autosave.follow(renameStory(later, "First again"));
  await pass();
  expect((await titles()).toSorted()).toEqual(["First again", "Second"]);
  expect(told).toHaveBeenCalledTimes(1);
  expect((await openStory()).story.title).toBe("First again");
});

test("a story can get the title of another one, and both are kept", async () => {
  const first = await openStory();
  first.autosave.follow(renameStory(first.story, "Fog"));
  await pass();
  const other: Copy = { ...(await readCopies())[0], id: "other", title: "Rain", writer: "other" };
  await keepCopy(other, null);
  first.autosave.follow(renameStory(first.story, "Rain"));
  await pass();
  expect(await titles()).toEqual(["Rain", "Rain"]);
  expect(await readCopies()).toContainEqual(other);
});

test("no copy goes because there are many", async () => {
  const { story, autosave } = await openStory();
  autosave.follow(renameStory(story, "Own"));
  await pass();
  const [own] = await readCopies();
  for (let i = 1; i <= 9; i++) {
    await keepCopy({ ...own, id: `n${i}`, title: `N${i}`, savedAt: own.savedAt + i }, null);
  }
  expect(await titles()).toEqual([
    ...["N9", "N8", "N7", "N6", "N5", "N4", "N3", "N2", "N1", "Own"],
  ]);
});

test("a copy that can't be read is named, stays, and the next one opens", async () => {
  const { story, autosave } = await openStory();
  autosave.follow(renameStory(story, "Good"));
  await pass();
  const [good] = await readCopies();
  const bad = {
    ...good,
    id: "bad",
    title: " ",
    file: "export const story: Story = {",
    savedAt: good.savedAt + 5,
  };
  await keepCopy(bad, null);
  sessionStorage.clear();
  const again = await openStory();
  expect(again.story.title).toBe("Good");
  expect(again.problems).toEqual([
    {
      name: "Unnamed story",
      stays: "browser",
      why: "This isn't a story file. The problem is on line 1.",
    },
  ]);
  again.autosave.follow(renameStory(again.story, "Better"));
  await pass();
  expect(await readCopies()).toContainEqual(bad);
});

test("a damaged copy of only this tab is set aside, and can still be opened", async () => {
  const { story, autosave } = await openStory();
  autosave.choosePlace("tab");
  autosave.follow(renameStory(story, "Fog"));
  await pass();
  const key = "plotty.tab-copy";
  const file = (sessionStorage.getItem(key) ?? "").replace("format: 2", "format: 0");
  sessionStorage.setItem(key, file);
  const again = await openStory();
  expect(again.problems).toMatchObject([{ name: "Fog", stays: "tab" }]);
  // The author goes on with it, and it comes back whole.
  again.autosave.accept();
  await pass(0);
  again.autosave.follow(renameStory(again.story, "Fog 2"));
  await pass();
  const whole = await openStory();
  expect(whole.problems).toEqual([]);
  expect(whole.story.title).toBe("Fog 2");
  const [original] = await whole.autosave.otherCopies();
  expect(original.file).toContain("format: 0");

  // A second one doesn't take the place of the first, and a refresh doesn't add it again.
  const second = file.replace("Fog", "Mist").replace("format: 0", "format: 3");
  sessionStorage.setItem(key, second);
  await openStory();
  const { autosave: after } = await openStory();
  const files = (await after.otherCopies()).map((copy) => copy.file);
  expect(files.filter((one) => one.includes("format: 3"))).toHaveLength(1);
  expect(files.filter((one) => one.includes("format: 0"))).toHaveLength(1);
  // The newest is first, wherever it is.
  const newer = { ...original, id: "newer", savedAt: original.savedAt + 1000 };
  await keepCopy(newer, null);
  expect((await after.otherCopies())[0].id).toBe("newer");
  await deleteAll(whole.autosave);
  expect(await whole.autosave.otherCopies()).toEqual([]);

  // Without room for it, that is said.
  sessionStorage.setItem(key, file);
  const full = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("No", "QuotaExceededError");
  });
  expect((await openStory()).problems).toMatchObject([{ stays: null }]);
  full.mockRestore();
});

test("a copy with mistakes opens as far as it goes, and isn't replaced", async () => {
  const { story, autosave } = await openStory();
  autosave.follow(renameStory(story, "Fog"));
  await pass();
  const [copy] = await readCopies();
  const damaged = { ...copy, file: copy.file.replace("format: 2", 'format: "x"') };
  await keepCopy(damaged, copy.mark);
  const again = await openStory();
  expect(again.story.title).toBe("Fog");
  expect(again.problems).toMatchObject([
    { name: "Fog", stays: "browser", why: [{ problem: "The format isn't right." }] },
  ]);
  again.autosave.follow(renameStory(again.story, "Fog 2"));
  await pass();
  expect(await titles()).toHaveLength(2);
  expect(await readCopies()).toContainEqual(damaged);
});

test("this tab only: nothing goes to the browser, and a refresh brings it back", async () => {
  const { story, autosave } = await openStory();
  autosave.choosePlace("tab");
  await pass();
  expect(autosave.getState()).toMatchObject({ place: "tab", savedAt: null });
  autosave.follow(renameStory(story, "Secret"));
  autosave.hurry();
  await pass();
  expect(await titles()).toEqual([]);
  expect(JSON.stringify(Object.entries(localStorage))).not.toContain("Secret");
  const again = await openStory();
  expect(again.story.title).toBe("Secret");
  expect(again.autosave.getState()).toMatchObject({ place: "tab", isNews: false });

  again.autosave.choosePlace("browser");
  await pass();
  expect(await titles()).toEqual(["Secret"]);
  expect(JSON.stringify(Object.entries(sessionStorage))).not.toContain("Secret");
  const other = await openAsNewTab();
  expect(other.story.title).toBe("Secret");
});

test("off: nothing is kept, and closing the page would lose the changes", async () => {
  const { story, autosave } = await openStory();
  autosave.choosePlace("off");
  expect(autosave.wouldLose()).toBe(false);
  autosave.follow(renameStory(story, "Cinder"));
  autosave.hurry();
  await pass();
  expect(await titles()).toEqual([]);
  expect(autosave.wouldLose()).toBe(true);
  autosave.follow(story);
  expect(autosave.wouldLose()).toBe(false);
});

test("a browser that refuses says so, and the next change tries again", async () => {
  const working = indexedDB;
  vi.stubGlobal("indexedDB", undefined);
  const { story, autosave } = await openStory();
  expect(autosave.getState().failed).toMatchObject({ isFull: false });
  const seen = vi.fn<() => void>();
  const stop = autosave.subscribe(seen);
  const change = async (title: string): Promise<Story> => {
    const changed = renameStory(story, title);
    autosave.follow(changed);
    await vi.advanceTimersByTimeAsync(1200);
    return changed;
  };
  await change("Fog");
  expect(autosave.getState()).toMatchObject({
    failed: { isFull: false },
    savedAt: null,
  });
  expect(autosave.wouldLose()).toBe(true);
  expect(seen).toHaveBeenCalled();
  stop();
  vi.stubGlobal("indexedDB", working);
  await change("Fog and rain");
  await pass(0);
  expect(await titles()).toEqual(["Fog and rain"]);
  expect(autosave.getState().failed).toBeNull();
  expect(autosave.wouldLose()).toBe(false);
});

test("deleting takes every copy, and only the author keeps the story again", async () => {
  const { story, autosave } = await openStory();
  autosave.follow(renameStory(story, "Fog"));
  await pass();
  await deleteAll(autosave);
  expect(await titles()).toEqual([]);
  expect(autosave.getState().savedAt).toBeNull();
  autosave.hurry();
  await pass();
  expect(await titles()).toEqual([]);
  autosave.follow(renameStory(story, "Rain"));
  await pass();
  expect(await titles()).toEqual([]);
  await autosave.bringBack();
  await pass();
  expect(await titles()).toEqual(["Rain"]);
});

test("the notice comes until the author has answered it", async () => {
  const { story, autosave } = await openStory();
  autosave.follow(renameStory(story, "Fog"));
  await pass();
  autosave.tell();
  expect(autosave.getState().isNews).toBe(false);
  autosave.tellAgain();
  expect(autosave.getState().isNews).toBe(true);
  autosave.tell();
  autosave.follow(renameStory(story, "Rain"));
  await pass();
  expect(autosave.getState().isNews).toBe(false);
});

test("the notice goes when it is answered, even if the browser can't remember that", async () => {
  const { story, autosave } = await openStory();
  autosave.follow(renameStory(story, "Cinder"));
  await pass();
  expect(autosave.getState().isNews).toBe(true);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("No room", "QuotaExceededError");
  });
  autosave.tell();
  expect(autosave.getState().isNews).toBe(false);
  autosave.follow(renameStory(story, "Ash"));
  await pass();
  expect(autosave.getState()).toMatchObject({ failed: null, isPending: false, isNews: false });
  // The same goes for asking for it again.
  vi.restoreAllMocks();
  autosave.tell();
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new DOMException("No room", "QuotaExceededError");
  });
  autosave.tellAgain();
  expect(autosave.getState().isNews).toBe(true);
});

test("no notice says that a copy is kept when none is", async () => {
  const working = indexedDB;
  const { story, autosave } = await openStory();
  autosave.follow(renameStory(story, "Fog"));
  await pass();
  expect(autosave.getState().isNews).toBe(true);
  vi.stubGlobal("indexedDB", undefined);
  autosave.follow(renameStory(story, "Rain"));
  await vi.advanceTimersByTimeAsync(1200);
  expect(autosave.getState()).toMatchObject({
    failed: { isFull: false },
    isNews: false,
  });
  vi.stubGlobal("indexedDB", working);
  await autosave.retry();
  expect(autosave.getState()).toMatchObject({ failed: null, isNews: true });
  await deleteAll(autosave);
  expect(autosave.getState().isNews).toBe(false);
  autosave.tellAgain();
  expect(autosave.getState().isNews).toBe(false);
});

test("a failure is over only when there is a copy again", async () => {
  const working = indexedDB;
  const { story, autosave } = await openStory();
  autosave.follow(renameStory(story, "Fog"));
  await pass();
  vi.stubGlobal("indexedDB", undefined);
  autosave.follow(renameStory(story, "Rain"));
  await vi.advanceTimersByTimeAsync(1200);
  vi.stubGlobal("indexedDB", working);
  autosave.choosePlace("tab");
  expect(autosave.getState().failed).not.toBeNull();
  await autosave.retry();
  expect(autosave.getState().failed).toBeNull();
});

test("nonsense in the browser's stores does no harm", async () => {
  localStorage.setItem("plotty.last-moment.a", "{");
  localStorage.setItem("plotty.last-moment.b", '{"copy":{"id":1}}');
  sessionStorage.setItem("plotty.tab-copy", '["x"]');
  const { story, problems } = await openStory();
  expect(story.title).toBe("");
  expect(problems).toEqual([]);
});

test("a story counts as saved to a file until it changes, also after a refresh", async () => {
  const { story, autosave } = await openStory();
  const cinder = renameStory(story, "Cinder");
  autosave.follow(cinder);
  await pass();
  autosave.inFile(cinder, "Cinder.story.ts");
  await pass(0);
  expect(autosave.getState().inFile).toBe("Cinder.story.ts");
  const again = await openStory();
  expect(again.autosave.getState().inFile).toBe("Cinder.story.ts");
  again.autosave.follow(renameStory(again.story, "Ash"));
  expect(again.autosave.getState().inFile).toBeNull();
  await pass();
  expect((await openStory()).autosave.getState().inFile).toBeNull();
  // As undo does.
  again.autosave.follow(again.story);
  expect(again.autosave.getState().inFile).toBe("Cinder.story.ts");
});

test("each story knows when its download was requested, also after a refresh", async () => {
  const { story, autosave } = await openStory();
  const downloads = () => autosave.getState().downloads;
  const cinder = renameStory(story, "Cinder");
  autosave.follow(cinder);
  await pass();
  autosave.notInFile(detailsOf({ operation: "save to a file" }));
  expect(downloads()).toEqual({ at: null, failedAt: Date.now() });
  await pass(1000);
  autosave.inFile(cinder, "Cinder.story.ts");
  const at = Date.now();
  expect(downloads()).toEqual({ at, failedAt: null });
  await pass(1000);
  // One that fails takes nothing from the one before.
  autosave.notInFile(detailsOf({ operation: "save to a file" }));
  expect(downloads()).toEqual({ at, failedAt: Date.now() });
  autosave.follow(renameStory(cinder, "Ash"));
  await pass();
  expect((await openStory()).autosave.getState().downloads).toEqual({ at, failedAt: null });

  autosave.begin(renameStory(newStory(), "Made here"), { isBegun: true });
  expect(downloads().at).toBeNull();
  autosave.begin(renameStory(newStory(), "Snow"), { file: "Snow.story.ts" });
  expect(downloads().at).toBe("unknown");
  await pass();
  const copies = await readCopies();
  const again = copies.find(({ title }) => title === "Ash");
  if (!again) throw new Error("There is no copy");
  autosave.begin(cinder, { copy: again });
  expect(downloads().at).toBe(at);
  // An older Plotty didn't write it down, and something else can be damaged.
  for (const downloadedAt of [undefined, "today", Number.NaN]) {
    autosave.begin(cinder, { copy: Object.assign({}, again, { downloadedAt }) });
    expect(downloads().at).toBe("unknown");
  }
});

test("changes are unsaved until a copy or a file has them, and not only because one failed", async () => {
  const { story, autosave } = await openStory();
  const unsaved = () => isUnsaved(autosave.getState());
  expect(unsaved()).toBe(false);
  const cinder = renameStory(story, "Cinder");
  autosave.follow(cinder);
  expect(unsaved()).toBe(true);
  await pass();
  expect(unsaved()).toBe(false);
  autosave.choosePlace("off");
  const ash = renameStory(cinder, "Ash");
  autosave.follow(ash);
  await pass();
  autosave.notInFile(detailsOf({ operation: "save to a file" }));
  expect(unsaved()).toBe(true);
  autosave.inFile(ash, "Ash.story.ts");
  expect(unsaved()).toBe(false);
  const full = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => {
    throw new DOMException("No", "QuotaExceededError");
  });
  autosave.choosePlace("browser");
  autosave.follow(renameStory(ash, "Mist"));
  await pass();
  expect(autosave.getState().failed).not.toBeNull();
  expect(unsaved()).toBe(true);
  full.mockRestore();
  await autosave.retry();
  expect(unsaved()).toBe(false);
});

test("another story gets a copy of its own, and the last change to the one before is kept", async () => {
  const { story, autosave } = await openStory();
  autosave.follow(renameStory(story, "Cinder"));
  const other = renameStory(newStory(), "Snow");
  autosave.begin(other, { file: "Snow.story.ts" });
  autosave.follow(other);
  await pass();
  await pass(0);
  expect([...(await titles())].sort()).toEqual(["Cinder", "Snow"]);
  expect(autosave.getState().inFile).toBe("Snow.story.ts");
  expect(autosave.getState().savedAt).not.toBeNull();
  const again = await openStory();
  expect(again.story.title).toBe("Snow");
  // One that opened with mistakes is in no file.
  again.autosave.begin(renameStory(newStory(), "Rose"));
  expect(again.autosave.getState().inFile).toBeNull();
  await pass(0);
  expect(await titles()).toHaveLength(3);
});

test("closing a tab that keeps the only copy would lose the story, unless a file has it", async () => {
  const { story, autosave } = await openStory();
  autosave.choosePlace("tab");
  expect(autosave.wouldLose()).toBe(false);
  const cinder = renameStory(story, "Cinder");
  autosave.follow(cinder);
  await pass();
  expect(autosave.wouldLose()).toBe(true);
  const again = await openStory();
  expect(again.autosave.wouldLose()).toBe(true);
  again.autosave.inFile(again.story, "Cinder.story.ts");
  expect(again.autosave.wouldLose()).toBe(false);
  autosave.choosePlace("off");
  expect(autosave.wouldLose()).toBe(true);
  autosave.inFile(cinder, "Cinder.story.ts");
  expect(autosave.wouldLose()).toBe(false);
});

test("a copy in the browser is safe, also when only the tab keeps later ones", async () => {
  const { story, autosave } = await openStory();
  autosave.follow(renameStory(story, "Cinder"));
  await pass();
  autosave.choosePlace("tab");
  expect(autosave.wouldLose()).toBe(false);
  await pass();
  autosave.follow(renameStory(story, "Ash"));
  expect(autosave.wouldLose()).toBe(true);
});

test("undoing the opening of another story goes back to the copy of the one before", async () => {
  const { story, autosave } = await openStory();
  const cinder = renameStory(story, "Cinder");
  autosave.follow(cinder);
  autosave.inFile(cinder, "Cinder.story.ts");
  const snow = renameStory(newStory(), "Snow");
  autosave.begin(snow);
  autosave.follow(renameStory(snow, "Snow and ice"));
  await pass();
  autosave.follow(cinder);
  expect(autosave.getState().inFile).toBe("Cinder.story.ts");
  autosave.follow(renameStory(cinder, "Ash"));
  await pass();
  expect([...(await titles())].sort()).toEqual(["Ash", "Snow and ice"]);
  // As redo does.
  autosave.follow(snow);
  expect(autosave.getState().inFile).toBeNull();
  await pass();
  expect([...(await titles())].sort()).toEqual(["Ash", "Snow"]);
  expect((await openStory()).story.title).toBe("Snow");
});

test("the browser has no story at first, and says so", async () => {
  const { autosave, isNew, story } = await openStory();
  expect(isNew).toBe(true);
  expect(autosave.isUntouched()).toBe(true);
  autosave.follow(renameStory(story, "Cinder"));
  expect(autosave.isUntouched()).toBe(false);
  await pass();
  expect((await openStory()).isNew).toBe(false);
});

test("a blank story that is asked for is kept once something changes", async () => {
  const { story, autosave } = await openStory();
  autosave.follow(renameStory(story, "Cinder"));
  await pass();
  const blank = newStory();
  autosave.begin(blank, { isBlank: true });
  autosave.follow(blank);
  autosave.hurry();
  await pass();
  expect(await titles()).toEqual(["Cinder"]);
  expect(autosave.isUntouched()).toBe(true);
  autosave.follow(renameStory(blank, "Snow"));
  await pass();
  expect([...(await titles())].sort()).toEqual(["Cinder", "Snow"]);
});

test("a copy that is opened again goes on being the copy of its story", async () => {
  const { story, autosave } = await openStory();
  const cinder = renameStory(story, "Cinder");
  autosave.follow(cinder);
  autosave.inFile(cinder, "Cinder.story.ts");
  await pass();
  autosave.begin(renameStory(newStory(), "Snow"));
  await pass();
  const [copy, ...rest] = await autosave.otherCopies();
  expect(copy.title).toBe("Cinder");
  expect(rest).toEqual([]);
  const read = readStory(copy.file);
  if (!read.ok) throw new Error(read.message);
  autosave.begin(read.story, { copy });
  expect(autosave.getState()).toMatchObject({
    inFile: "Cinder.story.ts",
    savedAt: copy.savedAt,
  });
  expect((await openStory()).story.title).toBe("Cinder");
  expect((await autosave.otherCopies()).map(({ title }) => title)).toEqual(["Snow"]);
  autosave.follow(renameStory(read.story, "Ash"));
  await pass();
  expect([...(await titles())].sort()).toEqual(["Ash", "Snow"]);
});

test("a browser that refuses has no other copies", async () => {
  const { autosave } = await openStory();
  vi.stubGlobal("indexedDB", undefined);
  expect(await autosave.otherCopies()).toEqual([]);
});

test("a story opens with what its author last looked at", async () => {
  const { story, autosave, screen } = await openStory();
  expect(screen).toBeNull();
  const wheel = { view: "wheel", tag: null };
  const text = { view: "text", tag: "tmara" };
  autosave.look(wheel);
  // Without a copy there is nothing to come back to.
  expect([localStorage.length, sessionStorage.length]).toEqual([0, 0]);
  autosave.follow(renameStory(story, "Cinder"));
  await pass();
  expect((await openStory()).screen).toMatchObject(wheel);
  autosave.look(text);
  expect((await openStory()).screen).toMatchObject(text);

  // A second tab starts with the same, and then each has its own.
  const other = await openAsNewTab();
  expect(other.screen).toMatchObject(text);
  other.autosave.look(wheel);
  other.back();
  expect((await openStory()).screen).toMatchObject(text);
});

test("another story has a screen of its own, and undo goes back to that of the one before", async () => {
  const { story, autosave } = await openStory();
  const first = renameStory(story, "Cinder");
  autosave.look({ view: "text", tag: null });
  autosave.follow(first);
  await pass();
  const second = renameStory(newStory(), "Ash");
  autosave.begin(second);
  autosave.follow(second);
  autosave.look({ view: "wheel", tag: null });
  await pass();
  // Both are kept in the same moment, so their order says nothing.
  const views = async () =>
    Object.fromEntries(
      (await readCopies()).map((copy) => [copy.title, autosave.screenOf(copy)?.view]),
    );
  expect(await views()).toEqual({ Ash: "wheel", Cinder: "text" });
  autosave.follow(first);
  autosave.look({ view: "ideas", tag: null });
  await pass();
  expect(await views()).toEqual({ Ash: "wheel", Cinder: "ideas" });
});

test("each story has its own angles of the wheel, whatever it is called", async () => {
  const { story, autosave } = await openStory();
  const { turns } = autosave;
  autosave.look({ view: "wheel", tag: null });
  const first = renameStory(story, "Cinder");
  autosave.follow(first);
  turns.set({ story: 30, unplaced: 40 });
  await pass();
  const second = renameStory(newStory(), "Cinder");
  autosave.begin(second);
  autosave.follow(second);
  // Nothing of the story before.
  expect(turns.get()).toEqual({ story: 0, unplaced: 0 });
  let told = 0;
  const stop = turns.subscribe(() => (told += 1));
  turns.set({ story: 200, unplaced: 0 });
  stop();
  expect(told).toBe(1);
  await pass();
  const before = autosave.getState();
  turns.set({ story: 210, unplaced: 0 });
  // It is no change that has to be saved.
  expect(autosave.getState()).toBe(before);
  const again = await openStory();
  expect(again.autosave.turns.get()).toEqual({ story: 210, unplaced: 0 });

  // Undo goes back to the first one, and its angles are back too, also under another name.
  autosave.follow(first);
  expect(turns.get()).toEqual({ story: 30, unplaced: 40 });
  autosave.follow(renameStory(first, "Snow"));
  await pass();
  expect(turns.get()).toEqual({ story: 30, unplaced: 40 });

  // And when it is opened from its copy.
  const [copy] = (await again.autosave.otherCopies()).filter(({ title }) => title === "Snow");
  const read = readStory(copy.file);
  if (!read.ok) throw new Error(read.message);
  again.autosave.look({ view: "wheel", tag: null });
  again.autosave.begin(read.story, { copy });
  expect(again.autosave.turns.get()).toEqual({ story: 30, unplaced: 40 });
  // A refresh finds them too, although the view is the same as before.
  const refreshed = await openStory();
  expect(refreshed.story.title).toBe("Snow");
  expect(refreshed.autosave.turns.get()).toEqual({ story: 30, unplaced: 40 });
});

test("where no copies are kept, the angles last as long as the page", async () => {
  const { story, autosave } = await openStory();
  autosave.choosePlace("off");
  autosave.look({ view: "wheel", tag: null });
  autosave.follow(renameStory(story, "Cinder"));
  autosave.turns.set({ story: 30, unplaced: 40 });
  expect(autosave.turns.get()).toEqual({ story: 30, unplaced: 40 });
  expect((await openStory()).autosave.turns.get()).toEqual({ story: 0, unplaced: 0 });
});

test("a page that closes before the first copy still comes back to its view", async () => {
  const { story, autosave } = await openStory();
  autosave.look({ view: "ideas", tag: null });
  autosave.follow(renameStory(story, "Cinder"));
  autosave.hurry();
  const again = await openStory();
  expect([again.story.title, again.screen?.view]).toEqual(["Cinder", "ideas"]);
});

test("the screen is kept only where copies are, and is deleted with them", async () => {
  const { story, autosave } = await openStory();
  autosave.choosePlace("tab");
  autosave.follow(renameStory(story, "Cinder"));
  await pass();
  autosave.look({ view: "text", tag: null });
  expect((await openStory()).screen?.view).toBe("text");
  expect(localStorage.getItem("plotty.screens")).toBeNull();

  autosave.choosePlace("off");
  autosave.look({ view: "ideas", tag: null });
  expect((await openStory()).screen?.view).toBe("text");

  autosave.choosePlace("browser");
  await pass();
  expect(localStorage.getItem("plotty.screens")).toContain("ideas");
  await deleteAll(autosave);
  autosave.look({ view: "wheel", tag: null });
  expect(localStorage.getItem("plotty.screens")).toBeNull();
  expect(sessionStorage.getItem("plotty.tab-screen")).toBeNull();
});

test("a damaged screen never touches the copy", async () => {
  const { story, autosave } = await openStory();
  autosave.look({ view: "text", tag: null });
  autosave.follow(renameStory(story, "Cinder"));
  await pass();
  const before = await readCopies();
  for (const nonsense of ["{", "[[[]]]", "null"]) {
    localStorage.setItem("plotty.screens", nonsense);
    sessionStorage.setItem("plotty.tab-screen", nonsense);
    const again = await openStory();
    expect([again.story.title, again.screen, again.problems]).toEqual(["Cinder", null, []]);
    expect(await readCopies()).toEqual(before);
  }
});

test("what is newer than the copy that was just kept still waits", async () => {
  const { story, autosave } = await openStory();
  const isPending = () => autosave.getState().isPending;
  autosave.follow(renameStory(story, "Cinder"));
  expect(isPending()).toBe(true);
  autosave.hurry();
  // The copy of the first change isn't written yet.
  autosave.follow(renameStory(story, "Cinder and Ash"));
  await pass(0);
  expect(isPending()).toBe(true);
  // The page may still be closing, so another one finds it already.
  expect(await titles()).toEqual(["Cinder and Ash"]);
  await pass();
  expect(await titles()).toEqual(["Cinder and Ash"]);
  expect(isPending()).toBe(false);
});

test("a failed copy waits, until trying again keeps it", async () => {
  const { story, autosave } = await openStory();
  const working = indexedDB;
  vi.stubGlobal("indexedDB", undefined);
  autosave.follow(renameStory(story, "Cinder"));
  await vi.advanceTimersByTimeAsync(1200);
  expect(autosave.getState()).toMatchObject({
    failed: { isFull: false },
    isPending: true,
  });
  expect(await autosave.retry()).toBe(false);
  vi.stubGlobal("indexedDB", working);
  const again = autosave.retry();
  await pass(0);
  expect(await again).toBe(true);
  expect(autosave.getState()).toMatchObject({ failed: null, isPending: false });
  expect(await titles()).toEqual(["Cinder"]);
});

describe("pictures", () => {
  const ONE = "data:image/png;base64,iVBORw0KGgo=";
  const OTHER = "data:image/webp;base64,UklGRg==";

  /** Mara with one picture and then another. */
  function withPictures(story: Story, images = [ONE, OTHER]): Story {
    const tagged = addTag(renameStory(story, "Cinder"), "Mara");
    if (!tagged.ok) throw new Error(tagged.problem);
    return images.reduce((now, image) => {
      const edit = addPicture(now, tagged.thing.id, { source: "Tall", image });
      if (!edit.ok) throw new Error(edit.problem);
      return edit.story;
    }, tagged.story);
  }

  /** From now on a copy with more images than this is refused. Gives a way back. */
  function limit(most: number) {
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { put } = IDBObjectStore.prototype;
    const spy = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(function (
      this: IDBObjectStore,
      copy: Copy,
    ) {
      if ((copy.images?.length ?? 0) > most) throw new DOMException("Full", "QuotaExceededError");
      return put.call(this, copy);
    });
    return () => spy.mockRestore();
  }

  test("two pictures of one tag come back, in the browser and in the tab", async () => {
    const { story, autosave } = await openStory();
    const full = withPictures(story);
    autosave.follow(full);
    await pass();
    expect((await openStory()).story).toEqual(full);
    autosave.choosePlace("tab");
    await pass();
    expect((await openStory()).story).toEqual(full);
  });

  test("without room for a picture the words are kept, and it is said which one isn't", async () => {
    const { story, autosave } = await openStory();
    const full = withPictures(story);
    const makeRoom = limit(1);
    autosave.follow(full);
    await pass();
    expect(autosave.getState()).toMatchObject({
      failed: null,
      leftOut: [full.pictures[1].id],
      isNews: false,
    });
    expect(autosave.wouldLose()).toBe(true);
    expect(await autosave.retry()).toBe(false);
    // Closing the page now would lose that one picture, and opening it says so.
    const later = await openStory();
    expect(later.story).toEqual({ ...full, pictures: [full.pictures[0]] });
    expect(later.problems).toMatchObject([
      { name: "Cinder", why: [{ thing: "A picture", result: "The picture was left out." }] },
    ]);

    makeRoom();
    expect(await autosave.retry()).toBe(true);
    expect(autosave.getState().leftOut).toEqual([]);
    expect(autosave.wouldLose()).toBe(false);
    const whole = await openStory();
    expect(whole.story).toEqual(full);
    expect(whole.problems).toEqual([]);
  });

  test("a file has the picture that the browser has no room for", async () => {
    const { story, autosave } = await openStory();
    const full = withPictures(story);
    limit(0);
    autosave.follow(full);
    // It tries with two pictures, with one and with none.
    expect(await autosave.retry()).toBe(false);
    expect(autosave.getState()).toMatchObject({ failed: null, leftOut: { length: 2 } });
    expect(autosave.wouldLose()).toBe(true);
    expect(isUnsaved(autosave.getState())).toBe(true);
    autosave.choosePlace("off");
    expect(isUnsaved(autosave.getState())).toBe(true);
    autosave.inFile(full, "cinder.story.ts");
    expect(autosave.wouldLose()).toBe(false);
    expect(isUnsaved(autosave.getState())).toBe(false);
  });

  test("a story goes to Trash only with all its pictures, also when a file has them", async () => {
    const { story, autosave } = await openStory();
    const full = withPictures(story);
    const makeRoom = limit(1);
    autosave.follow(full);
    await pass();
    autosave.inFile(full, "cinder.story.ts");
    expect(autosave.wouldLose()).toBe(false);
    const id = (await autosave.shelf()).books[0].id;
    expect(await autosave.moveToTrash([id])).toBeNull();
    expect((await autosave.inTrash()).books).toEqual([]);

    makeRoom();
    expect(await autosave.moveToTrash([id])).toEqual([id]);
    expect((await readCopies())[0].images).toHaveLength(2);
  });

  test("a browser that refuses for another reason isn't asked again for each picture", async () => {
    const { story, autosave } = await openStory();
    const put = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => {
      throw new DOMException("No", "UnknownError");
    });
    autosave.follow(withPictures(story));
    await pass();
    expect(autosave.getState()).toMatchObject({
      failed: { isFull: false },
      leftOut: [],
    });
    expect(
      put.mock.contexts.filter(
        (store) => store instanceof IDBObjectStore && store.name === "copies",
      ),
    ).toHaveLength(1);
  });

  test("what is kept in a hurry without its images gets those of the copy before it", async () => {
    const { story, autosave } = await openStory();
    const full = withPictures(story);
    autosave.follow(full);
    await pass();
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { setItem } = Storage.prototype;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
      this: Storage,
      key: string,
      words: string,
    ) {
      if (words.includes("base64")) throw new DOMException("Full", "QuotaExceededError");
      setItem.call(this, key, words);
    });
    // The page closes before the database has the last change.
    vi.spyOn(IDBObjectStore.prototype, "put").mockImplementationOnce(() => {
      throw new DOMException("Closed", "AbortError");
    });
    const last = renameStory(full, "Cinder and ash");
    autosave.follow(last);
    autosave.hurry();
    await vi.advanceTimersByTimeAsync(0);
    const again = await openStory();
    expect(again.problems).toEqual([]);
    expect(again.story).toEqual(last);
  });

  /** Closes the page with a story that only the last moment has, since the database did no more. */
  async function closeWith(
    story: Story,
    { follow, hurry }: Awaited<ReturnType<typeof openStory>>["autosave"],
  ) {
    const working = indexedDB;
    follow(story);
    vi.stubGlobal("indexedDB", undefined);
    hurry();
    await vi.advanceTimersByTimeAsync(0);
    vi.stubGlobal("indexedDB", working);
  }

  test("a picture without room, kept in a hurry, doesn't stop the story from opening", async () => {
    const { story, autosave } = await openStory();
    const full = withPictures(story);
    await closeWith(full, autosave);
    const makeRoom = limit(1);
    const waits = () => Object.keys(localStorage).filter((key) => /moment|left-out/.test(key));
    for (let times = 0; times < 2; times++) {
      // oxlint-disable-next-line no-await-in-loop -- a page opens after the one before it
      const again = await openStory();
      expect(again.story).toEqual(full);
      expect(again.problems).toEqual([]);
      // The picture waits in the other store, where the copy was.
      expect(waits()).toEqual([expect.stringMatching(/^plotty\.left-out\./)]);
    }

    const later = await openStory();
    const ash = renameStory(full, "Ash");
    later.autosave.follow(ash);
    await pass();
    expect(later.autosave.getState().leftOut).toEqual([full.pictures[1].id]);
    expect((await openStory()).story).toEqual(ash);
    makeRoom();
    expect(await later.autosave.retry()).toBe(true);
    expect(waits()).toEqual([]);
    expect((await openStory()).story).toEqual(ash);
    expect(await titles()).toEqual(["Ash"]);
  });

  test("a last moment that the database refuses waits, opens, and hides no other story", async () => {
    const { story, autosave } = await openStory();
    autosave.follow(renameStory(story, "Cinder"));
    await pass();
    const other: Copy = { ...(await readCopies())[0], id: "other", title: "Rain", writer: "other" };
    await keepCopy(other, null);
    await closeWith(renameStory(story, "Ash"), autosave);
    const put = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => {
      throw new DOMException("No", "UnknownError");
    });
    expect((await titles()).toSorted()).toEqual(["Ash", "Rain"]);
    expect((await openStory()).story.title).toBe("Ash");
    put.mockRestore();
    expect((await openStory()).story.title).toBe("Ash");
    expect((await titles()).toSorted()).toEqual(["Ash", "Rain"]);
  });

  test("a last moment that waits without its images opens with those of the copy before it", async () => {
    const { story, autosave } = await openStory();
    const full = withPictures(story);
    autosave.follow(full);
    autosave.inFile(full, "cinder.story.ts");
    await pass();
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { setItem } = Storage.prototype;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
      this: Storage,
      key: string,
      words: string,
    ) {
      if (words.includes("base64")) throw new DOMException("Full", "QuotaExceededError");
      setItem.call(this, key, words);
    });
    const last = renameStory(full, "Ash");
    await closeWith(last, autosave);
    vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => {
      throw new DOMException("No", "UnknownError");
    });
    const again = await openStory();
    expect(again.problems).toEqual([]);
    expect(again.story).toEqual(last);
    // The file has the story as it was before.
    expect(again.autosave.getState().inFile).toBeNull();
  });

  test("what is kept in a hurry without images also gets those that wait for room", async () => {
    const { story, autosave } = await openStory();
    const full = withPictures(story);
    await closeWith(full, autosave);
    const makeRoom = limit(1);
    const again = await openStory();
    expect(again.story).toEqual(full);
    makeRoom();
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { setItem } = Storage.prototype;
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(function (
      this: Storage,
      key: string,
      words: string,
    ) {
      if (words.includes("base64")) throw new DOMException("Full", "QuotaExceededError");
      setItem.call(this, key, words);
    });
    const ash = renameStory(full, "Ash");
    await closeWith(ash, again.autosave);
    const put = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => {
      throw new DOMException("No", "UnknownError");
    });
    expect((await openStory()).story).toEqual(ash);
    put.mockRestore();
    expect((await openStory()).story).toEqual(ash);
  });

  test("copies in the database open although the browser refuses the other store", async () => {
    const { story, autosave } = await openStory();
    autosave.follow(renameStory(story, "Cinder"));
    await pass();
    vi.stubGlobal(
      "localStorage",
      new Proxy(localStorage, {
        get() {
          throw new DOMException("No", "SecurityError");
        },
        ownKeys() {
          throw new DOMException("No", "SecurityError");
        },
      }),
    );
    expect(await titles()).toEqual(["Cinder"]);
    vi.unstubAllGlobals();
  });

  test("a copy that lacks pictures takes them over from what was kept in a hurry", async () => {
    const { story, autosave } = await openStory();
    const makeRoom = limit(1);
    const full = withPictures(story);
    autosave.follow(full);
    autosave.hurry();
    await pass();
    expect(autosave.getState().leftOut).toHaveLength(1);
    expect((await openStory()).story).toEqual(full);
    makeRoom();
  });

  test("what waits never brings back words older than those that were autosaved", async () => {
    const { story, autosave } = await openStory();
    const full = withPictures(story);
    await closeWith(full, autosave);
    const makeRoom = limit(1);
    const again = await openStory();
    const ash = renameStory(again.story, "Ash");
    again.autosave.follow(ash);
    await pass();
    expect(again.autosave.getState().leftOut).toHaveLength(1);
    expect((await openStory()).story).toEqual(ash);
    expect(await titles()).toEqual(["Ash"]);
    makeRoom();
  });

  test("closing asks once another tab has written the copy that had the pictures", async () => {
    const { story, autosave } = await openStory();
    const full = withPictures(story);
    autosave.follow(full);
    await pass();
    const other = await openStory();
    autosave.follow(renameStory(full, "Ash"));
    expect(autosave.wouldLose()).toBe(false);
    other.autosave.follow({ ...other.story, tags: [], pictures: [] });
    void other.autosave.retry();
    await vi.waitFor(() => expect(autosave.wouldLose()).toBe(true));
  });

  test("closing no longer asks once this tab has a whole copy of its own again", async () => {
    const { story, autosave } = await openStory();
    const full = withPictures(story);
    autosave.follow(full);
    await pass();
    const other = await openStory();
    other.autosave.follow(renameStory(full, "Rose"));
    void other.autosave.retry();
    autosave.follow(renameStory(full, "Ash"));
    await vi.waitFor(() => expect(autosave.wouldLose()).toBe(true));
    await deleteAll(autosave);
    await autosave.bringBack();
    autosave.follow(renameStory(full, "Snow"));
    expect(autosave.wouldLose()).toBe(false);
  });

  test("pictures that only a last moment has aren't safe until the database has them", async () => {
    const { story, autosave } = await openStory();
    const full = withPictures(story);
    autosave.follow(renameStory(story, "Cinder"));
    await pass();
    await closeWith(full, autosave);
    const put = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(() => {
      throw new DOMException("No", "UnknownError");
    });
    const again = await openStory();
    expect(again.story).toEqual(full);
    const ash = renameStory(full, "Ash");
    again.autosave.follow(ash);
    expect(again.autosave.wouldLose()).toBe(true);
    put.mockRestore();
    expect(await again.autosave.retry()).toBe(true);
    expect(again.autosave.wouldLose()).toBe(false);
    // It took the place that the one before was meant for, which waits no longer.
    expect(await titles()).toEqual(["Ash"]);
    expect((await openStory()).story).toEqual(ash);
  });

  test("a picture that the browser lacks is still lacking while copies go elsewhere", async () => {
    const { story, autosave } = await openStory();
    limit(1);
    autosave.follow(withPictures(story));
    await pass();
    autosave.choosePlace("off");
    autosave.choosePlace("browser");
    // The new copy isn't written yet.
    expect(autosave.getState().leftOut).toEqual([]);
    expect(autosave.wouldLose()).toBe(true);
    await pass();
    expect(autosave.wouldLose()).toBe(true);
  });

  test("a picture is also left out when the database says only later that it is full", async () => {
    const { story, autosave } = await openStory();
    const full = withPictures(story);
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { add, put } = IDBObjectStore.prototype;
    vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(function (
      this: IDBObjectStore,
      copy: Copy,
    ) {
      if ((copy.images?.length ?? 0) < 2) return put.call(this, copy);
      // It fails like any request does: the thing is there already.
      put.call(this, copy);
      const request = add.call(this, copy);
      Object.defineProperty(request, "error", {
        get: () => new DOMException("Full", "QuotaExceededError"),
        // The database writes its own reason there.
        set() {},
      });
      return request;
    });
    autosave.follow(full);
    await pass();
    await readCopies();
    expect(autosave.getState()).toMatchObject({ failed: null, leftOut: [full.pictures[1].id] });
  });

  test("closing warns until pictures that are new or back are in the browser", async () => {
    const { story, autosave } = await openStory();
    const full = withPictures(story);
    autosave.follow(full);
    expect(autosave.wouldLose()).toBe(true);
    await pass();
    expect(autosave.wouldLose()).toBe(false);
    // Words alone are kept in a hurry.
    autosave.follow(renameStory(full, "Ash"));
    expect(autosave.wouldLose()).toBe(false);

    // The pictures go with the tag, and Undo brings them back.
    autosave.follow(renameStory(story, "Cinder"));
    await pass();
    autosave.follow(full);
    expect(autosave.wouldLose()).toBe(true);
    await pass();
    expect(autosave.wouldLose()).toBe(false);
  });
});

test("what changes while the story is being secured is kept too, or is said to be lost", async () => {
  const { story, autosave } = await openStory();
  autosave.follow(renameStory(story, "One"));
  const securing = autosave.secure();
  autosave.follow(renameStory(story, "Two"));
  expect(await securing).toBe(true);
  expect(await titles()).toEqual(["Two"]);

  autosave.follow(renameStory(story, "Three"));
  const again = autosave.secure();
  const last = renameStory(story, "Four");
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const { put } = IDBObjectStore.prototype;
  vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(function (
    this: IDBObjectStore,
    row: unknown,
  ) {
    if (JSON.stringify(row).includes("Four")) throw new DOMException("Full", "QuotaExceededError");
    return put.call(this, row);
  });
  autosave.follow(last);
  expect(await again).toBe(false);
  expect(await titles()).toEqual(["Three"]);
});

/** The next step that writes to this store never ends by itself, as when the browser clears its data. */
function neverEnds(name: string) {
  // oxlint-disable-next-line unbound-method -- it is called with its own `this` below
  const begin = IDBDatabase.prototype.transaction;
  const spy = vi.spyOn(IDBDatabase.prototype, "transaction").mockImplementation(function (
    this: IDBDatabase,
    ...given
  ) {
    const transaction = begin.apply(this, given);
    if (transaction.mode !== "readwrite" || !transaction.objectStoreNames.contains(name)) {
      return transaction;
    }
    spy.mockRestore();
    const goOn = () => {
      transaction.objectStore(name).count().onsuccess = goOn;
    };
    goOn();
    return transaction;
  });
}

/** Lets the database take its turns while a store is busy and can't be read. */
async function takeTurns() {
  for (let turns = 0; turns < 200; turns++) {
    // oxlint-disable-next-line no-await-in-loop -- one turn after another
    await vi.advanceTimersByTimeAsync(0);
    // oxlint-disable-next-line no-await-in-loop -- one turn after another
    await indexedDB.databases();
  }
}

test("a copy that the browser never finishes is a failure, and the next change is kept", async () => {
  const { story, autosave } = await openStory();
  neverEnds("copies");
  autosave.follow(renameStory(story, "Ash"));
  await vi.advanceTimersByTimeAsync(1200);
  await takeTurns();
  await vi.advanceTimersByTimeAsync(29_000);
  expect(autosave.getState()).toMatchObject({ failed: null, isPending: true });
  await vi.advanceTimersByTimeAsync(1000);
  await takeTurns();
  expect(autosave.getState()).toMatchObject({ isPending: true, savedAt: null });
  expect(autosave.getState().failed).not.toBeNull();
  // It was taken back, so it can't appear later as if another tab had written it.
  expect(await titles()).toEqual([]);

  autosave.follow(renameStory(story, "Cinder"));
  await pass();
  expect(autosave.getState()).toMatchObject({ failed: null, isPending: false });
  expect(await titles()).toEqual(["Cinder"]);
});

test("steps of Undo that the browser never finishes don't keep the next change waiting", async () => {
  const { story, autosave } = await openStory();
  neverEnds("steps");
  autosave.follow(renameStory(story, "Ash"));
  await pass();
  autosave.follow(renameStory(story, "Cinder"));
  await pass();
  expect(await titles()).toEqual(["Ash"]);
  await vi.advanceTimersByTimeAsync(30_000);
  await pass();
  expect(await titles()).toEqual(["Cinder"]);
  expect(autosave.getState()).toMatchObject({ failed: null, unkept: 0, isPending: false });
});
