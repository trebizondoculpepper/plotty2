// @vitest-environment jsdom
import { deleteAll } from "../testing/deleteAll.ts";
import { IDBFactory } from "fake-indexeddb";
import { afterEach, beforeEach, describe, expect, test, vi } from "vite-plus/test";
import { newStory, renameStory } from "../model/story.ts";
import { detailsOf } from "../reports/details.ts";
import { readCopies } from "../storage/copies.ts";
import { isUnsaved, openStory, type AutosavePlace } from "./autosave.ts";
import { changeStory, newHistory } from "./history.ts";
import { SaveReminder } from "./saveReminder.ts";

beforeEach(() => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date", "performance"] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
});

const SECOND = 1000;
const MINUTE = 60 * SECOND;

/** Lets the time pass, and the database do its work. */
async function pass(time: number) {
  await vi.advanceTimersByTimeAsync(time);
  for (let turns = 0; turns < 12; turns++) {
    // oxlint-disable-next-line no-await-in-loop -- one turn after another
    await readCopies().catch(() => []);
  }
}

/** A page with a story, its copies and the reminder. */
async function open(place: AutosavePlace) {
  const { story, autosave } = await openStory();
  if (place !== "browser") autosave.choosePlace(place);
  const reminder = new SaveReminder(autosave);
  const stop = reminder.start();
  let history = newHistory(story);
  let edits = 0;
  const change = () => {
    edits += 1;
    history = changeStory(history, (now) => renameStory(now, `Cinder ${edits}`), Date.now(), true);
    autosave.follow(history.story, history);
  };
  return {
    autosave,
    change,
    stop,
    now: () => history.story,
    isDue: reminder.getState,
    dismiss: reminder.dismiss,
    /** Changes something twice a minute for so many minutes. */
    async write(minutes: number) {
      for (let half = 0; half < minutes * 2; half++) {
        change();
        // oxlint-disable-next-line no-await-in-loop -- one change after another
        await pass(30 * SECOND);
      }
    },
  };
}

const show = (state: DocumentVisibilityState) => {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
  document.dispatchEvent(new Event("visibilitychange"));
};

test("it comes after ten minutes of changes, and not before", async () => {
  const page = await open("off");
  // Nothing has changed yet, so no time counts.
  await pass(20 * MINUTE);
  await page.write(9.5);
  await pass(29 * SECOND);
  expect(page.isDue()).toBe(false);
  await pass(SECOND);
  expect(page.isDue()).toBe(true);
});

test("a pause counts for a minute, and the next change goes on", async () => {
  const page = await open("off");
  await page.write(8);
  // Half a minute of this pause has passed already.
  await pass(3 * 60 * MINUTE);
  expect(page.isDue()).toBe(false);
  page.change();
  await pass(3 * 60 * MINUTE);
  expect(page.isDue()).toBe(false);
  page.change();
  await pass(29 * SECOND);
  expect(page.isDue()).toBe(false);
  await pass(SECOND);
  expect(page.isDue()).toBe(true);
});

test("nothing counts while the tab is hidden, until the next change", async () => {
  const page = await open("off");
  await page.write(9.5);
  show("hidden");
  await pass(5 * MINUTE);
  show("visible");
  await pass(5 * MINUTE);
  expect(page.isDue()).toBe(false);
  page.change();
  await pass(30 * SECOND);
  expect(page.isDue()).toBe(true);
});

test.each(["browser", "tab"] as const)(
  "changes that are kept in the %s are none",
  async (place) => {
    const page = await open(place);
    await page.write(25);
    expect(page.isDue()).toBe(false);
  },
);

