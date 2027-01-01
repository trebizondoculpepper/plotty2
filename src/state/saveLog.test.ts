// @vitest-environment jsdom
import { deleteAll } from "../testing/deleteAll.ts";
import { IDBFactory, IDBObjectStore } from "fake-indexeddb";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { addPicture } from "../model/pictures.ts";
import { newStory, renameStory, type Story } from "../model/story.ts";
import { deleteCopiesOf, readCopies } from "../storage/copies.ts";
import { deleteSaves, isSave, keepSaves, readSaves, type Save } from "../storage/saves.ts";
import { detailsOf } from "../reports/details.ts";
import { openStory, type Autosave } from "./autosave.ts";
import { SaveLog } from "./saveLog.ts";

beforeEach(() => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"], now: 1_000_000 });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
});

/** What came of saving, without anything else that was done. */
const savesOf = async (autosave: Autosave) => (await autosave.entries()).filter(isSave);

/** Changes the story, and waits until it is saved or refused. */
async function change(autosave: Autosave, story: Story) {
  autosave.follow(story);
  await vi.advanceTimersByTimeAsync(1200);
  for (let { isPending, failed } = autosave.getState(); isPending && !failed;) {
    // oxlint-disable-next-line no-await-in-loop -- the database takes one step after another
    await readCopies();
    ({ isPending, failed } = autosave.getState());
  }
  await savesOf(autosave);
}

/** Each as "browser saved", the newest first. */
const words = async (autosave: Autosave) =>
  (await savesOf(autosave)).map(({ to, outcome }) => `${to} ${outcome}`);

/** From now on the copies are refused, and nothing else. Gives a way back. */
function refuse(reason: string) {
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const { put } = IDBObjectStore.prototype;
  const spy = vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(function (
    this: IDBObjectStore,
    value: unknown,
  ) {
    if (this.name === "copies") throw new DOMException("secret words", reason);
    return put.call(this, value);
  });
  return () => spy.mockRestore();
}

test("each save is listed with its time and outcome, also after a refresh", async () => {
  const { story, autosave } = await openStory();
  expect(await words(autosave)).toEqual([]);
  await change(autosave, renameStory(story, "Cinder"));
  const accept = refuse("QuotaExceededError");
  await change(autosave, renameStory(story, "Ash"));
  accept();
  const saves = await savesOf(autosave);
  expect(saves.map(({ at }) => at)).toEqual([1_002_400, 1_001_200]);
  expect(await words(autosave)).toEqual(["browser full", "browser saved"]);

  const again = await openStory();
  expect(await savesOf(again.autosave)).toEqual(saves);
  expect(again.autosave.getState().savedAt).toBe(saves[1].at);
});

test("nothing of the story or of a raw error is in it", async () => {
  const { story, autosave } = await openStory();
  refuse("UnknownError");
  const cinder = renameStory(story, "Cinder");
  await change(autosave, cinder);
  autosave.inFile(cinder, "cinder.story.ts");
  await vi.advanceTimersByTimeAsync(0);
  const saves = await savesOf(autosave);
  expect(await words(autosave)).toContain("browser refused");
  expect(JSON.stringify(saves)).not.toMatch(/cinder|secret/i);
  const [filed, refused] = ["saved", "refused"].map((outcome) => {
    const save = saves.find((each) => each.outcome === outcome);
    if (!save) throw new Error(`Nothing was ${outcome}`);
    return save;
  });
  const keys = ["at", "id", "outcome", "story", "to"];
  expect(Object.keys(filed).toSorted()).toEqual(keys);
  // What failed has what helps to find out why, also after a refresh.
  expect(Object.keys(refused).toSorted()).toEqual(["at", "details", ...keys.slice(1)]);
  expect(refused.details?.text).toMatch(/^Code: browser-refused\nOperation: autosave\n/);
  expect(await readSaves(refused.story)).toContainEqual(refused);
});

test("saving to a file is in it, whether the browser could make one or not", async () => {
  const { story, autosave } = await openStory();
  autosave.choosePlace("off");
  autosave.notInFile(detailsOf({ operation: "save to a file" }));
  vi.advanceTimersByTime(1000);
  autosave.inFile(story, "a.story.ts");
  expect(await words(autosave)).toEqual(["download saved", "download refused"]);
  // With autosave off, only this page knows.
  expect(await words((await openStory()).autosave)).toEqual([]);
});

