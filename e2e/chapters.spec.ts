import { expect, test, type Page } from "@playwright/test";
import { newStory, type Scene, type Story } from "../src/model/story.ts";
import { writeStory } from "../src/storage/writeStory.ts";
import { expectAccessible } from "./accessible.ts";
import { chooseInMenu, closeAutosaveNews, openBlank } from "./open.ts";

const bar = (page: Page) => page.getByRole("region", { name: "Chapters", exact: true });
const tab = (page: Page, name: string) => bar(page).getByRole("button", { name, exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const dialog = (page: Page) => page.getByRole("dialog");

async function expectChapters(page: Page, ...names: string[]) {
  await expect(bar(page).locator("[data-chapter] > [aria-pressed]")).toHaveText(names);
}

async function expectChosen(page: Page, ...names: string[]) {
  await expect(bar(page).locator("[aria-pressed=true]")).toHaveText(names);
}

async function expectScenes(page: Page, ...names: string[]) {
  const scenes = page.getByRole("listbox", { name: "Scenes" }).getByRole("option");
  await expect(scenes).toHaveCount(names.length);
  for (const [i, name] of names.entries()) await expect(scenes.nth(i)).toHaveAccessibleName(name);
}

/** Arrival has Ash and Snow, Storm has Rose, Home is empty, and Fog is unplaced. */
function example(): Story {
  const blank = newStory("Cinder");
  const scene = (title: string, chapter: string | null, words: Partial<Scene> = {}): Scene => {
    const rest = {
      prompt: "",
      precis: "",
      text: "",
      notes: "",
      tags: [],
      color: null,
      stamps: [],
      importance: 2 as const,
      target: null,
    };
    return { id: `s${title.toLowerCase()}`, chapter, title, ...rest, ...words };
  };
  const mara = { tag: "tmara", intensity: 0, role: "" };
  const look = { otherNames: [], color: "#aa3333" as const, icon: "", description: "", notes: "" };
  return {
    ...blank,
    chapters: ["Arrival", "Storm", "Home"].map((title) => ({
      id: `c${title.toLowerCase()}`,
      color: null,
      title,
      notes: "",
    })),
    scenes: [
      scene("Ash", "carrival", {
        text: "<p>Three words here</p>",
        notes: "<p>Why?</p>",
        tags: [mara],
      }),
      scene("Snow", "carrival"),
      scene("Rose", "cstorm", { tags: [mara] }),
      scene("Fog", null),
    ],
    tags: [{ ...look, id: "tmara", name: "Mara", type: blank.tagTypes[0].id }],
  };
}

test.beforeEach(async ({ page }) => {
  await openBlank(page);
  const chooser = page.waitForEvent("filechooser");
  await chooseInMenu(page, "Load story");
  const buffer = Buffer.from(writeStory(example()));
  await (await chooser).setFiles({ name: "Cinder.story.ts", mimeType: "text/plain", buffer });
  await expectChapters(page, "Arrival", "Storm", "Home");
  await closeAutosaveNews(page);
});

test("the wheel shows the chosen chapters, and the unplaced scenes always", async ({ page }) => {
  await expectChosen(page, "All");
  await expectScenes(page, "Ash", "Snow", "Rose", "Fog");
  await tab(page, "Storm").click();
  await expectChosen(page, "Storm");
  await expectScenes(page, "Rose", "Fog");
  await expectAccessible(page);
  await tab(page, "Arrival").click({ modifiers: ["ControlOrMeta"] });
  await expectChosen(page, "Arrival", "Storm");
  await tab(page, "Arrival").click({ modifiers: ["ControlOrMeta"] });
  await tab(page, "Storm").click({ modifiers: ["ControlOrMeta"] });
  await expectChosen(page, "All");
  await tab(page, "Home").click();
  await expectScenes(page, "Fog");
  await tab(page, "Arrival").click({ modifiers: ["Shift"] });
  await expectChosen(page, "Arrival", "Storm", "Home");

  await tab(page, "Storm").click();
  // The choice is no part of the story.
  await expect(page.getByText("✓ No changes since the last file")).toBeVisible();
  for (const view of ["Threads", "Tags"]) {
    await page.getByRole("tab", { name: view }).click();
    await expect(page.getByText("This view shows the whole story")).toBeVisible();
  }
  await tab(page, "All").click();
  await expect(page.getByText("This view shows the whole story")).toHaveCount(0);
});

test("a chapter is added at the end, and nothing else changes", async ({ page }) => {
  await tab(page, "Storm").click();
  await button(page, "Add a chapter").click();
  const field = page.getByRole("textbox", { name: "Title of the new chapter" });
  await expect(field).toBeFocused();
  await page.keyboard.type("Mist");
  await page.keyboard.press("Escape");
  await expect(button(page, "Add a chapter")).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.type("  ");
  await page.keyboard.press("Enter");
  await expectChapters(page, "Arrival", "Storm", "Home");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Winter");
  await page.keyboard.press("Enter");
  await expectChapters(page, "Arrival", "Storm", "Home", "Winter");
  await expectChosen(page, "Storm");
  await page.keyboard.press("Enter");
  await page.keyboard.type("Spring");
  await page.getByRole("heading", { name: "Plotty" }).click();
  await expectChapters(page, "Arrival", "Storm", "Home", "Winter", "Spring");
});

test("a chapter is renamed by a double click, or by the keys", async ({ page }) => {
  await tab(page, "Storm").dblclick();
  const field = page.getByRole("textbox", { name: "New title of Storm" });
  await expect(field).toBeFocused();
  await page.keyboard.type("The gale");
  await page.keyboard.press("Enter");
  await expect(tab(page, "The gale")).toBeFocused();
  await button(page, "Rename").click();
  await page.keyboard.type("Nothing");
  await page.keyboard.press("Escape");
  await expectChapters(page, "Arrival", "The gale", "Home");
  await button(page, "Rename").click();
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Enter");
  await expectChapters(page, "Arrival", "Untitled chapter", "Home");
  await button(page, "Undo").click();
  await expect(tab(page, "Storm")).toBeVisible();
});

test("a chapter is dragged to another place, with its scenes", async ({ page }) => {
  const middle = async (name: string, part: number) => {
    const box = await tab(page, name).boundingBox();
    if (!box) throw new Error(`${name} doesn't show`);
    return [box.x + box.width * part, box.y + box.height / 2] as const;
  };
  const drag = async (name: string, to: readonly [number, number]) => {
    await page.mouse.move(...(await middle(name, 0.5)));
    await page.mouse.down();
    await page.mouse.move(...to, { steps: 5 });
  };
  await drag("Storm", await middle("Arrival", 0.2));
  await expect(bar(page).locator("[data-side=before]")).toHaveText(/Arrival/);
  await page.mouse.up();
  await expectChapters(page, "Storm", "Arrival", "Home");
  await expectScenes(page, "Rose", "Ash", "Snow", "Fog");
  // A drag is no click.
  await expectChosen(page, "All");
  await drag("Storm", await middle("Home", 0.8));
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expectChapters(page, "Storm", "Arrival", "Home");
  await button(page, "Undo").click();
  await expectChapters(page, "Arrival", "Storm", "Home");
});

test("the keys reach, choose and move chapters", async ({ page }) => {
  await tab(page, "All").focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(tab(page, "Storm")).toBeFocused();
  await expectChosen(page, "All");
  await page.keyboard.press("Enter");
  await expectChosen(page, "Storm");
  await page.keyboard.press("End");
  await page.keyboard.press("ControlOrMeta+Enter");
  await expectChosen(page, "Storm", "Home");
  await expect(button(page, "Rename")).toHaveCount(0);
  await page.keyboard.press("Space");
  await page.keyboard.press("Tab");
  await expect(button(page, "Add a chapter")).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(button(page, "Move earlier")).toBeFocused();
  await page.keyboard.press("Enter");
  await expectChapters(page, "Arrival", "Home", "Storm");
  await button(page, "Move later").click();
  await expectChapters(page, "Arrival", "Storm", "Home");
  await expect(button(page, "Move later")).toBeDisabled();
});

test("deleting a chapter with scenes asks for its name, and undo brings it back", async ({
  page,
}) => {
  await tab(page, "Arrival").hover();
  await page.getByTitle("Delete Arrival").click();
  await expect(dialog(page)).toHaveAccessibleName("Delete “Arrival”?");
  await expect(dialog(page)).toContainText(
    "remove 2 scenes, 3 words of text and 1 note from the Jotter.",
  );
  await expect(dialog(page)).toContainText("Tags that are also in other chapters: Mara.");
  const cancel = dialog(page).getByRole("button", { name: "Cancel" });
  await expect(cancel).toBeFocused();
  await expectAccessible(page);
  await cancel.click();
  await expectChapters(page, "Arrival", "Storm", "Home");

  await tab(page, "Arrival").click();
  await button(page, "Delete").click();
  const sure = dialog(page).getByRole("button", { name: "Delete chapter" });
  await expect(sure).toBeDisabled();
  const download = page.waitForEvent("download");
  await dialog(page).getByRole("button", { name: "Download a copy" }).click();
  expect((await download).suggestedFilename()).toBe("Cinder.story.ts");
  await expect(dialog(page).getByRole("status")).toHaveText(
    "Cinder.story.ts was handed to the browser to download.",
  );
  await dialog(page).getByRole("textbox").fill("Arrive");
  await expect(sure).toBeDisabled();
  await dialog(page).getByRole("textbox").fill(" arrival ");
  await sure.click();
  await expectChapters(page, "Storm", "Home");
  await expectChosen(page, "All");
  await expect(tab(page, "All")).toBeFocused();
  await expectScenes(page, "Rose", "Fog");
  await button(page, "Undo").click();
  await expectChapters(page, "Arrival", "Storm", "Home");
  await expectChosen(page, "All");
  await expectScenes(page, "Ash", "Snow", "Rose", "Fog");
});

test("an empty chapter goes without its name, and the last one stays", async ({ page }) => {
  for (const [name, rest] of [
    ["Home", ["Arrival", "Storm"]],
    ["Storm", ["Arrival"]],
  ] as const) {
    await tab(page, name).click();
    await button(page, "Delete").click();
    if (name === "Home") await expect(dialog(page)).toContainText("This chapter has no scenes.");
    else await expect(dialog(page)).toContainText("remove 1 scene.");
    if (name === "Storm") await dialog(page).getByRole("textbox").fill(name);
    await dialog(page).getByRole("button", { name: "Delete chapter" }).click();
    await expectChapters(page, ...rest);
  }
  await tab(page, "Arrival").click();
  await expect(button(page, "Rename")).toBeVisible();
  await expect(button(page, "Delete")).toHaveCount(0);
  await expect(page.getByTitle("Delete Arrival")).toHaveCount(0);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true });

  test("everything is done by touch, and many chapters scroll in the bar", async ({ page }) => {
    for (const name of ["The long winter", "Spring"]) {
      await button(page, "Add a chapter").tap();
      await page.keyboard.type(name);
      await page.keyboard.press("Enter");
    }
    await tab(page, "Spring").tap();
    await button(page, "Move earlier").tap();
    await expectChapters(page, "Arrival", "Storm", "Home", "Spring", "The long winter");
    await button(page, "Delete").tap();
    await dialog(page).getByRole("button", { name: "Delete chapter" }).tap();
    await expectChapters(page, "Arrival", "Storm", "Home", "The long winter");
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
  });

  test("a finger that holds a chapter drags it", async ({ page }) => {
    const finger = await page.context().newCDPSession(page);
    const box = await tab(page, "Arrival").boundingBox();
    const goal = await tab(page, "Storm").boundingBox();
    if (!box || !goal) throw new Error("The chapters don't show");
    const y = box.y + box.height / 2;
    const [from, to] = [box.x + box.width / 2, goal.x + goal.width * 0.8];
    const send = (type: "touchStart" | "touchMove" | "touchEnd", x?: number) =>
      finger.send("Input.dispatchTouchEvent", { type, touchPoints: x ? [{ x, y }] : [] });
    await send("touchStart", from);
    await page.waitForTimeout(400);
    for (const part of [0.25, 0.5, 0.75, 1]) await send("touchMove", from + (to - from) * part);
    await expect(bar(page).locator("[data-side=after]")).toHaveText(/Storm/);
    await send("touchEnd");
    await expectChapters(page, "Storm", "Arrival", "Home");
  });
});
