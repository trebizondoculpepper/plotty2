import { loadFile } from "./open.ts";
import { button } from "./byName.ts";
import { chooseLayout, chooseSize, gear, options } from "./wheelBar.ts";
import { expect, test, type Page } from "@playwright/test";
import { SIZE } from "../src/features/wheel/geometry.ts";
import type { Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { gripAt } from "./wheelGrip.ts";
import { example, openScenes } from "./scenes.ts";
import { expectInFile } from "./storyTitle.ts";

const size = (page: Page) => page.getByRole("combobox", { name: "Scene size" });
const placed = (page: Page) =>
  page.getByRole("group", { name: "Placed scenes", exact: true }).getByRole("option");

/** Ash is minor with 900 words to write, Snow pivotal with 2,700, and Rose has a short text. */
function weighed(): Story {
  const story = example();
  const own: Readonly<Record<string, object>> = {
    sash: { importance: 1, target: 900 },
    ssnow: { importance: 4, target: 2700 },
    srose: { importance: 3, text: "<p>One two three</p>" },
  };
  return { ...story, scenes: story.scenes.map((scene) => ({ ...scene, ...own[scene.id] })) };
}

/** How many degrees each placed scene takes, from the corners of its wedge. */
async function widths(page: Page) {
  const paths = await placed(page)
    .locator("path:first-of-type")
    .evaluateAll((all) => all.map((path) => path.getAttribute("d") ?? ""));
  return paths.map((path) => {
    const [x, y] = path.split(" L ")[1].split(" ").map(Number);
    const [endX, endY] = path.split(" L ")[2].split(" ").map(Number);
    const degrees = ((Math.atan2(endX, -endY) - Math.atan2(x, -y)) * 180) / Math.PI;
    return Math.round((degrees + 360) % 360);
  });
}

async function names(page: Page, wanted: readonly string[]) {
  await expect(placed(page)).toHaveCount(wanted.length);
  for (const [i, name] of wanted.entries()) {
    await expect(placed(page).nth(i)).toHaveAccessibleName(name);
  }
}

test("the keyboard chooses what the widths stand for, and each scene says its own", async ({
  page,
}) => {
  await openScenes(page, weighed());
  await loadFile(page, weighed());
  await page.getByRole("tab", { name: "Wheel" }).click();
  await expect(gear(page)).toHaveAccessibleDescription(/Scene size: Equal\. /);
  await names(page, ["Ash", "Snow", "Rose"]);
  // Home, without scenes, has 12 degrees in each size.
  expect(await widths(page)).toEqual([116, 116, 116]);
  await gear(page).press("Enter");
  await page.keyboard.press("Tab");
  await expect(size(page)).toBeFocused();
  await expect(size(page).getByRole("option")).toHaveText([
    "Equal",
    "Importance",
    "Target words",
    "Actual words",
  ]);
  await page.keyboard.press("i");
  await expect(size(page)).toHaveValue("importance");
  await expect(size(page)).toBeFocused();
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(gear(page)).toBeFocused();
  await names(page, [
    "Ash, importance 1 Minor",
    "Snow, importance 4 Pivotal",
    "Rose, importance 3 Major",
  ]);
  expect(await widths(page)).toEqual([43, 173, 130]);
  // Its width on the outer track says nothing.
  await expect(page.getByRole("option", { name: "Fog", exact: true })).toBeVisible();
  await expectAccessible(page);

  await chooseSize(page, "Target words");
  await names(page, ["Ash, target 900 words", "Snow, target 2,700 words", "Rose, no target"]);
  // Rose has a quarter of what it would have if all were equal.
  expect(await widths(page)).toEqual([79, 238, 29]);

  await chooseSize(page, "Actual words");
  await names(page, ["Ash, 0 words", "Snow, 0 words", "Rose, 3 words"]);
  expect(await widths(page)).toEqual([29, 29, 289]);

  // It is a way of looking, and no change of the story.
  await expectInFile(page, true);
  await page.reload();
  await expect(gear(page)).toHaveAccessibleDescription(/Scene size: Actual words\. /);
  await names(page, ["Ash, 0 words", "Snow, 0 words", "Rose, 3 words"]);
});

test("each wheel by chapter shares its own circle, by the same size", async ({ page }) => {
  await openScenes(page, weighed());
  await page.getByRole("tab", { name: "Wheel" }).click();
  await chooseSize(page, "Importance");
  await chooseLayout(page, "By chapter");
  await expect(gear(page)).toHaveAccessibleDescription(/Scene size: Importance\. /);
  const arrival = page.getByRole("listbox", { name: "Scenes of Arrival" }).getByRole("option");
  await expect(arrival.nth(0)).toHaveAccessibleName("Ash, importance 1 Minor");
  await expect(arrival.nth(1)).toHaveAccessibleName("Snow, importance 4 Pivotal");
  await expect(
    page.getByRole("listbox", { name: "Scenes of Storm" }).getByRole("option"),
  ).toHaveAccessibleName("Rose, importance 3 Major");
  await expectAccessible(page);
});

test("without any targets or text it says why all are equal", async ({ page }) => {
  await openScenes(page);
  await page.getByRole("tab", { name: "Wheel" }).click();
  const wait = "so all are equally wide.";
  const said = options(page).getByRole("status");
  const shown = page.getByRole("tabpanel").getByText(wait);
  await gear(page).click();
  await expect(said).toHaveText("");
  await size(page).selectOption({ label: "Target words" });
  await expect(said).toHaveText(`No placed scene has a target in words yet, ${wait}`);
  await expectAccessible(page);
  await size(page).selectOption({ label: "Actual words" });
  await expect(said).toHaveText(`No placed scene has any text yet, ${wait}`);
  // It stays on the page for as long as it is true.
  await page.keyboard.press("Escape");
  await expect(shown).toHaveText(`No placed scene has any text yet, ${wait}`);
  expect(await widths(page)).toEqual([116, 116, 116]);
  await expectAccessible(page);
  await chooseSize(page, "Importance");
  await expect(shown).toHaveCount(0);
});

test("an edit that takes the last target away says why all are equal", async ({ page }) => {
  const story = weighed();
  const only = story.scenes.map((scene) =>
    scene.id === "ssnow" ? { ...scene, target: null } : scene,
  );
  await openScenes(page, { ...story, scenes: only });
  await page.getByRole("tab", { name: "Wheel" }).click();
  await chooseSize(page, "Target words");
  const said = page.getByRole("tabpanel").getByRole("status");
  await expect(said.filter({ hasText: "equally wide" })).toHaveCount(0);
  await placed(page).filter({ hasText: "Ash" }).press("Enter");
  const target = page.getByRole("region", { name: "Scene Inspector" }).getByLabel(/^Target/);
  await target.fill("");
  await target.press("Tab");
  await expect(said.filter({ hasText: "equally wide" })).toHaveText(
    "No placed scene has a target in words yet, so all are equally wide.",
  );
});

test("a scene that is dragged lands where the line shows, and takes its size along", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1000, height: 1400 });
  await openScenes(page, weighed());
  await page.getByRole("tab", { name: "Wheel" }).click();
  await chooseSize(page, "Target words");
  const box = await page.getByRole("group", { name: "Wheel" }).boundingBox();
  if (!box) throw new Error("There is no wheel");
  const on = (radius: number, angle: number) => {
    const [unit, radians] = [box.width / SIZE, (angle * Math.PI) / 180];
    return [
      box.x + box.width / 2 + radius * unit * Math.sin(radians),
      box.y + box.height / 2 - radius * unit * Math.cos(radians),
    ] as const;
  };
  // By the grip of Snow, which goes from 80 to 318 degrees, into the empty part of Home.
  await page.mouse.move(...(await gripAt(page, on(300, 260))));
  await page.mouse.down();
  await page.mouse.move(...on(380, 262));
  await page.mouse.move(...on(400, 40), { steps: 3 });
  await expect(page.locator("[data-landing]")).toHaveAttribute("data-landing", "before");
  await page.mouse.move(...on(400, 353), { steps: 3 });
  await expect(page.locator('[data-landing-in="chome"]')).toBeVisible();
  await expect(page.getByText("Into Home")).toBeVisible();
  await page.mouse.up();
  await names(page, ["Ash, target 900 words", "Rose, no target", "Snow, target 2,700 words"]);
  await page.keyboard.press("ControlOrMeta+z");
  await names(page, ["Ash, target 900 words", "Snow, target 2,700 words", "Rose, no target"]);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true });

  test("the size is chosen by touch, and nothing is wider than the page", async ({ page }) => {
    await openScenes(page, weighed());
    await page.getByRole("tab", { name: "Wheel" }).tap();
    await gear(page).tap();
    await size(page).tap();
    await size(page).selectOption({ label: "Importance" });
    await expectAccessible(page);
    // The drawer fills the page here, so there is nothing beside it to touch.
    await button(page, "Close Wheel settings").tap();
    await expect(options(page)).toHaveCount(0);
    await names(page, [
      "Ash, importance 1 Minor",
      "Snow, importance 4 Pivotal",
      "Rose, importance 3 Major",
    ]);
    const extra = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(extra).toBeLessThanOrEqual(0);
    await expectAccessible(page);
  });
});