test("a copy without room for a picture is listed as that, and stays so", async () => {
  const { story, autosave } = await openStory();
  const [{ id }] = story.chapters;
  const full = addPicture(story, id, { source: "", image: "data:image/png;base64,iVBORw0KGgo=" });
  if (!full.ok) throw new Error(full.problem);
  // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
  const { put } = IDBObjectStore.prototype;
  vi.spyOn(IDBObjectStore.prototype, "put").mockImplementation(function (
    this: IDBObjectStore,
    value: { images?: readonly unknown[] },
  ) {
    if (value.images?.length) throw new DOMException("Full", "QuotaExceededError");
    return put.call(this, value);
  });
  await change(autosave, full.story);
  expect(await words(autosave)).toEqual(["browser partly"]);
  const [save] = await savesOf(autosave);
  expect(save.details?.text).toMatch(/^Code: browser-full\nOperation: autosave pictures\n/);
  // That the copy is there, as it is when it opens again, doesn't change what is known of it.
  await keepSaves([{ ...save, outcome: "saved" }]);
  expect(await readSaves(save.story)).toEqual([save]);
});

test("with this tab only, no other tab knows, until the browser keeps the story", async () => {
  const { story, autosave } = await openStory();
  autosave.choosePlace("tab");
  await change(autosave, renameStory(story, "Cinder"));
  const [{ story: id }] = await savesOf(autosave);
  expect(await words((await openStory()).autosave)).toEqual(["tab saved"]);
  const own = Object.entries(sessionStorage);
  sessionStorage.clear();
  expect(await readSaves(id)).toEqual([]);
  for (const [key, value] of own) sessionStorage.setItem(key, String(value));

  vi.advanceTimersByTime(1000);
  autosave.choosePlace("browser");
  await change(autosave, renameStory(story, "Ash"));
  sessionStorage.clear();
  expect((await readSaves(id)).filter(isSave).map(({ to }) => to)).toContain("tab");
});

test("a copy from before there was a list is its first entry", async () => {
  const { story, autosave } = await openStory();
  await change(autosave, renameStory(story, "Cinder"));
  const saves = await savesOf(autosave);
  await deleteSaves([]);
  expect(await savesOf((await openStory()).autosave)).toEqual(saves);
});

test("each story has its own, and goes with its copy", async () => {
  const { story, autosave } = await openStory();
  await change(autosave, renameStory(story, "Cinder"));
  const [first] = await savesOf(autosave);
  vi.advanceTimersByTime(1000);
  autosave.begin(renameStory(newStory(), "Rain"));
  await change(autosave, renameStory(newStory(), "Fog"));
  const others = await savesOf(autosave);
  expect(others.map((save) => save.story)).not.toContain(first.story);

  expect(await readSaves(first.story)).toEqual([first]);
  await deleteAll(autosave);
  expect(await savesOf(autosave)).toEqual([]);
  expect(await readSaves(first.story)).toEqual([]);

  // A copy that is gone in another way takes its own along when the page opens next.
  await keepSaves([first]);
  await deleteCopiesOf((await readCopies()).map((each) => each.id));
  await openStory().then((opened) => savesOf(opened.autosave));
  expect(await readSaves(first.story)).toEqual([]);
});

test("two tabs with one story go on apart, and both keep what they had in common", async () => {
  const first = await openStory();
  await change(first.autosave, renameStory(first.story, "Both"));
  sessionStorage.clear();
  const second = await openStory();
  await change(second.autosave, renameStory(second.story, "Second"));
  await change(first.autosave, renameStory(first.story, "First"));
  const [mine, others] = [await savesOf(first.autosave), await savesOf(second.autosave)];
  expect(mine[0].story).not.toBe(others[0].story);
  expect(mine).toHaveLength(2);
  expect(others).toHaveLength(2);
  expect(await readSaves(others[0].story)).toHaveLength(2);
  expect(mine[1].at).toBe(others[1].at);
});

