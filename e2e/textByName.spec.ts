import { expect, test, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { chooseDestination } from "./destinations.ts";
import { expectAccessible } from "./accessible.ts";
import { button, expectSaid, tabTo } from "./byName.ts";
import { example, openScenes } from "./scenes.ts";

const contents = (page: Page) => page.getByRole("navigation", { name: "Contents" });
const row = (page: Page, name: RegExp) => contents(page).getByRole("button", { name });
const book = (page: Page) => page.getByRole("article", { name: "The story" });
const heading = (page: Page, name: string) => book(page).getByRole("heading", { level: 3, name });
const editor = (page: Page) => page.getByRole("region", { name: "Scene Inspector" });
const main = (page: Page) => editor(page).getByRole("textbox", { name: "Main text" });
const precis = (page: Page) => editor(page).getByRole("textbox", { name: "Précis" });

/** Snow and Rose have the same title. Mist and Fog are unplaced. */
function written(): Story {
  const story = example();
  return {
    ...story,
    scenes: story.scenes.map((scene) => ({
      ...scene,
      title: scene.id === "ssnow" || scene.id === "srose" ? "The invitation" : scene.title,
      precis: scene.id === "sash" ? "<p>It is cold.</p>" : "",
      text: scene.chapter === null ? "" : `<p>Here is ${scene.id}.</p>`.repeat(20),
    })),
  };
}

async function open(page: Page) {
  await openScenes(page, written());
  await page.getByRole("tab", { name: "Text" }).press("Enter");
  await expect(book(page)).toBeVisible();
}

test("the scenes are headings in order, and the contents go to them with the focus", async ({
  page,
}) => {
  await open(page);
  await expect(book(page).getByRole("heading")).toHaveText([
    "Arrival",
    "Ash",
    "Précis",
    "The invitation",
    "Storm",
    "The invitation",
    "Home",
  ]);
  await button(page, "Contents").press("Enter");
  const invitations = row(page, /^The invitation/);
  await expect(invitations.first()).toHaveAccessibleDescription("2 of 2 in Arrival");
  await expect(invitations.last()).toHaveAccessibleDescription("1 of 1 in Storm");
  await expectAccessible(page);
  await tabTo(page, invitations.last());
  await page.keyboard.press("Enter");
  await expect(heading(page, "The invitation").last()).toBeFocused();
  await expect(heading(page, "The invitation").last()).toBeInViewport();
  await expect(heading(page, "The invitation").last()).toHaveAccessibleDescription(
    "1 of 1 in Storm",
  );
  await page.keyboard.press("Tab");
  await expect(button(page, "Scene Inspector, The invitation").last()).toBeFocused();
});

test("a scene is edited, and reading goes on where it was", async ({ page }) => {
  await open(page);
  const edit = button(page, "Scene Inspector, The invitation").last();
  await edit.press("Enter");
  await tabTo(page, main(page));
  // Words that are keys elsewhere are only words here.
  await page.keyboard.type("Delete. Undo. u ");
  await expect(book(page)).toContainText("Delete. Undo. u");
  await expect(heading(page, "The invitation")).toHaveCount(2);
  await page.keyboard.press("Escape");
  await expect(editor(page)).toHaveCount(0);
  await expect(edit).toBeFocused();
  await expect(edit).toBeInViewport();
});

test("after a double click the title of the scene has the focus, and the page stays", async ({
  page,
}) => {
  await open(page);
  await heading(page, "The invitation").last().dblclick();
  await expect(editor(page)).toBeVisible();
  const before = await page.evaluate(() => window.scrollY);
  expect(before).toBeGreaterThan(100);
  await button(page, "Close Scene Inspector").press("Enter");
  await expect(heading(page, "The invitation").last()).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(before);
});

test("a scene is moved to a place without dragging, and is read there", async ({ page }) => {
  await page.clock.install();
  await open(page);
  await button(page, "Contents").press("Enter");
  await row(page, /^Move Ash to/).press("Enter");
  const dialog = page.getByRole("dialog", { name: "Move “Ash”" });
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(row(page, /^Move Ash to/)).toBeFocused();
  await row(page, /^Move Ash to/).click();
  await chooseDestination(dialog, "Storm");
  await dialog.getByLabel("Position").selectOption({ label: "At the start" });
  await dialog.getByRole("button", { name: "Move", exact: true }).press("Enter");
  await expectSaid(page, "Ash moved: 1 of 2 in Storm");
  await expect(row(page, /^Ash/)).toBeFocused();
  await expect(heading(page, "")).toHaveText(["The invitation", "Ash", "The invitation"]);
  await page.clock.runFor(1000);
  await page.keyboard.press("ControlOrMeta+z");
  await expectSaid(page, "Undone. Ash moved: 1 of 2 in Arrival");
});

test("the contents fold and get wider by name", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 800 });
  await open(page);
  await button(page, "Contents").press("Enter");
  await button(page, "Fold all").press("Enter");
  await expectSaid(page, "All chapters are folded.");
  await button(page, "Unfold all").press("Enter");
  await expectSaid(page, "All chapters are unfolded.");
  const width = page.getByRole("separator", { name: "Width of the contents" });
  await expect(width).toHaveAttribute("aria-valuenow", "300");
  await button(page, "Wider").press("Enter");
  await expect(width).toHaveAttribute("aria-valuenow", "340");
  await button(page, "Narrower").press("Enter");
  await expect(width).toHaveAttribute("aria-valuenow", "300");
});

