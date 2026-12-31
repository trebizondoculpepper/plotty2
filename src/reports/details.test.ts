// @vitest-environment jsdom
import { afterEach, expect, test, vi } from "vite-plus/test";
import { deploymentOf, detailsOf } from "./details.ts";

const AGENT =
  "Mozilla/5.0 (Linux; Android 16; Pixel 9 Build/SECRET-7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";
/** None of these may ever be in the details. */
const PRIVATE = ["Mara", "Lantern", "holiday", "sesame", "Pixel", "SECRET", "C:\\", "@example"];

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
});

function failedWith(
  message: string,
  calls: readonly string[],
  head = `Error: ${message}\n`,
): Error {
  const error = new Error(message);
  error.stack = `${head}${calls.join("\n")}`;
  return error;
}

test("the details say what failed, when, where and in which Plotty", () => {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(AGENT);
  vi.spyOn(performance, "now").mockReturnValue(12.7 * 60_000);
  document.body.innerHTML = '<div role="tab" aria-selected="true" id="tab-wheel">Mara</div>';
  const at = Date.UTC(2026, 11, 31, 9, 5, 7);
  expect(detailsOf({ operation: "autosave", reason: "browser-full", at }).text.split("\n")).toEqual(
    [
      "Code: browser-full",
      "Operation: autosave",
      "View: wheel",
      "Time: 2026-12-31T09:05:07.000Z",
      `Plotty: ${__BUILD__.version}, build ${__BUILD__.commit}`,
      "Deployment: development",
      "Browser: Chrome 143.0",
      "System: Android",
      "Page open for: 12 minutes",
    ],
  );
});

test("nothing private gets in, wherever it stands in an error", () => {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(AGENT);
  const ours = `${location.origin}/assets/index-x1.js`;
  const calls = [
    `    at draw (${ours}?story=Mara#Lantern:3:14)`,
    `    at Object.Mara [as Lantern] (${ours}:4:15)`,
    `    at async save (${ours}:5:16)`,
    `    at ${ours}:6:17`,
    "    at open (https://sesame@example.org/holiday.js:1:2)",
    "    at read (file:///C:\\holiday\\Mara.story.ts:1:2)",
    `load@${ours}:7:18`,
  ];
  const message = `Can’t read “Mara”\n    at Lantern (${ours}:1:1)\nkey=sesame me@example.org`;
  const error = failedWith(message, calls);
  const details = detailsOf({ operation: "show a part of the page", part: "Wheel", error }).text;
  for (const word of PRIVATE) expect(details).not.toContain(word);
  expect(details).toContain("Code: other\nOperation: show a part of the page\nPart: Wheel\nTime");
  expect(details.split("Places in the code:\n")[1]?.split("\n")).toEqual([
    "draw /assets/index-x1.js:3:14",
    "/assets/index-x1.js:4:15",
    "save /assets/index-x1.js:5:16",
    "/assets/index-x1.js:6:17",
    "load /assets/index-x1.js:7:18",
  ]);
});

test("the kind of an error is known by a code, and what is missing is left out", () => {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue("");
  const error = new Error("Cannot read properties of undefined (reading 'Mara')");
  delete error.stack;
  const details = detailsOf({ operation: "save to a file", error }).text;
  expect(details).toContain("Code: null-access");
  expect(details).not.toMatch(/Browser|System|View|Places|undefined|Mara/);
  expect(detailsOf({ operation: "save to a file", error: "Mara" }).text).toContain("Code: other");
});

test("a copy on a computer is for development, and a published one for production", () => {
  const at = (address: string) => deploymentOf(new URL(address));
  expect(at("https://plotty.stodge.org/")).toBe("production");
  expect(at("https://someone.github.io/plotty2/")).toBe("production");
  for (const local of ["http://localhost:4173/", "https://localhost/", "http://127.0.0.1:5173/"])
    expect(at(local), local).toBe("development");
  expect(at("http://192.168.1.4:5173/")).toBe("development");
  expect(at("https://[::1]:5173/")).toBe("development");
});

test("the same failure keeps its number, also on a page without https", () => {
  const real = crypto;
  // `randomUUID` is missing there.
  vi.stubGlobal("crypto", {
    getRandomValues: (bytes: Uint8Array<ArrayBuffer>) => real.getRandomValues(bytes),
  });
  const { number } = detailsOf({ operation: "autosave", reason: "browser-refused", at: 1 });
  expect(number).toMatch(/^[\da-f]{32}$/);
  expect(detailsOf({ operation: "autosave", reason: "browser-refused", at: 2 }).number).toBe(
    number,
  );
  expect(detailsOf({ operation: "autosave", reason: "browser-full" }).number).not.toBe(number);
});
