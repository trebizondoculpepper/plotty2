import {
  asideOptions,
  chooseIn,
  expectOn,
  expectOptions,
  inspectorNamed,
  inspectorTab,
} from "./inspector.ts";
import { expectSaid } from "./byName.ts";
import { expectAutosaved } from "./autosaved.ts";
import { chooseLayout } from "./wheelBar.ts";
import { expect, test, type Page } from "@playwright/test";
import type { Story } from "../src/model/story.ts";
import { putStamp } from "../src/model/stamps.ts";
import { linkTag } from "../src/model/tagLinks.ts";
import { addTag } from "../src/model/tags.ts";
import { withSix } from "../src/testing/sixStamps.ts";
import { done } from "../src/testing/done.ts";
import { expectAccessible } from "./accessible.ts";
import { example, openScenes } from "./scenes.ts";
import { chooseInMenu, openKept } from "./open.ts";
import { chooseType } from "./tagType.ts";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const card = (page: Page, name: string) => page.getByRole("row", { name, exact: true });
const sheet = (page: Page) => inspectorNamed(page, /^Stamps(: |$)/);
const kind = (page: Page, name: string) => sheet(page).getByRole("button", { name, exact: true });
const stamps = (page: Page) => page.locator("main [data-stamp]");
const edit = (page: Page) => page.getByRole("region", { name: "Scene Inspector" });
const undo = (page: Page) => chooseInMenu(page, "Undo");

/** Opens the window, and moves it away from the scenes. */
async function openSheet(page: Page) {
  await button(page, "Stamps").click();
  await expect(kind(page, "Question")).toBeFocused();
  const title = await kind(page, "STAMPS").boundingBox();
  if (!title) throw new Error("Not on the page");
  await page.mouse.move(title.x + 20, title.y + 10);
  await page.mouse.down();
  await page.mouse.move(title.x + 896, title.y + 10, { steps: 2 });
  await page.mouse.up();
}

/** Ash has five stamps, and Fog one with words. */
function stamped(): Story {
  const five = (["question", "fix", "keep", "star", "rewrite"] as const).reduce(
    (story, each) => done(putStamp(story, ["sash"], each)).story,
    withSix(example()),
  );
  return done(putStamp(five, ["sfog"], "words", "too slow")).story;
}

