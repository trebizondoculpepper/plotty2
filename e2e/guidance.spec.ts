import { expect, test, type Page } from "@playwright/test";
import { GUIDES } from "../src/guides.ts";
import { FIRST_HUB } from "../src/model/hub.ts";
import { expectAccessible } from "./accessible.ts";
import { expectSaid, tabTo } from "./byName.ts";
import { concepts, guidance, guidanceLink, hub, stages } from "./guidance.ts";
import { chooseInMenu, expectCan, loadFile, openBlank } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES } from "./skins.ts";
import { expectInFile, rename } from "./storyTitle.ts";
import { chooseLayout, gear, options } from "./wheelBar.ts";

const view = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });

/** Everything around the hub. */
const around = (page: Page) =>
  page
    .locator(
      'svg[aria-label="Wheel"] > :not([aria-label^="The hub"], [aria-label^="Stages of"], :has([aria-label^="Concepts of"]), a)',
    )
    .evaluateAll((parts) => parts.map((part) => part.outerHTML.replaceAll(/_r_\w+/g, "")));

test("a blank story has its title and the way to a guide in the hub, by keys alone", async ({
  page,
}) => {
  await openBlank(page);
  await expect(hub(page)).toHaveAccessibleName(`The hub. Story: Untitled.`);
  await expect(hub(page)).toHaveText("Untitled");
  await expect(concepts(page)).toHaveCount(0);
  await expectAccessible(page);
  await tabTo(page, guidanceLink(page));
  await page.keyboard.press("Enter");
  await expect(view(page, "Story")).toHaveAttribute("aria-selected", "true");
  await expect(guidance(page)).toBeFocused();
  // Going there chooses nothing, and nothing but the list is there.
  await expect(guidance(page)).toHaveValue("");
  await expect(guidance(page)).toHaveAccessibleDescription("");
  await expect(
    page.getByRole("region", { name: "Story structure guidance" }).getByRole("paragraph"),
  ).toHaveCount(0);
  await expectCan(page, "Undo", false);
  await expectAccessible(page);

  await guidance(page).selectOption("Dan Harmon’s Story Circle");
  await expect(
    page.getByRole("region", { name: "Story structure guidance" }).getByRole("paragraph"),
  ).toHaveText([GUIDES["story-circle"].purpose, GUIDES["story-circle"].background]);
  await expect(
    page.getByRole("list", { name: /^Stages of Dan/ }).getByRole("listitem"),
  ).toHaveCount(8);
  await expectAccessible(page);
  await view(page, "Wheel").click();
  await expect(guidanceLink(page)).toHaveCount(0);
  await expect(hub(page)).toHaveCount(0);
  await expect(concepts(page).getByRole("button")).toHaveCount(8);
  await expect(stages(page).getByRole("button")).toHaveCount(8);
  await expect(stages(page).getByRole("button").first()).toHaveAccessibleName("You");
});

test("the title in the hub follows a new name, and a long one stays inside", async ({ page }) => {
  await openScenes(page);
  await view(page, "Wheel").click();
  await expect(hub(page)).toContainText("Cinder");
  const long =
    "The very long and winding story of a girl who lost a shoe at the ball and everything after it";
  await rename(page, long);
  await view(page, "Wheel").click();
  await expect(hub(page)).toHaveAccessibleName(`The hub. Story: ${long}.`);
  const ring = await guidanceLink(page).locator("circle").boundingBox();
  const boxes = await Promise.all(
    (await hub(page).locator("> text[y]").all()).map((text) => text.boundingBox()),
  );
  expect(boxes.length).toBeGreaterThan(2);
  for (const box of boxes) {
    if (!ring || !box) throw new Error("It isn't there.");
    expect(box.x).toBeGreaterThan(ring.x);
    expect(box.x + box.width).toBeLessThan(ring.x + ring.width);
  }
});

