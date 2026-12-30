import { expect, test } from "vite-plus/test";
import { tourNow } from "./tourNow.ts";
import { TOURS, WELCOME, type Tour } from "./tours.ts";

const message = (id: string) => ({ id, target: `#${id}`, words: id });
const tours: readonly Tour[] = [
  { view: null, name: "Notes", messages: [message("note")] },
  { view: "wheel", name: "Wheel", messages: ["one", "two", "three"].map(message) },
  { view: "ideas", name: "Ideas", messages: [message("card")] },
];
const all = ["one", "two", "three", "card"];
const now = (more: Partial<Parameters<typeof tourNow>[1]> = {}) =>
  tourNow(tours, {
    ...{ view: "wheel", present: all, wanted: null, ...more },
    had: ["welcome", ...(more.had ?? [])],
  });

test("the first message that is new shows, with its place among those that apply", () => {
  expect(now()).toMatchObject({ message: { id: "one" }, place: 1, count: 3, previous: null });
  expect(now({ had: ["one"] })).toMatchObject({
    message: { id: "two" },
    place: 2,
    previous: "one",
    next: "three",
  });
  expect(now({ had: ["one", "two", "three"] })).toBeNull();
});

test("a message without its target waits, and isn't counted", () => {
  expect(now({ present: ["two", "three"] })).toMatchObject({
    message: { id: "two" },
    place: 1,
    count: 2,
  });
  expect(now({ present: [] })).toBeNull();
});

test("the author can go back to one that isn't new", () => {
  expect(now({ had: ["one"], wanted: "one" })?.message.id).toBe("one");
  // It is gone, so the first new one shows.
  expect(now({ had: ["one"], wanted: "one", present: ["two"] })?.message.id).toBe("two");
});

test("each view has its own, and that of an open window goes first", () => {
  expect(now({ view: "ideas" })?.tour.name).toBe("Ideas");
  expect(now({ view: "text" })).toBeNull();
  expect(now({ present: ["note", ...all] })?.tour.name).toBe("Notes");
  expect(now({ present: ["note", ...all], had: ["note"] })?.tour.name).toBe("Wheel");
});

test("the welcome comes before the first message, and never without one", () => {
  const start = { view: "wheel", present: all, had: [], wanted: null };
  expect(tourNow(tours, start)).toMatchObject({
    tour: { name: "Wheel" },
    message: { id: "welcome" },
    place: 0,
    previous: null,
    next: "one",
  });
  expect(tourNow(tours, { ...start, present: [] })).toBeNull();
  expect(tourNow(tours, { ...start, view: "text" })).toBeNull();
});

test("no two messages share an id", () => {
  const ids = [WELCOME, ...TOURS.flatMap(({ messages }) => messages)].map(({ id }) => id);
  expect(new Set(ids).size).toBe(ids.length);
});