test.describe("on a wide screen", () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 1500, height: 1000 });
    await page.clock.install();
  });

  test("a picked stamp goes on scenes and off again, and they aren't selected", async ({
    page,
  }) => {
    await openScenes(page, withSix(example()));
    await openSheet(page);
    await expectAccessible(page);
    await expect(sheet(page)).toContainText("0 PLACED");
    await kind(page, "Star").click();
    await expect(sheet(page)).toContainText("Click a scene to place this stamp.");
    await card(page, "Ash").click();
    await expect(card(page, "Ash").getByRole("img", { name: "Stamp: Star" })).toBeVisible();
    await expect(sheet(page)).toContainText("“Star” put on Ash.");
    await expect(card(page, "Ash")).toHaveAttribute("aria-selected", "false");
    await expect(page.getByText("click a scene", { exact: true })).toBeVisible();
    // With the keyboard, and then also with a double click, which is two clicks.
    await card(page, "Snow").focus();
    await page.keyboard.press("Enter");
    await expect(stamps(page)).toHaveCount(2);
    await expect(edit(page)).toHaveCount(0);
    await card(page, "Rose").dblclick();
    await expect(stamps(page)).toHaveCount(2);
    await card(page, "Snow").click();
    await expect(sheet(page)).toContainText("“Star” taken off Snow.");
    await expect(sheet(page)).toContainText("1 PLACED");
    await expectAccessible(page);

    // First the stamp is put down, and then the window closes.
    await page.keyboard.press("Escape");
    await expect(kind(page, "Star")).toHaveAttribute("aria-pressed", "false");
    await card(page, "Rose").click();
    await expect(card(page, "Rose")).toHaveAttribute("aria-selected", "true");
    await expect(stamps(page)).toHaveCount(1);
    // A field on the page keeps the key for itself.
    await card(page, "Rose").focus();
    await page.keyboard.press("Escape");
    await expect(sheet(page)).toHaveCount(0);
    await expect(button(page, "Stamps")).toBeFocused();
    await expect(card(page, "Rose")).toHaveAttribute("aria-selected", "true");
  });

  test("a scene can still be dragged while a stamp is picked", async ({ page }) => {
    await openScenes(page, withSix(example()));
    await openSheet(page);
    await kind(page, "Fix").click();
    await card(page, "Fog").scrollIntoViewIfNeeded();
    const [from, to] = [
      await card(page, "Fog").boundingBox(),
      await card(page, "Rose").boundingBox(),
    ];
    if (!from || !to) throw new Error("Not on the page");
    await page.mouse.move(from.x + 14, from.y + from.height / 2);
    await page.mouse.down();
    await page.mouse.move(from.x - 40, from.y + 30, { steps: 3 });
    await page.mouse.move(to.x + 60, to.y + to.height - 4, { steps: 4 });
    await page.mouse.up();
    await expect(page.getByText("Fog moved: 2 of 2 in Storm.")).toBeAttached();
    await expect(stamps(page)).toHaveCount(0);
  });

  test("stamps go on in every view", async ({ page }) => {
    await openScenes(page, withSix(example()));
    await openSheet(page);
    await kind(page, "Text").click();
    await sheet(page).getByRole("textbox", { name: "Stamp text (for Aa)" }).fill("too slow");
    await button(page, "Detail").click();
    await page
      .getByRole("article", { name: "Snow" })
      .getByText("Chapter", { exact: false })
      .count();
    await page.getByRole("article", { name: "Snow" }).getByText("0 words").click();
    await expect(
      page.getByRole("article", { name: "Snow" }).getByRole("img", { name: "Stamp: too slow" }),
    ).toBeVisible();
    await button(page, "List").click();
    await page.getByRole("option", { name: /^Rose/ }).click();
    await expect(page.locator('[role="option"][aria-selected="true"]')).toHaveCount(0);
    await expect(stamps(page)).toHaveCount(2);
    await page.getByRole("tab", { name: "Wheel" }).click();
    await page
      .getByRole("option", { name: "Fog", exact: true })
      .click({ position: { x: 5, y: 12 } });
    await expect(page.getByRole("option", { name: "Fog, stamps: too slow" })).toBeVisible();
    await expect(sheet(page)).toContainText("3 PLACED");
    await chooseLayout(page, "By chapter");
    await page.getByRole("option", { name: "Mist", exact: true }).click();
    await expect(sheet(page)).toContainText("4 PLACED");
    await page.getByRole("tab", { name: "Text" }).click();
    await button(page, "Contents").click();
    await page
      .getByRole("navigation", { name: "Contents" })
      .getByRole("button", { name: /^Ash/ })
      .click();
    await expect(sheet(page)).toContainText("5 PLACED");
    await expect(stamps(page)).toHaveCount(5);
    await expect(edit(page)).toHaveCount(0);
    await expectAccessible(page);
  });

  test("a stamp has the edge of a sticker, which covers no other and keeps to forced colours", async ({
    page,
  }) => {
    await openScenes(page, stamped());
    const look = (selector: string, name: string) =>
      page
        .locator(selector)
        .first()
        .evaluate(
          (element, property) => getComputedStyle(element).getPropertyValue(property),
          name,
        );
    const chip = 'main [data-stamp="question"]';
    expect(await look(chip, "box-shadow")).toBe("rgb(255, 255, 255) 0px 0px 0px 2px inset");
    const body = await look(chip, "background-color");
    const ink = await look(chip, "color");

    await page.getByRole("tab", { name: "Wheel" }).click();
    const marks = page.locator('main [data-stamps-of="sash"] [data-stamp]');
    await expect(marks).toHaveCount(3);
    const wheelChip = 'main [data-stamps-of="sash"] [data-stamp="question"]';
    expect(await look(`${wheelChip} > circle`, "fill")).toBe("rgb(255, 255, 255)");
    expect(await look(`${wheelChip} > circle:nth-of-type(2)`, "fill")).toBe(body);
    expect(await look(`${wheelChip} > text`, "fill")).toBe(ink);
    // The edges of neighbours touch at most, and the steps between them are what they were.
    const gaps = await marks.evaluateAll((all) => {
      const at = all.map((mark) => {
        const found = /translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(
          mark.getAttribute("transform") ?? "",
        );
        const edge = mark.querySelector("circle");
        const radius = Number(edge?.getAttribute("r")) + 0.25;
        return { x: Number(found?.[1]), y: Number(found?.[2]), radius };
      });
      return at
        .slice(1)
        .map(
          (mark, i) => Math.hypot(mark.x - at[i].x, mark.y - at[i].y) - mark.radius - at[i].radius,
        );
    });
    for (const gap of gaps) expect(gap).toBeGreaterThanOrEqual(-0.05);
    await expectAccessible(page, ["label-content-name-mismatch"]);

    await page.emulateMedia({ forcedColors: "active" });
    const text = await look("body", "color");
    const ground = await look("body", "background-color");
    expect(await look(`${wheelChip} > circle`, "stroke")).toBe(text);
    expect(await look(`${wheelChip} > circle:nth-of-type(2)`, "fill")).toBe(ground);
    expect(await look(`${wheelChip} > text`, "fill")).toBe(text);
  });

  test("the wheel shows three stamps and counts the rest", async ({ page }) => {
    await openScenes(page, stamped());
    await page.getByRole("tab", { name: "Wheel" }).click();
    const ash = page.getByRole("option", {
      name: "Ash, stamps: Question, Fix, Keep, Star, Rewrite",
    });
    await expect(ash.locator("[data-stamp]")).toHaveCount(3);
    await expect(ash.getByText("+2", { exact: true })).toBeVisible();
    // It takes the signs for words of the label. The name has them in words, after the title.
    await expectAccessible(page, ["label-content-name-mismatch"]);
    // A double click takes one off, and doesn't open the scene.
    await ash.locator('[data-stamp="fix"]').dblclick();
    await expect(
      page.getByRole("option", { name: "Ash, stamps: Question, Keep, Star, Rewrite" }),
    ).toBeVisible();
    await expect(edit(page)).toHaveCount(0);
    await chooseLayout(page, "By chapter");
    await expect(page.locator('[data-wheel="carrival"] [data-stamp]')).toHaveCount(3);
  });

  test("scenes without a stamp fade in every view, also with a tag filter", async ({ page }) => {
    await openScenes(page, stamped());
    await openSheet(page);
    await sheet(page).getByRole("combobox", { name: "Dim scenes without" }).selectOption("star");
    await page.keyboard.press("Escape");
    await expect(sheet(page)).toHaveCount(0);
    await expect(page.locator('main [data-dimmed="true"]')).toHaveCount(4);
    await expect(card(page, "Ash")).toHaveAttribute("data-dimmed", "false");
    await expect(
      page.getByText("Stamps: scenes with the stamp “Star” (1 of 5); others dimmed"),
    ).toBeVisible();
    await page.getByRole("tab", { name: "Wheel" }).click();
    await expect(page.locator('main [data-dimmed="true"]')).toHaveCount(4);
    await button(page, "Clear filters").click();
    await expect(page.locator('main [data-dimmed="true"]')).toHaveCount(0);
    await expect(button(page, "Clear filters")).toHaveCount(0);
  });

  test("clearing all stamps asks first, for 6 seconds, and can be undone", async ({ page }) => {
    await openScenes(page, stamped());
    await openSheet(page);
    await button(page, "CLEAR STAMPS").click();
    await expect(sheet(page).getByText("Remove all 6 stamps?")).toBeVisible();
    await expectAccessible(page);
    await page.clock.runFor(6100);
    await expect(button(page, "Yes, remove all")).toHaveCount(0);
    await button(page, "CLEAR STAMPS").click();
    await button(page, "Yes, remove all").click();
    await expect(stamps(page)).toHaveCount(0);
    await expect(button(page, "CLEAR STAMPS")).toHaveAttribute("aria-disabled", "true");
    await undo(page);
    await expect(stamps(page)).toHaveCount(6);
  });

  test("a card has a menu of stamps, and one with words", async ({ page }) => {
    await openScenes(page, stamped());
    await button(page, "Detail").click();
    const open = () => button(page, "+ Stamp on Fog").click();
    const menu = page.getByRole("dialog", { name: "Stamps of Fog" });
    await open();
    await expect(menu.getByRole("button", { name: "Text" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await expectAccessible(page);
    await menu.getByRole("button", { name: "Keep" }).click();
    await expect(menu).toHaveCount(0);
    await expect(button(page, "+ Stamp on Fog")).toBeFocused();
    const fog = page.getByRole("article", { name: "Fog" });
    await expect(fog.getByRole("img")).toHaveCount(2);
    await open();
    await menu.getByRole("textbox").fill("shorter");
    await page.keyboard.press("Enter");
    await expect(fog.getByRole("img", { name: "Stamp: shorter" })).toBeVisible();
    await expect(fog.getByRole("img")).toHaveCount(2);
    await fog.getByRole("img", { name: "Stamp: shorter" }).dblclick();
    await expect(fog.getByRole("img")).toHaveCount(1);
  });

  test("a stamp that is chosen goes on all selected scenes, and Undo takes it off all", async ({
    page,
  }) => {
    await openScenes(page, stamped());
    const names = (number: number) =>
      page.getByRole("region", { name: `${number} scenes selected`, exact: true });
    const stars = page.locator('main [data-stamp="star"]');
    for (const name of ["Snow", "Rose", "Mist"])
      await card(page, name).click({ modifiers: ["ControlOrMeta"] });
    await expect(names(3)).toHaveText("SnowRoseMist");
    await card(page, "Rose").click({ modifiers: ["ControlOrMeta"] });
    await expect(names(2)).toHaveText("SnowMist");
    await openSheet(page);
    await expect(sheet(page)).toContainText("2 scenes are selected. Choose a stamp");
    // Ash has one and isn't selected.
    await expect(stars).toHaveCount(1);
    await kind(page, "Star").press("Enter");
    await expect(stars).toHaveCount(3);
    for (const name of ["Snow", "Mist"])
      await expect(card(page, name).locator('[data-stamp="star"]')).toHaveCount(1);
    await expect(sheet(page)).toContainText("“Star” put on 2 scenes.");
    await expect(kind(page, "Star")).toBeFocused();
    await expect(kind(page, "Star")).toHaveAttribute("aria-pressed", "true");
    await expect(names(2)).toHaveText("SnowMist");
    await expectAccessible(page);
    await page.clock.runFor(1000);
    await undo(page);
    await expect(stars).toHaveCount(1);
    await expect(names(2)).toHaveText("SnowMist");

    await kind(page, "Star").press("Space");
    await expect(stars).toHaveCount(3);
    await kind(page, "Star").press("Space");
    await expect(sheet(page)).toContainText("“Star” taken off 2 scenes.");
    await expect(stars).toHaveCount(1);
    await sheet(page).getByRole("textbox", { name: "Stamp text (for Aa)" }).fill("longer");
    await kind(page, "Text").click();
    await expect(page.getByRole("img", { name: "Stamp: longer" })).toHaveCount(2);

    // No stamp is in hand, so a click selects. With one selected the window is as it was.
    await card(page, "Rose").click();
    await expect(sheet(page)).toContainText("Pick a stamp, then click scenes.");
    await expect(page.getByRole("img", { name: "Stamp: longer" })).toHaveCount(2);
    await page.clock.runFor(3000);
    await expectAutosaved(page);
    await page.reload();
    await expect(page.getByRole("img", { name: "Stamp: longer" })).toHaveCount(2);
  });

  test("the menu in List stamps those that lack it, and all of them can lose it", async ({
    page,
  }) => {
    await openScenes(page, stamped());
    await button(page, "Detail").click();
    await button(page, "List").click();
    const fog = page.getByRole("option", { name: /^Fog/ });
    const mist = page.getByRole("option", { name: /^Mist/ });
    await fog.click();
    await mist.click({ modifiers: ["Shift"] });
    await mist.click({ button: "right" });
    await expectAccessible(page);
    await page.getByRole("menuitem", { name: "Stamp 2 scenes" }).click();
    await page.getByRole("menuitem", { name: "Stamp: Aa Text", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Stamp text" });
    await expect(dialog.getByRole("textbox")).toBeFocused();
    await expectAccessible(page);
    await dialog.getByRole("textbox").fill("longer");
    await page.keyboard.press("Enter");
    await expect(
      mist.getByRole("img", { name: "Stamp: longer", includeHidden: true }),
    ).toBeVisible();
    await expect(fog.locator('[title="too slow"]')).toBeVisible();
    await mist.click({ button: "right" });
    await page.getByRole("menuitem", { name: "Stamp 2 scenes" }).click();
    await page.getByRole("menuitem", { name: "Remove stamp: Aa Text" }).click();
    await expect(fog.locator("[data-stamp]")).toHaveCount(0);
    await expect(mist.locator("[data-stamp]")).toHaveCount(0);
  });

  test("the menu on the wheel and in Overview stamps with the keys, and Undo takes it back", async ({
    page,
  }) => {
    await openScenes(page, stamped());
    const item = (name: string) => page.getByRole("menuitem", { name, exact: true });
    /** Puts "Fix" on Fog, and takes it off again. */
    async function stampFog(role: "option" | "row") {
      const fog = page.getByRole(role, { name: /^Fog/ }).first();
      await fog.focus();
      await page.keyboard.press("Shift+F10");
      await item("Stamps").focus();
      await page.keyboard.press("ArrowRight");
      await expect(item("Stamp: ? Question")).toBeFocused();
      await expectAccessible(page);
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("Enter");
      await expect(page.getByRole("menu")).toHaveCount(0);
      await expect(fog).toBeFocused();
      await expect(fog.locator('[data-stamp="fix"]')).toHaveCount(1);
      await page.clock.runFor(1000);
      await undo(page);
      await expect(fog.locator('[data-stamp="fix"]')).toHaveCount(0);
      await expect(fog.locator('[data-stamp="words"]')).toHaveCount(1);
    }
    await stampFog("row");
    await page.getByRole("tab", { name: "Wheel" }).click();
    await stampFog("option");
    await chooseLayout(page, "By chapter");
    await stampFog("option");
  });

  test("the window and the stamps are there after a reload", async ({ page }) => {
    await openScenes(page, stamped());
    await openSheet(page);
    await kind(page, "Star").click();
    await card(page, "Mist").click();
    await page.clock.runFor(3000);
    await expectAutosaved(page);
    await page.reload();
    await expect(sheet(page)).toContainText("7 PLACED");
    await expect(kind(page, "Star")).toHaveAttribute("aria-pressed", "false");
  });
});

/** The six, and "Check facts" of the author's own. Ash also has the tag Mara, which is no stamp. */
function withOwn(): Story {
  const own = done(addTag(withSix(example()), "Check facts", "utility"));
  const mara = done(addTag(own.story, "Mara", "character"));
  return done(linkTag(mara.story, "sash", mara.thing.id)).story;
}

test("a stamp of the author’s own works like the six, and clearing leaves what is no stamp", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1500, height: 1000 });
  await openScenes(page, withOwn());
  await openSheet(page);
  await expect(kind(page, "Check facts")).toContainText("Check facts");
  await expect(kind(page, "Mara")).toHaveCount(0);
  await kind(page, "Check facts").press("Enter");
  await card(page, "Ash").focus();
  await page.keyboard.press("Enter");
  await expect(sheet(page)).toContainText("“Check facts” put on Ash.");
  const own = (name: string) => card(page, name).getByRole("img", { name: "Stamp: Check facts" });
  await expect(own("Ash")).toBeVisible();
  await expectAccessible(page);
  await sheet(page)
    .getByRole("combobox", { name: "Dim scenes without" })
    .selectOption({ label: "📌 Check facts" });
  await expect(page.locator('main [data-dimmed="true"]')).toHaveCount(4);
  await expect(page.getByText("with the stamp “Check facts” (1 of 5)")).toBeVisible();
  await kind(page, "Star").click();
  await card(page, "Ash").click();
  await kind(page, "Star").click();

  // In the menu of a scene, with the keys.
  await card(page, "Snow").focus();
  await page.keyboard.press("Shift+F10");
  await page.getByRole("menuitem", { name: "Stamps" }).press("ArrowRight");
  await page.getByRole("menuitem", { name: "Stamp: 📌 Check facts" }).press("Enter");
  await expect(own("Snow")).toBeVisible();
  await page.getByRole("tab", { name: "Wheel" }).click();
  await expect(page.getByRole("option", { name: "Ash, stamps: Star, Check facts" })).toBeVisible();
  await expectAccessible(page, ["label-content-name-mismatch"]);

  await expect(sheet(page)).toContainText("3 PLACED");
  await button(page, "CLEAR STAMPS").click();
  await button(page, "Yes, remove all").click();
  await expect(sheet(page)).toContainText("0 PLACED");
  await page.getByRole("tab", { name: "Tags" }).click();
  await expect(page.getByRole("button", { name: /^Mara 1 scene/ })).toBeVisible();
  await undo(page);
  await expect(sheet(page)).toContainText("3 PLACED");
});

