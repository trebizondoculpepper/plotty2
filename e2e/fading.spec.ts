import { chooseLayout, chooseShown } from "./wheelBar.ts";
import { expect, test, type Page } from "@playwright/test";
import type { Idea, Story, Tag } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { LABELS } from "../src/theme/palettes.ts";
import { button } from "./byName.ts";
import { expectReadable } from "./fading.ts";
import { example, openScenes } from "./scenes.ts";

function label(name: string) {
  const found = LABELS.colors.find((each) => each.name === name);
  if (!found) throw new Error(`There is no label ${name}`);
  return found.color;
}
const [RED, TEAL, BLUE] = ["Red", "Teal", "Blue"].map(label);

/** Ash and Fog have Mara, and Ash is red. The others have all that can stand on a card. */
function full(): Story {
  const story = example();
  const tag = (id: string, name: string): Tag => ({
    ...{ id, type: "character", name, color: "#aa3333", icon: "", description: "" },
    ...{ otherNames: [], notes: "" },
  });
  const idea = (id: string, text: string, more: Partial<Idea>): Idea => ({
    ...{ id, text, type: "event", x: 0, y: 0, where: "board", reason: "", color: null },
    ...{ drawing: "", tags: [], became: [], about: null },
    ...more,
  });
  return {
    ...story,
    chapters: story.chapters.map((chapter, i) => ({
      ...chapter,
      color: i === 0 ? RED : i === 1 ? TEAL : null,
    })),
    tags: [tag("tmara", "Mara"), tag("tfay", "Fay")],
    ideas: [
      idea("ia", "Too soon?", { color: RED }),
      idea("ib", "Too late?", { x: 240, y: 90 }),
      idea("ic", "A retired one", { where: "retired", type: "theme" }),
    ],
    scenes: story.scenes.map((scene) => ({
      ...scene,
      color: scene.id === "sash" ? RED : scene.id === "srose" ? BLUE : null,
      precis: "<p>She waits.</p>",
      text: '<p>It <span style="color: #c62828">burns</span> <mark style="background-color: #ffe066">low</mark>.</p>',
      notes: "<p>Check the hour.</p>",
      stamps: [
        { kind: "question", words: "" },
        { kind: "words", words: "Again" },
      ],
      tags: ["sash", "sfog"].includes(scene.id)
        ? [{ tag: "tmara", intensity: 2, role: "lost" }]
        : [{ tag: "tfay", intensity: 1, role: "found" }],
    })),
  };
}

const view = (page: Page, name: string) => page.getByRole("tab", { name });

/** The sign of a stamp on the wheel is hidden from screen readers, and the name says it in words. */
const SIGNS = ["label-content-name-mismatch"];

async function check(page: Page, atLeast: number, without: readonly string[] = []) {
  await page.mouse.move(0, 0);
  await expectReadable(page, atLeast);
  await expectAccessible(page, without);
}

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 1000 });
  await openScenes(page, full());
});

test("with a tag filter, every faded word can be read in every view", async ({ page }) => {
  await page
    .getByRole("region", { name: "Tags", exact: true })
    .getByRole("button", { name: /^Mara 2/ })
    .press("Enter");
  await check(page, 3);
  await button(page, "Detail").press("Enter");
  await check(page, 3);
  await view(page, "Wheel").press("Enter");
  await check(page, 3, SIGNS);
  await chooseLayout(page, "By chapter");
  await check(page, 3, SIGNS);
  await view(page, "Text").press("Enter");
  await check(page, 2);
  await view(page, "Threads").press("Enter");
  await check(page, 3);
  await button(page, "Web").press("Enter");
  await check(page, 3);
  await view(page, "Intensity").press("Enter");
  await check(page, 3);
});

test("with a tag picked out, the names and roles of the others can be read", async ({ page }) => {
  await view(page, "Threads").press("Enter");
  // Another view lets it go.
  const pick = async () => {
    const list = page.getByRole("region", { name: "Tags to show" });
    await list.getByRole("button", { name: "Mara", exact: true }).press("Enter");
  };
  await pick();
  await check(page, 1);
  await button(page, "Web").press("Enter");
  await check(page, 4);
  await view(page, "Intensity").press("Enter");
  await pick();
  await check(page, 4);
  await view(page, "Wheel").press("Enter");
  await chooseShown(page, "Threads");
  await page
    .getByRole("group", { name: "Tags to follow" })
    .getByRole("button", { name: "Mara" })
    .press("Enter");
  await check(page, 1, SIGNS);
});

test("with a filter by colour, faded chapters and ideas can be read", async ({ page }) => {
  const filterBy = async (things: string, color: string) => {
    await page
      .locator(`[aria-label^="Filter by colour"][aria-label$=", ${things}"]`)
      .press("Enter");
    const list = page.getByRole("dialog", { name: `Colours of the ${things}` });
    await button(page, color).press("Enter");
    await expect(list).toHaveCount(0);
  };
  await filterBy("chapters", "Red, 1");
  await expect(page.locator('[data-dimmed="true"]').first()).toBeVisible();
  await expectAccessible(page);
  await view(page, "Ideas").press("Enter");
  await filterBy("ideas", "Red, 1");
  await check(page, 2);
});
