import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { addIdea } from "../src/model/ideas.ts";
import type { Story } from "../src/model/story.ts";
import { addTag } from "../src/model/tags.ts";
import { linkTag } from "../src/model/tagLinks.ts";
import { hsl } from "../src/theme/colors.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";
import { chooseInMenu } from "./open.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const view = (page: Page, name: string) =>
  page.getByRole("tablist", { name: "Views" }).getByRole("tab", { name });
const settings = (page: Page) => page.getByRole("dialog", { name: "System settings" });

async function choose(page: Page, skin: string) {
  await chooseInMenu(page, "System settings");
  await page.getByRole("radio", { name: skin }).check();
  await page.keyboard.press("Escape");
  await expect(settings(page)).toHaveCount(0);
}

/** A story in which everything has a colour. */
function colorful(): Story {
  let story = example();
  for (const [name, color] of [
    ["Kindness", "#d6e4f7"],
    ["Fear", "#000080"],
    ["Hope", "#ba7517"],
  ] as const) {
    const added = addTag(story, name);
    if (!added.ok) continue;
    story = added.story;
    const { id } = added.thing;
    story = { ...story, tags: story.tags.map((tag) => (tag.id === id ? { ...tag, color } : tag)) };
    for (const scene of ["sash", "srose"]) {
      const linked = linkTag(story, scene, id);
      if (linked.ok) story = linked.story;
    }
  }
  for (const [text, type] of [
    ["Moth", "place"],
    ["Lamp", "event"],
    ["Ella", "person"],
  ] as const) {
    const added = addIdea(story, text, type);
    if (added.ok) story = added.story;
  }
  const words = `<p><span style="color:#6a1b9a">Dark</span> words and <span style="background-color:${hsl(42, 92, 83)}">bright ones</span>, <span style="color:${hsl(0, 68, 28)};background-color:${hsl(195, 92, 90)}">or both</span>.</p>`;
  return {
    ...story,
    scenes: story.scenes.map((scene, i) => ({
      ...scene,
      color: i === 1 ? hsl(325, 72, 77) : null,
      ...(scene.id === "sash" && {
        text: words,
        precis: words.replaceAll(/;?background-color:#\w+/g, ""),
        stamps: [
          { kind: "star", words: "" },
          { kind: "words", words: "Late" },
        ] as const,
      }),
    })),
    chapters: story.chapters.map((chapter, i) => ({
      ...chapter,
      color: i === 1 ? hsl(215, 72, 93) : null,
    })),
    ideas: story.ideas.map((idea, i) => ({ ...idea, color: i === 1 ? hsl(120, 72, 89) : null })),
  };
}

const places = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll("button, input, select, textarea, [role], h1, h2, h3")].map(
      (element) => {
        const { x, y, width, height } = element.getBoundingClientRect();
        return [element.tagName, element.textContent, x, y, width, height].join(" ");
      },
    ),
  );

const screens: readonly (readonly [string, (page: Page) => Promise<void>])[] = [
  ["Overview", (page) => view(page, "Scenes").click()],
  ["Detail", (page) => button(page, "Detail").click()],
  ["List", (page) => button(page, "List").click()],
  ["Wheel", (page) => view(page, "Wheel").click()],
  ["By chapter", (page) => button(page, "By chapter").click()],
  ["Ideas", (page) => view(page, "Ideas").click()],
  ["Threads", (page) => view(page, "Threads").click()],
  ["Web", (page) => button(page, "Web").click()],
  ["Intensity", (page) => view(page, "Intensity").click()],
  ["Text", (page) => view(page, "Text").click()],
  ["Tags", (page) => view(page, "Tags").click()],
];

test("the skin is chosen in System settings, with the keyboard too, and is remembered", async ({
  page,
}) => {
  await openScenes(page);
  await chooseInMenu(page, "System settings");
  await expect(page.getByRole("radio")).toHaveCount(2);
  await expect(page.getByRole("radio", { name: "Paper" })).toBeFocused();
  await expect(page.getByRole("radio", { name: "Paper" })).toBeChecked();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(2, 3, 10)");
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(button(page, "Menu")).toBeFocused();
  // The story is as it was.
  await expect(page.getByText("✓ No changes since the last file")).toBeVisible();
  await page.reload();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(2, 3, 10)");
  await choose(page, "Paper");
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(253, 253, 252)");
});

test("every view has the same controls in the same places, and can be read", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 1400, height: 950 });
  await page.clock.install();
  await openScenes(page, colorful());
  const seen = new Map<string, readonly string[]>();
  for (const skin of ["Paper", "Neon"]) {
    await choose(page, skin);
    for (const [name, open] of screens) {
      await view(page, name === "Web" ? "Threads" : "Scenes").click();
      if (name === "Overview") await button(page, "Overview").click();
      if (name === "List") await button(page, "Detail").click();
      if (name === "By chapter") await view(page, "Wheel").click();
      if (name === "Wheel") {
        await open(page);
        await button(page, "Book").click();
      }
      await open(page);
      await page.clock.runFor(2000);
      await page.mouse.move(0, 0);
      // The signs on the stamps count as words of the label for this rule.
      await expectAccessible(page, ["label-content-name-mismatch"]);
      const now = await places(page);
      expect(now.length).toBeGreaterThan(20);
      if (skin === "Paper") seen.set(name, now);
      else expect(now, name).toEqual(seen.get(name));
    }
  }
});

test("the windows can be read too", async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 950 });
  await openScenes(page, colorful());
  await choose(page, "Neon");
  await page.locator('[data-scene="sash"]').click({ position: { x: 100, y: 4 } });
  for (const [name, opener] of [
    ["Stamps", "Stamps"],
    ["Jotter", "Jotter"],
    ["Colours", "Colour of the scene clicked last"],
    ["Edit scene", "Edit scene"],
  ]) {
    await button(page, opener).click();
    await expectAccessible(page);
    await button(page, `Close ${name}`).click();
  }
});

test("the story file is the same in every skin", async ({ page }) => {
  await openScenes(page, colorful());
  const files: string[] = [];
  for (const skin of ["Paper", "Neon"]) {
    await choose(page, skin);
    await page.getByRole("textbox", { name: "Title of the story" }).fill(`Skin ${files.length}`);
    const download = page.waitForEvent("download");
    await chooseInMenu(page, "Save story");
    files.push(readFileSync(await (await download).path(), "utf8").replaceAll(/Skin \d/g, "Skin"));
  }
  expect(files[1]).toBe(files[0]);
  expect(files[0]).toContain("#6a1b9a");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("a finger changes the skin", async ({ page }) => {
    await openScenes(page, colorful());
    await chooseInMenu(page, "System settings");
    await page.getByText("Neon").tap();
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(2, 3, 10)");
    await button(page, "Close").tap();
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});