describe("a save", () => {
  test("as a file takes it away, and the ten minutes begin again", async () => {
    const page = await open("off");
    await page.write(10);
    expect(page.isDue()).toBe(true);
    page.autosave.inFile(page.now(), "Cinder.story.ts");
    expect(page.isDue()).toBe(false);
    await page.write(9.5);
    expect(page.isDue()).toBe(false);
    await page.write(0.5);
    expect(page.isDue()).toBe(true);
  });

  test("that the browser couldn't make is none", async () => {
    const page = await open("off");
    await page.write(9.5);
    page.autosave.notInFile(detailsOf({ operation: "save to a file", reason: "browser-refused" }));
    await page.write(0.5);
    expect(page.isDue()).toBe(true);
  });

  test("in My Stories or by turning autosave on takes it away", async () => {
    const page = await open("off");
    await page.write(10);
    await page.autosave.saveVersion();
    expect(page.isDue()).toBe(false);
    await page.write(10);
    expect(page.isDue()).toBe(true);
    page.autosave.choosePlace("browser");
    await pass(SECOND);
    expect(page.isDue()).toBe(false);
  });

  test("of an older state begins it again", async () => {
    const page = await open("off");
    await page.write(9.5);
    const before = page.now();
    page.change();
    page.autosave.inFile(before, "Cinder.story.ts");
    await pass(30 * SECOND);
    expect(page.isDue()).toBe(false);
    await page.write(9);
    expect(page.isDue()).toBe(false);
    await page.write(0.5);
    expect(page.isDue()).toBe(true);
  });
});

test("closed, it stays away until changes after the next save", async () => {
  const page = await open("off");
  await page.write(10);
  page.dismiss();
  expect(page.isDue()).toBe(false);
  await page.write(30);
  expect(page.isDue()).toBe(false);
  page.autosave.inFile(page.now(), "Cinder.story.ts");
  await page.write(10);
  expect(page.isDue()).toBe(true);
});

test("a failure is told at once and not twice, and its tries count for nothing", async () => {
  const page = await open("browser");
  const working = indexedDB;
  vi.stubGlobal("indexedDB", undefined);
  await page.write(12);
  expect(page.autosave.getState().failed).not.toBeNull();
  expect(page.isDue()).toBe(false);
  // That warning goes with autosave, and what it was about is still true.
  page.autosave.choosePlace("off");
  expect(page.isDue()).toBe(true);
  vi.stubGlobal("indexedDB", working);
  page.autosave.choosePlace("browser");
  await pass(SECOND);
  expect(page.isDue()).toBe(false);
});

test("each story has its own time, and opening one is no change", async () => {
  const page = await open("off");
  await page.write(9.5);
  const first = page.now();
  const other = renameStory(newStory(), "Ash");
  page.autosave.begin(other);
  page.autosave.follow(other);
  await pass(5 * MINUTE);
  expect(page.isDue()).toBe(false);
  page.autosave.follow(first);
  await pass(5 * MINUTE);
  expect(page.isDue()).toBe(false);
  await page.write(0.5);
  expect(page.isDue()).toBe(true);
});

test("a save of one story leaves the time of another", async () => {
  const page = await open("off");
  await page.write(9.5);
  const first = page.now();
  const other = renameStory(newStory(), "Ash");
  page.autosave.begin(other);
  page.autosave.follow(other);
  page.autosave.choosePlace("browser");
  page.autosave.follow(renameStory(other, "Ash and snow"));
  await pass(5 * SECOND);
  expect(page.autosave.getState().saves).toBeGreaterThan(0);
  page.autosave.choosePlace("off");
  page.autosave.follow(first);
  await pass(5 * MINUTE);
  expect(page.isDue()).toBe(false);
  await page.write(0.5);
  expect(page.isDue()).toBe(true);
});

test("it ends with the page", async () => {
  const page = await open("off");
  page.change();
  page.stop();
  await page.write(12);
  expect(page.isDue()).toBe(false);
});

test("a story whose copies were deleted is unsaved until it is kept again", async () => {
  const page = await open("browser");
  const { autosave } = page;
  const isNowhere = () => isUnsaved(autosave.getState());
  // A blank one is no loss.
  await deleteAll(autosave);
  expect(isNowhere()).toBe(false);
  page.change();
  await pass(2 * SECOND);
  expect(isNowhere()).toBe(false);
  await deleteAll(autosave);
  expect(isNowhere()).toBe(true);
  // Nothing waits, so that it isn't kept behind the author's back.
  expect(autosave.getState().isPending).toBe(false);
  page.change();
  await autosave.bringBack();
  await pass(2 * SECOND);
  expect(isNowhere()).toBe(false);

  await deleteAll(autosave);
  autosave.inFile(page.now(), "Cinder.story.ts");
  expect(isNowhere()).toBe(false);
});
