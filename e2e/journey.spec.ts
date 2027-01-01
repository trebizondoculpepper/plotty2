import { expectAutosaved } from "./autosaved.ts";
import { readFile } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { writeStory } from "../src/storage/writeStory.ts";
import { expectAccessible } from "./accessible.ts";
import { button, expectSaid, tabTo } from "./byName.ts";
import { example } from "./scenes.ts";

// One story from opening to saving, through several views, by roles, names and keys alone. There is
// no mouse here, no place on the screen, and nothing gets the focus except by keys.

/** Kindness is in the first ball and in Fog. Two scenes of Arrival are called "The ball". */
function twoBalls(): Story {
  const story = example();
  return {
    ...story,
    tags: [
      {
        type: "theme",
        id: "tkind",
        name: "Kindness",
        color: "#1565c0",
        icon: "",
        description: "",
        otherNames: [],
        notes: "",
      },
    ],
    scenes: story.scenes.map((scene) => ({
      ...scene,
      title: scene.chapter === "carrival" ? "The ball" : scene.title,
      tags:
        scene.id === "sash" || scene.id === "sfog"
          ? [{ tag: "tkind", intensity: 1, role: "seen" }]
          : [],
    })),
  };
}

const focused = (target: Locator) =>
  target.evaluate((element) => element === document.activeElement);

/** Goes to something with Tab, and presses it. */
async function press(page: Page, target: Locator, key = "Enter") {
  await tabTo(page, target, 150);
  await page.keyboard.press(key);
}

/** Goes with the arrow keys through a menu or a row of tabs that already has the focus. */
async function arrowTo(page: Page, target: Locator, key: string) {
  for (let i = 0; i < 40; i++) {
    // Each step needs the one before it.
    // oxlint-disable-next-line no-await-in-loop
    if (await focused(target)) break;
    // oxlint-disable-next-line no-await-in-loop
    await page.keyboard.press(key);
  }
  await expect(target).toBeFocused();
}

async function chooseInMenu(page: Page, name: string) {
  await press(page, button(page, "Menu"));
  await arrowTo(page, page.getByRole("menuitem", { name, exact: true }), "ArrowDown");
  await page.keyboard.press("Enter");
}

async function goToView(page: Page, name: string) {
  const tabs = page.getByRole("tablist", { name: "Views" });
  await tabTo(page, tabs.getByRole("tab", { selected: true }), 150);
  await arrowTo(page, tabs.getByRole("tab", { name, exact: true }), "ArrowRight");
  const open = tabs.getByRole("tab", { name, exact: true });
  await expect(open).toHaveAttribute("aria-selected", "true");
  await expect(page).toHaveTitle("Plotty: Cinder");
}

async function chooseInSceneMenu(page: Page, name: string) {
  await page.keyboard.press("Shift+F10");
  await arrowTo(page, page.getByRole("menuitem", { name, exact: true }), "ArrowDown");
  await page.keyboard.press("Enter");
}

