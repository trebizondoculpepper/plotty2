import { chapterChooser, closeChapterList } from "./chapterBar.ts";
import { notesIn, withNotes } from "./jotterNotes.ts";
import { chooseLayout } from "./wheelBar.ts";
import { expect, test, type Page } from "@playwright/test";
import { putStamp } from "../src/model/stamps.ts";
import { withSix } from "../src/testing/sixStamps.ts";
import type { Idea, Story, Tag } from "../src/model/story.ts";
import { done } from "../src/testing/done.ts";
import { expectAccessible } from "./accessible.ts";
import { LABELS } from "../src/theme/palettes.ts";
import { button } from "./byName.ts";
import { expectReadable } from "./fading.ts";
import { example, openScenes } from "./scenes.ts";
import { choose } from "./skins.ts";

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
    ...{ drawing: "", tags: [], became: [], belongsTo: [], passages: [] },
    ...more,
  });
  const all: Story = {
    ...story,
    chapters: story.chapters.map((chapter, i) => ({
      ...chapter,
      color: i === 0 ? RED : i === 1 ? TEAL : null,
    })),
    tags: [tag("tmara", "Mara"), tag("tfay", "Fay")],
    ideas: [
      idea("ia", "Too soon?", { color: RED }),
      idea("ib", "Too late?", { x: 240, y: 90 }),
      idea("ic", "A resolved one", { where: "retired", type: "theme" }),
    ],
    scenes: story.scenes.map((scene) => ({
      ...scene,
      color: scene.id === "sash" ? RED : scene.id === "srose" ? BLUE : null,
      precis: "<p>She waits.</p>",
      text: '<p>It <span style="color: #c62828">burns</span> <mark style="background-color: #ffe066">low</mark>.</p>',
      tags: ["sash", "sfog"].includes(scene.id)
        ? [{ tag: "tmara", intensity: 2, role: "lost" }]
        : [{ tag: "tfay", intensity: 1, role: "found" }],
    })),
  };
  const scenes = all.scenes.map(({ id }) => id);
  const asked = done(putStamp(withSix(all), scenes, "question")).story;
  return done(putStamp(asked, scenes, "words", "Again")).story;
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
  const srose = '<p>Check the <span style="color: #c62828">hour</span>.</p>';
  await openScenes(page, withNotes(full(), { srose }));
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
  await page.getByRole("tab", { name: "Encounters" }).press("Enter");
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
  await page.getByRole("tab", { name: "Encounters" }).press("Enter");
  await check(page, 4);
  await view(page, "Intensity").press("Enter");
  await pick();
  await check(page, 4);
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
  await chapterChooser(page).press("Enter");
  await expect(page.locator('[data-dimmed="true"]').first()).toBeVisible();
  await expectAccessible(page);
  await closeChapterList(page);
  await view(page, "Ideas").press("Enter");
  await filterBy("ideas", "Red, 1");
  await check(page, 2);
});

/** The colour that a skin gives a name. */
const named = (page: Page, name: string) =>
  page.evaluate((own) => {
    const probe = document.createElement("i");
    probe.style.color = `var(${own})`;
    document.body.append(probe);
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  }, name);

test("a faded card in Detail loses the colours of its tags and of its Jotter", async ({ page }) => {
  await button(page, "Detail").press("Enter");
  const card = page.getByRole("tabpanel").locator('[data-part="card"][aria-label="Rose"]');
  const jotter = notesIn(card);
  await card.getByRole("button", { name: "Jotter, has notes" }).press("Enter");
  const hour = jotter.getByText("hour", { exact: true });
  const tag = card.getByRole("listitem", { name: "Fay" }).locator("[data-tag-border]");
  await expect(hour).toHaveCSS("color", "rgb(198, 40, 40)");
  await expect(tag).toHaveCSS("border-left-color", "rgb(170, 51, 51)");
  await page
    .getByRole("region", { name: "Tags", exact: true })
    .getByRole("button", { name: /^Mara 2/ })
    .press("Enter");
  await page.mouse.move(0, 0);
  await expect(hour).toHaveCSS("color", await named(page, "--text-quiet"));
  await expect(tag).toHaveCSS("border-left-color", await named(page, "--line"));
  // The colours are back while it is used.
  await jotter.focus();
  await expect(hour).toHaveCSS("color", "rgb(198, 40, 40)");
  await expect(tag).toHaveCSS("border-left-color", "rgb(170, 51, 51)");
});

test("nothing joins an unplaced scene to a faded lane", async ({ page }) => {
  await view(page, "Threads").press("Enter");
  const list = page.getByRole("region", { name: "Tags to show" });
  await list.getByRole("button", { name: "Mara", exact: true }).press("Enter");
  await page.mouse.move(0, 0);
  const lines = await page
    .locator('[data-faded="true"] li + li')
    .evaluateAll((items) =>
      items.map((item) => [
        item.querySelector('[data-unplaced="true"]') !== null,
        getComputedStyle(item, "::before").borderTopColor,
      ]),
    );
  expect(lines).toEqual([
    [false, await named(page, "--line")],
    [true, "rgba(0, 0, 0, 0)"],
  ]);
});

test("a faded scene that can’t be seen isn’t readable", async ({ page }) => {
  await page
    .getByRole("region", { name: "Tags", exact: true })
    .getByRole("button", { name: /^Mara 2/ })
    .press("Enter");
  await page.mouse.move(0, 0);
  await expectReadable(page, 3);
  await page.addStyleTag({ content: '[data-dimmed="true"] { opacity: 0 }' });
  await expect(expectReadable(page, 3)).rejects.toThrow("has opacity 0");
});

test("in Windows NT 4 a selected scene has dots inside, and its ring", async ({ page }) => {
  await choose(page, "Windows NT 4");
  const row = page.getByRole("row", { name: "Snow", exact: true });
  await expect(row).toHaveCSS("background-image", "none");
  await row.click({ position: { x: 4, y: 26 } });
  await expect(row).toHaveAttribute("aria-selected", "true");
  await expect(row).toHaveCSS("background-image", /repeating-linear-gradient/);
  await expect(row).toHaveCSS("outline-style", "solid");
});
