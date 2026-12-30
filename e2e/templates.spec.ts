import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { guidance } from "./guidance.ts";
import { chooseInMenu } from "./open.ts";

/** The genres in their order, with the number of beats and the first and the last of them. */
const GENRES = [
  ["Murder mystery", 8, "The Closed World", "The Reveal"],
  ["Romance", 8, "Two Lives", "Love Is Chosen"],
  ["Tragedy", 6, "Standing", "The Fall"],
  ["Heist", 7, "The Target", "Escape and After"],
  ["Horror", 6, "Normal Life", "What Remains"],
  ["Body horror", 9, "An Ordinary Body", "The End"],
] as const;

const screen = (page: Page) => page.getByRole("dialog", { name: "New story" });
const card = (page: Page, name: string) => screen(page).getByRole("radio", { name, exact: true });
const beats = (page: Page) => screen(page).getByRole("region", { name: /begins with$/ });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const scenes = (page: Page) => page.getByRole("region", { name: /^Chapter 1 \(/ }).getByRole("row");
const title = (page: Page) => page.getByRole("textbox", { name: "Title", exact: true });

async function create(page: Page) {
  await screen(page).getByRole("button", { name: "Create story" }).click();
  await expect(screen(page)).toHaveCount(0);
  await page.getByRole("tab", { name: "Scenes", exact: true }).click();
}

test("the six genres stand together, and the keys go through them", async ({ page }) => {
  await page.goto("./");
  const groups = screen(page).getByRole("group");
  await expect(groups).toHaveCount(2);
  await expect(groups.last()).toHaveAccessibleName("Genres");
  await expect(groups.last().getByRole("radio")).toHaveCount(GENRES.length);
  await groups.first().getByRole("radio").last().focus();
  for (const [name, count, first, last] of GENRES) {
    await page.keyboard.press("ArrowDown");
    await expect(card(page, name)).toBeFocused();
    await expect(beats(page)).toContainText("What it depends on:");
    const items = beats(page).getByRole("listitem");
    await expect(items).toHaveCount(count);
    await expect(items.first()).toContainText(`${first}. `);
    await expect(items.last()).toContainText(`${last}. `);
  }
  await expectAccessible(page);
});

// The beats of each genre are in src/templates/templates.test.ts.
test("a genre gives a story that can be changed, and a fresh one the next time", async ({
  page,
}) => {
  const [name, count, first, last] = GENRES[0];
  await page.goto("./");
  await card(page, name).click();
  await create(page);
  await expect(scenes(page)).toHaveCount(count);
  await expect(scenes(page).first()).toContainText(first);
  await expect(scenes(page).last()).toContainText(last);

  await scenes(page).first().click();
  await button(page, "Scene Inspector").click();
  await title(page).fill("The Milk Run");
  await title(page).press("Enter");
  await page.keyboard.press("Escape");
  await expect(scenes(page).first()).toContainText("The Milk Run");

  await chooseInMenu(page, "New story");
  await card(page, name).click();
  await create(page);
  await expect(scenes(page)).toHaveCount(count);
  await expect(scenes(page).first()).toContainText(first);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true });

  test("a genre is chosen by touch", async ({ page }) => {
    await page.goto("./");
    await screen(page).getByText("Body horror", { exact: true }).tap();
    await expect(beats(page).getByRole("listitem")).toHaveCount(9);
    await expectAccessible(page);
    await create(page);
    await expect(scenes(page)).toHaveCount(9);
  });
});

test("a genre suggests its guide once, and the author’s choice is kept", async ({ page }) => {
  await page.goto("./");
  await card(page, "Body horror").click();
  await create(page);
  await page.getByRole("tab", { name: "Story", exact: true }).click();
  await expect(guidance(page)).toHaveValue("");

  await chooseInMenu(page, "New story");
  await card(page, "Tragedy").click();
  await create(page);
  await page.getByRole("tab", { name: "Story", exact: true }).click();
  await expect(guidance(page)).toHaveValue("freytags-pyramid");
  await guidance(page).selectOption("Off");
  await expect(guidance(page)).toHaveValue("");
  await expectAutosaved(page);
  await page.reload();
  await page.getByRole("tab", { name: "Story", exact: true }).click();
  await expect(guidance(page)).toHaveValue("");
});
