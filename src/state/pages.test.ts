import { afterEach, expect, test, vi } from "vite-plus/test";
import { Pages } from "./pages.ts";

const open: Pages[] = [];
afterEach(() => vi.unstubAllGlobals());

function page(name: string, story: string | null, isKept = true) {
  const renamed: string[] = [];
  const written: string[] = [];
  const pages = new Pages(name, {
    onTrashed: () => undefined,
    onWritten: (id) => written.push(id),
    holds: (id) => id === story,
    rename: (_id, title) => {
      renamed.push(title);
      return Promise.resolve(isKept);
    },
  });
  open.push(pages);
  return { pages, renamed, written };
}

test("one page of those that have a story open renames it", async () => {
  const asks = page("a", "other");
  const [one, two] = [page("b", "ash"), page("c", "ash")];
  expect(await asks.pages.rename("ash", "Ashes")).toBe(true);
  expect([...one.renamed, ...two.renamed]).toEqual(["Ashes"]);
  expect(await asks.pages.rename("nobody", "Ashes")).toBeNull();
});

test("a page that couldn't keep the new title says so", async () => {
  const asks = page("d", null);
  page("e", "rain", false);
  expect(await asks.pages.rename("rain", "Rainfall")).toBe(false);
});

test("the others hear which copy was written, and nonsense does nothing", async () => {
  const [one, two] = [page("f", null), page("g", "fog")];
  const channel = new BroadcastChannel("plotty-copies");
  for (const words of [null, 7, { ask: 1 }, { what: "rename", ask: "x", id: "fog", of: "g" }])
    channel.postMessage(words);
  one.pages.written("fog");
  await vi.waitFor(() => expect(two.written).toEqual(["fog"]));
  expect(two.renamed).toEqual([]);
  channel.close();
});

test("without a way to ask, nobody has it", async () => {
  vi.stubGlobal("BroadcastChannel", undefined);
  expect(await page("h", null).pages.rename("ash", "Ashes")).toBeNull();
});
