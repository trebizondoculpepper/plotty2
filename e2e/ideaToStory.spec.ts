import { expect, test, type Page } from "@playwright/test";
import type { Idea, Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { button, expectSaid } from "./byName.ts";
import { inspectIdea, inspectorNamed } from "./inspector.ts";
import { example, openScenes } from "./scenes.ts";

const LINK = "Link to scene, chapter or book…";
const dialog = (page: Page) => page.getByRole("dialog");
const thing = (page: Page, name: string) => dialog(page).getByRole("radio", { name, exact: true });
const ideaInspector = (page: Page) => inspectorNamed(page, /^Idea Inspector/);
const linked = (page: Page) =>
  ideaInspector(page).getByRole("region", { name: /^Linked scenes, chapters and book/ });
const links = (page: Page) => linked(page).getByRole("listitem");
const heading = (page: Page) => linked(page).getByRole("heading");

/** Glass is linked to Storm already, and was promoted to Ash. */
function story(more: Partial<Idea> = {}): Story {
  const idea: Idea = {
    ...{ id: "i1", text: "Glass", type: "event", x: 0, y: 0, where: "board", reason: "" },
    ...{ color: null, drawing: "", tags: [], passages: [] },
    became: [{ kind: "scene", id: "sash" }],
    belongsTo: [{ kind: "chapter", id: "cstorm" }],
    ...more,
  };
  return { ...example(), ideas: [idea] };
}

async function open(page: Page, one = story()) {
  await openScenes(page, one);
  await page.getByRole("tab", { name: "Ideas", exact: true }).click();
  await inspectIdea(page, page.getByRole("button", { name: /Glass/ }).first());
}

/** Titles that read like those of others with their places. */
function alike(): Story {
  const one = story();
  const [first, ...others] = one.chapters;
  const unplaced = one.scenes.find(({ chapter }) => chapter === null);
  if (!unplaced) throw new Error("The example has scenes outside the book.");
  const titles = ["Rain", "Rain", "Rain, 1 of 3 of the unplaced scenes"];
  return {
    ...one,
    chapters: [{ ...first, title: "Unplaced: Fog" }, ...others],
    unplacedChapters: [{ ...first, id: "cfog", title: "Fog" }],
    scenes: [
      ...one.scenes.filter(({ chapter }) => chapter !== null),
      ...titles.map((title, i) => ({ ...unplaced, id: `srain${i}`, title })),
    ],
  };
}

async function link(page: Page, name: string) {
  await button(page, LINK).press("Enter");
  // With the keys alone: the words find it, and it is the next stop after them.
  await page.keyboard.type(name);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Space");
  await expect(thing(page, name)).toBeChecked();
  await page.keyboard.press("Enter");
  await expect(dialog(page)).toHaveCount(0);
  await expectSaid(page, `Glass is linked to ${name}.`);
  await expect(button(page, LINK)).toBeFocused();
}

test.describe("on a wide screen", () => {
  test.use({ viewport: { width: 1500, height: 1000 } });

  test("an idea is linked, opens what it is linked to, and gets the focus back", async ({
    page,
  }) => {
    await page.clock.install();
    await open(page);
    await expect(links(page)).toHaveText([/^Chapter: Storm/]);
    // What it became stands apart.
    const became = ideaInspector(page).getByRole("region", { name: /^In the story/ });
    await expect(became.getByRole("listitem")).toHaveText([/^Scene: Ash/]);
    await expectAccessible(page);

    await button(page, LINK).click();
    await expect(dialog(page)).toHaveAccessibleName("Link “Glass” to a scene, chapter or the book");
    await expect(thing(page, "Chapter: Storm · Linked already")).toBeDisabled();
    await expectAccessible(page);
    await page.keyboard.type("nothing like it");
    await expect(dialog(page).getByText("No scenes or chapters match.")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(button(page, LINK)).toBeFocused();
    await expect(links(page)).toHaveCount(1);

    // Two chapters, a scene in the book and one outside it.
    await link(page, "Chapter: Arrival");
    await page.clock.runFor(1000);
    await link(page, "Scene: Rose");
    await page.clock.runFor(1000);
    await link(page, "Scene: Fog");
    await page.clock.runFor(1000);
    await expect(links(page)).toHaveCount(4);

    for (const [name, inspector] of [
      ["Scene: Rose", /^Scene Inspector/],
      ["Scene: Fog", /^Scene Inspector/],
      ["Chapter: Arrival", /^Chapter Inspector/],
    ] as const) {
      await linked(page).getByRole("button", { name, exact: true }).press("Enter");
      await expect(inspectorNamed(page, inspector)).toBeVisible();
      await expect(inspectorNamed(page, inspector).locator(":focus")).toHaveCount(1);
      await page.keyboard.press("Escape");
      await expect(linked(page).getByRole("button", { name, exact: true })).toBeFocused();
    }
    // Opening them moved nothing, so the last step is still the last link.
    await page.keyboard.press("ControlOrMeta+z");
    await expect(links(page)).toHaveCount(3);
    await page.keyboard.press("ControlOrMeta+Shift+z");
    await expect(links(page)).toHaveCount(4);
  });

  test("no two have the same name, whatever their titles say", async ({ page }) => {
    await open(page, alike());
    await button(page, LINK).click();
    const choices = dialog(page).getByRole("radio");
    await expect(choices).toHaveCount(11);
    const names = await dialog(page).locator("label:has([type=radio])").allTextContents();
    expect(new Set(names).size).toBe(names.length);
    for (const number of [1, 2]) {
      await expect(thing(page, `Chapter: Unplaced: Fog, ${number} of 2`)).toBeVisible();
    }
  });

  test("unlinking ends one link, and Undo brings it back", async ({ page }) => {
    await page.clock.install();
    const belongsTo: Idea["belongsTo"] = [
      { kind: "chapter", id: "carrival" },
      { kind: "chapter", id: "cstorm" },
    ];
    await open(page, story({ belongsTo }));
    await button(page, "Unlink Chapter: Arrival").press("Enter");
    await expectSaid(page, "Glass is no longer linked directly to Chapter: Arrival.");
    await expect(links(page)).toHaveText([/^Chapter: Storm/]);
    await expect(
      linked(page).getByRole("button", { name: "Chapter: Storm", exact: true }),
    ).toBeFocused();
    await page.clock.runFor(1000);
    await button(page, "Unlink Chapter: Storm").press("Enter");
    await expect(links(page)).toHaveCount(0);
    await expect(button(page, LINK)).toBeFocused();
    await page.clock.runFor(1000);
    await page.keyboard.press("ControlOrMeta+z");
    await expect(links(page)).toHaveText([/^Chapter: Storm/]);
    await expectAutosaved(page);
    await page.reload();
    await page.getByRole("tab", { name: "Ideas", exact: true }).click();
    await inspectIdea(page, page.getByRole("button", { name: /Glass/ }).first());
    await expect(links(page)).toHaveText([/^Chapter: Storm/]);
  });

  test("a new name shows, and the heading gets the focus when the link is gone", async ({
    page,
  }) => {
    await page.clock.install();
    await open(page);
    await link(page, "Scene: Snow");
    await page.clock.runFor(1000);
    await linked(page).getByRole("button", { name: "Scene: Snow", exact: true }).click();
    const scene = inspectorNamed(page, /^Scene Inspector/);
    await scene.getByRole("textbox", { name: "Title" }).fill("Sleet");
    await page.clock.runFor(1000);
    await page.keyboard.press("Escape");
    // The same link, under its new name.
    const sleet = linked(page).getByRole("button", { name: "Scene: Sleet", exact: true });
    await expect(sleet).toBeFocused();

    await sleet.press("Enter");
    await expect(scene).toBeVisible();
    // Takes the name back, and then the link.
    // In a field these keys are the browser's, so from a button.
    await button(page, "Close Scene Inspector").focus();
    await page.keyboard.press("ControlOrMeta+z");
    await expect(scene.getByRole("textbox", { name: "Title" })).toHaveValue("Snow");
    await page.keyboard.press("ControlOrMeta+z");
    await page.keyboard.press("Escape");
    await expect(heading(page)).toBeFocused();
    await expect(links(page)).toHaveCount(1);
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 640 }, hasTouch: true, isMobile: true });

  test("taps link, open and unlink, and it fits", async ({ page }) => {
    await open(page);
    await button(page, LINK).tap();
    await thing(page, "Scene: Mist").tap();
    await expectAccessible(page);
    await dialog(page).getByRole("button", { name: "Link", exact: true }).tap();
    await linked(page).getByRole("button", { name: "Scene: Mist", exact: true }).tap();
    await expect(inspectorNamed(page, /^Scene Inspector/)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(
      linked(page).getByRole("button", { name: "Scene: Mist", exact: true }),
    ).toBeFocused();
    await button(page, "Unlink Scene: Mist").tap();
    await expect(links(page)).toHaveCount(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
  });
});
