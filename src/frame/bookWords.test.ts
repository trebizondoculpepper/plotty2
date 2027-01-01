import { expect, test } from "vite-plus/test";
import type { Book } from "../state/shelf.ts";
import { wordsOfBooks } from "./bookWords.ts";

const NOW = new Date(2026, 11, 31, 18, 0);
const at = (hour: number, day = 31) => new Date(2026, 11, day, hour, 5).getTime();
const book = (changes: Partial<Book>): Book => ({
  ...{ id: "a", title: "Ash", changedAt: at(14), saved: null, isOpen: false, isOnlyHere: false },
  ...changes,
});

test("each book says when it changed and whether it is saved", () => {
  const words = wordsOfBooks(
    [
      book({}),
      book({ title: " ", changedAt: at(9, 28), saved: { at: at(9, 28), isNow: true } }),
      book({ title: "Snow", saved: { at: at(13), isNow: false } }),
      book({ title: "Rain", isOnlyHere: true }),
    ],
    NOW,
  );
  expect(words.map(({ name, status }) => `${name}: ${status}`)).toEqual([
    "Ash, changed at 14:05: Draft",
    "Unnamed story, changed on 28 Dec 2026 at 09:05: Saved",
    "Snow, changed at 14:05: Changed since you saved it at 13:05",
    "Rain, changed at 14:05: Only in this page",
  ]);
});

test("those with the same title and time get a number, which can be seen too", () => {
  const books = [book({}), book({ title: "ash" }), book({ changedAt: at(15) })];
  expect(wordsOfBooks(books, NOW).map(({ name }) => name)).toEqual([
    "Ash, changed at 14:05, no. 1",
    "ash, changed at 14:05, no. 2",
    "Ash, changed at 15:05",
  ]);
  expect(wordsOfBooks(books, NOW).map(({ changed }) => changed)).toEqual([
    "Changed at 14:05, no. 1",
    "Changed at 14:05, no. 2",
    "Changed at 15:05",
  ]);
});
