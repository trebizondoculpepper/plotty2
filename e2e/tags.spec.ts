import { chooseType, openTag, typeOf } from "./tagType.ts";
import { expect, test, type Page } from "@playwright/test";
import { openBlank, undoAll } from "./open.ts";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";

const field = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });
const inList = (page: Page, name: string) => page.locator("button[data-tag]", { hasText: name });

/** The Utility tags that every new story has. */
const SEEDED = 6;

async function expectSeeded(page: Page, ...names: string[]) {
  const group = page.getByRole("region", { name: "Utility", exact: true });
  await expect(group.locator("button[data-tag]")).toHaveText(names.map((name) => new RegExp(name)));
}

async function add(page: Page, name: string) {
  await page.getByRole("button", { name: "+ New tag" }).click();
  await page.keyboard.type(name);
  await page.keyboard.press("Enter");
  await expect(inList(page, name)).toBeFocused();
}

async function addAndOpen(page: Page, name: string) {
  await add(page, name);
  await openTag(page, name);
}

const OPEN_LIST = [
  // Only the open list can be used, so the rest of the page is hidden.
  ...["landmark-one-main", "page-has-heading-one", "region"],
  // The name of an option is the type. What the type means is its description, and visible too.
  "label-content-name-mismatch",
];

test.beforeEach(async ({ page }) => {
  await openBlank(page);
  await page.getByRole("tab", { name: "Tags" }).click();
});

test("a new tag is Unknown and picked out, and so is the tag that has the name already", async ({
  page,
}) => {
  await expectSeeded(page, "Question", "Fix", "Keep", "Star", "Rewrite", "Text");
  await expectAccessible(page);
  await add(page, "Mara");
  await expect(page.getByRole("region", { name: "Unknown" }).getByText("Mara")).toBeVisible();
  await add(page, "Fog");
  await page.getByRole("button", { name: "+ New tag" }).click();
  await page.keyboard.type("mara");
  await page.keyboard.press("Enter");
  await expect(inList(page, "Mara")).toBeFocused();
  await expect(inList(page, "Mara")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("button[data-tag][aria-pressed]")).toHaveCount(2 + SEEDED);
  await page.getByRole("button", { name: "Open the tag Mara" }).click();
  await expect(typeOf(page)).toHaveAccessibleName("Unknown Type");
  await expectAccessible(page);
});

test("everything about a tag can be changed, and undone", async ({ page }) => {
  await addAndOpen(page, "Mara");
  await field(page, "Name").fill("Mara Quill");
  await field(page, "Name").press("Enter");
  await field(page, "Icon (one symbol, or none)").fill("🗝️ key");
  await page.keyboard.press("Tab");
  await expect(field(page, "Icon (one symbol, or none)")).toHaveValue("🗝️");
  await chooseType(page, "Character");
  await page.getByRole("button", { name: "Colour: Blue, as its type" }).click();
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
  await page.getByRole("tab", { name: "Tags" }).focus();
  await expect(page.getByRole("region", { name: "Character", exact: true })).toContainText(
    "🗝️ Mara Quill",
  );
  await expect(page.getByRole("button", { name: "Colour: Violet" })).toBeVisible();
  await expect(field(page, "Description")).toContainText("She is <old> & kind.");
  await expect(field(page, "Notes")).toHaveValue("Ask about her age.");
  await expectAccessible(page);

  await undoAll(page);
  await expect(inList(page, "Mara")).toHaveCount(0);
});

test("a name that another tag has, or no name, is refused", async ({ page }) => {
  await add(page, "Mara");
  await addAndOpen(page, "Fog");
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
  await addAndOpen(page, "Mara");
  await field(page, "Add another name").fill("Miss Quill");
  await page.keyboard.press("Enter");
  await expect(field(page, "Add another name")).toHaveValue("");
  await addAndOpen(page, "Fog");
  const search = page.getByRole("searchbox", { name: "Search tags" });
  await search.fill("QUILL");
  await expect(page.locator("li button[data-tag]")).toHaveText([/Mara/]);
  await search.fill("rain");
  await expect(page.getByText("No tag matches.")).toBeVisible();
  await search.fill("");
  await expect(page.locator("li button[data-tag]")).toHaveCount(2 + SEEDED);
});

test("a name that two tags share says so, and can be removed", async ({ page }) => {
  await add(page, "Ann");
  await addAndOpen(page, "Mara");
  await field(page, "Add another name").fill("ann");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Also a name of Ann.")).toBeVisible();
  await page.getByRole("button", { name: "Remove the name ann" }).click();
  await expect(page.getByText("Also a name of Ann.")).toHaveCount(0);
});

