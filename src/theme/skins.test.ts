import { describe, expect, test } from "vite-plus/test";
import type { Color } from "../model/story.ts";
import { contrast } from "./colors.ts";

const skins = Object.entries(
  import.meta.glob<string>("./skins/*.css", { query: "?raw", import: "default", eager: true }),
).map(([path, styles]) => {
  const root = styles.slice(0, styles.indexOf("}"));
  const values = new Map(
    [...root.matchAll(/--([\w-]+):\s+([^;]+);/g)].map(([, name, value]) => [name, value]),
  );
  return { path, styles, values };
});
const paper = skins.find(({ path }) => path.endsWith("/paper.css"));

describe.each(skins)("$path", ({ styles, values }) => {
  function color(name: string): Color {
    const value = values.get(name);
    if (!value || !/^#[0-9a-f]{6}$/.test(value)) throw new Error(`No colour named ${name}`);
    return `#${value.slice(1)}`;
  }

  test("it has a name, and a value for each name that Paper has", () => {
    expect(values.get("skin-name")).toMatch(/^".+"$/);
    expect([...values.keys()]).toEqual(expect.arrayContaining([...(paper?.values.keys() ?? [])]));
  });

  test.each([
    ["text", "page"],
    ["text", "surface"],
    ["text", "bar"],
    ["text-quiet", "page"],
    ["text-quiet", "surface"],
    ["view-tab-text", "view-tab"],
    ["view-tab-open-text", "view-tab-open"],
    ["chapter-tab-text", "chapter-tab"],
    ["chapter-tab-chosen-text", "chapter-tab-chosen"],
    ["action-text", "action"],
    ["action", "surface"],
    ["undo-text", "undo"],
    ["action-text", "danger-text"],
    ["danger-text", "page"],
    ["danger-text", "surface"],
    ["writing-text", "writing"],
    ["writing-quiet", "writing"],
    ["writing-quiet", "precis"],
    ["precis-text", "precis"],
    ["jotter-text", "jotter"],
    ["stamps-text", "stamps"],
    ["text", "note"],
    ["text", "note-selected"],
    ["text", "quarter-1"],
    ["text", "quarter-2"],
    ["text", "quarter-3"],
    ["text", "quarter-4"],
    ["text", "unplaced"],
    ...["question", "fix", "keep", "star", "rewrite", "words"].map((stamp) => [
      `stamp-${stamp}-text`,
      `stamp-${stamp}`,
    ]),
    ...["place", "person", "event", "object", "theme"].map((type) => [
      `idea-${type}-text`,
      `idea-${type}`,
    ]),
  ])("%s can be read on %s", (text, behind) => {
    expect(contrast(color(text), color(behind))).toBeGreaterThanOrEqual(4.5);
  });

  test("the focus and what is dangerous can be seen beside what is behind", () => {
    expect(contrast(color("focus"), color("focus-gap"))).toBeGreaterThanOrEqual(3);
    expect(contrast(color("danger"), color("surface"))).toBeGreaterThanOrEqual(3);
  });

  test("nothing moves", () => {
    expect(styles).not.toMatch(/@keyframes|animation|transition/);
  });

  test("the skin loads nothing", () => {
    expect(styles).not.toMatch(/@import|@font-face|url\(|https?:/);
  });
});
