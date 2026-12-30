import { autosave } from "./autosaved.ts";
import { expectInFile, rename, titleField } from "./storyTitle.ts";
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { button, expectSaid, tabTo } from "./byName.ts";
import { chooseInMenu } from "./open.ts";
import { openScenes } from "./scenes.ts";

const card = (page: Page, name: string) => page.getByRole("row", { name });
const editor = (page: Page) => page.getByRole("region", { name: "Scene Inspector" });
const everySaid = (page: Page) => page.locator("output, [role=status], [role=alert]");

test("from an empty page to a saved story, with keys alone", async ({ page }) => {
  await page.goto("./");
  const screen = page.getByRole("dialog", { name: "New story" });
  await tabTo(page, screen.getByLabel("Name of the story"));
  await page.keyboard.type("Cinder");
  await page.keyboard.press("Enter");
  await expect(screen).toHaveCount(0);
  await expect(page).toHaveTitle("Plotty: Cinder");

  const tabs = page.getByRole("tablist", { name: "Views" });
  await tabTo(page, tabs.getByRole("tab", { selected: true }));
  await page.keyboard.press("Home");
  const scenes = tabs.getByRole("tab", { name: "Scenes" });
  for (let i = 0; i < 10 && (await scenes.getAttribute("aria-selected")) !== "true"; i++) {
    await page.keyboard.press("ArrowRight");
  }
  await expect(scenes).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveTitle("Plotty: Cinder");

  // The link is the first thing on the page.
  const skip = page.getByRole("link", { name: "Skip to the view" });
  await skip.focus();
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.locator("#view-start")).toBeFocused();
  await expect(page.locator("#view-start")).toBeInViewport();

  await tabTo(
    page,
    page.getByRole("button", { name: /^\+ Add (a )?scene|^Add (a )?scene|\+ Scene/ }).first(),
  );
  await page.keyboard.press("Enter");
  await expect(page.getByRole("row")).toHaveCount(1);
  await expectSaid(page, "New Card added");
  await tabTo(page, page.getByRole("row"));
  await page.keyboard.press("Enter");
  await expect(editor(page).getByLabel("Title")).toBeFocused();
  await page.keyboard.type("The storm");
  const precis = editor(page).getByRole("textbox", { name: "Précis" });
  await tabTo(page, precis);
  await page.keyboard.type("The coach is lost in the rain.");
  await expect(precis).toHaveText("The coach is lost in the rain.");
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(editor(page)).toHaveCount(0);

  await tabTo(page, button(page, "Menu"));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menu")).toBeVisible();
  const item = page.getByRole("menuitem", { name: "Save story" });
  const download = page.waitForEvent("download");
  for (let i = 0; i < 10; i++) {
    if (await item.evaluate((element) => element === document.activeElement)) break;
    await page.keyboard.press("ArrowDown");
  }
  await page.keyboard.press("Enter");
  const text = await readFile(await (await download).path(), "utf8");
  expect(text).toContain("The coach is lost in the rain.");
  await expectSaid(page, "Cinder.story.ts was handed to the browser to download.");
  await expect(button(page, "Menu")).toBeFocused();
});

test("copies are kept without a word, and the last time can be asked for", async ({ page }) => {
  await openScenes(page);
  await page.getByRole("tab", { name: "Story", exact: true }).click();
  const title = titleField(page);
  await title.focus();
  const before = await everySaid(page).allTextContents();
  for (const time of ["21:47", "21:52", "22:10"]) {
    // Only the time of day changes. The page saves a little after the typing ends.
    await page.clock.setFixedTime(new Date(`2026-12-29T${time}:00`));
    await page.keyboard.type(".");
    await expect(autosave(page)).toContainText(`Last autosaved at ${time}. In this browser`);
    expect(await everySaid(page).allTextContents()).toEqual(before);
  }
});

test("a file that can't be made is said, and the story stays unsaved", async ({ page }) => {
  await openScenes(page);
  await rename(page, "Ball");
  await page.evaluate(() => {
    URL.createObjectURL = () => {
      throw new Error("Full");
    };
  });
  await chooseInMenu(page, "Save story");
  const problem = page.getByRole("dialog", { name: "The story wasn’t saved to a file" });
  await expect(problem).toContainText("Your story is still open");
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(problem).toHaveCount(0);
  await expect(button(page, "Menu")).toBeFocused();
  await expectInFile(page, false);
});

