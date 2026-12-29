import { expect, test } from "vite-plus/test";
import { webAddresses } from "./links.ts";

const hrefs = (text: string) => webAddresses(text).map(({ href }) => href);

test("web addresses are found where they end, each once", () => {
  expect(
    hrefs("See https://a.org/x, (http://b.org) and https://a.org/x. “https://c.org/?q=1”!"),
  ).toEqual(["https://a.org/x", "http://b.org", "https://c.org/?q=1"]);
});

test("nothing else counts as a web address", () => {
  expect(hrefs("ftp://a.org javascript:alert(1) www.a.org https:// http://[")).toEqual([]);
});

test("an address shows without what goes without saying, and is cut when it is long", () => {
  const [short, long] = webAddresses(`https://www.a.org/b http://b.org/${"x".repeat(40)}`);
  expect(short.shown).toBe("a.org/b");
  expect(long.shown).toBe(`b.org/${"x".repeat(31)}…`);
  expect(long.shown).toHaveLength(38);
});
