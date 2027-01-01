import { expect, test, type Page, type Request } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { expectSaid } from "./byName.ts";
import { chooseInMenu, expectCan, openBlank } from "./open.ts";
import { openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES } from "./skins.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const item = (page: Page, name: string) => page.getByRole("menuitem", { name, exact: true });
const settings = (page: Page) => page.getByRole("dialog", { name: "System settings" });
const ITEMS = [
  "Undo",
  "Redo",
  "New story",
  "Open story",
  "Upload story",
  "Save story",
  "Download story",
  "Export Markdown",
  "System settings",
  "History",
  /^Give feedback/,
  /^Report a bug/,
  /^Request a feature/,
];
const FORMS = {
  "Give feedback": "feedback.yml",
  "Report a bug": "bug-report.yml",
  "Request a feature": "feature-request.yml",
};

/** Answers for GitHub, so that nothing is asked of it, and keeps what was asked. */
async function withoutGitHub(page: Page): Promise<readonly Request[]> {
  const asked: Request[] = [];
  await page.context().route("https://github.com/**", (route) => {
    asked.push(route.request());
    return route.fulfill({ contentType: "text/html", body: "<title>A form</title>" });
  });
  return asked;
}

for (const width of [1500, 320]) {
  test(`${width} pixels wide, the keyboard opens the menu and comes back to it`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await openBlank(page);
    const menu = button(page, "Menu");
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await menu.focus();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menuitem")).toHaveText(ITEMS);
    await expect(item(page, "New story")).toBeFocused();
    await expectAccessible(page);
    await page.keyboard.press("End");
    await expect(item(page, "Request a feature")).toBeFocused();
    await page.keyboard.press("s");
    await page.keyboard.press("y");
    await expect(item(page, "System settings")).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(menu).toBeFocused();

    await page.keyboard.press("ArrowDown");
    await page.keyboard.type("sys");
    await page.keyboard.press("Enter");
    await expect(settings(page)).toBeVisible();
    await expect(page.getByRole("menu")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(settings(page)).toHaveCount(0);
    await expect(menu).toBeFocused();
  });
}

test("the menu asks for a file with the keyboard, and a click beside it closes it", async ({
  page,
}) => {
  // Playwright misses a file chooser that comes right after it begins to wait.
  const chooser = page.waitForEvent("filechooser", { timeout: 20_000 });
  await openBlank(page);
  await button(page, "Menu").focus();
  await page.keyboard.press("Enter");
  // Keys that come before the menu has the focus go elsewhere.
  await expect(item(page, "New story")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(item(page, "Open story")).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(item(page, "Upload story")).toBeFocused();
  await page.keyboard.press("Enter");
  await chooser;
  await button(page, "Menu").click();
  await expect(page.getByRole("menu")).toBeVisible();
  await page.mouse.click(400, 600);
  await expect(page.getByRole("menu")).toHaveCount(0);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });

  test("a finger opens the menu and what is in it", async ({ page }) => {
    await openBlank(page);
    await button(page, "Menu").tap();
    await expect(page.getByRole("menuitem")).toHaveText(ITEMS);
    await expectAccessible(page);
    await item(page, "System settings").tap();
    await expect(settings(page)).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });

  test("a finger opens a form", async ({ page }) => {
    await withoutGitHub(page);
    await openBlank(page);
    await button(page, "Menu").tap();
    const opened = page.waitForEvent("popup");
    await item(page, "Give feedback").tap();
    await expect(await opened).toHaveURL(/template=feedback\.yml$/);
  });
});

