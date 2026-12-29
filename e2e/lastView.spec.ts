import { expect, test, type Page } from "@playwright/test";
import type { Story, Tag } from "../src/model/story.ts";
import { BUILT_IN } from "../src/model/tagTypes.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";
import { chooseInMenu } from "./open.ts";

const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const title = (page: Page) => page.getByRole("textbox", { name: "Title of the story" });
const filtering = (page: Page) => page.getByText(/^Filtering: scenes tagged Mara/);

/** The example, with Ash tagged as Mara. */
function tagged(): Story {
  const story = example();
  const mara: Tag = {
    id: "tmara",
    name: "Mara",
    type: BUILT_IN.character,
    icon: "",
    description: "",
    color: "#d6e4f7",
    otherNames: [],
    notes: "",
  };
  const link = { tag: mara.id, intensity: 1, role: "", passage: "" };
  const scenes = story.scenes.map((scene) =>
    scene.id === "sash" ? { ...scene, tags: [link] } : scene,
  );
  return { ...story, tags: [mara], scenes };
}

async function expectOpen(page: Page, name: string) {
  await expect(tab(page, name)).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel", { name, exact: true })).toBeVisible();
}

test("a refresh comes back to the same view, by the keyboard too, and so does another tab", async ({
  page,
  context,
}) => {
  await openScenes(page);
  await page.keyboard.press("End");
  const last = await page.getByRole("tab").last().innerText();
  await expectOpen(page, last);
  await page.reload();
  await expect(title(page)).toHaveValue("Cinder");
  await expectOpen(page, last);
  // `Tab` reaches the tab of the view that is open, and not that of the first one.
  await tab(page, last).focus();
  await page.keyboard.press("Home");
  await expectOpen(page, "Scenes");
  await expectAccessible(page);

  await tab(page, "Ideas").click();
  const other = await context.newPage();
  await other.goto("./");
  await expectOpen(other, "Ideas");
  await tab(other, "Text").click();
  await page.reload();
  await expectOpen(page, "Ideas");
  await other.reload();
  await expectOpen(other, "Text");
});

test("the tag filter comes back and says so", async ({ page }) => {
  await page.clock.install();
  await openScenes(page, tagged());
  const chip = page
    .getByRole("region", { name: "Tags", exact: true })
    .getByRole("button", { name: "Mara" });
  await chip.first().click();
  await expect(filtering(page)).toBeVisible();
  await tab(page, "Wheel").click();
  await page.reload();
  await expectOpen(page, "Wheel");
  const news = page.getByRole("status").filter({ hasText: "Tag filter: scenes tagged Mara" });
  await expect(news).toBeVisible();
  await expect(page.getByRole("option", { name: "Snow" })).toHaveAttribute("data-dimmed", "true");
  await expectAccessible(page);
  // It narrows down only what is seen.
  await expect(button(page, "Undo")).toBeDisabled();
  await button(page, "Clear filters").click();
  await page.reload();
  await expectOpen(page, "Wheel");
  await expect(news).toHaveCount(0);
});

test("a tag that is gone doesn't filter any more", async ({ page }) => {
  await openScenes(page, tagged());
  await tab(page, "Wheel").click();
  await page.evaluate(() =>
    sessionStorage.setItem("plotty.tab-screen", '{"view":"wheel","tag":"tgone"}'),
  );
  await page.reload();
  await expectOpen(page, "Wheel");
  await expect(page.getByText("Tag filter:")).toHaveCount(0);
  await expect(page.locator('[data-dimmed="true"]')).toHaveCount(0);
});

test("another story opens on its own view, and a new one on Wheel", async ({ page }) => {
  await page.clock.install();
  await openScenes(page);
  await tab(page, "Ideas").click();
  await page.clock.runFor(2000);
  await chooseInMenu(page, "New story");
  await page.getByRole("textbox", { name: "Name of the story" }).fill("Other");
  await page.keyboard.press("Enter");
  await expectOpen(page, "Wheel");
  await tab(page, "Text").click();
  await page.clock.runFor(2000);
  await expect(page.getByRole("region", { name: "Story", exact: true })).toContainText(
    /autosaved \d/,
  );
  await chooseInMenu(page, "New story");
  await page.getByRole("button", { name: /^Open Cinder/ }).click();
  await expect(title(page)).toHaveValue("Cinder");
  await expectOpen(page, "Ideas");
  await page.reload();
  await expect(title(page)).toHaveValue("Cinder");
  await expectOpen(page, "Ideas");
});

test("with nonsense in its place the story opens on Wheel, and is as it was", async ({ page }) => {
  await openScenes(page);
  await tab(page, "Ideas").click();
  for (const nonsense of ["{", '{"view":"gone","tag":7}', '[["x",{"view":[]}]]']) {
    await page.evaluate((text) => {
      localStorage.setItem("plotty.screens", text);
      sessionStorage.setItem("plotty.tab-screen", text);
    }, nonsense);
    await page.reload();
    await expectOpen(page, "Wheel");
    await expect(title(page)).toHaveValue("Cinder");
    await expect(
      page.getByRole("group", { name: "Wheel", exact: true }).getByRole("option"),
    ).toHaveCount(5);
    await expect(page.getByRole("alert")).toHaveCount(0);
  }
});

test("with autosave off, nothing about the view is kept", async ({ page }) => {
  await openScenes(page);
  await button(page, "Autosave").click();
  await page.getByRole("radio", { name: "Off" }).check();
  await page.keyboard.press("Escape");
  await tab(page, "Ideas").click();
  await page.reload();
  // It is the copy from before that opens, with the view from then.
  await expectOpen(page, "Scenes");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });

  test("a view that was opened by touch comes back", async ({ page }) => {
    await openScenes(page);
    await tab(page, "Threads").tap();
    await expectOpen(page, "Threads");
    await page.reload();
    await expectOpen(page, "Threads");
  });
});
