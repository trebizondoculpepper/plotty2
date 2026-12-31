// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

beforeEach(() => vi.resetModules());

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

/** As if the page had just opened. */
const open = () => import("./tours.ts");

test("a message that was read stays away on this device, and the others don't", async () => {
  const tours = await open();
  expect(tours.messagesHad()).toEqual([]);
  tours.endMessages(["track"]);
  tours.endMessages(["track"]);
  expect(tours.messagesHad()).toEqual(["track"]);
  vi.resetModules();
  const later = await open();
  expect(later.messagesHad()).toEqual(["track"]);
  later.resetTours();
  expect(later.messagesHad()).toEqual([]);
});

test("the welcome comes once, also when the tours start again", async () => {
  const tours = await open();
  expect(tours.isWelcomed()).toBe(false);
  tours.resetTours();
  expect(tours.isWelcomed()).toBe(false);
  tours.endWelcome();
  tours.endMessages(["track"]);
  tours.resetTours();
  vi.resetModules();
  const later = await open();
  expect(later.isWelcomed()).toBe(true);
  expect(later.messagesHad()).toEqual(["welcome"]);
});

test("a tip that was closed before there were tours stays away", async () => {
  localStorage.setItem("plotty.device.tips-closed", '["points"]');
  expect((await open()).messagesHad()).toEqual(["points"]);
});

test("whoever shows messages hears of each change", async () => {
  const tours = await open();
  const heard = vi.fn();
  const stop = tours.onToursChange(heard);
  tours.endMessages(["notes"]);
  tours.resetTours();
  expect(heard).toHaveBeenCalledTimes(2);
  stop();
  tours.endMessages(["notes"]);
  expect(heard).toHaveBeenCalledTimes(2);
});

test("turned off, the tours stay off on this device, and forget nothing", async () => {
  const tours = await open();
  expect(tours.areToursOn()).toBe(true);
  tours.endMessages(["track"]);
  const heard = vi.fn();
  tours.onToursChange(heard);
  tours.turnTours(false);
  expect(heard).toHaveBeenCalledOnce();
  vi.resetModules();
  const later = await open();
  expect(later.areToursOn()).toBe(false);
  expect(later.messagesHad()).toEqual(["track"]);
  later.resetTours();
  expect(later.areToursOn()).toBe(false);
});

test("two tabs of the browser don't bring each other's messages back", async () => {
  const one = await open();
  expect(one.messagesHad()).toEqual([]);
  vi.resetModules();
  const other = await open();
  other.endMessages(["points"]);
  one.endMessages(["notes"]);
  vi.resetModules();
  expect((await open()).messagesHad()).toEqual(["points", "notes"]);
});

test("in a browser that keeps nothing, a message stays away until the page closes", async () => {
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("Full");
  });
  const tours = await open();
  tours.endMessages(["points"]);
  expect(tours.messagesHad()).toEqual(["points"]);
});