test("the menu undoes and redoes what was written in a scene, from another view", async ({
  page,
}) => {
  await openScenes(page);
  await expectCan(page, "Redo", false);
  await page.getByRole("tab", { name: "Wheel" }).click();
  await page.getByRole("option", { name: "Ash", exact: true }).dblclick();
  const editor = page.getByRole("region", { name: "Scene Inspector" });
  const title = editor.getByRole("textbox", { name: "Title" });
  await title.fill("Embers");
  await editor.getByRole("button", { name: "Close" }).click();

  // Nothing is selected here, and the scene isn’t on this page.
  await page.getByRole("tab", { name: "Ideas" }).click();
  await button(page, "Menu").focus();
  await page.keyboard.press("Enter");
  await expect(item(page, "Undo")).toBeFocused();
  await expect(item(page, "Redo")).toBeDisabled();
  await expectAccessible(page);
  await page.keyboard.press("Enter");
  await expectSaid(page, /^Undone\./);
  await expect(button(page, "Menu")).toBeFocused();
  await expect(page.getByRole("tab", { name: "Ideas" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("tab", { name: "Wheel" }).click();
  await expect(page.getByRole("option", { name: "Ash", exact: true })).toBeVisible();

  await page.getByRole("tab", { name: "Threads" }).click();
  await chooseInMenu(page, "Redo");
  await expectSaid(page, /^Redone\./);
  await expectCan(page, "Redo", false);
  await page.getByRole("tab", { name: "Wheel" }).click();
  await expect(page.getByRole("option", { name: "Embers", exact: true })).toBeVisible();
});

test("each form opens on GitHub in a new tab, after a word about it, and the story stays", async ({
  page,
}) => {
  const asked = await withoutGitHub(page);
  await openScenes(page);
  const before = page.url();
  // One menu at a time.
  /* oxlint-disable no-await-in-loop */
  for (const [name, file] of Object.entries(FORMS)) {
    await button(page, "Menu").focus();
    await page.keyboard.press("Enter");
    await expect(item(page, "New story")).toBeFocused();
    // To be seen above the three, and not only in what a screen reader hears of each.
    await expect(
      page
        .getByRole("group", { name: "Feedback on GitHub" })
        .getByText("You sign in to GitHub to send it. It is public, so leave out what is private")
        .first(),
    ).toBeVisible();
    await expect(item(page, name)).toHaveAccessibleDescription(
      /^Opens in a new tab\. You sign in to GitHub .* It is public, .* private in your story\.$/,
    );
    const opened = page.waitForEvent("popup");
    await page.keyboard.type(name.slice(0, 5));
    await expect(item(page, name)).toBeFocused();
    await page.keyboard.press("Enter");
    const form = await opened;
    await expect(form).toHaveTitle("A form");
    expect(form.url()).toBe(
      `https://github.com/trebizondoculpepper/plotty2/issues/new?template=${file}`,
    );
    expect(await form.evaluate(() => window.opener === null && document.referrer === "")).toBe(
      true,
    );
    await form.close();
    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect(button(page, "Menu")).toBeFocused();
  }
  /* oxlint-enable no-await-in-loop */
  expect(page.url()).toBe(before);
  await expect(page.getByRole("heading", { level: 1, name: "Cinder" })).toBeVisible();
  // Three pages, and nothing sent to them.
  expect(asked.map((request) => [request.method(), request.postData()])).toEqual(
    Object.keys(FORMS).map(() => ["GET", null]),
  );
});

test("the search opens a form too, and says the same about it", async ({ page }) => {
  await withoutGitHub(page);
  await openBlank(page);
  await page.getByRole("combobox", { name: "Search" }).fill("report a bug");
  const found = page.getByRole("option", { name: /Report a bug on GitHub/ });
  await expect(found).toContainText("It is public");
  const opened = page.waitForEvent("popup");
  await found.click();
  await expect(await opened).toHaveURL(/template=bug-report\.yml$/);
});

test("the menu can be read in every skin, down to the forms", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openBlank(page);
  // One page has one skin at a time.
  /* oxlint-disable no-await-in-loop */
  for (const skin of SKIN_NAMES) {
    await choose(page, skin);
    await button(page, "Menu").click();
    await expect(item(page, "Request a feature")).toBeVisible();
    await expectAccessible(page);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu")).toHaveCount(0);
  }
  /* oxlint-enable no-await-in-loop */
});