test("a tag that changes its type comes and goes among the stamps, and keeps its scenes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1500, height: 1000 });
  await openScenes(page, withOwn());
  await button(page, "Stamps").click();
  // The window stays open, although this view has no button for it.
  await page.getByRole("tab", { name: "Tags" }).click();
  // By key, because the window can cover the tag.
  await page.locator("button[data-tag]", { hasText: "Mara" }).press("Enter");
  await button(page, "Open the tag Mara").press("Enter");
  await expect(kind(page, "Mara")).toHaveCount(0);
  await chooseType(page, "Utility");
  await expect(kind(page, "Mara")).toBeVisible();
  await expect(sheet(page)).toContainText("1 PLACED");
  await kind(page, "Mara").click();
  await expect(kind(page, "Mara")).toHaveAttribute("aria-pressed", "true");
  await chooseType(page, "Character");
  await expect(kind(page, "Mara")).toHaveCount(0);
  await expect(sheet(page)).toContainText("0 PLACED");
  // Nothing is in hand any more.
  await expect(sheet(page)).toContainText("Pick a stamp, then click scenes.");
  await expect(page.getByRole("button", { name: /^Mara 1 scene/ })).toBeVisible();
});

test("a story without stamps says so, and adds the six only when it is asked to", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1500, height: 1000 });
  await openScenes(page);
  await button(page, "Stamps").click();
  const add = sheet(page).getByRole("button", { name: "Add the usual stamps" });
  await expect(add).toBeFocused();
  await expect(sheet(page)).toContainText("This story has no stamps.");
  await expect(sheet(page).getByRole("textbox")).toHaveCount(0);
  await expectAccessible(page);
  await page.keyboard.press("Enter");
  await expect(kind(page, "Question")).toBeFocused();
  await expect(kind(page, "Text")).toBeVisible();
  await undo(page);
  await expect(add).toBeVisible();
  await button(page, "Close Stamps").click();

  await card(page, "Ash").click({ button: "right" });
  await page.getByRole("menuitem", { name: "Stamps" }).press("ArrowRight");
  await page.getByRole("menuitem", { name: "Add the usual stamps" }).press("Enter");
  await expect(page.getByText("Six stamps added.")).toBeAttached();
  await undo(page);

  await button(page, "Detail").click();
  await button(page, "+ Stamp on Ash").click();
  const menu = page.getByRole("dialog", { name: "Stamps of Ash" });
  await expectAccessible(page);
  await menu.getByRole("button", { name: "Add the usual stamps" }).press("Enter");
  await expect(menu.getByRole("button", { name: "Question" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("img", { name: "Stamp: Question" })).toBeVisible();
});

