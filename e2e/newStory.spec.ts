import { message } from "./byName.ts";
import { expectAutosaved } from "./autosaved.ts";
import { expectInFile, expectTitle, rename } from "./storyTitle.ts";
import { expect, test, type Page } from "@playwright/test";
import { newStory } from "../src/model/story.ts";
import { writeStory } from "../src/storage/writeStory.ts";
import { expectAccessible } from "./accessible.ts";
import { chooseInMenu, openBlank, expectCan } from "./open.ts";
import { cover, myStories, showMyStories, titlesOnShelf } from "./myStories.ts";

const screen = (page: Page) => page.getByRole("dialog", { name: "New story" });
const name = (page: Page) => screen(page).getByRole("textbox", { name: "Name of the story" });
const button = (page: Page, text: string) => page.getByRole("button", { name: text, exact: true });

async function create(page: Page, text: string) {
  await chooseInMenu(page, "New story");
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
  await expectTitle(page, "Cinder");
  await expect(page.getByRole("tab", { name: "Wheel" })).toBeFocused();
  await expect(page.getByText("No scenes yet.")).toBeVisible();
  // There was no story before it.
  await expectCan(page, "Undo", false);
  await expectAutosaved(page);

  await page.reload();
  await expectTitle(page, "Cinder");
  await expect(screen(page)).toHaveCount(0);
});

test("without a name the story is blank, and asks again until something is kept", async ({
  page,
}) => {
  await page.goto("./");
  await screen(page).getByRole("button", { name: "Create story" }).click();
  await expectTitle(page, "");
  await expectCan(page, "Undo", false);
  await page.reload();
  await expect(screen(page)).toBeVisible();
});

test("Cancel, Escape and a click outside leave the open story as it is", async ({ page }) => {
  await openBlank(page);
  await rename(page, "Mine");
  for (const close of [
    () => screen(page).getByRole("button", { name: "Cancel" }).click(),
    () => page.keyboard.press("Escape"),
    () => page.mouse.click(5, 5),
  ]) {
    await chooseInMenu(page, "New story");
    await page.keyboard.type("Other");
    await close();
    await expect(screen(page)).toHaveCount(0);
    await expectTitle(page, "Mine");
    await expect(button(page, "Menu")).toBeFocused();
  }
});

test("a new story takes the place of the open one, which can be saved first and undone", async ({
  page,
}) => {
  await openBlank(page);
  await chooseInMenu(page, "New story");
  const warning = screen(page).getByText("has changes that you haven’t downloaded");
  // The story that is open is blank.
  await expect(warning).toHaveCount(0);
  await page.keyboard.press("Escape");
  await rename(page, "Mine");
  await page.getByRole("tab", { name: "Ideas" }).click();

  await chooseInMenu(page, "New story");
  await expect(warning).toBeVisible();
  await expectAccessible(page);
  const download = page.waitForEvent("download");
  await screen(page).getByRole("button", { name: "Download story" }).click();
  expect((await download).suggestedFilename()).toBe("Mine.story.ts");
  await expect(warning).toHaveCount(0);
  await name(page).fill("Other");
  await page.keyboard.press("Enter");
  await expectTitle(page, "Other");
  await expect(page.getByRole("tab", { name: "Wheel" })).toHaveAttribute("aria-selected", "true");
  await expectInFile(page, false);
  await chooseInMenu(page, "Undo");
  await expectTitle(page, "Mine");
  await expectInFile(page, true);
});

test("the other stories in the browser open again from the screen", async ({ page }) => {
  await openBlank(page);
  await rename(page, "Mine");
  // Otherwise both are kept in the same millisecond.
  await expectAutosaved(page);
  await create(page, "Other");
  await expectAutosaved(page);
  await chooseInMenu(page, "New story");
  const open = screen(page).getByRole("button", { name: "Open story" });
  await open.press("Enter");
  await expect(titlesOnShelf(page)).toHaveText(["Other", "Mine"]);
  // Back in the screen that it was opened from.
  await page.keyboard.press("Escape");
  await expect(myStories(page)).toHaveCount(0);
  await expect(open).toBeFocused();
  await expectAccessible(page);
  await open.press("Enter");
  await cover(page, "Mine").press("Enter");
  await expect(screen(page)).toHaveCount(0);
  await expect(myStories(page)).toHaveCount(0);
  await expectTitle(page, "Mine");
  await page.reload();
  await expectTitle(page, "Mine");
  await showMyStories(page);
  await expect(titlesOnShelf(page)).toHaveText(["Other", "Mine"]);
});

test("a file can be loaded from the screen, and a bad one leaves it open", async ({ page }) => {
  await openBlank(page);
  await rename(page, "Mine");
  await expectAutosaved(page);
  const download = page.waitForEvent("download");
  await chooseInMenu(page, "Download story");
  const path = await (await download).path();
  await chooseInMenu(page, "New story");
  const load = async (file: string | { name: string; mimeType: string; buffer: Buffer }) => {
    const chooser = page.waitForEvent("filechooser");
    await screen(page).getByRole("button", { name: "Upload story" }).click();
    await (await chooser).setFiles(file);
  };
  await load({ name: "a.txt", mimeType: "text/plain", buffer: Buffer.from("Milk") });
  await message(page, "The file wasn’t opened").getByText("OK").click();
  await expect(screen(page)).toBeVisible();
  await load(path);
  // Cancelling the question leads back to the screen.
  const asked = page.getByRole("dialog", { name: "“Mine” is already in My Stories" });
  await asked.getByRole("button", { name: "Cancel" }).click();
  await expect(asked).toHaveCount(0);
  await expect(screen(page)).toBeVisible();
  await load(path);
  await asked.getByRole("button", { name: "Upload" }).click();
  await expect(screen(page)).toHaveCount(0);
  await expectTitle(page, "Mine (2)");
});

