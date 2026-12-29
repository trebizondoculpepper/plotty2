import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { openBlank } from "./open.ts";

const SAVED = /autosaved \d\d:\d\d/;

const screen = (page: Page) => page.getByRole("dialog", { name: "New story" });
const name = (page: Page) => screen(page).getByRole("textbox", { name: "Name of the story" });
const title = (page: Page) => page.getByRole("textbox", { name: "Title of the story" });
const story = (page: Page) => page.getByRole("region", { name: "Story", exact: true });
const button = (page: Page, text: string) => page.getByRole("button", { name: text, exact: true });

async function create(page: Page, text: string) {
  await button(page, "New story").click();
  await name(page).fill(text);
  await screen(page).getByRole("button", { name: "Create story" }).click();
  await expect(screen(page)).toHaveCount(0);
}

test("a browser without a story asks for a name, and makes one that is blank", async ({ page }) => {
  await page.goto("./");
  await expect(name(page)).toBeFocused();
  await expect(screen(page).getByRole("button", { name: "Cancel" })).toHaveCount(0);
  await expectAccessible(page);
  await page.keyboard.type("Cinder");
  await page.keyboard.press("Enter");
  await expect(title(page)).toHaveValue("Cinder");
  await expect(page.getByRole("tab", { name: "Wheel" })).toBeFocused();
  await expect(page.getByText("No scenes yet.")).toBeVisible();
  // There was no story before it.
  await expect(button(page, "Undo")).toBeDisabled();
  await expect(story(page)).toContainText(SAVED);

  await page.reload();
  await expect(title(page)).toHaveValue("Cinder");
  await expect(screen(page)).toHaveCount(0);
});

test("without a name the story is blank, and asks again until something is kept", async ({
  page,
}) => {
  await page.goto("./");
  await screen(page).getByRole("button", { name: "Create story" }).click();
  await expect(title(page)).toHaveValue("");
  await expect(button(page, "Undo")).toBeDisabled();
  await page.reload();
  await expect(screen(page)).toBeVisible();
});

test("Cancel, Escape and a click outside leave the open story as it is", async ({ page }) => {
  await openBlank(page);
  await title(page).fill("Mine");
  for (const close of [
    () => screen(page).getByRole("button", { name: "Cancel" }).click(),
    () => page.keyboard.press("Escape"),
    () => page.mouse.click(5, 5),
  ]) {
    await button(page, "New story").click();
    await page.keyboard.type("Other");
    await close();
    await expect(screen(page)).toHaveCount(0);
    await expect(title(page)).toHaveValue("Mine");
    await expect(button(page, "New story")).toBeFocused();
  }
});

test("a new story takes the place of the open one, which can be saved first and undone", async ({
  page,
}) => {
  await openBlank(page);
  await button(page, "New story").click();
  const warning = screen(page).getByText("has changes that aren’t saved to a file");
  // The story that is open is blank.
  await expect(warning).toHaveCount(0);
  await page.keyboard.press("Escape");
  await title(page).fill("Mine");
  await page.getByRole("tab", { name: "Ideas" }).click();

  await button(page, "New story").click();
  await expect(warning).toBeVisible();
  await expectAccessible(page);
  const download = page.waitForEvent("download");
  await screen(page).getByRole("button", { name: "Save story" }).click();
  expect((await download).suggestedFilename()).toBe("Mine.story.ts");
  await expect(warning).toHaveCount(0);
  await name(page).fill("Other");
  await page.keyboard.press("Enter");
  await expect(title(page)).toHaveValue("Other");
  await expect(page.getByRole("tab", { name: "Wheel" })).toHaveAttribute("aria-selected", "true");
  await expect(story(page)).toContainText("● Not saved to a file");
  await button(page, "Undo").click();
  await expect(title(page)).toHaveValue("Mine");
  await expect(story(page)).toContainText("✓ Saved to a file");
});

test("the other copies in the browser are listed, and open again", async ({ page }) => {
  await openBlank(page);
  await title(page).fill("Mine");
  await create(page, "Other");
  await expect(story(page)).toContainText(SAVED);
  await button(page, "New story").click();
  const copies = screen(page).getByRole("region", { name: "Autosaved in this browser" });
  await expect(copies.getByRole("listitem")).toHaveText([/^Mine\d+ \w+, \d\d:\d\dOpen$/]);
  await expectAccessible(page);
  await copies.getByRole("button", { name: /^Open Mine/ }).click();
  await expect(screen(page)).toHaveCount(0);
  await expect(title(page)).toHaveValue("Mine");
  await page.reload();
  await expect(title(page)).toHaveValue("Mine");
  await button(page, "New story").click();
  await expect(copies.getByRole("listitem")).toHaveText([/^Other/]);
});

test("a file can be loaded from the screen, and a bad one leaves it open", async ({ page }) => {
  await openBlank(page);
  await title(page).fill("Mine");
  const download = page.waitForEvent("download");
  await button(page, "Save story").click();
  const path = await (await download).path();
  await page.getByRole("button", { name: "New story" }).click();
  const load = async (file: string | { name: string; mimeType: string; buffer: Buffer }) => {
    const chooser = page.waitForEvent("filechooser");
    await screen(page).getByRole("button", { name: "Load story" }).click();
    await (await chooser).setFiles(file);
  };
  await load({ name: "a.txt", mimeType: "text/plain", buffer: Buffer.from("Milk") });
  await page.getByRole("dialog", { name: "The file wasn’t opened" }).getByText("OK").click();
  await expect(screen(page)).toBeVisible();
  await load(path);
  await expect(screen(page)).toHaveCount(0);
  await expect(title(page)).toHaveValue("Mine");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true });

  test("a story is made by touch", async ({ page }) => {
    await page.goto("./");
    await name(page).tap();
    await page.keyboard.type("Cinder");
    await expectAccessible(page);
    await screen(page).getByRole("button", { name: "Create story" }).tap();
    await expect(title(page)).toHaveValue("Cinder");
  });
});