/** As the app kept a story while each scene had a list of stamps. The author has a tag "Fix". */
const OLD = `const chapter_c: Chapter = { title: "One" };
const tag_f: Tag = { name: "Fix", type: "character" };
const scene_a: Scene = { chapter: chapter_c, title: "Ash", stamps: ["fix", { words: "too slow" }] };
const scene_b: Scene = { chapter: chapter_c, title: "Snow", stamps: [{ words: "check the date" }], tags: [{ tag: tag_f }] };
export const story: Story = { format: 1, title: "Old", chapters: [chapter_c], tags: [tag_f], scenes: [scene_a, scene_b] };
`;

test("the stamps of an older copy are still there, and stay after changes and a reload", async ({
  page,
}) => {
  const on = (name: string, stamp: string) =>
    card(page, name).getByRole("img", { name: `Stamp: ${stamp}`, exact: true });
  await openKept(page, OLD);
  await page.getByRole("tab", { name: "Scenes", exact: true }).click();
  await expect(on("Ash", "Fix (stamp)")).toBeVisible();
  await expect(on("Ash", "too slow")).toBeVisible();
  await expect(on("Snow", "check the date")).toBeVisible();
  // The author's own tag is no stamp, and the other has a name of its own.
  await expect(on("Snow", "Fix")).toHaveCount(0);
  await page.getByRole("tab", { name: "Tags" }).click();
  await expect(page.getByRole("button", { name: "Fix (stamp) 1 scene" })).toBeVisible();
  await page.getByRole("tab", { name: "Scenes", exact: true }).click();

  // Only what its scenes use came along. The rest of the six come when the author wants them.
  await button(page, "Stamps").click();
  await expect(kind(page, "Fix (stamp)")).toBeFocused();
  await expect(kind(page, "Star")).toHaveCount(0);
  await button(page, "Add the usual stamps").click();
  await expect(kind(page, "Fix (stamp)")).toBeFocused();
  await expect(button(page, "Add the usual stamps")).toHaveCount(0);
  await expect(sheet(page)).toContainText("3 PLACED");
  await kind(page, "Star").click();
  await card(page, "Snow").click();
  await expect(on("Snow", "Star")).toBeVisible();
  await expectAutosaved(page);
  await page.reload();
  await expect(on("Snow", "Star")).toBeVisible();
  await expect(stamps(page)).toHaveCount(4);
  await undo(page);
  await expect(stamps(page)).toHaveCount(3);
  await expect(on("Ash", "too slow")).toBeVisible();
  await expect(on("Snow", "check the date")).toBeVisible();
});

