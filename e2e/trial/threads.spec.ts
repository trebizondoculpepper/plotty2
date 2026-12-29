import { expect, test, type Page } from "@playwright/test";
import { openBlank } from "../open.ts";
import { isFaded } from "../fading.ts";
import { expectAccessible } from "../accessible.ts";

const open = (page: Page, name: string) => page.getByRole("tab", { name, exact: true }).click();
const boxes = (page: Page) => row(page).getByRole("button");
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
  await page.clock.install();
  await openBlank(page);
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
  await expect(boxes(page).first()).toHaveAttribute("title", /^1 of \d+ in Chapter 1, intensity 1/);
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
  await expect(boxes(page).first()).toHaveAttribute("title", /^1 of \d+ in Chapter 1, intensity 0/);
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

const list = (page: Page) => page.getByRole("region", { name: "Tags to show" });
const tick = (page: Page, name: string) => list(page).getByRole("checkbox", { name, exact: true });
const lanes = (page: Page) => page.getByRole("tabpanel").getByRole("heading", { level: 3 });
const lane = (page: Page, name: string) => page.getByRole("region", { name, exact: true });

async function addTag(page: Page, name: string) {
  await list(page).getByRole("button", { name: "+ New tag" }).click();
  await page.keyboard.type(name);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

test("the choice of tags is the same in every view, and follows what happens to them", async ({
  page,
}) => {
  await open(page, "Trial notes");
  await expect(page.getByText("Tags to show: Slippers")).toBeVisible();
  await open(page, "Threads");
  await addTag(page, "Pumpkin");
  // No scene has it yet.
  await expect(tick(page, "Show Pumpkin")).not.toBeChecked();
  await expect(tick(page, "Show all of Unknown")).toBeChecked({ indeterminate: true });
  await tick(page, "Show Pumpkin").check();
  await expect(lane(page, "Pumpkin")).toContainText("No scenes yet");
  await tick(page, "Show Slippers").focus();
  await page.keyboard.press("Space");
  await expect(lane(page, "Slippers")).toHaveCount(0);
  await expectAccessible(page);

  await open(page, "Trial notes");
  await expect(page.getByText("Tags to show: Pumpkin")).toBeVisible();
  await page.getByRole("button", { name: "Show no tags" }).click();
  await open(page, "Threads");
  await expect(page.getByText("Choose a tag to see its thread.")).toBeVisible();
  await tick(page, "Show all of Unknown").check();
  await expect(tick(page, "Show Slippers")).toBeChecked();

  await open(page, "Tags");
  await page.getByText("Types of tags").click();
  await page.getByRole("button", { name: "Pumpkin" }).first().click();
  await page.getByRole("combobox", { name: "Type" }).selectOption("Object");
  const type = page.getByRole("textbox", { name: "Object" });
  await type.fill("Thing");
  await type.press("Enter");
  await open(page, "Threads");
  await tick(page, "Show all of Thing").uncheck();
  await expect(lane(page, "Pumpkin")).toHaveCount(0);
  await open(page, "Tags");
  await page.getByRole("button", { name: "Slippers" }).first().click();
  // Far enough from the change before to be a step of undo of its own.
  await page.clock.runFor(1000);
  await page.getByRole("button", { name: "Delete the tag Slippers" }).click();
  await page.getByRole("button", { name: "Delete tag from 3 scenes?" }).click();
  await open(page, "Threads");
  await expect(tick(page, "Show Slippers")).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(tick(page, "Show Slippers")).toBeChecked();
});

test("a tag that is picked out stands out, and searching narrows down what All ticks", async ({
  page,
}) => {
  await open(page, "Threads");
  await addTag(page, "Pumpkin");
  const pick = (name: string) => list(page).getByRole("button", { name, exact: true });
  await pick("Pumpkin").click();
  await expect(tick(page, "Show Pumpkin")).toBeChecked();
  await expect(pick("Pumpkin")).toHaveAttribute("aria-pressed", "true");
  expect(await isFaded(lane(page, "Slippers").last())).toBe(true);
  await lane(page, "Slippers").last().getByRole("button").first().focus();
  expect(await isFaded(lane(page, "Slippers").last())).toBe(false);
  await pick("Pumpkin").click();
  await expect(pick("Pumpkin")).toHaveAttribute("aria-pressed", "false");

  await list(page).getByRole("button", { name: "None" }).click();
  await list(page).getByRole("searchbox", { name: "Search tags" }).fill("PUMP");
  await expect(tick(page, "Show Slippers")).toHaveCount(0);
  await list(page).getByRole("button", { name: "All" }).click();
  await expect(lanes(page).filter({ hasText: "Pumpkin" })).toBeVisible();
  await expect(lanes(page).filter({ hasText: "Slippers" })).toHaveCount(0);
  await list(page).getByRole("searchbox", { name: "Search tags" }).fill("coach");
  await expect(list(page).getByText("No tag matches.")).toBeVisible();
});

test("the threads follow the order that is chosen", async ({ page }) => {
  await open(page, "Threads");
  await addTag(page, "Ash");
  await tick(page, "Show Ash").check();
  const names = lanes(page).filter({ hasNot: page.getByRole("checkbox") });
  await expect(names).toHaveText(["Slippers", "Ash"]);
  await page.getByRole("combobox", { name: "Order" }).selectOption("By name");
  await expect(names).toHaveText(["Ash", "Slippers"]);
  await open(page, "Tags");
  await open(page, "Threads");
  await expect(names).toHaveText(["Ash", "Slippers"]);
});

test("the window of a new tag closes without one by Escape, Cancel and a click outside", async ({
  page,
}) => {
  await open(page, "Threads");
  const button = list(page).getByRole("button", { name: "+ New tag" });
  const dialog = page.getByRole("dialog", { name: "New tag" });
  for (const close of [
    () => page.keyboard.press("Escape"),
    () => dialog.getByRole("button", { name: "Cancel" }).click(),
    () => page.mouse.click(5, 5),
  ]) {
    await button.click();
    await expect(dialog.getByRole("textbox")).toBeFocused();
    await page.keyboard.type("Ghost");
    await close();
    await expect(dialog).toHaveCount(0);
    await expect(button).toBeFocused();
  }
  await expect(list(page).getByText("Ghost")).toHaveCount(0);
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
