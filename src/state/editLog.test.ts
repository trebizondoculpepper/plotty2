import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { newStory, renameStory, type Story } from "../model/story.ts";
import { EditLog } from "./editLog.ts";
import {
  changeStory,
  newHistory,
  ofThisBook,
  redo,
  replaceStory,
  restoredHistory,
  undo,
  type History,
} from "./history.ts";
import { entriesOf, keepEntries } from "./stepEntries.ts";
import type { Turn } from "./useStory.ts";

beforeEach(() => void vi.useFakeTimers({ now: 1_000_000 }));
afterEach(() => void vi.useRealTimers());

/** A story that is edited by its title, and the entries as "1000: Ash to Snow". */
function edited() {
  const entries: string[] = [];
  /** The words of those that are marked. */
  const undone = new Set<string>();
  const log = new EditLog({
    add: (words, { at }) => {
      entries.push(`${at - 1_000_000}: ${words}`);
      return words;
    },
    mark: (id, isUndone) => {
      if (isUndone) undone.add(id);
      else undone.delete(id);
    },
    wordsFor: (before, after, manner) => `${before.title} to ${after.title}, ${manner}`,
  });
  let history = newHistory(newStory("Ash"));
  const go = (next: History, turn: Turn | null = null) => {
    history = next;
    log.follow({ story: history.story, before: history.past.at(-1) ?? null, turn });
  };
  go(history);
  return {
    entries,
    marked: () => [...undone],
    log,
    rename: (title: string) =>
      go(changeStory(history, (story) => renameStory(story, title), Date.now())),
    replace: (story: Story) => go(replaceStory(history, story)),
    /** Opens the first story again, as its copy gives it: equal, and not the same. */
    reopen: () => {
      const { stories } = ofThisBook(undo(history));
      const again = stories.map((story) => ({ ...story }));
      stories.forEach((story, i) => keepEntries(again[i], entriesOf(story)));
      const own = restoredHistory(again, again.length - 1);
      go(replaceStory(history, own.story, own));
      return own;
    },
    undo: () => {
      const before = history.story;
      const next = undo(history);
      go(next, { how: "Undone", before, after: next.story });
    },
    redo: () => {
      const before = history.story;
      const next = redo(history);
      go(next, { how: "Redone", before, after: next.story });
    },
  };
}

test("changes that follow each other fast are one entry, with the time of the last", () => {
  const { entries, rename } = edited();
  rename("S");
  vi.advanceTimersByTime(300);
  rename("Sn");
  vi.advanceTimersByTime(300);
  rename("Snow");
  expect(entries).toEqual([]);
  vi.advanceTimersByTime(700);
  expect(entries).toEqual(["600: Ash to Snow, logged"]);
});

test("Undo is an entry of its own, after what it undoes", () => {
  const { entries, rename, undo: goBack } = edited();
  rename("Snow");
  goBack();
  expect(entries).toEqual(["0: Ash to Snow, logged", "0: Undone. Snow to Ash, turned"]);
});

test("the same again soon isn't written down, and later it is", () => {
  const { entries, rename } = edited();
  const again = () => {
    rename("Snow ");
    rename("Snow");
    vi.advanceTimersByTime(1000);
  };
  rename("Snow");
  vi.advanceTimersByTime(1000);
  again();
  again();
  const first = ["0: Ash to Snow, logged", "1000: Snow to Snow, logged"];
  expect(entries).toEqual(first);
  vi.advanceTimersByTime(5 * 60_000);
  again();
  expect(entries).toEqual([...first, "303000: Snow to Snow, logged"]);
});

test("something else in between doesn't make the same again an entry, and undoing it does", () => {
  const { entries, rename, undo: goBack } = edited();
  for (const title of ["Snow", "Ash", "Snow"]) {
    rename(title);
    vi.advanceTimersByTime(1000);
  }
  expect(entries).toEqual(["0: Ash to Snow, logged", "1000: Snow to Ash, logged"]);
  goBack();
  rename("Snow");
  vi.advanceTimersByTime(1000);
  expect(entries.slice(2)).toEqual([
    "3000: Undone. Snow to Ash, turned",
    "3000: Ash to Snow, logged",
  ]);
});

test("a step that goes on after it was written down adds only what is new", () => {
  const { entries, log, rename } = edited();
  rename("Snow");
  vi.advanceTimersByTime(100);
  log.settle();
  rename("Rose");
  vi.advanceTimersByTime(1000);
  expect(entries).toEqual(["0: Ash to Snow, logged", "100: Snow to Rose, logged"]);
});

test("another story in its place is no change, and what came before it is settled", () => {
  const { entries, log, rename, replace } = edited();
  rename("Snow");
  log.settle();
  expect(entries).toEqual(["0: Ash to Snow, logged"]);
  replace(newStory("Ball"));
  vi.advanceTimersByTime(1000);
  expect(entries).toHaveLength(1);
  rename("Dance");
  vi.advanceTimersByTime(1000);
  expect(entries.at(-1)).toBe("1000: Ball to Dance, logged");
});

test("what is undone is marked, one after the other, until it is done again", () => {
  const { marked, rename, undo: goBack, redo: goOn } = edited();
  const [first, second] = ["Ash to Snow, logged", "Snow to Rose, logged"];
  for (const title of ["Snow", "Rose"]) {
    rename(title);
    vi.advanceTimersByTime(1000);
  }
  goBack();
  expect(marked()).toEqual([second]);
  goBack();
  expect(marked()).toEqual([second, first]);
  goOn();
  expect(marked()).toEqual([second]);
  // Another change instead of Redo leaves the mark, and has none itself.
  rename("Ball");
  vi.advanceTimersByTime(1000);
  expect(marked()).toEqual([second]);
  goBack();
  expect(marked()).toEqual([second, "Snow to Ball, logged"]);
});

test("an entry for several steps is marked once all of them are undone", () => {
  const { marked, rename, undo: goBack, redo: goOn } = edited();
  for (const title of ["Snow", "Ash", "Snow"]) {
    rename(title);
    vi.advanceTimersByTime(1000);
  }
  const [out, back] = ["Ash to Snow, logged", "Snow to Ash, logged"];
  goBack();
  expect(marked()).toEqual([]);
  goBack();
  expect(marked()).toEqual([back]);
  goBack();
  expect(marked()).toEqual([back, out]);
  goOn();
  expect(marked()).toEqual([back]);
});

test("steps from before are marked too, also when their story was open on this page already", () => {
  const { log, rename, replace, undo: undoOne, redo: redoOne, marked, reopen } = edited();
  rename("Snow");
  vi.advanceTimersByTime(1000);
  rename("Rose");
  vi.advanceTimersByTime(1000);
  undoOne();
  expect(marked()).toEqual(["Snow to Rose, logged"]);
  redoOne();
  replace(newStory("Other"));
  log.know(reopen());
  undoOne();
  expect(marked()).toEqual(["Snow to Rose, logged"]);
  undoOne();
  expect(marked()).toEqual(["Snow to Rose, logged", "Ash to Snow, logged"]);
  redoOne();
  expect(marked()).toEqual(["Snow to Rose, logged"]);
});

test("a step that was written down in two parts has both marked", () => {
  const { log, marked, rename, undo: goBack } = edited();
  rename("Snow");
  vi.advanceTimersByTime(100);
  log.settle();
  rename("Rose");
  vi.advanceTimersByTime(1000);
  goBack();
  expect(marked()).toEqual(["Ash to Snow, logged", "Snow to Rose, logged"]);
});