/** The boxes of the marks of Ash on the wheel, of its title and of the area of its grip. */
const marksOfAsh = (page: Page) =>
  page.evaluate(() => {
    const boxOf = (element: Element) => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return { x, y, width, height };
    };
    const group = document.querySelector('main [data-stamps-of="sash"]');
    const grip = document.querySelector('[data-part="grip"][data-scene="sash"] > circle');
    return {
      marks: [...(group?.children ?? [])].map(boxOf),
      title: [...(group?.parentElement?.querySelectorAll(":scope > text tspan") ?? [])].map(boxOf),
      grip: grip && boxOf(grip),
    };
  });

/** Looks that the marks cover nothing, and gives their places. */
async function expectFree(page: Page) {
  const { marks, title, grip } = await marksOfAsh(page);
  expect(grip).not.toBeNull();
  expect(title.length).toBeGreaterThan(0);
  for (const mark of marks) {
    for (const other of [...title, ...(grip ? [grip] : [])]) {
      const isApart =
        mark.x >= other.x + other.width ||
        other.x >= mark.x + mark.width ||
        mark.y >= other.y + other.height ||
        other.y >= mark.y + mark.height;
      expect(isApart, JSON.stringify({ mark, other })).toBe(true);
    }
  }
  return marks.map(({ x, y }) => [Math.round(x), Math.round(y)]);
}