test("a whole story, from opening to saving, by names and keys alone", async ({ page }) => {
  test.slow();
  await page.goto("./");
  await expect(page.getByRole("dialog", { name: "New story" })).toBeVisible();
  await page.keyboard.press("Escape");

  await test.step("open a story", async () => {
    const chooser = page.waitForEvent("filechooser");
    await chooseInMenu(page, "Upload story");
    const buffer = Buffer.from(writeStory(twoBalls()));
    await (await chooser).setFiles({ name: "a.story.ts", mimeType: "text/plain", buffer });
    await expect(page).toHaveTitle("Plotty: Cinder");
  });

  const balls = page.getByRole("row", { name: "The ball" });

  await test.step("find a chapter, and write a scene in it", async () => {
    await goToView(page, "Scenes");
    await press(page, button(page, "3. Home: go to this chapter"));
    await expect(button(page, "Home (0)")).toBeFocused();
    await press(page, button(page, "Add a scene at the end of Home"));
    await expectSaid(page, "New Card added: 1 of 1 in Home.");
    await expect(page.getByRole("textbox", { name: "Title of New Card" })).toBeFocused();
    await page.keyboard.type("The ball");
    await page.keyboard.press("Enter");
    // Three scenes have this title now. Their places tell them apart.
    await expect(balls).toHaveCount(3);
    await expect(balls.last()).toBeFocused();
    await expect(balls.last()).toHaveAccessibleDescription("1 of 1 in Home");

    await page.keyboard.press("Enter");
    const editor = page.getByRole("region", { name: "Scene Inspector" });
    await tabTo(page, editor.getByRole("textbox", { name: "Précis" }));
    await page.keyboard.type("She loses a shoe.");
    await page.keyboard.press("Escape");
    await expect(editor).toHaveCount(0);
    await expect(balls.last()).toBeFocused();
  });

  await test.step("change one’s mind, then move the scene without dragging", async () => {
    const dialog = page.getByRole("dialog", { name: "Move “The ball”" });
    await chooseInSceneMenu(page, "Move to…");
    await expect(dialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    await expect(balls.last()).toBeFocused();
    await expect(balls.last()).toHaveAccessibleDescription("1 of 1 in Home");

    await chooseInSceneMenu(page, "Move to…");
    await expect(dialog.getByRole("option", { selected: true }).first()).toBeFocused();
    await page.keyboard.type("arr");
    await page.keyboard.press("Enter");
    // How a list opens is up to the browser and the system, so only the choice is made here.
    await tabTo(page, dialog.getByLabel("Position"));
    await dialog.getByLabel("Position").selectOption({ label: "At the start" });
    await press(page, dialog.getByRole("button", { name: "Move", exact: true }));
    await expectSaid(page, "The ball moved: 1 of 3 in Arrival. Before The ball.");
    await expect(balls.first()).toBeFocused();
    await expect(balls.first()).toHaveAccessibleDescription("1 of 3 in Arrival");
    await expectAccessible(page);
  });

  await test.step("follow a tag through the story", async () => {
    await goToView(page, "Threads");
    const kindness = page
      .getByRole("region", { name: "Tags to show" })
      .getByRole("button", { name: "Kindness", exact: true });
    await press(page, kindness);
    await expect(kindness).toHaveAttribute("aria-pressed", "true");
    const stops = page
      .getByRole("region", { name: "Kindness", exact: true })
      .getByRole("listitem")
      .getByRole("button");
    await expect(stops).toHaveCount(2);
    await expect(stops.first()).toHaveAccessibleName(/The ball/);
    await expect(stops.first()).toHaveAccessibleDescription("2 of 3 in Arrival, intensity 1");
    await expect(stops.last()).toHaveAccessibleName(/^Unplaced — Fog/);
    await expectAccessible(page);
  });

  const second = "The ball, 2 of 3 in Arrival";
  const value = page.getByRole("textbox", { name: `Kindness, ${second}`, exact: true });

  await test.step("read a value of the graph, and change it after a mistake", async () => {
    // Changes within 0.7 seconds are one step for Undo.
    await page.waitForTimeout(800);
    await goToView(page, "Intensity");
    await press(page, button(page, "Graph"));
    const points = page
      .getByRole("group", { name: "Graph", exact: true })
      .getByRole("group", { name: "Kindness", exact: true })
      .getByRole("button");
    await expect(points.first()).toHaveAccessibleName(`Kindness, intensity 1, in ${second}`);
    await tabTo(page, points.first(), 150);

    await press(page, button(page, "Table"));
    await tabTo(page, value, 150);
    await expect(value).toHaveValue("1");
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("7");
    await page.keyboard.press("Enter");
    await expect(page.getByRole("alert")).toHaveText("From -5 to 5, in steps of 0.5.");
    await page.keyboard.press("ControlOrMeta+a");
    await page.keyboard.type("-2.5");
    await page.keyboard.press("Enter");
    await expectSaid(page, `Kindness in ${second}: intensity -2.5.`);
    await expectAccessible(page);
  });

  await test.step("undo it", async () => {
    await press(page, button(page, "Menu"));
    await page.keyboard.press("Home");
    await expect(page.getByRole("menuitem", { name: "Undo", exact: true })).toBeFocused();
    await page.keyboard.press("Enter");
    await expectSaid(page, "Undone");
    await expect(value).toHaveValue("1");
  });

  await test.step("ask if the story is saved, and save it", async () => {
    await expectAutosaved(page);
    const download = page.waitForEvent("download");
    await chooseInMenu(page, "Download story");
    await expectSaid(page, "Cinder.story.ts was handed to the browser to download.");
    const text = await readFile(await (await download).path(), "utf8");
    expect(text).toContain("She loses a shoe.");
    expect(text).not.toContain("-2.5");
  });
});
