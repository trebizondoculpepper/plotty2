import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";

// Everything here goes by roles, names and keys, as a screen reader or an app for speech does it.

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const column = (page: Page, name: string) => page.getByRole("region", { name });
const said = (page: Page, words: string) => expect(page.getByText(words)).toBeAttached();
const cards = (page: Page, name: string) => column(page, name).getByRole("row");

/** Arrival and Storm each have a scene of the same title. */
function twins() {
  const story = example();
  return {
    ...story,
    scenes: story.scenes.map((scene) =>
      scene.id === "ssnow" || scene.id === "srose" ? { ...scene, title: "The invitation" } : scene,
    ),
  };
}

async function chooseInSceneMenu(page: Page, name: string) {
  await page.keyboard.press("Shift+F10");
  await page.getByRole("menuitem", { name, exact: true }).focus();
  await page.keyboard.press("Enter");
}

test.describe("on a wide screen", () => {
  test.use({ viewport: { width: 1300, height: 900 } });

  test("scenes of the same title are told apart, and one goes to the start of a chapter", async ({
    page,
  }) => {
    await page.clock.install();
    await openScenes(page, twins());
    const invitations = page.getByRole("row", { name: "The invitation" });
    await expect(invitations).toHaveCount(2);
    await expect(invitations.first()).toHaveAccessibleDescription("2 of 2 in Arrival");
    await expect(invitations.last()).toHaveAccessibleDescription("1 of 1 in Storm");

    await invitations.first().focus();
    await chooseInSceneMenu(page, "Move to…");
    const dialog = page.getByRole("dialog", { name: "Move “The invitation”" });
    await expect(dialog).toBeVisible();
    await expectAccessible(page);
    await expect(dialog.getByLabel("Position")).toHaveValue("sash");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(invitations.first()).toBeFocused();
    await expect(cards(page, "Arrival")).toHaveCount(2);

    await chooseInSceneMenu(page, "Move to…");
    await dialog.getByLabel("Chapter").selectOption({ label: "2. Storm" });
    await expect(dialog.getByLabel("Position").getByRole("option")).toHaveText([
      "At the start",
      "At the end, after 1. The invitation",
    ]);
    await dialog.getByLabel("Position").selectOption({ label: "At the start" });
    await dialog.getByLabel("Position").press("Tab");
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("button", { name: "Move" })).toBeFocused();
    await page.keyboard.press("Enter");
    await said(page, "The invitation moved: 1 of 2 in Storm. Before The invitation.");
    await expect(cards(page, "Storm")).toHaveCount(2);
    await expect(cards(page, "Storm").first()).toBeFocused();
    await expect(cards(page, "Storm").first()).toHaveAccessibleDescription("1 of 2 in Storm");

    await page.clock.runFor(1000);
    await page.keyboard.press("ControlOrMeta+z");
    await expect(cards(page, "Arrival")).toHaveCount(2);
    await expect(cards(page, "Arrival").last()).toBeFocused();
  });

  test("a chapter is reached, folded, filled and split with the keys", async ({ page }) => {
    await page.clock.install();
    await openScenes(page);
    await button(page, "Collapse all").press("Enter");
    await said(page, "All chapters are folded.");
    await expect(button(page, "Arrival (2)")).toHaveAttribute("aria-expanded", "false");
    await button(page, "3. Home: go to this chapter").press("Enter");
    await expect(button(page, "Home (0)")).toBeFocused();
    await expect(button(page, "Home (0)")).toHaveAttribute("aria-expanded", "true");
    await button(page, "Add a scene at the end of Home").press("Enter");
    await said(page, "New Card added: 1 of 1 in Home.");
    await expect(page.getByRole("textbox", { name: "Title of New Card" })).toBeFocused();
    await page.keyboard.type("Ember");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("row", { name: "Ember" })).toBeFocused();

    await button(page, "Expand all").press("Enter");
    await said(page, "All chapters are unfolded.");
    await page.getByRole("row", { name: "Snow" }).focus();
    await chooseInSceneMenu(page, "Split here");
    await said(page, "New chapter made: chapter 2 of 4.");
    await expect(page.getByRole("row", { name: "Snow" })).toBeFocused();
    await expect(page.getByRole("row", { name: "Snow" })).toHaveAccessibleDescription(
      "1 of 1 in New chapter",
    );
    await page.clock.runFor(1000);
    await page.keyboard.press("ControlOrMeta+z");
    await expect(page.getByRole("row", { name: "Snow" })).toBeFocused();
    await expect(cards(page, "Arrival")).toHaveCount(2);
  });

  test("the focus stays near when undoing takes a scene away", async ({ page }) => {
    await page.clock.install();
    await openScenes(page);
    await button(page, "Add a scene before Snow").press("Enter");
    await said(page, "New Card added: 2 of 3 in Arrival. Between Ash and Snow.");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("row", { name: "New Card" })).toBeFocused();
    await page.clock.runFor(1000);
    await page.keyboard.press("ControlOrMeta+z");
    await expect(page.getByRole("row", { name: "New Card" })).toHaveCount(0);
    await expect(page.getByRole("row", { name: "Snow" })).toBeFocused();
  });

  test("a scene that the filter leaves out says so", async ({ page }) => {
    await openScenes(page);
    await page.getByRole("textbox", { name: "Add tag" }).fill("Mara");
    await page.keyboard.press("Enter");
    const snow = page.getByRole("row", { name: "Snow" });
    await expect(snow).toHaveAccessibleDescription("2 of 2 in Arrival");
    await page.getByRole("button", { name: /Mara 0$/ }).press("Enter");
    await expect(snow).toHaveAccessibleDescription("2 of 2 in Arrival. Left out by the filter");
    await button(page, "Clear filter").press("Enter");
    await expect(snow).toHaveAccessibleDescription("2 of 2 in Arrival");
  });

  test("Cards and List say the same, and several scenes go together", async ({ page }) => {
    await openScenes(page, twins());
    await button(page, "Detail").press("Enter");
    const card = page.getByRole("article", { name: "The invitation" });
    await expect(card.first()).toHaveAccessibleDescription("2 of 2 in Arrival");
    await card.last().getByRole("combobox", { name: "Chapter of The invitation" }).selectOption({
      label: "1. Arrival",
    });
    await said(page, "The invitation moved: 3 of 3 in Arrival. After The invitation.");

    await button(page, "List").press("Enter");
    const line = page.getByRole("option", { name: "The invitation" });
    await expect(line.last()).toHaveAccessibleDescription("3 of 3 in Arrival");
    await page.getByRole("option", { name: "Fog" }).click();
    await page.keyboard.press("Shift+ArrowRight");
    await chooseInSceneMenu(page, "Move 2 scenes to…");
    const dialog = page.getByRole("dialog", { name: "Move 2 scenes" });
    await dialog.getByLabel("Chapter").selectOption({ label: "3. Home" });
    await expect(dialog.getByLabel("Position").getByRole("option")).toHaveText(["The only one"]);
    await dialog.getByRole("button", { name: "Move" }).press("Enter");
    await said(page, "2 scenes moved.");
    await expect(page.getByRole("option", { name: "Fog" })).toHaveAccessibleDescription(
      "1 of 2 in Home",
    );
    await expect(page.getByRole("option", { name: "Fog" })).toBeFocused();
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true });

  test("a finger moves a scene to a place without dragging", async ({ page }) => {
    await openScenes(page);
    await page
      .getByRole("row", { name: "Ash" })
      .click({ button: "right", position: { x: 4, y: 40 } });
    await page.getByRole("menuitem", { name: "Move to…" }).tap();
    const dialog = page.getByRole("dialog", { name: "Move “Ash”" });
    await expectAccessible(page);
    await dialog.getByLabel("Position").selectOption({ label: "At the end, after 1. Snow" });
    await dialog.getByRole("button", { name: "Move" }).tap();
    await said(page, "Ash moved: 2 of 2 in Arrival. After Snow.");
  });
});