test("stamps on the wheel don't move for the grip, and the details have the words", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1300, height: 1200 });
  const story = stamped();
  await openScenes(page, done(putStamp(story, ["ssnow"], "words", "too late")).story);
  await page.getByRole("tab", { name: "Wheel" }).click();
  const ash = page.getByRole("option", { name: /^Ash, / });
  await expect(ash.locator("[data-stamp]")).toHaveCount(3);
  const before = (await marksOfAsh(page)).marks.map(({ x, y }) => [Math.round(x), Math.round(y)]);
  await ash.locator("tspan").first().hover();
  expect(await expectFree(page)).toEqual(before);
  await ash.locator("tspan").first().click();
  await page.mouse.move(5, 5);
  expect(await expectFree(page)).toEqual(before);
  await page.getByRole("option", { name: /^Snow, / }).hover();
  await expect(page.getByRole("tooltip")).toContainText("Text: too late");
});

test.describe("in a window of 320 pixels", () => {
  test.use({ hasTouch: true });

  test("a tap stamps all selected scenes", async ({ page }) => {
    await openScenes(page, withSix(example()));
    await card(page, "Snow").click();
    await card(page, "Rose").click({ modifiers: ["ControlOrMeta"] });
    await page.setViewportSize({ width: 320, height: 640 });
    await button(page, "Stamps").tap();
    await expect(sheet(page)).toContainText("2 scenes are selected.");
    await kind(page, "Rewrite").scrollIntoViewIfNeeded();
    await expect(kind(page, "Rewrite")).toBeInViewport({ ratio: 1 });
    await kind(page, "Rewrite").tap();
    await expect(sheet(page)).toContainText("“Rewrite” put on 2 scenes.");
    await expect(stamps(page)).toHaveCount(2);
  });

  test("many stamps, with long names, can all be reached", async ({ page }) => {
    const names = Array.from({ length: 20 }, (_, i) => `Ask the harbourmaster again ${i + 1}`);
    const story = names.reduce(
      (now, name) => done(addTag(now, name, "utility")).story,
      withSix(example()),
    );
    await page.setViewportSize({ width: 320, height: 640 });
    await openScenes(page, story);
    await card(page, "Snow").tap();
    await button(page, "Stamps").tap();
    const last = kind(page, names[19]);
    await last.scrollIntoViewIfNeeded();
    await expect(last).toBeInViewport({ ratio: 1 });
    await expectAccessible(page);
    await last.tap();
    await expect(last).toHaveAttribute("aria-pressed", "true");
    await button(page, "Close Stamps").tap();
    await button(page, "Detail").tap();
    await button(page, "+ Stamp on Snow").tap();
    const menu = page.getByRole("dialog", { name: "Stamps of Snow" });
    await menu.getByRole("button", { name: names[19] }).scrollIntoViewIfNeeded();
    await expectAccessible(page);
    await menu.getByRole("button", { name: names[19] }).tap();
    await expect(page.getByRole("img", { name: `Stamp: ${names[19]}` })).toBeVisible();
  });
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test("stamps on the wheel leave room for the grip of a finger", async ({ page }) => {
    await openScenes(page, stamped());
    await page.getByRole("tab", { name: "Wheel" }).click();
    const ash = page.getByRole("option", { name: /^Ash, / });
    await ash.locator("tspan").first().tap();
    await expect(page.locator('[data-part="grip"][data-scene="sash"]')).toBeVisible();
    expect((await expectFree(page)).length).toBeGreaterThan(0);
  });

  test("a finger puts stamps on", async ({ page }) => {
    await openScenes(page, withSix(example()));
    await button(page, "Stamps").tap();
    await kind(page, "Rewrite").tap();
    await expectAccessible(page);
    await page.evaluate(() =>
      document.querySelector('[data-scene="srose"]')?.scrollIntoView({ block: "center" }),
    );
    const isWide = () =>
      page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(await isWide()).toBe(false);
    await card(page, "Snow").dispatchEvent("click");
    await expect(stamps(page)).toHaveCount(1);
  });
});

