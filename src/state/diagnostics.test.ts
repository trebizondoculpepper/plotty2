// @vitest-environment jsdom
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";

const KEY = "plotty.device.diagnostics-and-uses";

/** As after the page is opened again. */
async function openPage() {
  vi.resetModules();
  return import("./diagnostics.ts");
}

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

test.each([null, "", "yes", "true", "off"])("%j in the browser is no yes", async (kept) => {
  if (kept !== null) localStorage.setItem(KEY, kept);
  expect((await openPage()).areDiagnosticsAllowed()).toBe(false);
});

test("a yes from before uses were counted is no yes to that", async () => {
  localStorage.setItem("plotty.device.diagnostics", "on");
  expect((await openPage()).areDiagnosticsAllowed()).toBe(false);
});

test("a yes and a no are remembered", async () => {
  (await openPage()).allowDiagnostics(true);
  const later = await openPage();
  expect(later.areDiagnosticsAllowed()).toBe(true);
  later.allowDiagnostics(false);
  expect((await openPage()).areDiagnosticsAllowed()).toBe(false);
});

test("a browser that can’t be read says no", async () => {
  localStorage.setItem(KEY, "on");
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
    throw new Error("Not allowed");
  });
  expect((await openPage()).areDiagnosticsAllowed()).toBe(false);
});

test("a no holds in a browser that is full", async () => {
  const page = await openPage();
  page.allowDiagnostics(true);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
    throw new Error("Full");
  });
  page.allowDiagnostics(false);
  expect(page.areDiagnosticsAllowed()).toBe(false);
  expect((await openPage()).areDiagnosticsAllowed()).toBe(false);
});

test("a no in another tab counts here, also when a yes came after it", async () => {
  const page = await openPage();
  page.allowDiagnostics(true);
  const heard: boolean[] = [];
  const stop = page.onDiagnosticsChange(() => heard.push(page.areDiagnosticsAllowed()));
  const tell = (key: string | null, newValue: string | null) =>
    window.dispatchEvent(new StorageEvent("storage", { key, newValue }));
  // This tab was asleep, and what is kept says yes again by now.
  tell(KEY, null);
  tell(KEY, "off");
  tell(KEY, "on");
  tell("plotty.device.tours", "off");
  expect(heard).toEqual([false, true]);
  tell(null, null);
  expect(heard).toEqual([false, true, false]);
  stop();
  page.allowDiagnostics(true);
  tell(KEY, "off");
  expect(heard).toHaveLength(3);
});