test("on a phone the contents close, and the focus is in the text", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page);
  await button(page, "Contents").press("Enter");
  await expectAccessible(page);
  await row(page, /^The invitation/)
    .last()
    .press("Enter");
  await expect(contents(page)).toHaveCount(0);
  await expect(heading(page, "The invitation").last()).toBeFocused();
  await expectAccessible(page);
});

test("a note is reached from its words with the keys, and says what happens to it", async ({
  page,
}) => {
  await open(page);
  await button(page, "Scene Inspector, Ash").press("Enter");
  await precis(page).focus();
  await page.keyboard.press("ControlOrMeta+a");
  const tools = editor(page).getByRole("toolbar", { name: "Format of Précis" });
  await tools.getByRole("button", { name: "+ Add note" }).press("Enter");
  const note = editor(page).getByRole("textbox", { name: "Note on “It is cold.”" });
  await expect(note).toBeFocused();
  await editor(page)
    .getByRole("button", { name: /^Notes/ })
    .press("Enter");
  await expect(note).toHaveCount(0);
  await precis(page).focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Alt+Enter");
  await expect(note).toBeFocused();
  await expectAccessible(page);
  await button(page, "Delete the note on “It is cold.”").press("Enter");
  await expectSaid(page, "Note deleted. Undo brings it back.");
  await expect(editor(page).getByRole("button", { name: /^Notes/ })).toBeFocused();
});

test("words get a colour by its name, which says that it is on", async ({ page }) => {
  await open(page);
  await button(page, "Scene Inspector, Ash").press("Enter");
  await precis(page).focus();
  await page.keyboard.press("ControlOrMeta+a");
  const tools = editor(page).getByRole("toolbar", { name: "Format of Précis" });
  const tool = (name: string) => tools.getByRole("button", { name, exact: true });
  await tool("Quick colours").press("Enter");
  await expect(tool("Default text")).toHaveAttribute("aria-pressed", "true");
  await tool("Red text").press("Enter");
  await expect(tool("Red text")).toHaveAttribute("aria-pressed", "true");
  await expect(tool("Default text")).toHaveAttribute("aria-pressed", "false");
  await expectAccessible(page);
  await tool("Clear the format").press("Enter");
  await expect(tool("Red text")).toHaveAttribute("aria-pressed", "false");
});
