import { expect, test, type Page } from "@playwright/test";
import { openBlank } from "./open.ts";
import { expectAccessible } from "./accessible.ts";

const field = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });
const inList = (page: Page, name: string) => page.locator("button[data-tag]", { hasText: name });

async function add(page: Page, name: string) {
  await page.getByRole("button", { name: "+ New tag" }).click();
  await page.keyboard.type(name);
  await page.keyboard.press("Enter");
  await expect(inList(page, name)).toBeFocused();
}

async function openTypes(page: Page) {
  await page.getByText("Types of tags").click();
}

test.beforeEach(async ({ page }) => {
  await openBlank(page);
  await page.getByRole("tab", { name: "Tags" }).click();
});

test("a new tag is Unknown and opens, and a name that exists opens the tag that has it", async ({
  page,
}) => {
  await expect(page.getByText("No tags yet.")).toBeVisible();
  await expectAccessible(page);
  await add(page, "Mara");
  await expect(page.getByRole("region", { name: "Unknown" }).getByText("Mara")).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Type" })).toHaveValue("unknown");
  await add(page, "Fog");
  await add(page, "mara");
  await expect(page.locator("button[data-tag][aria-current]")).toHaveCount(2);
  await expect(page.getByRole("heading", { level: 3, name: "Mara" })).toBeVisible();
  await expectAccessible(page);
});

test("everything about a tag can be changed, and undone", async ({ page }) => {
  await add(page, "Mara");
  await field(page, "Name").fill("Mara Quill");
  await field(page, "Name").press("Enter");
  await field(page, "Icon (one symbol, or none)").fill("🗝️ key");
  await page.keyboard.press("Tab");
  await expect(field(page, "Icon (one symbol, or none)")).toHaveValue("🗝️");
  await page.getByRole("combobox", { name: "Type" }).selectOption("Character");
  await page.getByRole("button", { name: "Colour: automatic" }).click();
  await page.getByRole("button", { name: "Violet", exact: true }).click();
  await field(page, "Description").click();
  await page.keyboard.type("The keeper.");
  await page.keyboard.press("Enter");
  await page.keyboard.type("She is <old> & ");
  await page.keyboard.press("ControlOrMeta+b");
  await page.keyboard.type("kind.");
  await field(page, "Notes").fill("Ask about her age.");
  await page.keyboard.press("Tab");

  // Everything is still there after another view was open.
  await page.getByRole("textbox", { name: "Title of the story" }).focus();
  await inList(page, "Mara Quill").click();
  await expect(page.getByRole("region", { name: "Character", exact: true })).toContainText(
    "🗝️ Mara Quill",
  );
  await expect(page.getByRole("button", { name: "Colour: Violet" })).toBeVisible();
  await expect(field(page, "Description")).toContainText("She is <old> & kind.");
  await expect(field(page, "Notes")).toHaveValue("Ask about her age.");
  await expectAccessible(page);

  const undo = page.getByRole("button", { name: "Undo" });
  while ((await undo.getAttribute("aria-disabled")) === "false") await undo.click();
  await expect(page.getByText("No tags yet.")).toBeVisible();
});

test("a name that another tag has, or no name, is refused", async ({ page }) => {
  await add(page, "Mara");
  await add(page, "Fog");
  await field(page, "Name").fill(" mara ");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert")).toHaveText("Another tag is already called “mara”.");
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(field(page, "Name")).toHaveValue("Fog");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await field(page, "Name").fill("");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("alert")).toHaveText("A tag needs a name.");
  await expect(field(page, "Name")).toHaveValue("Fog");
});

test("searching looks in names and other names", async ({ page }) => {
  await add(page, "Mara");
  await field(page, "Add another name").fill("Miss Quill");
  await page.keyboard.press("Enter");
  await expect(field(page, "Add another name")).toHaveValue("");
  await add(page, "Fog");
  const search = page.getByRole("searchbox", { name: "Search tags" });
  await search.fill("QUILL");
  await expect(page.locator("li button[data-tag]")).toHaveText([/Mara/]);
  await search.fill("rain");
  await expect(page.getByText("No tag matches.")).toBeVisible();
  await search.fill("");
  await expect(page.locator("li button[data-tag]")).toHaveCount(2);
});

test("a name that two tags share says so, and can be removed", async ({ page }) => {
  await add(page, "Ann");
  await add(page, "Mara");
  await field(page, "Add another name").fill("ann");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Also a name of Ann.")).toBeVisible();
  await page.getByRole("button", { name: "Remove the name ann" }).click();
  await expect(page.getByText("Also a name of Ann.")).toHaveCount(0);
});

test("deleting needs a second click before the focus goes elsewhere", async ({ page }) => {
  await page.clock.install();
  await add(page, "Mara");
  await add(page, "Fog");
  await page.getByRole("button", { name: "Delete the tag Fog" }).click();
  await expect(page.getByRole("button", { name: "Delete tag?" })).toBeVisible();
  await page.clock.runFor(60_000);
  await expect(page.getByRole("button", { name: "Delete tag?" })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.getByRole("button", { name: "Delete the tag Fog" }).click();
  await page.getByRole("button", { name: "Delete tag?" }).click();
  await expect(inList(page, "Fog")).toHaveCount(0);
  await expect(inList(page, "Mara")).toBeFocused();
  await page.getByRole("button", { name: "Delete the tag Mara" }).press("Enter");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "+ New tag" })).toBeFocused();
});

test("types can be added, renamed and removed, and Unknown takes the tags", async ({ page }) => {
  await openTypes(page);
  await field(page, "New type").fill("Place");
  await page.keyboard.press("Enter");
  const type = page.getByRole("combobox", { name: "Type" });
  await add(page, "The pier");
  await type.selectOption("Place");
  await expect(type.getByRole("option")).toHaveText([
    "Location",
    "Character",
    "Emotion",
    "Scene type",
    "Setup",
    "Payoff",
    "Object",
    "Theme",
    "Place",
    "Unknown",
  ]);

  await field(page, "Name of the type Place").fill("theme");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert")).toHaveText("Another type is already called “theme”.");
  await field(page, "Name of the type Place").fill("Setting");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("region", { name: "Setting" })).toContainText("The pier");
  await expectAccessible(page);

  await page.getByRole("button", { name: "Remove the type Setting" }).click();
  await page.getByRole("button", { name: "Remove Setting? 1 tag will be Unknown." }).click();
  await expect(page.getByRole("region", { name: "Unknown" })).toContainText("The pier");
  await expect(page.getByRole("button", { name: "Remove the type Unknown" })).toHaveCount(0);
  await expect(field(page, "Name of the type Unknown")).toHaveCount(0);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });

  test("a tag can be made and changed by touch, and nothing is wider than the page", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "+ New tag" }).tap();
    await page.keyboard.type("A tag with a very long name that needs more than one line");
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: "Colour: automatic" }).tap();
    await page.getByRole("button", { name: "Deep pink", exact: true }).tap();
    await expect(page.getByRole("button", { name: "Colour: Deep pink" })).toBeVisible();
    await openTypes(page);
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra).toBeLessThanOrEqual(0);
    await expectAccessible(page);
  });
});