test.describe("where the window stands", () => {
  const star = (page: Page) => page.getByRole("img", { name: "Stamp: Star" });

  test("it docks, floats and collapses with the stamp still in hand", async ({ page }) => {
    await page.setViewportSize({ width: 1500, height: 900 });
    await openScenes(page, withSix(example()));
    await button(page, "Stamps").click();
    const options = asideOptions(sheet(page));
    await expectOptions(options, [
      "Dock left",
      "Dock right",
      "Float",
      "Keep across tabs",
      "Collapse",
    ]);
    await expectOn(options, "Float", true);
    await expectOn(options, "Keep across tabs", true);
    await sheet(page).getByRole("combobox", { name: "Dim scenes without" }).selectOption("fix");
    await kind(page, "Star").click();
    await expect(inspectorNamed(page, "Stamps: ★ Star")).toBeVisible();

    let number = 0;
    for (const [place, scene] of [
      ["Dock left", "Ash"],
      ["Dock right", "Snow"],
      ["Float", "Rose"],
    ] as const) {
      // Each place after the other, in one window.
      // oxlint-disable no-await-in-loop
      await chooseIn(options, place);
      await expect(options).toBeFocused();
      await expect(kind(page, "Star")).toHaveAttribute("aria-pressed", "true");
      // With a click where nothing lies over it, and with the keys.
      await card(page, scene).focus();
      await page.keyboard.press("Enter");
      number += 1;
      await expect(star(page)).toHaveCount(number);
      if (place !== "Float") {
        await card(page, scene).click();
        await expect(star(page)).toHaveCount(number - 1);
        await card(page, scene).click();
        await expect(star(page)).toHaveCount(number);
      }
      await expectAccessible(page);
      // oxlint-enable no-await-in-loop
    }

    // As a title it still says what a click does.
    await chooseIn(options, "Dock left");
    await chooseIn(options, "Collapse");
    await expect(kind(page, "Star")).toBeHidden();
    await expect(sheet(page)).toHaveAccessibleName("Stamps: ★ Star");
    await expectAccessible(page);
    // What was stamped within a moment is one step of Undo, and this is to be one of its own.
    await page.waitForTimeout(800);
    await card(page, "Ash").click();
    await expect(star(page)).toHaveCount(2);
    await expectSaid(page, "“Star” taken off Ash.");
    await undo(page);
    await expect(star(page)).toHaveCount(3);
    await expect(page.locator('main [data-dimmed="true"]')).not.toHaveCount(0);

    // The stamp is put down first, also from the page, and the title stays.
    await card(page, "Ash").focus();
    await page.keyboard.press("Escape");
    await expect(sheet(page)).toHaveAccessibleName("Stamps");
    await card(page, "Ash").click();
    await expect(star(page)).toHaveCount(3);
    await expect(card(page, "Ash")).toHaveAttribute("aria-selected", "true");
    await options.focus();
    await expect(options).toBeFocused();
    // The tip of the button, where the focus brought it, takes the key first.
    if ((await page.locator("[data-tip]").count()) > 0) await page.keyboard.press("Escape");
    await expect(page.locator("[data-tip]")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(sheet(page)).toHaveCount(0);
    await expect(button(page, "Stamps")).toBeFocused();
    await expect(page.locator('main [data-dimmed="true"]')).not.toHaveCount(0);
  });

  test("a stamp in hand is put down before an Inspector closes", async ({ page }) => {
    await page.setViewportSize({ width: 1500, height: 900 });
    await openScenes(page, withSix(example()));
    await card(page, "Ash").dblclick();
    await expect(edit(page)).toBeVisible();
    await button(page, "Stamps").click();
    await chooseIn(asideOptions(sheet(page)), "Dock right");
    await kind(page, "Star").click();
    // The Inspector lies over the stamps in the same dock. The tab says what is in hand.
    await inspectorTab(page, "right", "Ash").click();
    await expect(inspectorTab(page, "right", "Stamps: ★ Star")).toBeVisible();
    await expectAccessible(page);
    await card(page, "Snow").click();
    await expect(star(page)).toHaveCount(1);
    await card(page, "Snow").focus();
    await page.keyboard.press("Escape");
    await expect(inspectorTab(page, "right", "Stamps")).toBeVisible();
    await expect(inspectorNamed(page, /^Scene Inspector/)).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(inspectorNamed(page, /^Scene Inspector/)).toHaveCount(0);
    await expect(sheet(page)).toBeVisible();
  });

  test("without “Keep across tabs” nothing is stamped elsewhere, and it waits with its stamp", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1500, height: 900 });
    await openScenes(page, withSix(example()));
    await button(page, "Stamps").click();
    await kind(page, "Star").click();
    await chooseIn(asideOptions(sheet(page)), "Dock left");
    await chooseIn(asideOptions(sheet(page)), "Keep across tabs");
    await page.getByRole("tab", { name: "Wheel" }).click();
    await expect(sheet(page)).toHaveCount(0);
    await expect(button(page, "Stamps")).toHaveAttribute("aria-expanded", "false");
    const fog = page.getByRole("option", { name: "Fog", exact: true });
    await fog.click({ position: { x: 5, y: 12 } });
    await expect(fog).toHaveAttribute("aria-selected", "true");
    await page.getByRole("tab", { name: "Scenes" }).click();
    await expect(star(page)).toHaveCount(0);
    await expect(sheet(page)).toHaveAccessibleName("Stamps: ★ Star");
    await card(page, "Rose").click();
    await expect(star(page)).toHaveCount(1);

    // The button brings it to another view too, as it is.
    await page.getByRole("tab", { name: "Wheel" }).click();
    await button(page, "Stamps").click();
    await expect(sheet(page)).toHaveAccessibleName("Stamps: ★ Star");
  });

  test("this device remembers where it was, also after a narrow window", async ({ page }) => {
    await page.setViewportSize({ width: 1500, height: 900 });
    await openScenes(page, withSix(example()));
    await button(page, "Stamps").click();
    await chooseIn(asideOptions(sheet(page)), "Dock right");
    await page.setViewportSize({ width: 320, height: 740 });
    await expect(sheet(page)).toHaveAttribute("data-dock", "bottom");
    await expectOptions(asideOptions(sheet(page)), ["Keep across tabs", "Collapse"]);
    await chooseIn(asideOptions(sheet(page)), "Collapse");
    await page.setViewportSize({ width: 1500, height: 900 });
    await expectAutosaved(page);
    await page.reload();
    await expect(sheet(page)).toHaveAttribute("data-dock", "right");
    await expect(kind(page, "Star")).toBeHidden();
    await expect(sheet(page).locator(":focus")).toHaveCount(0);
    // "Stamps" opens it again, and then closes it.
    await button(page, "Stamps").click();
    await expect(kind(page, "Question")).toBeFocused();
    await button(page, "Stamps").click();
    await expect(sheet(page)).toHaveCount(0);
  });
});

