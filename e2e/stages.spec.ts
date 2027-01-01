import { loadFile } from "./open.ts";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { GUIDES } from "../src/guides.ts";
import { chooseGuide, GUIDE_IDS } from "../src/model/guide.ts";
import { expectAccessible } from "./accessible.ts";
import { button, tabTo } from "./byName.ts";
import {
  chooseGuidance,
  closeGuidance,
  concepts,
  guidance,
  openGuidance,
  stages,
} from "./guidance.ts";
import { inspectorNamed } from "./inspector.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES } from "./skins.ts";
import { expectInFile } from "./storyTitle.ts";

const view = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const stage = (page: Page, name: string) => stages(page).getByRole("button", { name, exact: true });
const note = (page: Page, name: string) =>
  inspectorNamed(page, new RegExp(`^Guidance: .* — ${name}$`));
const hint = (page: Page) => page.locator("[data-hint]");

const guided = (guide: (typeof GUIDE_IDS)[number]) => chooseGuide(example(), guide);

/** Without the network: every other site fails to load. */
async function open(page: Page, guide: (typeof GUIDE_IDS)[number]): Promise<void> {
  await page.route(/^https:/, (route) => route.abort());
  await openScenes(page, guided(guide));
  await view(page, "Wheel").click();
}

test("with the keys: a hint on focus, a note, and back to the stage", async ({ page }) => {
  await open(page, "story-circle");
  await loadFile(page, guided("story-circle"));
  await tabTo(page, stage(page, "You"));
  await expect(hint(page)).toContainText("Someone is in a place that they know.");
  await expect(stage(page, "You")).toHaveAccessibleDescription(
    "Someone is in a place that they know.",
  );
  await page.keyboard.press("ArrowRight");
  await expect(stage(page, "Need")).toBeFocused();
  await expect(hint(page)).toContainText("Something is missing");
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(hint(page)).toHaveCount(0);
  await expect(stage(page, "Need")).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(stage(page, "Change")).toBeFocused();
  await page.keyboard.press("Home");
  await page.keyboard.press("End");
  for (const key of ["Enter", " "]) {
    // One note after the other.
    /* oxlint-disable no-await-in-loop */
    await page.keyboard.press(key);
    await expect(note(page, "Change")).toContainText("Stage 8 of 8 in Dan Harmon’s Story Circle.");
    await expect(hint(page)).toHaveCount(0);
    await expectAccessible(page);
    await page.keyboard.press("Escape");
    await expect(note(page, "Change")).toHaveCount(0);
    await expect(stage(page, "Change")).toBeFocused();
    /* oxlint-enable no-await-in-loop */
  }
  // Reading is no change.
  await expectInFile(page, true);
});

test("with the pointer: the hint can be reached, and a click opens the note", async ({ page }) => {
  await open(page, "story-circle");
  await stage(page, "Take").hover();
  await expect(hint(page)).toContainText("They pay a heavy price for it.");
  await hint(page).hover();
  await page.waitForTimeout(400);
  await expect(hint(page)).toBeVisible();
  await view(page, "Wheel").hover();
  await expect(hint(page)).toHaveCount(0);

  await stage(page, "Take").click();
  await button(page, "Next stage").click();
  await button(page, "Next stage").click();
  await button(page, "Next stage").click();
  await expect(note(page, "You")).toContainText("Stage 1 of 8");
  await button(page, "Previous stage").click();
  await expect(note(page, "Change")).toBeVisible();
  await button(page, "Close Guidance").click();
  await expect(stage(page, "Take")).toBeFocused();
});

test("the concepts round the stages are explained in the same way, and are a stop of their own", async ({
  page,
}) => {
  await open(page, "story-circle");
  await loadFile(page, guided("story-circle"));
  const concept = (name: string) => concepts(page).getByRole("button", { name, exact: true });
  await tabTo(page, stage(page, "You"));
  await page.keyboard.press("Tab");
  await expect(concept("Order")).toBeFocused();
  await expect(hint(page)).toContainText("everyone knows the rules");
  await page.keyboard.press("ArrowLeft");
  await expect(concept("Life")).toBeFocused();
  await expect(concept("Life")).toHaveAccessibleDescription(/differently/);
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(hint(page)).toHaveCount(0);
  await page.keyboard.press("Enter");
  await expect(note(page, "Life")).toContainText("Concept 8 of 8 in Dan Harmon’s Story Circle.");
  await button(page, "Next concept").click();
  await expect(note(page, "Order")).toBeVisible();
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(concept("Life")).toBeFocused();

  await page.getByRole("slider", { name: "Rotate Story" }).fill("100");
  await concept("Chaos").locator("text").hover();
  await expect(hint(page)).toContainText("nothing is certain");
  await expectInside(page.locator("[data-stages], [data-concepts]"));
  await expectInFile(page, true);

  // Another guide has no such words, and the settings read those that there are.
  await openGuidance(page);
  const list = page.getByRole("list", { name: /^Concepts of/ });
  await expect(list.getByRole("listitem")).toHaveCount(8);
  await guidance(page).selectOption(GUIDES["story-spine"].name);
  await expect(list).toHaveCount(0);
  await closeGuidance(page);
  await expect(stages(page).getByRole("button")).toHaveCount(8);
  await expect(concepts(page)).toHaveCount(0);
});