test("undo and redo say what they did, and end what was said before", async ({ page }) => {
  await page.clock.install();
  await openScenes(page);
  await page.clock.runFor(1000);
  await card(page, "Ash").focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ControlOrMeta+ArrowRight");
  await expectSaid(page, "Ash moved: 2 of 2 in Arrival");
  await page.clock.runFor(1000);
  await page.keyboard.press("ControlOrMeta+z");
  await expectSaid(page, "Undone.");
  await expect(everySaid(page).filter({ hasText: "Ash moved: 2 of 2" })).toHaveCount(0);
  await page.keyboard.press("Delete");
  await page.clock.runFor(1000);
  await chooseInMenu(page, "Undo");
  await expectSaid(page, "Undone. “Ash” is back.");
  await chooseInMenu(page, "Redo");
  await expectSaid(page, "Redone. “Ash” is gone.");
});

test("Scene Inspector says where the scene is now, and what happened to its tags", async ({
  page,
}) => {
  await openScenes(page);
  await card(page, "Ash").focus();
  await page.keyboard.press("Enter");
  await editor(page).getByLabel("Chapter").selectOption({ label: "2. Storm" });
  await expectSaid(page, "Ash moved: 2 of 2 in Storm");
  await editor(page).getByRole("button", { name: "Move one place earlier" }).press("Enter");
  await expectSaid(page, "Ash moved: 1 of 2 in Storm");

  for (const name of ["Kindness", "Mara"]) {
    await editor(page)
      .getByRole("textbox", { name: "+ tag" })
      .or(editor(page).getByRole("combobox", { name: "+ tag" }))
      .fill(name);
    await page.keyboard.press("Enter");
    await expectSaid(page, `Tagged ${name}.`);
  }
  await expect(editor(page).getByLabel("Intensity, Kindness", { exact: true })).toHaveCount(1);
  await expect(editor(page).getByLabel("Role in this scene, Mara", { exact: true })).toHaveCount(1);
  await expectAccessible(page);
  await editor(page).getByRole("button", { name: "Untag Mara" }).press("Enter");
  await expectSaid(page, "Mara taken off.");
});

test("the question before deleting waits as long as the button has the focus", async ({ page }) => {
  await page.clock.install();
  await openScenes(page);
  await card(page, "Ash").focus();
  await page.keyboard.press("Enter");
  const remove = editor(page).getByRole("button", { name: "Delete this scene" });
  const sure = editor(page).getByRole("button", { name: "Delete scene?" });
  await remove.press("Enter");
  await expectSaid(page, "Delete scene? Press again to confirm.");
  await page.clock.runFor(60_000);
  await expect(sure).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(remove).toBeVisible();
  await remove.press("Enter");
  await page.keyboard.press("Escape");
  await expect(remove).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(card(page, "Ash")).toHaveCount(0);
  await expectSaid(page, "“Ash” deleted. Undo brings it back.");
  await expect(button(page, "Scene Inspector")).toBeFocused();
});

test("scenes that aren't side by side are chosen with keys, and have a menu button", async ({
  page,
}) => {
  await openScenes(page);
  const actions = button(page, "Scene actions");
  await expect(actions).toHaveAttribute("aria-disabled", "true");
  await actions.press("Enter");
  await expectSaid(page, "Select a scene first.");

  await card(page, "Ash").focus();
  await page.keyboard.press("ControlOrMeta+Enter");
  await page.keyboard.press("Alt+ArrowDown");
  await expect(card(page, "Snow")).toBeFocused();
  await expect(card(page, "Snow")).toHaveAttribute("aria-selected", "false");
  await page.keyboard.press("Alt+ArrowDown");
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(page.getByRole("row", { selected: true })).toHaveCount(2);

  await actions.press("Enter");
  const menu = page.getByRole("menu", { name: "Scene" });
  await expect(menu).toBeVisible();
  await expectAccessible(page, ["region"]);
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(actions).toBeFocused();
  await page.keyboard.press("Enter");
  await menu.getByRole("menuitem", { name: "Unplace 2 scenes" }).press("Enter");
  await expectSaid(page, "2 scenes moved.");
  await expect(actions).toBeFocused();

  // One of them is taken out again.
  await card(page, "Rose").focus();
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(page.getByRole("row", { selected: true })).toHaveCount(1);
});

test("the words in the hub are saved with a message", async ({ page }) => {
  await openScenes(page);
  await page.getByRole("tab", { name: "Wheel" }).press("Enter");
  await button(page, "Hub").press("Enter");
  const hub = page.getByRole("dialog", { name: "Words in the hub" });
  await hub
    .getByRole("group", { name: "Journey / Inner circle" })
    .getByLabel("Stage 1")
    .fill("Cold");
  await expectAccessible(page);
  await page.keyboard.press("Enter");
  await expect(hub).toHaveCount(0);
  await expectSaid(page, "The words in the hub are saved.");
  await expect(button(page, "Hub")).toBeFocused();
});