test("cancelling the screen gives up a file that hasn’t opened yet", async ({ page }) => {
  await openBlank(page);
  await expectAutosaved(page);
  // The browser takes its time to say that it kept the story that is open.
  await page.evaluate(() => {
    // oxlint-disable-next-line typescript/unbound-method -- called with its own store below
    const { put } = IDBObjectStore.prototype;
    IDBObjectStore.prototype.put = function (value: unknown) {
      const request = put.call(this, value);
      if (this.name !== "copies") return request;
      const late = Object.assign(new EventTarget(), { result: null });
      request.addEventListener("success", () => {
        Object.assign(window, { goOn: () => late.dispatchEvent(new Event("success")) });
      });
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- all that Plotty uses of it
      return late as unknown as IDBRequest<IDBValidKey>;
    };
  });
  await rename(page, "Mine");
  await chooseInMenu(page, "New story");
  const chooser = page.waitForEvent("filechooser");
  await screen(page).getByRole("button", { name: "Upload story" }).click();
  const buffer = Buffer.from(writeStory(newStory("Ash")));
  await (await chooser).setFiles({ name: "a.story.ts", mimeType: "text/plain", buffer });
  await page.waitForFunction("window.goOn");
  await page.waitForTimeout(200);
  await screen(page).getByRole("button", { name: "Cancel" }).click();
  await page.evaluate("goOn()");
  await expectAutosaved(page);
  await page.waitForTimeout(300);
  await expectTitle(page, "Mine");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true });

  test("a story is made by touch", async ({ page }) => {
    await page.goto("./");
    await name(page).tap();
    await page.keyboard.type("Cinder");
    await expectAccessible(page);
    await screen(page).getByRole("button", { name: "Create story" }).tap();
    await expectTitle(page, "Cinder");
  });
});

test("every card of a new story fits, and its description has room in a narrow window", async ({
  page,
}) => {
  await page.goto("./");
  const choice = screen(page).getByRole("radiogroup", { name: "Start from" });
  const cards = () =>
    choice.evaluate((all) => ({
      room: all.clientWidth,
      tooWide: [all, ...all.querySelectorAll("*")].filter(
        ({ clientWidth, scrollWidth }) => clientWidth > 0 && scrollWidth > clientWidth,
      ).length,
      cards: [...all.querySelectorAll("[data-chosen]")].map((card) => {
        const box = (selector: string) => card.querySelector(selector)?.getBoundingClientRect();
        const { left, right } = card.getBoundingClientRect();
        const [name, about, link] = [box("strong"), box("[id$='-about']"), box("a")];
        if (!name || !about) throw new Error("A card without words");
        const isInside = [name, about, link ?? about].every(
          (each) => each.left >= left && each.right <= right,
        );
        const isBelow = about.top >= name.bottom - 1 && (!link || link.top >= about.bottom - 1);
        return { isInside, isBelow, share: about.width / (right - left), hasLink: !!link };
      }),
    }));
  for (const width of [320, 460, 480, 1280]) {
    await page.setViewportSize({ width, height: 640 });
    await expect.poll(async () => (await cards()).room).toBeLessThan(width);
    const { room, tooWide, cards: each } = await cards();
    expect(tooWide).toBe(0);
    expect(each.filter(({ hasLink }) => hasLink).length).toBeGreaterThan(5);
    expect(each.every(({ isInside }) => isInside)).toBe(true);
    // Both sides of where the layout changes are among the widths.
    expect(room < 400).toBe(width < 470);
    if (room < 400) expect(each.every(({ isBelow, share }) => isBelow && share > 0.85)).toBe(true);
  }

  // The keys go through all of them, and then to the link of the chosen one.
  await page.setViewportSize({ width: 320, height: 640 });
  const create = screen(page).getByRole("button", { name: "Create story" });
  const first = choice.getByRole("radio", { name: "Completely blank" });
  await first.focus();
  for (let left = await choice.getByRole("radio").count(); left > 1; left--) {
    await page.keyboard.press("ArrowDown");
    const [field, bar] = [
      await page.locator("input:focus").boundingBox(),
      await create.boundingBox(),
    ];
    if (!field || !bar) throw new Error("Nothing has the focus");
    expect(field.y).toBeGreaterThanOrEqual(0);
    expect(field.y + field.height).toBeLessThanOrEqual(bar.y);
  }
  await page.keyboard.press("ArrowDown");
  await expect(first).toBeFocused();
  // The same with a click, when a long card above it closes.
  await choice.getByRole("radio", { name: "Cinderella" }).click();
  await choice.getByText("Body horror", { exact: true }).click();
  await expect(choice.getByText("Body horror", { exact: true })).toBeInViewport();
  await choice.getByRole("radio", { name: "Murder mystery" }).focus();
  await page.keyboard.press("Space");
  await page.keyboard.press("Tab");
  await expect(choice.getByRole("link", { name: "Read more about Murder mystery" })).toBeFocused();
  await expectAccessible(page);
});
