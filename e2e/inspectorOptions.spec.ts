import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { chooseIn, expectOptions, inspectorNamed, optionsOf } from "./inspector.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES } from "./skins.ts";

const LONG = "The long and terrible storm over the old mill at the edge of the village";
const before = (page: Page) => inspectorNamed(page, /^Scene Inspector: .*before$/);
const after = (page: Page) => inspectorNamed(page, /^Scene Inspector: .*after$/);
const titleOf = (inspector: Locator) => inspector.getByRole("heading", { level: 2 });
const menu = (page: Page) => page.getByRole("menu");

/** Two scenes whose titles differ only at the end. */
test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  const story = example();
  const ends: Readonly<Record<string, string>> = { sash: "before", ssnow: "after" };
  await openScenes(page, {
    ...story,
    scenes: story.scenes.map((scene) =>
      scene.id in ends ? { ...scene, title: `${LONG}, ${ends[scene.id]}` } : scene,
    ),
  });
});

async function openScene(page: Page, end: string) {
  await page.getByRole("row", { name: new RegExp(`, ${end}$`) }).press("Enter");
}

/** What of a title can be seen, which is not more than its two lines. */
async function seen(inspector: Locator): Promise<string> {
  const shown = titleOf(inspector).locator("[aria-hidden]");
  await expect(shown).toBeVisible();
  // In another size it is shortened before the next picture, and a test can look before that.
  await expect
    .poll(() =>
      shown.evaluate(
        (each) =>
          each.scrollHeight > each.clientHeight + 1 || each.scrollWidth > each.clientWidth + 1,
      ),
    )
    .toBe(false);
  return shown.innerText();
}

for (const width of [1400, 320]) {
  test(`at ${width} pixels long titles that are alike are told apart, and can be read whole`, async ({
    page,
  }) => {
    await openScene(page, "before");
    if (width === 1400) await chooseIn(optionsOf(page), "Move to the left");
    await openScene(page, "after");
    await page.setViewportSize({ width, height: 640 });
    expect(await seen(after(page))).toMatch(/^Chapter 1, Scene 2.*….*after$/s);
    await expect(titleOf(after(page))).toHaveAccessibleName(`Chapter 1, Scene 2 — ${LONG}, after`);
    if (width === 1400) expect(await seen(before(page))).toMatch(/….*before$/s);
    await expectAccessible(page);

    await optionsOf(after(page)).press("ArrowDown");
    await expect(menu(page)).toHaveAccessibleName(`Chapter 1, Scene 2 — ${LONG}, after`);
    const whole = page.locator("p", { hasText: `${LONG}, after` });
    await expect(whole).toBeInViewport({ ratio: 1 });
    await expectAccessible(page);
    // It closes only the menu.
    await page.keyboard.press("Escape");
    await expect(menu(page)).toHaveCount(0);
    await expect(optionsOf(after(page))).toBeFocused();

    await chooseIn(optionsOf(after(page)), "Collapse");
    // A strip at the side has room for all of it.
    if (width === 320) expect(await seen(after(page))).toMatch(/….*after$/s);
    else await expect(titleOf(after(page)).locator("[aria-hidden]")).toHaveCount(0);
    await expectOptions(optionsOf(after(page)), [
      ...(width === 1400 ? ["Move to the left", "Float over the page"] : []),
      ...["Expand", "Keep across tabs", "Follow selection"],
    ]);
  });
}

test("a short title is whole, and a long one shows as much as there is room for", async ({
  page,
}) => {
  await page.getByRole("row", { name: "Rose", exact: true }).press("Enter");
  const title = titleOf(inspectorNamed(page, /Rose$/));
  await expect(title).toHaveText("Chapter 2, Scene 1 — Rose");
  await expect(title.locator("[aria-hidden]")).toHaveCount(0);
  await openScene(page, "before");
  await chooseIn(optionsOf(before(page)), "Float over the page");
  const size = before(page).getByRole("button", { name: /^Size of/ });
  const long = (await seen(before(page))).length;
  for (let i = 0; i < 5; i++) {
    // oxlint-disable-next-line no-await-in-loop -- one step after the other
    await size.press("ArrowLeft");
  }
  await expect.poll(async () => (await seen(before(page))).length).toBeLessThan(long);
});

test("the options can be read in every skin", async ({ page }) => {
  test.setTimeout(120_000);
  await openScene(page, "after");
  await chooseIn(optionsOf(page), "Keep across tabs");
  for (const skin of SKIN_NAMES) {
    // oxlint-disable-next-line no-await-in-loop -- one skin after another
    await test.step(skin, async () => {
      await choose(page, skin);
      await optionsOf(page).press("Enter");
      await expect(menu(page)).toBeVisible();
      await expectAccessible(page);
      await page.keyboard.press("End");
      await expectAccessible(page);
      await page.keyboard.press("Escape");
    });
  }
});
