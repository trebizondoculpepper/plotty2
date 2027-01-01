// @vitest-environment jsdom
import { IDBFactory } from "fake-indexeddb";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { newStory, renameStory } from "../model/story.ts";
import type { Asked, Result } from "../storage/attempts.ts";
import { readSaves } from "../storage/saves.ts";
import { writeStory } from "../storage/writeStory.ts";
import { openStory, type Autosave } from "./autosave.ts";
import { rowsOf } from "./historyRows.ts";

beforeEach(() => {
  vi.stubGlobal("indexedDB", new IDBFactory());
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date", "performance"] });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
});

const ASKED: Asked = {
  operation: "picture",
  model: "openai/gpt-image-1",
  count: 1,
  width: 1024,
  height: 768,
};
const MADE: Result = {
  outcome: "succeeded",
  reason: null,
  request: "gen-1767229392-aB3",
  tokens: 1290,
  cost: 0.04,
};
const FAILED: Result = {
  ...{ outcome: "failed", reason: "offline", request: null, tokens: null, cost: null },
};
const attemptsOf = async (autosave: Autosave) =>
  (await autosave.entries()).filter((entry) => "attempt" in entry);

test("each try is an entry with its number and how long it took, and is never counted as one", async () => {
  const { autosave } = await openStory();
  const begin = autosave.asking(ASKED);
  const first = begin();
  vi.advanceTimersByTime(1500);
  first(FAILED);
  begin()(FAILED);
  const third = begin();
  vi.advanceTimersByTime(300);
  third(MADE);
  // Another request begins again with 1.
  autosave.asking(ASKED)()({ ...FAILED, outcome: "cancelled", reason: null });

  const found = await attemptsOf(autosave);
  expect(
    found.map(({ attempt, outcome, reason, took }) => [attempt, outcome, reason, took]),
  ).toEqual(
    expect.arrayContaining([
      [1, "failed", "offline", 1500],
      [2, "failed", "offline", 0],
      [3, "succeeded", null, 300],
      [1, "cancelled", null, 0],
    ]),
  );
  expect(rowsOf(await autosave.entries()).filter(({ entry }) => "attempt" in entry)).toHaveLength(
    4,
  );
  // It is in the browser too, and not only on this page.
  expect(await readSaves(found[0].story)).toEqual(expect.arrayContaining([...found]));
});

test("an answer that comes after it was cancelled changes nothing", async () => {
  const { autosave } = await openStory();
  const end = autosave.asking(ASKED)();
  end({ ...FAILED, outcome: "cancelled", reason: null });
  end(MADE);
  expect((await attemptsOf(autosave)).map(({ outcome }) => outcome)).toEqual(["cancelled"]);
});

test("it belongs to the story that it was asked for, also when another is open by then", async () => {
  const { story, autosave } = await openStory();
  const named = renameStory(story, "Cinder");
  autosave.follow(named);
  const end = autosave.asking(ASKED)();
  const other = renameStory(newStory(), "Ash");
  autosave.begin(other, { file: "ash.story.ts" });
  end(MADE);
  expect(await attemptsOf(autosave)).toEqual([]);
  // Undo leads back to the first one.
  autosave.follow(named);
  expect(await attemptsOf(autosave)).toHaveLength(1);
});

test("whoever looks at History hears of it, although the story didn’t change", async () => {
  const { autosave } = await openStory();
  const seen: unknown[] = [];
  const before = autosave.getState();
  const stop = autosave.subscribe(() => seen.push(autosave.getState()));
  autosave.asking(ASKED)()(MADE);
  stop();
  expect(seen).toHaveLength(1);
  expect(seen[0]).not.toBe(before);
});

test("only the fields of the list are kept, and nothing that could be a text or a key", async () => {
  const { story, autosave } = await openStory();
  const secret = "sk-or-v1-0123456789abcdef";
  // What an answer of a service could have, passed along by mistake.
  const asked = { ...ASKED, model: `openai/x ${secret}`, prompt: "Mara has red hair", width: -1 };
  const result = {
    ...MADE,
    ...{ request: secret, cost: Number.NaN, tokens: 1.5 },
    ...{ headers: { Authorization: secret }, raw: "Mara" },
  };
  autosave.asking(asked)()(result);
  const [kept] = await attemptsOf(autosave);
  expect(Object.keys(kept).toSorted((a, b) => a.localeCompare(b))).toEqual(
    ["at", "attempt", "cost", "count", "height", "id", "model", "operation", "outcome", "reason"]
      .concat(["request", "story", "tokens", "took", "width"])
      .toSorted((a, b) => a.localeCompare(b)),
  );
  expect(kept).toMatchObject({ model: null, request: null, cost: null, tokens: null, width: null });
  expect(JSON.stringify(kept)).not.toMatch(/sk-or|Mara/);
  // The story, its file and its copies know nothing of it.
  expect(writeStory(story, true)).not.toMatch(/gpt-image|attempt/);
});
