import { expect, test, type Page } from "@playwright/test";
import { addPicture, chooseScenePicture } from "../src/model/pictures.ts";
import { editScene, type Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { button, expectSaid } from "./byName.ts";
import { DOT } from "./dot.ts";
import { inspectorNamed } from "./inspector.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES } from "./skins.ts";

/** The example, in which a picture stands for Ash, and Snow has one that wasn't chosen. */
function pictured(): Story {
  let story = example();
  const told = editScene(story, "sash", { precis: "<p>Cinder sweeps the hearth.</p>" });
  if (!told.ok) throw new Error(told.problem);
  ({ story } = told);
  for (const id of ["sash", "ssnow"]) {
    const edit = addPicture(story, id, { source: `A sketch of ${id}`, image: DOT });
    if (!edit.ok) throw new Error(edit.problem);
    ({ story } = edit);
    if (id === "ssnow") continue;
    const chosen = chooseScenePicture(story, id, edit.thing.id);
    if (!chosen.ok) throw new Error(chosen.problem);
    ({ story } = chosen);
  }
  return story;
}

const panel = (page: Page) => page.getByRole("region", { name: "Storyboard", exact: true });
const strip = (page: Page) => page.getByRole("listbox", { name: "Scenes of the storyboard" });

test("the story is stepped through with the keys, with pictures and with words", async ({
  page,
}) => {
  const sent: string[] = [];
  await openScenes(page, pictured());
  page.on("request", (request) => sent.push(request.url()));
  await button(page, "Storyboard").press("Enter");
  await expect(panel(page).getByRole("heading")).toHaveText("Ash");
  await expect(panel(page)).toContainText("Chapter 1, Scene 1");
  await expect(panel(page)).toContainText("Cinder sweeps the hearth.");
  const sketch = panel(page).getByRole("img", { name: "A sketch of sash" });
  await expect(sketch).toBeVisible();
  // A broken image would show its words only.
  await expect.poll(() => sketch.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBe(1);
  await expect(button(page, "Previous scene")).toHaveAttribute("aria-disabled", "true");
  await expect(page.getByText("2 unplaced scenes aren’t in the storyboard.")).toBeVisible();

  const next = button(page, "Next scene");
  await next.press("Enter");
  await expectSaid(page, "Scene 2 of 3: Snow. Words only.");
  await expect(next).toBeFocused();
  // It has a picture, which wasn't chosen to stand for it.
  await expect(panel(page).getByRole("img")).toHaveCount(0);
  await expect(panel(page)).toContainText("No précis yet.");
  await expectAccessible(page);
  await next.press("Enter");
  await expect(panel(page).getByRole("heading")).toHaveText("Rose");
  await expect(next).toHaveAttribute("aria-disabled", "true");
  await next.press("Enter");
  await expect(panel(page).getByRole("heading")).toHaveText("Rose");

  // The strip goes the same way with the arrow keys.
  await strip(page).getByRole("option", { name: "Rose" }).press("ArrowLeft");
  await expect(panel(page).getByRole("heading")).toHaveText("Snow");
  await button(page, "Open").press("Enter");
  await expect(inspectorNamed(page, "Snow")).toBeVisible();
  expect(sent.filter((url) => !url.startsWith("data:") && !url.startsWith("blob:"))).toEqual([]);
});

test("a scene that moves keeps its picture, and one that goes leaves its place to the next", async ({
  page,
}) => {
  await openScenes(page, pictured());
  await button(page, "Storyboard").click();
  const titles = () => strip(page).getByRole("option").allTextContents();
  const ash = strip(page).getByRole("option", { name: "Ash" });
  await ash.click();
  await page.keyboard.press("Delete");
  await expect(panel(page).getByRole("heading")).toHaveText("Snow");
  await button(page, "Undo").first().click();
  await expect.poll(titles).toEqual(["Ash", "Snow", "Rose"]);
  await expect(panel(page).getByRole("img", { name: "A sketch of sash" })).toBeVisible();

  await ash.click();
  await page.keyboard.press("ControlOrMeta+ArrowRight");
  await expect.poll(titles).toEqual(["Snow", "Ash", "Rose"]);
  await expect(page.getByText("Scene 2 of 3", { exact: true })).toBeVisible();
  await expect(panel(page).getByRole("img", { name: "A sketch of sash" })).toBeVisible();
});

test("when several scenes go, the one after them shows and has the focus", async ({ page }) => {
  const story = example();
  const chapter = story.scenes.find(({ id }) => id === "sash")?.chapter ?? null;
  // Ash, Snow, Rose, Fog and Mist, all of them placed.
  await openScenes(page, {
    ...story,
    scenes: story.scenes.map((scene) => (scene.chapter ? scene : { ...scene, chapter })),
  });
  await button(page, "Storyboard").click();
  const titles = await strip(page).getByRole("option").allTextContents();
  expect(titles).toHaveLength(5);
  const option = (name: string) => strip(page).getByRole("option", { name, exact: true });
  await option(titles[0]).click();
  await option(titles[2]).click({ modifiers: ["ControlOrMeta"] });
  await page.keyboard.press("Delete");
  await expect(strip(page).getByRole("option")).toHaveText([titles[1], titles[3], titles[4]]);
  await expect(panel(page).getByRole("heading")).toHaveText(titles[3]);
  await expect(option(titles[3])).toBeFocused();
});

test("the storyboard is accessible in every skin, and fits a narrow window", async ({ page }) => {
  await openScenes(page, pictured());
  await button(page, "Storyboard").click();
  for (const skin of SKIN_NAMES) {
    // One page has one skin at a time.
    /* oxlint-disable no-await-in-loop */
    await choose(page, skin);
    await expectAccessible(page);
    /* oxlint-enable no-await-in-loop */
  }
  await page.setViewportSize({ width: 320, height: 640 });
  await expect(panel(page)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await expectAccessible(page);
});

test("without placed scenes the storyboard says so", async ({ page }) => {
  const story = example();
  await openScenes(page, {
    ...story,
    scenes: story.scenes.map((scene) => ({ ...scene, chapter: null })),
  });
  await button(page, "Storyboard").click();
  await expect(page.getByText("No scenes to show.")).toBeVisible();
  await expect(page.getByText("5 unplaced scenes aren’t in the storyboard.")).toBeVisible();
  await expectAccessible(page);
});