test("what one of two tabs did after they went apart is only in its own list", async () => {
  const first = await openStory();
  first.autosave.did("Both.");
  await change(first.autosave, renameStory(first.story, "Both"));
  sessionStorage.clear();
  const second = await openStory();
  vi.advanceTimersByTime(1000);
  first.autosave.did("Mine.");
  second.autosave.did("Theirs.");
  await change(first.autosave, renameStory(first.story, "First"));
  await change(second.autosave, renameStory(second.story, "Second"));
  const deeds = async ({ autosave }: { autosave: Autosave }) =>
    (await autosave.entries()).flatMap((entry) => ("words" in entry ? [entry.words] : []));
  expect(await deeds(first)).toEqual(["Mine.", "Both."]);
  expect(await deeds(second)).toEqual([
    "The story changed in another tab too, and is a story of its own from here on.",
    "Theirs.",
    "Both.",
  ]);
  const [{ story }] = await savesOf(first.autosave);
  expect(JSON.stringify(await readSaves(story))).not.toContain("Theirs.");
});

test("a request to a service goes along with the story that goes on from it", async () => {
  const asked = { operation: "picture", model: null, count: 1, width: null, height: null } as const;
  const result = { outcome: "succeeded", reason: null, request: null, tokens: null } as const;
  const first = await openStory();
  first.autosave.asking(asked)()({ ...result, cost: 1 });
  await change(first.autosave, renameStory(first.story, "Both"));
  sessionStorage.clear();
  const second = await openStory();
  vi.advanceTimersByTime(1000);
  first.autosave.asking(asked)()({ ...result, cost: 2 });
  second.autosave.asking(asked)()({ ...result, cost: 3 });
  const end = second.autosave.asking(asked)();
  await change(first.autosave, renameStory(first.story, "First"));
  await change(second.autosave, renameStory(second.story, "Second"));
  // It was asked before they went apart, and ended after it.
  end({ ...result, cost: 4 });
  const costs = async ({ autosave }: { autosave: Autosave }) => {
    const shown = (await autosave.entries()).flatMap((each) => ("cost" in each ? [each.cost] : []));
    const [{ story }] = await savesOf(autosave);
    const kept = (await readSaves(story)).flatMap((each) => ("cost" in each ? [each.cost] : []));
    expect(kept.toSorted((a, b) => Number(a) - Number(b))).toEqual(
      shown.toSorted((a, b) => Number(a) - Number(b)),
    );
    return shown.toSorted((a, b) => Number(a) - Number(b));
  };
  expect(await costs(first)).toEqual([1, 2]);
  expect(await costs(second)).toEqual([1, 3, 4]);
});

test("what is undone is marked wherever it is kept, also after two tabs went apart", async () => {
  const first = await openStory();
  const id = first.autosave.did("Both.");
  await change(first.autosave, renameStory(first.story, "Both"));
  sessionStorage.clear();
  const second = await openStory();
  vi.advanceTimersByTime(1000);
  await change(first.autosave, renameStory(first.story, "First"));
  await change(second.autosave, renameStory(second.story, "Second"));
  const marks = async ({ autosave }: { autosave: Autosave }) =>
    (await autosave.entries()).flatMap((entry) =>
      "words" in entry && !entry.words.startsWith("The story changed in another tab")
        ? [entry.isUndone ?? false]
        : [],
    );
  // One of them has a copy of its own, in which the entry has another id.
  for (const each of [first, second]) each.autosave.didUndo(id, true);
  expect([await marks(first), await marks(second)]).toEqual([[true], [true]]);
  first.autosave.didUndo(id, false);
  expect([await marks(first), await marks(second)]).toEqual([[false], [true]]);

  second.autosave.choosePlace("tab");
  const own = second.autosave.did("Here.");
  second.autosave.didUndo(own, true);
  expect(await marks(second)).toEqual([true, true]);
});

test("that also holds for what was only kept in the tab before", async () => {
  const first = await openStory();
  await change(first.autosave, renameStory(first.story, "Both"));
  sessionStorage.clear();
  const second = await openStory();
  vi.advanceTimersByTime(1000);
  await change(first.autosave, renameStory(first.story, "First"));
  second.autosave.choosePlace("tab");
  second.autosave.did("Theirs.");
  second.autosave.choosePlace("browser");
  await change(second.autosave, renameStory(second.story, "Second"));
  const [mine] = await savesOf(first.autosave);
  const [other] = await savesOf(second.autosave);
  expect(other.story).not.toBe(mine.story);
  expect(JSON.stringify(await readSaves(mine.story))).not.toContain("Theirs.");
  expect(JSON.stringify(await readSaves(other.story))).toContain("Theirs.");
});

