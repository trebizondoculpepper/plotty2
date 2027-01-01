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
      ...["Expand", "Open another Inspector", "Keep across tabs", "Follow selection"],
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

/** Whether a title is shown whole, or cut so that its end can be read, and that this is right. */
const cutOrWhole = (inspector: Locator) =>
  titleOf(inspector).evaluate((title) => {
    const isOver = (each: Element) =>
      each.scrollHeight > each.clientHeight + 1 || each.scrollWidth > each.clientWidth + 1;
    const cut = title.querySelector("[aria-hidden]");
    const whole = cut?.previousElementSibling ?? title.querySelector("span span span");
    if (!whole) return "nothing";
    if (!cut) return isOver(whole) ? "cut off" : "whole";
    if (isOver(cut)) return "cut off";
    return isOver(whole) && /….*after$/s.test(cut.textContent) ? "cut" : "cut for nothing";
  });

test("another skin measures a title again, whether its letters are wider or narrower", async ({
  page,
}) => {
  test.setTimeout(120_000);
  await openScene(page, "after");
  const short = inspectorNamed(page, /^Scene Inspector: .*Rose$/);
  await page.getByRole("row", { name: "Rose", exact: true }).press("Enter");
  await chooseIn(optionsOf(short), "Move to the left");
  // The buttons beside a title get another width in most skins, which measures it too.
  await page.addStyleTag({
    content: "[data-inspector] h2 { flex: none !important; width: var(--width, 300px); }",
  });
  const setWidth = (width: string) =>
    page.evaluate((value) => document.documentElement.style.setProperty("--width", value), width);
  const seenAs = new Set<string>();
  const shown = () => titleOf(after(page)).innerText();
  // To each of them and back to the first.
  for (const skin of [...SKIN_NAMES, ...SKIN_NAMES.toReversed()]) {
    // oxlint-disable-next-line no-await-in-loop -- one skin after another
    await test.step(skin, async () => {
      await choose(page, skin);
      await expect.poll(() => cutOrWhole(after(page))).toMatch(/^(cut|whole)$/);
      await expect.poll(() => cutOrWhole(short)).toBe("whole");
      const words = await shown();
      seenAs.add(words);
      // Another size measures it in any case, and finds nothing else in this one.
      await setWidth("200px");
      await expect.poll(shown).not.toBe(words);
      await setWidth("300px");
      await expect.poll(shown).toBe(words);
      const whole = `Chapter 1, Scene 2 — ${LONG}, after`;
      await expect(titleOf(after(page))).toHaveAccessibleName(whole);
    });
  }
  // As much as there is room for, which isn't the same in all.
  expect(seenAs.size).toBeGreaterThan(1);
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
