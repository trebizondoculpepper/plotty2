import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { choosePlace } from "./autosaved.ts";
import { button, expectSaid, message, tabTo } from "./byName.ts";
import { chooseInMenu, openBlank } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { expectTitle, titleField } from "./storyTitle.ts";

const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const synopsis = (page: Page) => page.getByRole("textbox", { name: "Synopsis", exact: true });

test("the keys reach the page of the story, and write its title and synopsis", async ({ page }) => {
  await page.clock.install();
  await openScenes(page);
  await expect(page.getByRole("tab").first()).toHaveText("Setup");
  // By this one a tab that was open or moved before is found again, whatever it is called.
  await expect(tab(page, "Setup")).toHaveId("tab-story");
  await page.keyboard.press("Home");
  await expect(tab(page, "Setup")).toBeFocused();
  await expect(tab(page, "Setup")).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveTitle("Plotty: Cinder");
  await expect(titleField(page)).toHaveValue("Cinder");
  await expectAccessible(page);

  await tabTo(page, titleField(page));
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("The Ball");
  await expectTitle(page, "The Ball");
  await page.clock.runFor(1000);
  await tabTo(page, synopsis(page));
  await page.keyboard.type("She loses a ");
  await page.keyboard.press("ControlOrMeta+b");
  await page.keyboard.type("shoe");
  await page.clock.runFor(1000);

  await chooseInMenu(page, "Undo");
  await expectSaid(page, "The synopsis of the story changed.");
  await expect(synopsis(page)).toHaveText("");
  await chooseInMenu(page, "Redo");
  await expect(synopsis(page).locator("strong, b")).toHaveText("shoe");

  // Both are in the file, and the page opens again where it was.
  const download = page.waitForEvent("download");
  await chooseInMenu(page, "Download story");
  const file = readFileSync(await (await download).path(), "utf8");
  expect(file).toContain('  title: "The Ball",\n');
  expect(file).toMatch(/ {2}synopsis: "<p>She loses a <(b|strong)>shoe<\/\1><\/p>",\n/);
  await page.clock.runFor(2000);
  await page.reload();
  await expect(tab(page, "Setup")).toHaveAttribute("aria-selected", "true");
  await expect(titleField(page)).toHaveValue("The Ball");
  await expect(synopsis(page)).toHaveText("She loses a shoe");
  await tab(page, "Wheel").press("Enter");
  await expect(titleField(page)).toHaveCount(0);
  await expectTitle(page, "The Ball");
});

test("the page of the story has no row for a scene, and the scene stays chosen", async ({
  page,
}) => {
  await openScenes(page);
  const row = page.getByRole("region", { name: "This view", exact: true });
  await tab(page, "Scenes").click();
  await expect(row).toContainText("click a scene");
  await tab(page, "Setup").click();
  await expect(row).toHaveCount(0);
  await expectAccessible(page);
  await tab(page, "Scenes").click();
  await page.getByRole("row", { name: "Ash", exact: true }).click();
  await expect(row).toContainText("Ash");
  await tab(page, "Scenes").press("Home");
  await expect(titleField(page)).toBeVisible();
  await expect(row).toHaveCount(0);
  await titleField(page).fill("The Ball");
  await tab(page, "Scenes").click();
  await expect(row).toContainText("Ash");
  await expect(row.getByRole("button", { name: "Scene Inspector" })).toBeVisible();
  await expectTitle(page, "The Ball");
});

test("the title at the top leads to the settings of the story", async ({ page }) => {
  await openScenes(page);
  const title = page.getByRole("heading", { level: 1 });
  const settings = page.getByRole("menuitem", { name: "Story settings", exact: true });
  await title.dblclick();
  await expect(titleField(page)).toBeFocused();
  await expect(page.getByRole("heading", { name: "Novel — Cinder", exact: true })).toBeVisible();
  await titleField(page).fill("The Ball");
  await expect(page.getByRole("heading", { name: "Novel — The Ball", exact: true })).toBeVisible();

  await tab(page, "Wheel").click();
  await title.click({ button: "right" });
  await expect(settings).toBeFocused();
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(settings).toHaveCount(0);
  await expect(title).toBeFocused();
  await expect(tab(page, "Wheel")).toHaveAttribute("aria-selected", "true");
  // A long press, which the button of the mouse does as well as a finger.
  await title.hover();
  await page.mouse.down();
  await expect(settings).toBeVisible();
  await page.mouse.up();
  await settings.click();
  await expect(titleField(page)).toBeFocused();
  await expect(titleField(page)).toHaveValue("The Ball");
});

test("a very long title fits on a small page", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openScenes(page);
  await tab(page, "Setup").click();
  await titleField(page).fill("A very long title that goes on and on, ".repeat(6));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expectAccessible(page);
  await titleField(page).fill("");
  await expectTitle(page, "");
});

/** The numbers on the page, as a screen reader reads them. */
async function expectNumbers(page: Page, expected: Readonly<Record<string, string>>) {
  const list = page.getByRole("region", { name: "In numbers" }).locator("dl > div");
  for (const [name, number] of Object.entries(expected)) {
    const entry = list.filter({ has: page.locator("dt").getByText(name, { exact: true }) });
    // One number after the other, so that a failure names the first one that is wrong.
    // oxlint-disable-next-line no-await-in-loop
    await expect(entry.locator("dd")).toHaveText(number);
  }
}

