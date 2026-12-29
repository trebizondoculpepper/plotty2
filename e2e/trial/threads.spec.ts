import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "../accessible.ts";

const open = (page: Page, name: string) => page.getByRole("tab", { name, exact: true }).click();
const boxes = (page: Page) => page.getByRole("region", { name: "Slippers" }).getByRole("button");
const row = (page: Page) => page.getByRole("region", { name: "Slippers" }).getByRole("listitem");
const cell = (page: Page, title: string) =>
  page.getByRole("gridcell", { name: title, exact: true });

async function place(page: Page, ...titles: string[]) {
  for (const title of titles) {
    await cell(page, title).click();
    await page.getByRole("button", { name: "Put at the end of the chapter" }).click();
  }
}

/** Five scenes, of which 1, 2 and 4 have the tag, and the first four are in the chapter. */
test.beforeEach(async ({ page }) => {
  await page.goto("./");
  await open(page, "Tags");
  await page.getByRole("button", { name: "+ New tag" }).click();
  await page.keyboard.type("Slippers");
  await page.keyboard.press("Enter");
  await open(page, "Trial scenes");
  for (let i = 0; i < 5; i++) await page.getByRole("button", { name: "Add a scene" }).click();
  for (const number of [1, 2, 4]) {
    await cell(page, `Scene ${number}`).click();
    await page.getByRole("button", { name: "Give the first tag" }).click();
  }
  await place(page, "Scene 1", "Scene 2", "Scene 3", "Scene 5");
});

test("a row has a box for each scene with the tag, and follows the order of the story", async ({
  page,
}) => {
  await open(page, "Threads");
  await expect(row(page)).toHaveText([
    "Introduced — Scene 1",
    "Last seen — Scene 2",
    "not seen in the last 2 scenes",
    "Unplaced — Scene 4",
  ]);
  await expect(boxes(page).first()).toHaveAttribute("title", "Chapter 1, intensity 1");
  await expectAccessible(page);

  await open(page, "Trial scenes");
  await place(page, "Scene 4", "Scene 1");
  await open(page, "Threads");
  await expect(row(page)).toHaveText([
    "Introduced — Scene 2",
    "Step 1 — Scene 4",
    "Last seen — Scene 1",
  ]);
});

test("a role shows in its box as soon as it changes, and no role leaves nothing", async ({
  page,
}) => {
  await open(page, "Threads");
  await boxes(page).first().press("Enter");
  const role = page.getByRole("combobox", { name: "Role in this scene" });
  await role.fill("revealed");
  await role.press("Enter");
  await expect(boxes(page).first()).toHaveText("Introduced — Scene 1revealed");
  await page.getByRole("textbox", { name: "Intensity" }).fill("0");
  await page.keyboard.press("Tab");
  await expect(boxes(page).first()).toHaveAttribute("title", "Chapter 1, intensity 0");
  await expect(boxes(page)).toHaveCount(3);
  await expect(boxes(page).first()).toHaveAttribute("aria-current", "true");
  await role.fill("");
  await role.press("Enter");
  await expect(boxes(page).first()).toHaveText("Introduced — Scene 1");
});

test("without a tag in a scene, the view says what to do", async ({ page }) => {
  await open(page, "Tags");
  await page.getByRole("button", { name: "Slippers" }).first().click();
  await page.getByRole("button", { name: "Delete the tag Slippers" }).click();
  await page.getByRole("button", { name: "Delete tag from 3 scenes?" }).click();
  await open(page, "Threads");
  await expect(page.getByText("No tags yet. Tag a scene to follow it here.")).toBeVisible();
  await expectAccessible(page);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });

  test("a scene opens by touch, and nothing is wider than the page", async ({ page }) => {
    await open(page, "Threads");
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra).toBeLessThanOrEqual(0);
    await boxes(page).nth(1).tap();
    await expect(page.getByRole("combobox", { name: "Role in this scene" })).toBeVisible();
    await expectAccessible(page);
  });
});
