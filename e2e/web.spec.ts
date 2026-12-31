import { chooseForChapter } from "./chapterMenu.ts";
import { expect, test, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { isFaded } from "./fading.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const web = (page: Page) => page.getByRole("group", { name: "Encounters", exact: true });
const dot = (page: Page, name: string) => web(page).getByRole("button", { name, exact: true });
const line = (page: Page, tag: string) => page.locator(`[data-line="${tag}"]`);
const names = (page: Page) => page.getByRole("list", { name: "Tags in Encounters" });
const columns = (page: Page) => page.locator("[data-column]");

/** The shoe is in Ash, Rose and Fog, the clock in Snow and Rose, and the cat in no scene. */
function tagged(): Story {
  const story = example();
  const look = { type: "thing" as const, icon: "", description: "", otherNames: [], notes: "" };
  const links: Record<string, readonly (readonly [string, string])[]> = {
    Ash: [["tshoe", "made"]],
    Snow: [["tclock", ""]],
    Rose: [
      ["tshoe", "lost"],
      ["tclock", "strikes"],
    ],
    Fog: [["tshoe", ""]],
  };
  return {
    ...story,
    tags: [
      { ...look, id: "tshoe", name: "Shoe", color: "#1565c0" },
      { ...look, id: "tclock", name: "Clock", color: "#aa3333" },
      { ...look, id: "tcat", name: "Cat", color: "#228833" },
    ],
    scenes: story.scenes.map((one) => ({
      ...one,
      tags: (links[one.title] ?? []).map(([tag, role]) => ({ tag, intensity: 1, role })),
    })),
  };
}

async function open(page: Page) {
  await page.clock.install();
  await openScenes(page, tagged());
  await page.getByRole("tab", { name: "Threads" }).click();
  await button(page, "Encounters").click();
}

test.describe("on a wide screen", () => {
  test.beforeEach(({ page }) => open(page));

  test("lines run through the scenes, and meet where tags do", async ({ page }) => {
    await expect(columns(page)).toHaveText(["Ash", "Snow", "Rose", "Fog"]);
    await expect(web(page).getByRole("button")).toHaveCount(4);
    await expect(line(page, "Shoe")).toHaveCount(1);
    await expect(line(page, "Clock")).toHaveCount(1);
    await expect(dot(page, "Unplaced — Fog")).toHaveAttribute("data-unplaced", "true");
    await expect(dot(page, "Introduced — Ash")).toHaveCSS("color", "rgb(21, 101, 192)");
    await expect(page.getByText("made", { exact: true })).toBeVisible();
    // Where several meet, their roles show on hovering.
    await expect(page.getByText("lost", { exact: true })).toHaveCount(0);
    await dot(page, "Rose").hover();
    await expect(page.getByRole("tooltip")).toContainText("Shoe — Last seen — lost");
    await expect(page.getByRole("tooltip")).toContainText("Clock — Last seen — strikes");
    await dot(page, "Introduced — Ash").hover();
    await expect(page.getByRole("tooltip")).toContainText("Introduced — Ash");
    await expectAccessible(page);
  });

  test("the columns follow the order of the chapters", async ({ page }) => {
    await page.getByRole("tab", { name: "Scenes" }).click();
    await chooseForChapter(page, "Arrival", "Move later");
    await page.getByRole("tab", { name: "Threads" }).click();
    await button(page, "Encounters").click();
    await expect(columns(page)).toHaveText(["Rose", "Ash", "Snow", "Fog"]);
    await expect(dot(page, "Last seen — Ash")).toBeVisible();
  });

  test("a tag is picked out in either layout, and the choice is the same", async ({ page }) => {
    await names(page).getByRole("button", { name: "Clock" }).click();
    expect(await isFaded(line(page, "Shoe"))).toBe(true);
    expect(await isFaded(line(page, "Clock"))).toBe(false);
    expect(await isFaded(dot(page, "Introduced — Ash"))).toBe(true);
    await expect(dot(page, "Rose")).toHaveAttribute("data-faded", "false");
    const list = page.getByRole("region", { name: "Tags to show" });
    await expect(list.getByRole("button", { name: "Clock", exact: true })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await list.getByRole("checkbox", { name: "Show Shoe" }).uncheck();
    await list.getByRole("checkbox", { name: "Show Cat" }).check();
    await expect(line(page, "Shoe")).toHaveCount(0);
    // Alone at Rose now, and Fog has no other tag.
    await expect(dot(page, "Last seen — Rose")).toBeVisible();
    await expect(columns(page)).toHaveText(["Ash", "Snow", "Rose"]);
    await expect(names(page)).toContainText("No scenes yet");

    await button(page, "Swimlanes").click();
    await expect(web(page)).toHaveCount(0);
    const lane = (name: string) => page.getByRole("region", { name, exact: true });
    await expect(lane("Shoe")).toHaveCount(0);
    await expect(lane("Clock")).toHaveAttribute("data-faded", "false");
    await expect(lane("Cat")).toHaveAttribute("data-faded", "true");
    await button(page, "Clear filters").click();
    await button(page, "Encounters").click();
    await expect(names(page).getByRole("button", { name: "Clock" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  test("scenes and tags open with the pointer and the keyboard", async ({ page }) => {
    await dot(page, "Introduced — Ash").click();
    await page.keyboard.press("ArrowRight");
    await expect(dot(page, "Introduced — Snow")).toBeFocused();
    await expect(page.getByRole("tooltip")).toContainText("Introduced — Snow");
    await page.keyboard.press("Enter");
    const title = page
      .getByRole("region", { name: "Scene Inspector" })
      .getByRole("textbox", { name: "Title" });
    await expect(title).toHaveValue("Snow");
    await button(page, "Close Scene Inspector").click();
    await expect(dot(page, "Introduced — Snow")).toBeFocused();
    await dot(page, "Rose").dblclick();
    await expect(title).toHaveValue("Rose");
    await expect(dot(page, "Rose")).toHaveAttribute("aria-current", "true");
    await button(page, "Close Scene Inspector").click();
    await names(page).getByRole("button", { name: "Shoe" }).dblclick();
    await expect(page.getByRole("region", { name: "Tag Inspector" })).toBeVisible();
  });
});

for (const width of [1300, 320]) {
  test(`a dot shows the précis of its scene, ${width} pixels wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    await page.goto("./");
    const start = page.getByRole("dialog", { name: "New story" });
    await start.getByRole("radio", { name: "The Silence of the Lambs", exact: true }).check();
    await button(page, "Create story").click();
    await page.getByRole("tab", { name: "Threads" }).click();
    await button(page, "Encounters").click();
    const offer = dot(page, "An offer that isn’t real");
    const words =
      "Crawford has Clarice offer Lecter a cell with a view, in the senator’s name. The senator knows nothing of it.";
    const popUp = page.getByRole("tooltip");
    await offer.focus();
    await expect(popUp).toContainText(words);
    await expect(offer).toHaveAccessibleDescription(new RegExp(`Précis: ${words}$`));
    await expectAccessible(page);
    await page.keyboard.press("Escape");
    await expect(popUp).toHaveCount(0);
    await expect(offer).toBeFocused();
    await offer.hover();
    await expect(popUp).toContainText(words);
    await expect(popUp.getByText(/Clarice Starling — .*lies on orders$/)).toBeVisible();

    // A long one stays in the window, and none leaves no gap.
    await page.keyboard.press("Enter");
    const precis = page
      .getByRole("region", { name: "Scene Inspector" })
      .getByRole("textbox", { name: "Précis" });
    await precis.fill("One word after the other. ".repeat(80));
    await button(page, "Close Scene Inspector").click();
    await page.mouse.move(0, 0);
    await offer.hover();
    await expect(popUp).toContainText("One word after the other.");
    const box = await popUp.boundingBox();
    if (!box) throw new Error("It isn’t there.");
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(width);
    expect(box.y + box.height).toBeLessThanOrEqual(700);
    expect(await popUp.evaluate((one) => one.scrollHeight - one.clientHeight)).toBeLessThan(2);
    await offer.press("Enter");
    await precis.fill("");
    await button(page, "Close Scene Inspector").click();
    await page.mouse.move(0, 0);
    await offer.hover();
    await expect(popUp.getByText("An offer that isn’t real")).toBeVisible();
    await expect(popUp).not.toContainText("One word");
    await expect(offer).not.toHaveAccessibleDescription(/Précis/);
  });
}

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 800 } });

  test("only the drawing scrolls sideways, and the Inspector opens by touch", async ({ page }) => {
    await open(page);
    await expectAccessible(page);
    await dot(page, "Unplaced — Fog").tap();
    await page.keyboard.press("Enter");
    await expect(
      page.getByRole("region", { name: "Scene Inspector" }).getByRole("textbox", { name: "Title" }),
    ).toHaveValue("Fog");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });
});