test("the numbers of the story follow every change, and undo", async ({ page }) => {
  await page.clock.install();
  const story = example();
  const text = `<p>${"word ".repeat(1200).trim()}</p>`;
  const scenes = story.scenes.map((scene) =>
    scene.id === "sfog" ? { ...scene, text, precis: "<p>Not counted.</p>" } : scene,
  );
  await openScenes(page, { ...story, scenes, kind: "play" });
  await tab(page, "Setup").click();
  await expectNumbers(page, {
    Acts: "3",
    "Placed scenes": "3",
    "Unplaced scenes": "2",
    "Words in the scenes": "1,200",
    "Used ideas": "0",
    "Unused ideas": "0",
    Tags: "0",
    Location: "0",
    Character: "0",
  });
  await expectAccessible(page);

  await tab(page, "Ideas").click();
  await page.getByRole("textbox", { name: "New idea" }).fill("Mara");
  await page.keyboard.press("Enter");
  await page.clock.runFor(1000);
  await page.locator(".react-flow__node").filter({ hasText: "Mara" }).dblclick();
  await button(page, "Promote to tag").click();
  await tab(page, "Setup").click();
  await expectNumbers(page, { "Used ideas": "1", "Unused ideas": "0", Tags: "1", Event: "1" });
  await page.clock.runFor(1000);
  await chooseInMenu(page, "Undo");
  await expectNumbers(page, { "Used ideas": "0", "Unused ideas": "1", Tags: "0" });
});