for (const guide of GUIDE_IDS) {
  const words = GUIDES[guide].perimeter;
  if (!words || words.isCross) continue;
  test(`the broader parts of ${guide} stand beside their stages, also turned`, async ({ page }) => {
    await open(page, guide);
    const parts = concepts(page).getByRole("button");
    await expect(parts).toHaveCount(words.concepts.length);
    for (const turn of ["0", "100", "250"]) {
      // oxlint-disable-next-line no-await-in-loop -- one turn after the other
      await page.getByRole("slider", { name: "Rotate Story" }).fill(turn);
      // oxlint-disable-next-line no-await-in-loop
      await expectInside(page.locator("[data-stages], [data-concepts]"));
    }
    const [{ name, hint: first }] = words.concepts;
    await tabTo(page, parts.first());
    await expect(hint(page)).toContainText(first);
    await page.keyboard.press("Enter");
    await expect(note(page, name)).toContainText(`Concept 1 of ${words.concepts.length}`);
    await expect(note(page, name).getByRole("link")).toHaveAccessibleName(/opens in a new tab/);
    await expectAccessible(page);
    await page.keyboard.press("Escape");
    await expect(parts.first()).toBeFocused();
  });
}

test("the page elsewhere is named, and opens in a tab of its own", async ({ page, context }) => {
  await context.route(/^https:/, (route) =>
    route.fulfill({ contentType: "text/html", body: "<h1>Elsewhere</h1>" }),
  );
  await openScenes(page, guided("heros-journey"));
  await view(page, "Wheel").click();
  await stage(page, "Ordeal").click();
  const link = note(page, "Ordeal").getByRole("link");
  await expect(link).toHaveAccessibleName("Read about “Ordeal” at Reedsy (opens in a new tab)");
  const [other] = await Promise.all([page.waitForEvent("popup"), link.click()]);
  await expect(other.getByRole("heading")).toHaveText("Elsewhere");
  expect(other.url()).toMatch(/heros-journey\/#8__ordeal$/);
  expect(await other.evaluate(() => document.referrer === "" && window.opener === null)).toBe(true);
  await expect(note(page, "Ordeal")).toBeVisible();
});

test("Campbell’s stages stand under their parts, and his guide changes only the hub", async ({
  page,
}) => {
  await open(page, "heros-journey");
  const around = () =>
    page
      .locator("[data-scene]")
      .evaluateAll((all) => all.map((one) => JSON.stringify(one.getBoundingClientRect())));
  const before = await around();
  expect(before.length).toBeGreaterThan(0);
  await openGuidance(page);
  await guidance(page).selectOption(GUIDES.monomyth.name);
  const lists = page.getByRole("list", { name: /stages of Joseph Campbell/ });
  await expect(lists).toHaveCount(3);
  await expect(lists.nth(1)).toHaveAccessibleName(/^Initiation/);
  await expect(lists.nth(1)).toHaveAttribute("start", "6");
  await expect(lists.getByRole("listitem")).toHaveCount(17);
  await expectAccessible(page);
  await closeGuidance(page);
  await expect(stages(page).getByRole("button")).toHaveCount(17);
  expect(await around()).toEqual(before);
  await tabTo(page, stage(page, "The call"));
  await page.keyboard.press("End");
  await page.keyboard.press("Enter");
  await expect(note(page, "Freedom")).toContainText("Stage 17 of 17");
  await expect(note(page, "Freedom")).toContainText("Part: Return.");
  await expect(note(page, "Freedom")).toContainText("Freedom to Live");
  await expectAccessible(page);
});

test("another guide brings its own names, hints and links, all inside the hub", async ({
  page,
}) => {
  await open(page, "story-circle");
  await stages(page).getByRole("button").last().focus();
  for (const id of [...GUIDE_IDS, GUIDE_IDS[0]]) {
    const guide = GUIDES[id];
    // One guide after the other.
    /* oxlint-disable no-await-in-loop */
    await chooseGuidance(page, guide.name);
    const buttons = stages(page).getByRole("button");
    await expect(buttons).toHaveCount(guide.stages.length);
    await expectInside(buttons);
    const { name, hint: words, link } = guide.stages[2];
    await expect(buttons.nth(2)).toHaveAccessibleName(name);
    await expect(buttons.nth(2)).toHaveAccessibleDescription(words);
    await buttons.nth(2).click();
    await expect(note(page, name).getByRole("link")).toHaveAttribute("href", link ?? "");
    await button(page, "Close Guidance").click();
    /* oxlint-enable no-await-in-loop */
  }
});

/** Every stage of the guide is there, and shows its whole name. */
async function expectWhole(buttons: Locator, guide: keyof typeof GUIDES): Promise<void> {
  const shown = await buttons.evaluateAll((all) =>
    all.map((one) =>
      [...one.querySelectorAll("text")].map((text) => text.textContent.trim()).join(" "),
    ),
  );
  expect(shown).toEqual(GUIDES[guide].stages.map(({ name }) => name));
}

/** No word is cut short or reaches beyond its place, and none lies over another. */
async function expectInside(buttons: Locator): Promise<void> {
  const problems = await buttons.evaluateAll((all) => {
    const boxes = all.flatMap((one) =>
      [...one.querySelectorAll("text")].map((text) => ({
        text: text.textContent,
        box: text.getBoundingClientRect(),
      })),
    );
    return boxes.flatMap(({ text, box }, i) => [
      ...(text.includes("…") ? [`${text} is cut`] : []),
      ...boxes
        .slice(i + 1)
        .filter(
          (other) =>
            box.left < other.box.right &&
            other.box.left < box.right &&
            Math.abs(box.top - other.box.top) < box.height * 0.7,
        )
        .map((other) => `${text} lies over ${other.text}`),
    ]);
  });
  expect(problems).toEqual([]);
}

for (const [what, isNote] of [
  ["the stages and a hint", false],
  ["a note", true],
] as const) {
  test(`${what} can be read in every skin`, async ({ page }) => {
    test.slow();
    await open(page, isNote ? "heros-journey" : "story-circle");
    const name = isNote ? "Reward" : "Take";
    for (const skin of SKIN_NAMES) {
      // One page has one skin at a time.
      /* oxlint-disable no-await-in-loop */
      await choose(page, skin);
      // The settings can have closed above it, and then the pointer doesn't enter it.
      await page.mouse.move(5, 300);
      await stage(page, name).hover();
      await expect(hint(page)).toBeVisible();
      if (isNote) await stage(page, name).click();
      await test.step(skin, () => expectAccessible(page));
      if (isNote) await button(page, "Close Guidance").click();
      /* oxlint-enable no-await-in-loop */
    }
  });
}

for (const guide of ["heros-journey", "save-the-cat", "monomyth"] as const) {
  test(`the stages of ${guide} are whole however the wheel is turned`, async ({ page }) => {
    test.slow();
    await open(page, guide);
    const buttons = stages(page).getByRole("button");
    for (const skin of ["Paper", "GeoCities", "Teletext"]) {
      // One page has one skin and one turn at a time.
      /* oxlint-disable no-await-in-loop */
      await choose(page, skin);
      for (let turn = 0; turn < 360; turn += 15) {
        await page.getByRole("slider", { name: "Rotate Story" }).fill(String(turn));
        await expectWhole(buttons, guide);
        await expectInside(buttons);
      }
      /* oxlint-enable no-await-in-loop */
    }
  });
}

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 700 } });

  test("a tap beside the word opens the note, which leads to all others", async ({ page }) => {
    await open(page, "story-circle");
    const box = await stage(page, "Go").boundingBox();
    if (!box) throw new Error("It isn’t there.");
    await concepts(page).getByRole("button", { name: "Death" }).locator("text").tap();
    await expect(note(page, "Death")).toBeVisible();
    await button(page, "Close Guidance").tap();
    // Without hitting such small words.
    await stage(page, "You").locator("text").tap();
    await button(page, "Go to the concepts").tap();
    await expect(note(page, "Order")).toBeInViewport();
    await button(page, "Next concept").tap();
    await expect(note(page, "Familiar")).toBeVisible();
    for (const next of await note(page, "Familiar").getByRole("button").all()) {
      // oxlint-disable-next-line no-await-in-loop -- one after the other
      expect((await next.boundingBox())?.height).toBeGreaterThanOrEqual(24);
    }
    // With a dock at the bottom the buttons of the Wheel lie over its gear until the page is scrolled.
    await expectAccessible(page, ["target-size"]);
    await button(page, "Go to the stages").tap();
    await expect(note(page, "You")).toBeVisible();
    await button(page, "Close Guidance").tap();
    await stage(page, "Go").locator("text").tap();
    await expect(note(page, "Go")).toBeVisible();
    await expect(hint(page)).toHaveCount(0);
    await button(page, "Next stage").tap();
    await expect(note(page, "Search")).toBeInViewport();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
    await expectAccessible(page, ["target-size"]);
  });

  test("all seventeen stages show whole in a small hub, and each can be read", async ({ page }) => {
    await open(page, "monomyth");
    const buttons = stages(page).getByRole("button");
    await expect(buttons).toHaveCount(17);
    await expectInside(buttons);
    await expectWhole(buttons, "monomyth");
    await stage(page, "The call").locator("text").first().tap();
    for (const { name } of GUIDES.monomyth.stages) {
      // One note after the other.
      /* oxlint-disable no-await-in-loop */
      await expect(note(page, name)).toBeInViewport();
      await button(page, "Next stage").tap();
      /* oxlint-enable no-await-in-loop */
    }
    await expect(note(page, "The call")).toBeVisible();
  });
});