test.describe("with a finger at 320 pixels", () => {
  test.use({ viewport: { width: 320, height: 740 }, hasTouch: true, isMobile: true });

  test("stamps go on with the window at the bottom, open and collapsed", async ({ page }) => {
    await openScenes(page, withSix(example()));
    await button(page, "Stamps").tap();
    await expect(sheet(page)).toHaveAttribute("data-dock", "bottom");
    await kind(page, "Star").tap();
    await expectAccessible(page);
    const tap = async (name: string) => {
      await page.evaluate(
        (id) => document.querySelector(`main [data-scene="${id}"]`)?.scrollIntoView(),
        name === "Ash" ? "sash" : "srose",
      );
      await page.evaluate(() => window.scrollBy({ top: -160, behavior: "instant" }));
      await card(page, name).tap();
    };
    await tap("Ash");
    await expect(page.getByRole("img", { name: "Stamp: Star" })).toHaveCount(1);
    await chooseIn(asideOptions(sheet(page)), "Collapse", "tap");
    await expect(sheet(page)).toContainText("STAMPS: ★ Star");
    await tap("Rose");
    await expect(page.getByRole("img", { name: "Stamp: Star" })).toHaveCount(2);
    await expectAccessible(page);
    await button(page, "Close Stamps").tap();
    await card(page, "Rose").tap();
    await expect(page.getByRole("img", { name: "Stamp: Star" })).toHaveCount(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
  });
});