test("a blank story has numbers too, on a small page", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await openBlank(page);
  await tab(page, "Setup").click();
  await expect(page.getByText("No character is in a placed scene yet.")).toBeVisible();
  await expectNumbers(page, { Chapters: "1", "Placed scenes": "0", "Words in the scenes": "0" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  await expectAccessible(page);
});

test("the characters in most placed scenes come first, and open their tag", async ({ page }) => {
  await page.clock.install();
  const story = example();
  const tag = (name: string, type: "character" | "location") => ({
    id: `t${name.toLowerCase()}`,
    type,
    name,
    color: null,
    icon: "",
    description: "",
    otherNames: [],
    notes: "",
  });
  const inScenes: Readonly<Record<string, readonly string[]>> = {
    Ash: ["tmara", "tben", "tfield"],
    Snow: ["tmara", "tfield"],
    Rose: ["tfield"],
    Fog: ["tben", "tcleo"],
    Mist: ["tben"],
  };
  await openScenes(page, {
    ...story,
    tags: [
      tag("Ben", "character"),
      tag("Cleo", "character"),
      tag("Mara", "character"),
      tag("Field", "location"),
    ],
    scenes: story.scenes.map((scene) => ({
      ...scene,
      tags: inScenes[scene.title].map((id) => ({ tag: id, intensity: 0, role: "" })),
    })),
  });
  await tab(page, "Setup").click();
  const ranks = page.getByRole("region", { name: "Most frequent characters" });
  const entries = ranks.getByRole("listitem");
  await expect(entries).toHaveText([/^1\..*Mara2 scenes$/, /^2\..*Ben1 scene$/]);
  await expectAccessible(page);

  await tab(page, "Scenes").click();
  await page
    .getByRole("row", { name: "Snow", exact: true })
    .click({ button: "right", position: { x: 4, y: 26 } });
  await page.getByRole("menuitem", { name: "Unplace", exact: true }).click();
  await tab(page, "Setup").click();
  await expect(entries).toHaveText([/^1\..*Ben1 scene$/, /^1\..*Mara1 scene$/]);
  await page.clock.runFor(1000);
  await chooseInMenu(page, "Undo");
  await expect(entries).toHaveText([/^1\..*Mara2 scenes$/, /^2\..*Ben1 scene$/]);

  await tabTo(page, ranks.getByRole("button", { name: "Mara" }));
  await page.keyboard.press("Enter");
  await expect(page.getByRole("region", { name: "Tag Inspector" })).toContainText("Mara");
});

test("each chapter has its number of scenes, and the largest says so", async ({ page }) => {
  await page.clock.install();
  await openScenes(page);
  await tab(page, "Setup").click();
  const sizes = page.getByRole("region", { name: "Scenes per chapter" });
  const entries = sizes.getByRole("listitem");
  const before = ["Arrival2 scenes, the most", "Storm1 scene", "Home0 scenes"];
  await expect(entries).toHaveText(before);
  await expect(sizes.getByText("Unplaced: 2 scenes")).toBeVisible();
  await expectAccessible(page);

  await tab(page, "Scenes").click();
  await page
    .getByRole("row", { name: "Snow", exact: true })
    .click({ button: "right", position: { x: 4, y: 26 } });
  await page.getByRole("menuitem", { name: "Unplace", exact: true }).click();
  await tab(page, "Setup").click();
  await expect(entries).toHaveText([
    "Arrival1 scene, tied for most",
    "Storm1 scene, tied for most",
    "Home0 scenes",
  ]);
  await expect(sizes.getByText("Unplaced: 3 scenes")).toBeVisible();
  await page.clock.runFor(1000);
  await chooseInMenu(page, "Undo");
  await expect(entries).toHaveText(before);

  await page.getByRole("radio", { name: "Play, with acts and scenes" }).check();
  await expect(page.getByRole("region", { name: "Scenes per act" })).toBeVisible();
});

const region = (page: Page, name: string) => page.getByRole("region", { name, exact: true });

test("Setup says when a download was requested, and when the story was autosaved", async ({
  page,
}) => {
  await page.clock.install({ time: new Date(2027, 2, 4, 14, 5) });
  await openBlank(page);
  await tab(page, "Setup").click();
  const file = region(page, "Story file");
  await expect(file).toContainText("● No download requested yet.");
  await titleField(page).fill("Cinder");
  await page.clock.runFor(2000);
  await expect(region(page, "Autosave")).toContainText("Last autosaved at 14:05. In this browser");
  await expect(region(page, "Autosave")).toContainText("Clearing this site’s data");

  // The browser can't make the file, and after that it can.
  await page.evaluate(() => {
    const before = URL.createObjectURL.bind(URL);
    URL.createObjectURL = () => {
      URL.createObjectURL = before;
      throw new Error("No room");
    };
  });
  const download = button(page, "Download story");
  await tabTo(page, download);
  await page.keyboard.press("Enter");
  await expect(file).toContainText("● No download requested yet.");
  await expect(file).toContainText("The last try, at 14:05, failed.");
  await message(page, "The download couldn’t start.")
    .getByRole("button", { name: "OK" })
    .press("Enter");
  await page.clock.runFor(120_000);
  const wanted = page.waitForEvent("download");
  await download.press("Enter");
  expect((await wanted).suggestedFilename()).toBe("Cinder.story.ts");
  await expect(download).toBeFocused();
  await expect(file).toContainText("✓ Download requested at 14:07. No changes since.");
  await expect(file).toContainText("Plotty can’t see whether a download arrived.");
  await expect(file).not.toContainText("failed");
  await expectAccessible(page);

  await page.clock.runFor(60_000);
  await titleField(page).fill("Ash");
  await page.clock.runFor(2000);
  const changed = "● Download requested at 14:07. The story has changed since.";
  await expect(file).toContainText(changed);
  await expect(region(page, "Autosave")).toContainText("Last autosaved at 14:08.");

  // It belongs to this story, and is there again after another one and after a reload.
  await chooseInMenu(page, "New story");
  await page.getByRole("button", { name: "Create story" }).click();
  await tab(page, "Setup").click();
  await expect(file).toContainText("● No download requested yet.");
  await chooseInMenu(page, "Undo");
  await expect(titleField(page)).toHaveValue("Ash");
  await expect(file).toContainText(changed);
  await page.clock.runFor(2000);
  await page.reload();
  await expect(titleField(page)).toHaveValue("Ash");
  await expect(file).toContainText(changed);
});

test("Setup doesn't take a file that was opened for a download", async ({ page }) => {
  await openScenes(page);
  await tab(page, "Setup").click();
  const file = region(page, "Story file");
  await expect(file).toContainText(
    "✓ As in its last file. It isn’t known whether a download was requested before.",
  );
  await titleField(page).fill("Ash");
  await expect(file).toContainText("● Not in a file as it is now.");
});

test("with autosave off, Setup says that changes are only in the page until a file has them", async ({
  page,
}) => {
  await openBlank(page);
  await choosePlace(page, "Off");
  await tab(page, "Setup").click();
  const autosave = region(page, "Autosave");
  const only = "Your latest changes are only in this page, and are lost when it closes.";
  await expect(autosave).toContainText("Autosave is off. Nothing is kept by itself.");
  await expect(autosave).not.toContainText(only);
  await titleField(page).fill("Cinder");
  await expect(autosave).toContainText(only);
  await page.setViewportSize({ width: 320, height: 640 });
  const download = button(page, "Download story");
  await download.scrollIntoViewIfNeeded();
  await expectAccessible(page);
  const wanted = page.waitForEvent("download");
  await download.click();
  await wanted;
  await expect(autosave).not.toContainText(only);
  const wide = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(wide).toBeLessThanOrEqual(320);
});

for (const width of [320, 1440]) {
  test(`the Plotty mark precedes the story name at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openScenes(page, { ...example(), title: "Murder by Lunchtime" });
    const title = page.getByRole("heading", { level: 1, name: "Murder by Lunchtime" });
    const mark = title.locator("img");
    await expect(mark).toHaveAttribute("alt", "");
    await expect
      .poll(() => mark.evaluate((img: HTMLImageElement) => img.naturalWidth))
      .toBeGreaterThan(0);
    expect(
      await title.evaluate(
        (heading) =>
          heading.firstChild instanceof HTMLImageElement &&
          heading.scrollWidth <= heading.clientWidth,
      ),
    ).toBe(true);
    await expect(title).toBeInViewport();
  });
}