test("a guide on and off changes only the hub, which never shows the words of an older story", async ({
  page,
}) => {
  await page.clock.install();
  const inner = ["Home", "Wish", "Leave", "Try", "Win", "Pay", "Back", "Free"];
  const middle = ["Dawn", "Noon", "Dusk", "Night"];
  await openScenes(page, { ...example(), hub: { ...FIRST_HUB, inner, middle, hidden: ["outer"] } });
  await view(page, "Wheel").click();
  const own = `The hub. Story: Cinder.`;
  await expect(hub(page)).toHaveAccessibleName(own);
  await expect(hub(page)).not.toContainText(/Home|Dawn|Order/i);
  await expectAccessible(page);
  const before = await around(page);
  expect(before.length).toBeGreaterThan(3);

  await guidanceLink(page).click();
  await guidance(page).selectOption({ index: 1 });
  await page.clock.runFor(1000);
  await view(page, "Wheel").click();
  await expect(stages(page)).toHaveAccessibleName("Stages of Dan Harmon’s Story Circle");
  expect(await around(page)).toEqual(before);

  await view(page, "Story").click();
  await guidance(page).selectOption("Off");
  await page.clock.runFor(1000);
  await view(page, "Wheel").click();
  await expect(hub(page)).toHaveAccessibleName(own);
  expect(await around(page)).toEqual(before);
  await chooseInMenu(page, "Undo");
  await expectSaid(page, "Story structure guidance is Dan Harmon’s Story Circle.");
  await expect(stages(page)).toHaveAccessibleName("Stages of Dan Harmon’s Story Circle");

  // It belongs to the story.
  await page.clock.runFor(5000);
  await page.reload();
  await expect(stages(page)).toHaveAccessibleName("Stages of Dan Harmon’s Story Circle");
});

test("the options of the wheel lead to the guides too, with the keys, and change nothing", async ({
  page,
}) => {
  await openScenes(page);
  await loadFile(page, example());
  await view(page, "Wheel").click();
  for (const layout of ["Book", "By chapter"]) {
    // One layout at a time.
    /* oxlint-disable no-await-in-loop */
    await chooseLayout(page, layout);
    await gear(page).press("Enter");
    const shortcut = options(page).getByRole("button", { name: "Story structure guidance…" });
    await tabTo(page, shortcut);
    await expectAccessible(page);
    await page.keyboard.press("Enter");
    await expect(guidance(page)).toBeFocused();
    await expect(options(page)).toHaveCount(0);
    await expect(guidance(page)).toHaveValue("");
    await expectInFile(page, true);
    await view(page, "Wheel").click();
    /* oxlint-enable no-await-in-loop */
  }

  // A guide chosen there shows on the wheel, and can be switched off in the same way.
  await gear(page).click();
  await options(page).getByRole("button", { name: "Story structure guidance…" }).click();
  await guidance(page).selectOption("Dan Harmon’s Story Circle");
  await view(page, "Wheel").click();
  await expect(stages(page).getByRole("button")).toHaveCount(8);
  await gear(page).click();
  await options(page).getByRole("button", { name: "Story structure guidance…" }).click();
  await expect(guidance(page)).toHaveValue("story-circle");
  await guidance(page).selectOption("Off");
  await view(page, "Wheel").click();
  await expect(stages(page)).toHaveCount(0);
});

test("the wheels by chapter have no such link", async ({ page }) => {
  await openScenes(page);
  await view(page, "Wheel").click();
  await expect(guidanceLink(page)).toBeVisible();
  await chooseLayout(page, "By chapter");
  await expect(guidanceLink(page)).toHaveCount(0);
});

test("the hub can be read in every skin", async ({ page }) => {
  test.slow();
  await openScenes(page);
  await view(page, "Wheel").click();
  for (const skin of SKIN_NAMES) {
    // One page has one skin at a time.
    /* oxlint-disable no-await-in-loop */
    await choose(page, skin);
    await test.step(skin, () => expectAccessible(page));
    /* oxlint-enable no-await-in-loop */
  }
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 700 } });

  test("a tap anywhere in the middle goes to the guide", async ({ page }) => {
    await openScenes(page);
    await view(page, "Wheel").tap();
    const box = await guidanceLink(page).locator("circle").boundingBox();
    expect(box?.width).toBeGreaterThan(24);
    await guidanceLink(page).tap();
    await expect(guidance(page)).toBeFocused();
    await expect(guidance(page)).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
});