test("deleting needs a second click before the focus goes elsewhere", async ({ page }) => {
  await page.clock.install();
  await add(page, "Mara");
  await addAndOpen(page, "Fog");
  await page.getByRole("button", { name: "Delete the tag Fog" }).click();
  await expect(page.getByRole("button", { name: "Delete tag?" })).toBeVisible();
  await page.clock.runFor(60_000);
  await expect(page.getByRole("button", { name: "Delete tag?" })).toBeFocused();
  await page.keyboard.press("Tab");
  await page.getByRole("button", { name: "Delete the tag Fog" }).click();
  await page.getByRole("button", { name: "Delete tag?" }).click();
  await expect(inList(page, "Fog")).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Tag Inspector" })).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Tags" })).toBeFocused();
});

test("the keys choose a type, and each says what it means", async ({ page }) => {
  await addAndOpen(page, "The pier");
  await typeOf(page).focus();
  await expect(typeOf(page)).toHaveAccessibleDescription(
    "No type has been chosen yet, or none fits.",
  );
  await page.keyboard.press("Enter");
  const options = page.getByRole("listbox").getByRole("option");
  await expect(options).toHaveCount(13);
  const here = page.getByRole("option", { name: "Unknown", exact: true });
  await expect(here).toBeFocused();
  await expect(here).toHaveAttribute("aria-selected", "true");
  await expect(
    page.getByRole("option", { name: "Thing", exact: true }),
  ).toHaveAccessibleDescription(/what it does, what it reveals.*For example: The glass slipper/);
  await expectAccessible(page, OPEN_LIST);
  await page.keyboard.type("loc");
  await expect(page.getByRole("option", { name: "Location", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(typeOf(page)).toBeFocused();
  await expect(typeOf(page)).toHaveAccessibleName("Unknown Type");

  await page.keyboard.press("Enter");
  await page.keyboard.press("Home");
  await page.keyboard.press("Enter");
  await expect(typeOf(page)).toBeFocused();
  await expect(typeOf(page)).toHaveAccessibleName("Location Type");
  await expect(page.getByRole("region", { name: "Location" })).toContainText("The pier");
  // The list of types can't be changed.
  await expect(
    page.getByRole("button", { name: /(new|add|rename|remove|delete).* type/i }),
  ).toHaveCount(0);
});

test("a tag has the icon and colour of its type, until it has its own", async ({ page }) => {
  await addAndOpen(page, "The pier");
  const icon = field(page, "Icon (one symbol, or none)");
  const reset = page.getByRole("button", { name: "Reset to defaults" });
  await chooseType(page, "Location");
  await expect(icon).toHaveValue("📍");
  await expect(page.getByRole("button", { name: "Colour: Green, as its type" })).toBeVisible();
  await expect(reset).toHaveCount(0);

  await icon.fill("★");
  await page.keyboard.press("Enter");
  await chooseType(page, "Theme");
  await expect(icon).toHaveValue("★");
  await expect(page.getByRole("button", { name: "Colour: Purple, as its type" })).toBeVisible();
  await reset.press("Enter");
  await expect(icon).toHaveValue("🧭");
  await expect(icon).toBeFocused();
  await expect(reset).toHaveCount(0);

  await chooseType(page, "Utility");
  await expect(typeOf(page)).toHaveAccessibleDescription(/no part of what happens in it/);
  await expect(icon).toHaveValue("📌");
  await expect(page.getByRole("button", { name: "Colour: Pale grey, as its type" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Utility" })).toContainText("The pier");
  await expectAccessible(page);
  await expectAutosaved(page);
  await page.reload();
  await expect(page.getByRole("region", { name: "Utility" })).toContainText("The pier");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });

  test("a tag can be made and changed by touch, and nothing is wider than the page", async ({
    page,
  }) => {
    await page.getByRole("button", { name: "+ New tag" }).tap();
    await page.keyboard.type("A tag with a very long name that needs more than one line");
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: /^Open the tag A tag/ }).tap();
    await page.getByRole("button", { name: "Colour: Grey, as its type" }).tap();
    await page.getByRole("button", { name: "Deep pink", exact: true }).tap();
    await expect(page.getByRole("button", { name: "Colour: Deep pink" })).toBeVisible();
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra).toBeLessThanOrEqual(0);
    await expectAccessible(page);
  });
});

test("the Utility tags of a new story are the author's to change and delete", async ({ page }) => {
  await openTag(page, "Fix");
  await expect(field(page, "Icon (one symbol, or none)")).toHaveValue("!");
  await expect(field(page, "Description")).toHaveText("Something here must change.");
  await field(page, "Name").fill("Mend");
  await field(page, "Name").press("Enter");
  await openTag(page, "Star");
  await page.getByRole("button", { name: "Delete the tag Star" }).click();
  await page.getByRole("button", { name: "Delete tag?" }).click();
  await openTag(page, "Text");
  await expect(field(page, "Icon (one symbol, or none)")).toHaveValue("Aa");
  await page.keyboard.press("Escape");
  await expectSeeded(page, "Question", "Mend", "Keep", "Rewrite", "Text");
  await expectAutosaved(page);
  await page.reload();
  await expectSeeded(page, "Question", "Mend", "Keep", "Rewrite", "Text");
  await page.setViewportSize({ width: 320, height: 720 });
  await expectAccessible(page);
});
