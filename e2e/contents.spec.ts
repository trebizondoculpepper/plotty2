import { chooseFromElsewhere } from "./chapterMenu.ts";
import { chooseChapters } from "./chapterBar.ts";
import { expect, test, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { drag, example, openScenes } from "./scenes.ts";
import { swipe } from "./touch.ts";
import { chooseInMenu } from "./open.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const contents = (page: Page) => page.getByRole("navigation", { name: "Contents" });
const row = (page: Page, name: string) =>
  contents(page).getByRole("listitem").filter({ hasText: name });
const entry = (page: Page, name: string) =>
  row(page, name).getByRole("button", { name: /words?$/ });
const book = (page: Page) => page.getByRole("article", { name: "The story" });
const editor = (page: Page) => page.getByRole("region", { name: "Scene Inspector" });

/** Ash, Snow and Rose are long enough to scroll. Fog is unplaced, and Mist has no words. */
function written(): Story {
  const story = example();
  const texts: Record<string, string> = {
    Ash: "Ash falls. ".repeat(5),
    Snow: "Snow lies. ".repeat(4),
    Rose: "Rose grows. ".repeat(3),
    Fog: "Fog. ",
  };
  return {
    ...story,
    scenes: story.scenes.map((scene) => ({
      ...scene,
      text: `<p>${texts[scene.title]?.trim() ?? ""}</p>`.repeat(scene.chapter ? 20 : 1),
    })),
  };
}

async function open(page: Page) {
  await page.clock.install();
  await openScenes(page, written());
  await page.getByRole("tab", { name: "Text" }).click();
  await button(page, "Contents").click();
  await page.clock.runFor(1000);
}

async function expectRows(page: Page, ...titles: string[]) {
  const rows = contents(page).getByRole("listitem");
  await expect(rows).toHaveCount(titles.length);
  for (const [i, title] of titles.entries()) await expect(rows.nth(i)).toContainText(title);
}

test.describe("on a wide screen", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1400, height: 800 });
    await open(page);
  });

  test("it lists chapters and scenes, and starts hidden", async ({ page }) => {
    await expectRows(page, "Ash", "Snow", "Rose", "Fog", "Mist");
    await expect(row(page, "Ash")).toContainText("200 words");
    await expect(row(page, "Fog")).toContainText("1 word");
    await expect(contents(page).getByRole("heading", { level: 3 })).toHaveText([
      /Arrival \(2\)/,
      /Storm \(1\)/,
      /Home \(0\)/,
      /Unplaced \(2\)/,
    ]);
    await expectAccessible(page);
    await button(page, "Close the contents").click();
    await expect(contents(page)).toHaveCount(0);
    await expect(button(page, "Contents")).toBeFocused();
    await expect(button(page, "Contents")).toHaveAttribute("aria-expanded", "false");
  });

  test("a click goes to the scene, and the one being read is marked", async ({ page }) => {
    await expect(entry(page, "Ash")).toHaveAttribute("aria-current", "true");
    await entry(page, "Snow").click();
    await expect(book(page).getByText("Snow lies.").first()).toBeInViewport();
    const heading = book(page).getByRole("heading", { name: "Snow" });
    await expect.poll(async () => (await heading.boundingBox())?.y).toBeLessThan(120);
    await expect(entry(page, "Snow")).toHaveAttribute("aria-current", "true");
    await expect(entry(page, "Ash")).toHaveAttribute("aria-current", "false");
    await page.mouse.move(900, 500);
    await page.mouse.wheel(0, -4000);
    await expect(entry(page, "Ash")).toHaveAttribute("aria-current", "true");
    // The last scene can't reach the top, and is marked all the same.
    await entry(page, "Rose").click();
    await page.clock.runFor(500);
    await expect(entry(page, "Rose")).toHaveAttribute("aria-current", "true");
    // Without words in the text there is only the scene itself.
    await entry(page, "Fog").click();
    await expect(editor(page).getByRole("textbox", { name: "Title" })).toHaveValue("Fog");
  });

  test("dragging changes the order everywhere, and Undo takes it back", async ({ page }) => {
    await drag(page, row(page, "Rose"), row(page, "Snow"), 0.5, 0.2);
    await expectRows(page, "Ash", "Rose", "Snow", "Fog", "Mist");
    await expect(book(page).getByRole("heading", { level: 2 })).toHaveText([
      "Arrival",
      "Storm",
      "Home",
    ]);
    await page.clock.runFor(1000);
    await drag(page, row(page, "Fog"), row(page, "Snow"), 0.5, 0.8);
    await expectRows(page, "Ash", "Rose", "Snow", "Fog", "Mist");
    await expect(contents(page).getByRole("heading", { level: 3 }).last()).toContainText("(1)");
    await expect(book(page)).toContainText("Fog.");

    await page.getByRole("tab", { name: "Scenes" }).click();
    const cards = page.getByRole("region", { name: /^Arrival \(/ }).getByRole("row");
    await expect(cards).toHaveCount(4);
    for (const [i, title] of ["Ash", "Rose", "Snow", "Fog"].entries()) {
      await expect(cards.nth(i)).toHaveAccessibleName(title);
    }
    await page.clock.runFor(1000);
    await chooseInMenu(page, "Undo");
    await page.getByRole("tab", { name: "Text" }).click();
    await expect(contents(page).getByRole("heading", { level: 3 }).last()).toContainText("(2)");
    await page.clock.runFor(1000);
    await chooseInMenu(page, "Undo");
    await expectRows(page, "Ash", "Snow", "Rose", "Fog", "Mist");
    await expect(book(page).getByRole("heading", { level: 2 })).toHaveText([
      "Arrival",
      "Storm",
      "Home",
    ]);
  });

  test("the keys move a scene, and keep the focus on it", async ({ page }) => {
    await entry(page, "Snow").focus();
    await page.keyboard.press("ControlOrMeta+ArrowRight");
    await expect(contents(page).getByRole("heading", { level: 3 }).nth(1)).toContainText(
      "Storm (2)",
    );
    await expectRows(page, "Ash", "Rose", "Snow", "Fog", "Mist");
    await expect(entry(page, "Snow")).toBeFocused();
    await expect(page.getByText("Snow moved: 2 of 2 in Storm.")).toBeAttached();
    // Nothing else here acts on a scene.
    await page.keyboard.press("Delete");
    await page.keyboard.press("u");
    await expectRows(page, "Ash", "Rose", "Snow", "Fog", "Mist");
  });

  test("a scene is added to a chapter, and a change of chapters shows at once", async ({
    page,
  }) => {
    await contents(page).getByRole("button", { name: "+ Add scene to Home" }).click();
    await expect(editor(page).getByRole("textbox", { name: "Title" })).toHaveValue("New Card");
    await expectRows(page, "Ash", "Snow", "Rose", "New Card", "Fog", "Mist");
    await chooseChapters(page, "Storm");
    await expectRows(page, "Rose", "Fog", "Mist");
    await chooseFromElsewhere(page, "Storm", "Move earlier");
    await chooseChapters(page);
    await expectRows(page, "Rose", "Ash", "Snow", "New Card", "Fog", "Mist");
  });

  test("folding, the width and being open are remembered", async ({ page }) => {
    await contents(page)
      .getByRole("button", { name: /Arrival/, expanded: true })
      .click();
    await expectRows(page, "Rose", "Fog", "Mist");
    await expect(book(page)).toContainText("Ash falls.");
    await button(page, "Fold all").click();
    await expectRows(page, "Fog", "Mist");
    const edge = page.getByRole("separator", { name: "Width of the contents" });
    await edge.focus();
    await page.keyboard.press("ArrowRight");
    await expect(edge).toHaveAttribute("aria-valuenow", "320");
    const box = await edge.boundingBox();
    if (!box) throw new Error("Not on the page");
    await page.mouse.move(box.x + 8, box.y + 100);
    await page.mouse.down();
    await page.mouse.move(box.x + 108, box.y + 100, { steps: 3 });
    await page.mouse.up();
    await expect(edge).toHaveAttribute("aria-valuenow", "420");
    expect((await contents(page).boundingBox())?.width).toBeCloseTo(420, 0);

    await page.getByRole("tab", { name: "Ideas" }).click();
    await page.getByRole("tab", { name: "Text" }).click();
    await expectRows(page, "Fog", "Mist");
    await expect(edge).toHaveAttribute("aria-valuenow", "420");
    await button(page, "Unfold all").click();
    await expectRows(page, "Ash", "Snow", "Rose", "Fog", "Mist");
  });
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });

  test("it lies over the text, and a tap goes to the scene", async ({ page }) => {
    await open(page);
    await expectAccessible(page);
    const [from, to] = [
      await row(page, "Rose").getByRole("button", { name: "Move Rose to…" }).boundingBox(),
      await row(page, "Ash").boundingBox(),
    ];
    if (!from || !to) throw new Error("Not on the page");
    await swipe(
      page,
      [from.x + from.width / 2, from.y + from.height / 2],
      [to.x + to.width / 2, to.y + 4],
    );
    await expectRows(page, "Rose", "Ash", "Snow", "Fog", "Mist");
    await entry(page, "Snow").tap();
    await expect(contents(page)).toHaveCount(0);
    await expect(book(page).getByText("Snow lies.").first()).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});
