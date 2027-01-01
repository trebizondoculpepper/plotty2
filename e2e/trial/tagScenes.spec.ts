import { expect, test, type Page } from "@playwright/test";
import { openBlank, chooseInMenu } from "../open.ts";
import { openTag } from "../tagType.ts";
import { expectAccessible } from "../accessible.ts";

const scene = (page: Page, title: string) =>
  page.getByRole("region", { name: "Scenes with this tag" }).getByRole("listitem", { name: title });
const intensity = (page: Page, title: string) =>
  scene(page, title).getByRole("textbox", { name: "Intensity" });
const role = (page: Page, title: string) =>
  scene(page, title).getByRole("combobox", { name: "Role in this scene" });

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await openBlank(page);
  await page.getByRole("tab", { name: "Tags" }).click();
  await page.getByRole("button", { name: "+ New tag" }).click();
  await page.keyboard.type("Slippers");
  await page.keyboard.press("Enter");
  await openTag(page, "Slippers");
  await expect(page.getByText("No scene has this tag yet.")).toBeVisible();
  await page.getByRole("tab", { name: "Trial scenes" }).click();
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "Add a scene" }).click();
  await page.getByRole("gridcell", { name: "Scene 1", exact: true }).click();
  await page
    .getByRole("gridcell", { name: "Scene 3", exact: true })
    .click({ modifiers: ["ControlOrMeta"] });
  await page.getByRole("button", { name: "Give the first tag" }).click();
  await page.getByRole("tab", { name: "Tags" }).click();
  await openTag(page, "Slippers");
});

test("a tag lists its scenes, with an intensity and a role that can be changed", async ({
  page,
}) => {
  await expect(page.getByRole("button", { name: "Slippers 2 scenes" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Scenes — 2 tagged" })).toBeVisible();
  await expect(scene(page, "Scene 2")).toHaveCount(0);
  await expect(scene(page, "Scene 1")).toContainText("Unplaced");
  await expect(intensity(page, "Scene 1")).toHaveValue("1");
  await intensity(page, "Scene 1").fill("0");
  await page.keyboard.press("Tab");
  await intensity(page, "Scene 3").fill("-2,5");
  await page.keyboard.press("Enter");
  await expect(intensity(page, "Scene 3")).toHaveValue("-2.5");
  await role(page, "Scene 3").fill(" lost ");
  await page.keyboard.press("Enter");
  await expect(role(page, "Scene 3")).toHaveValue("lost");
  await expect(intensity(page, "Scene 1")).toHaveValue("0");
  await expectAccessible(page);
});

test("an intensity that doesn't exist is refused, and an empty one is 1 again", async ({
  page,
}) => {
  for (const wrong of ["6", "0.3", "much"]) {
    await intensity(page, "Scene 1").fill(wrong);
    await page.keyboard.press("Enter");
    await expect(page.getByRole("alert")).toHaveText("From -5 to 5, in steps of 0.5.");
  }
  await intensity(page, "Scene 1").fill("3");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("alert")).toHaveCount(0);
  await intensity(page, "Scene 1").fill("");
  await page.keyboard.press("Enter");
  await expect(intensity(page, "Scene 1")).toHaveValue("1");
});

test("untagging and deleting leave the scenes, and undo brings the tag back", async ({ page }) => {
  await scene(page, "Scene 1").getByRole("button", { name: "Untag Scene 1" }).click();
  await expect(page.getByRole("heading", { name: "Scenes — 1 tagged" })).toBeVisible();
  // Otherwise the two changes would be one step.
  await page.clock.runFor(1000);
  await page.getByRole("button", { name: "Delete the tag Slippers" }).click();
  await page.getByRole("button", { name: "Delete tag from 1 scene?" }).click();
  await expect(page.getByRole("button", { name: /^Slippers/ })).toHaveCount(0);
  await chooseInMenu(page, "Undo");
  await openTag(page, "Slippers");
  await expect(scene(page, "Scene 3")).toBeVisible();
  await page.getByRole("tab", { name: "Trial scenes" }).click();
  await expect(page.getByText("Scenes: 3")).toBeVisible();
});