test("two tabs that opened a story later both keep all that came before", async () => {
  const before = await openStory();
  await change(before.autosave, renameStory(before.story, "One"));
  await change(before.autosave, renameStory(before.story, "Two"));
  const past = (await savesOf(before.autosave)).map(({ at }) => at);
  sessionStorage.clear();
  const first = await openStory();
  sessionStorage.clear();
  const second = await openStory();
  await change(first.autosave, renameStory(first.story, "First"));
  await change(first.autosave, renameStory(first.story, "First again"));
  await change(second.autosave, renameStory(second.story, "Second"));
  const [mine, others] = [await savesOf(first.autosave), await savesOf(second.autosave)];
  expect(mine.slice(2).map(({ at }) => at)).toEqual(past);
  expect(others.slice(1).map(({ at }) => at)).toEqual(past);
  // With the entry that says that they went apart.
  expect(await readSaves(others[0].story)).toHaveLength(4);
});

test("a last moment that goes on apart keeps what the two had in common", async () => {
  const before = await openStory();
  await change(before.autosave, renameStory(before.story, "One"));
  await change(before.autosave, renameStory(before.story, "Two"));
  const past = (await savesOf(before.autosave)).map(({ at }) => at);
  sessionStorage.clear();
  const first = await openStory();
  sessionStorage.clear();
  const second = await openStory();
  await change(first.autosave, renameStory(first.story, "First"));
  // The page closes before the database has it.
  const working = indexedDB;
  second.autosave.follow(renameStory(second.story, "Second"));
  vi.stubGlobal("indexedDB", undefined);
  second.autosave.hurry();
  await vi.advanceTimersByTimeAsync(0);
  vi.stubGlobal("indexedDB", working);
  const again = await openStory();
  expect(again.story.title).toBe("Second");
  expect((await savesOf(again.autosave)).slice(1).map(({ at }) => at)).toEqual(past);
});

test("nonsense and a browser without a database do no harm", async () => {
  const save: Save = { id: "a", story: "s", at: 1, to: "browser", outcome: "saved" };
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- a wrong one on purpose
  await keepSaves([save, { ...save, id: "b", outcome: "eaten" } as unknown as Save]);
  sessionStorage.setItem("plotty.tab-saves", '[{"id": 1}, null]');
  expect(await readSaves("s")).toEqual([save]);
  sessionStorage.setItem("plotty.tab-saves", "{");
  expect(await readSaves("s")).toEqual([save]);

  vi.stubGlobal("indexedDB", undefined);
  const log = new SaveLog();
  log.add(save, "browser");
  expect(await log.of("s")).toEqual([save]);
});

test("what was done stands between the saves, also after a refresh", async () => {
  const { story, autosave } = await openStory();
  await change(autosave, renameStory(story, "Cinder"));
  await vi.advanceTimersByTimeAsync(10);
  autosave.did("The scene “Ash” was added.");
  await vi.advanceTimersByTimeAsync(10);
  autosave.did("A story couldn’t be opened from a file.", { isDone: false });
  await change(autosave, renameStory(story, "Snow"));
  const entries = await autosave.entries();
  expect(entries.map((entry) => ("words" in entry ? entry.words : entry.outcome))).toEqual([
    "saved",
    "A story couldn’t be opened from a file.",
    "The scene “Ash” was added.",
    "saved",
  ]);
  expect(await (await openStory()).autosave.entries()).toEqual(entries);
});

test("an entry whose details aren’t what they should be is left out", async () => {
  const save: Save = { id: "a", story: "one", at: 1, to: "browser", outcome: "full" };
  const details = detailsOf({ operation: "autosave", reason: "browser-full" });
  await keepSaves([
    { ...save, details },
    Object.assign({ ...save, id: "b" }, { details: { ...details, text: 3 } }),
  ]);
  expect(await readSaves("one")).toEqual([{ ...save, details }]);
});
