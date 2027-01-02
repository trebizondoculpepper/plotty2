import { expect, test, type Page } from "@playwright/test";
import { addNoteOn, tagIdea } from "../src/model/ideas.ts";
import { done } from "../src/testing/done.ts";
import { expectAccessible } from "./accessible.ts";
import { button, tabTo } from "./byName.ts";
import { chooseForChapter } from "./chapterMenu.ts";
import { asideOptions, chooseIn, inspectIdea } from "./inspector.ts";
import { books, myStories, showMyStories } from "./myStories.ts";
import { openScenes } from "./scenes.ts";
import { colorful, throughScreens, view } from "./skins.ts";
import { openTag } from "./tagType.ts";

/** Everything has a colour, and a scene, a chapter and an idea have something linked. */
const story = () => {
  const base = colorful();
  const noted = done(addNoteOn(base, "A thought", { kind: "scene", id: "sash" })).story;
  const both = done(addNoteOn(noted, "Another", { kind: "chapter", id: "carrival" })).story;
  const fear = base.tags.find(({ name }) => name === "Fear")?.id ?? "";
  const moth = base.ideas[0]?.id ?? "";
  return done(tagIdea(both, moth, fear)).story;
};

const tip = (page: Page) => page.locator("[data-tip]");

/** What is wrong with the tips of all buttons on the page that show only a sign, and how many there are. */
async function look(page: Page): Promise<{ readonly wrong: string[]; readonly names: string[] }> {
  // Something else could come to lie under it when the page scrolls.
  await page.mouse.move(1, 1);
  // So that the focus comes by key from here on.
  await page.keyboard.press("Tab");
  return page.evaluate(async () => {
    const top = [...document.querySelectorAll("dialog")].findLast((each) => each.matches(":modal"));
    const buttons = [
      ...(top ?? document).querySelectorAll<HTMLElement>(
        'button, a[href], summary, [role="button"]',
      ),
    ].filter((each) => {
      if (!each.checkVisibility({ visibilityProperty: true }) || each.matches(":disabled"))
        return false;
      // The package of the board has its own, with a `title`. See doc/icons.md.
      if (each.closest(".react-flow__controls")) return false;
      // A part of a drawing has its words in it.
      return each instanceof HTMLButtonElement && !/\p{L}{2}/u.test(each.innerText);
    });
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    const wrong: string[] = [];
    const names: string[] = [];
    for (const each of buttons) {
      const name = each.getAttribute("aria-label") ?? "";
      names.push(name);
      each.scrollIntoView({ block: "center" });
      each.focus({ preventScroll: true });
      // oxlint-disable-next-line no-await-in-loop -- one after the other
      await frame();
      // Scrolling takes it away, until the page stands still.
      // oxlint-disable-next-line no-await-in-loop -- the same
      for (let i = 0; i < 40 && !document.querySelector("[data-tip]"); i++) await frame();
      let shown = document.querySelector<HTMLElement>("[data-tip]");
      const words = shown?.innerText.trim() ?? "";
      const [low, lowName] = [words.toLowerCase(), name.toLowerCase()];
      if (!shown || words === "") wrong.push(`${name}: no words`);
      else if (!lowName.includes(low) && !low.startsWith(lowName))
        wrong.push(`${name}: “${words}”`);
      else {
        const fault = () => {
          shown = document.querySelector<HTMLElement>("[data-tip]");
          if (!shown) return "its words went";
          const [a, b] = [shown.getBoundingClientRect(), each.getBoundingClientRect()];
          // The page can still be on its way to what `Tab` reached before.
          if (b.top < 0 || b.bottom > innerHeight) each.scrollIntoView({ block: "center" });
          if (a.left < 0 || a.top < 0 || a.right > innerWidth || a.bottom > innerHeight)
            return "its words are cut off";
          const isApart =
            a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
          return isApart ? null : "its words cover it";
        };
        // What it is in can still slide in, such as the bar of Text, or the page scroll.
        // oxlint-disable-next-line no-await-in-loop -- the same
        for (let i = 0; i < 60 && fault() !== null; i++) await frame();
        const last = fault();
        if (last !== null) wrong.push(`${name}: ${last}`);
      }
      each.blur();
    }
    return { wrong, names };
  });
}

async function expectWords(page: Page, ...some: readonly (string | RegExp)[]) {
  const { wrong, names } = await look(page);
  expect(wrong).toEqual([]);
  // Else it could have looked at a page without any.
  for (const name of some)
    expect(names).toContainEqual(typeof name === "string" ? name : expect.stringMatching(name));
}

for (const width of [1300, 320])
  test(`each button with only a sign says what it does in every view, ${width} pixels wide`, async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({ width, height: 900 });
    await openScenes(page, story());
    const seen: string[] = [];
    await throughScreens(page, async (name) => {
      const { wrong, names } = await look(page);
      expect(wrong, name).toEqual([]);
      seen.push(...names);
    });
    for (const name of [
      "View options",
      "Menu of Arrival",
      "Delete Hope from 2 scenes",
      "Add a chapter",
      "Move Ash up",
      "Linked ideas of Arrival (1)",
      "Hide rotation controls",
    ])
      expect(seen).toContain(name);
  });

test("and in the windows beside the page", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 900 });
  await openScenes(page, story());
  await page.getByRole("row", { name: /^Ash/ }).press("Enter");
  await expectWords(page, "Move one place later", "Untag Fear", /^Inspector options: /, "Bold");
  await button(page, "Quick colours").first().press("Enter");
  await expectWords(page, "Red text");
  await chooseForChapter(page, "Storm", "Chapter Inspector");
  await expectWords(page, /^Close Chapter Inspector/);
  await button(page, "Stamps").press("Enter");
  await expectWords(page, /^Close Stamps/, "Star");
  await button(page, "Jotter").press("Enter");
  await expectWords(page, /^Close Jotter/);
  await chooseIn(asideOptions(page.getByRole("region", { name: "Jotter", exact: true })), "Float");
  await expectWords(page, /^Size of /);
  await view(page, "Tags").click();
  await openTag(page, "Fear");
  await expectWords(page, /^Untag Ash/);
  await view(page, "Intensity").click();
  await button(page, "Table").click();
  await expectWords(page, "Scene actions for Ash", "Untag Ash, Fear");
  await view(page, "Ideas").click();
  await inspectIdea(page, page.getByRole("button", { name: /^Moth, / }));
  await expectWords(page, "Remove the tag Fear");
});

test("and in Inspectors in a narrow window, with a title that has no place to break", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 900 });
  const own = story();
  const long = "W".repeat(120);
  const scenes = own.scenes.map((one) => (one.id === "sash" ? { ...one, title: long } : one));
  await openScenes(page, { ...own, scenes });
  await page.getByRole("row", { name: /^Rose/ }).press("Enter");
  await expectWords(page, "Untag Fear", /^Inspector options: /);
  await view(page, "Tags").click();
  await openTag(page, "Fear");
  await expectWords(page, `Untag ${long}`, /^Close Tag Inspector/);
});

test("what the name leaves out is the description", async ({ page }) => {
  await openScenes(page, story());
  await button(page, "Jotter").press("Enter");
  await chooseIn(asideOptions(page.getByRole("region", { name: "Jotter", exact: true })), "Float");
  await expect(page.getByRole("button", { name: /^Size of / })).toHaveAccessibleDescription(
    "Drag this, or press the arrow keys",
  );
  await view(page, "Text").click();
  await button(page, "Contents").click();
  await expect(button(page, "Move Ash to…")).toHaveAccessibleDescription("You can also drag it");
});

test("and in what opens over the page", async ({ page }) => {
  await openScenes(page, story());
  await page.getByRole("combobox", { name: "Search" }).fill("Ash");
  await expectWords(page, "Clear search");
  await view(page, "Text").click();
  await button(page, "Contents").click();
  await expectWords(page, "Close the contents", "Move Ash to…");
  await button(page, "Find and Replace").press("Enter");
  await expectWords(page, "Close Find and Replace");
  await button(page, "View options").press("Enter");
  await expectWords(page, "Close Text settings");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await showMyStories(page);
  await expect(books(page)).not.toHaveCount(0);
  await expectWords(page, /^More for /);
});

test("`Escape` closes the words first, and a window that gives the focus shows none", async ({
  page,
}) => {
  await openScenes(page);
  await view(page, "Text").click();
  const gear = button(page, "View options");
  await gear.press("Enter");
  const drawer = page.getByRole("dialog", { name: "Text settings" });
  await expect(drawer.locator(":focus")).toHaveCount(1);
  await expect(tip(page)).toHaveCount(0);
  await tabTo(page, button(page, "Close Text settings"));
  // Inside the dialog, or it would lie behind it.
  await expect(drawer.locator("[data-tip]")).toHaveText("Close Text settings");
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(tip(page)).toHaveCount(0);
  await expect(drawer).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawer).toHaveCount(0);
  await expect(gear).toBeFocused();
  await expect(tip(page)).toHaveCount(0);
});

test("the words come with the pointer after a moment, and go with a click", async ({ page }) => {
  await openScenes(page);
  const menu = button(page, "Menu of Storm");
  await menu.hover();
  await expect(tip(page)).toHaveText("Menu of Storm");
  // A screen reader hears the name once.
  await expect(menu).toHaveAccessibleDescription("");
  await menu.click();
  await expect(page.getByRole("menu")).toBeVisible();
  await expect(tip(page)).toHaveCount(0);
});

test("a press elsewhere closes the words at once, and Escape is for what it opens", async ({
  page,
}) => {
  await openScenes(page);
  await button(page, "Menu of Storm").hover();
  await expect(tip(page)).toHaveText("Menu of Storm");
  await button(page, "Menu").click();
  const undo = page.getByRole("menuitem", { name: "Undo", exact: true });
  await expect(undo).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(undo).toHaveCount(0);
  await expect(tip(page)).toHaveCount(0);
  await expect(button(page, "Menu")).toBeFocused();
});

test("a menu that opens by key closes the words of what the mouse rests on", async ({ page }) => {
  await openScenes(page);
  const undo = page.getByRole("menuitem", { name: "Undo", exact: true });
  await tabTo(page, button(page, "Menu"));
  for (const key of ["Enter", "ArrowDown"]) {
    /* oxlint-disable no-await-in-loop -- one key after the other */
    await page.mouse.move(1, 1);
    await button(page, "Menu of Storm").hover();
    await expect(tip(page)).toHaveText("Menu of Storm");
    await page.keyboard.press(key);
    await expect(undo).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(undo).toHaveCount(0);
    await expect(tip(page)).toHaveCount(0);
    await expect(button(page, "Menu")).toBeFocused();
    /* oxlint-enable no-await-in-loop */
  }
});

test("going on with `Tab` in a window keeps the words of what the mouse rests on", async ({
  page,
}) => {
  await openScenes(page);
  await view(page, "Text").click();
  await button(page, "View options").press("Enter");
  const drawer = page.getByRole("dialog", { name: "Text settings" });
  const settings = drawer.getByRole("switch");
  await settings.first().focus();
  await expect(tip(page)).toHaveCount(0);
  // A mouse moves before it arrives.
  await settings.first().hover();
  await button(page, "Close Text settings").hover();
  await expect(tip(page)).toHaveText("Close Text settings");
  await page.keyboard.press("Tab");
  await expect(settings.first()).not.toBeFocused();
  await expect(drawer.locator(":focus")).toHaveCount(1);
  // Longer than one that closes takes to go.
  await page.waitForTimeout(700);
  await expect(tip(page)).toHaveText("Close Text settings");
});

/** Lies over the whole page, and takes what the mouse rests on from under it. */
const cover = (page: Page) =>
  page.evaluate(() => {
    const over = document.createElement("div");
    over.id = "cover";
    over.style.cssText = "position: fixed; inset: 0; z-index: 99";
    document.body.append(over);
  });
const uncover = (page: Page) => page.evaluate(() => document.getElementById("cover")?.remove());

test("a button that comes to lie under the mouse shows no words until the mouse moves", async ({
  page,
}) => {
  await openScenes(page);
  const menu = button(page, "Menu of Storm");
  const place = await menu.boundingBox();
  if (!place) throw new Error("It has no box");
  const at = { x: place.x + place.width / 2, y: place.y + place.height / 2 };
  // The window is in front of the button, and goes while the mouse rests.
  await cover(page);
  await page.mouse.move(at.x, at.y);
  await uncover(page);
  await expect.poll(() => menu.evaluate((each) => each.matches(":hover"))).toBe(true);
  // Longer than the words take to come.
  await page.waitForTimeout(900);
  await expect(tip(page)).toHaveCount(0);
  await page.mouse.move(at.x + 2, at.y);
  await expect(tip(page)).toHaveText("Menu of Storm");

  // The same when it was pointed at before, went, and comes back.
  await cover(page);
  await expect(tip(page)).toHaveCount(0);
  // Until then the next words would come at once.
  await page.waitForTimeout(900);
  await uncover(page);
  await expect.poll(() => menu.evaluate((each) => each.matches(":hover"))).toBe(true);
  await page.waitForTimeout(900);
  await expect(tip(page)).toHaveCount(0);
  await page.mouse.move(at.x, at.y);
  await expect(tip(page)).toHaveText("Menu of Storm");
});

test.describe("by touch", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 320, height: 800 } });

  /** The button shows this beside its sign, whole and inside the window, and it is in its name. */
  async function expectWord(page: Page, name: string, word: string) {
    const shown = button(page, name).first().locator("[data-touch-word]");
    await shown.scrollIntoViewIfNeeded();
    await expect(shown).toBeVisible();
    await expect(shown).toHaveText(word);
    expect(name.toLowerCase()).toContain(word.toLowerCase());
    const box = await shown.boundingBox();
    expect(box?.x).toBeGreaterThanOrEqual(0);
    expect((box?.x ?? 0) + (box?.width ?? 999)).toBeLessThanOrEqual(320);
  }

  test("a sign that is hard to guess has a word beside it", async ({ page }) => {
    await openScenes(page, story());
    await expectWord(page, "Menu of Storm", "Menu");
    await expectWord(page, "Delete Hope from 2 scenes", "Delete");
    await expectAccessible(page);
    await page.getByRole("row", { name: /^Ash/ }).press("Enter");
    await expectWord(page, "Untag Fear", "Untag");
    await expectWord(page, "Quick colours", "Quick colours");
    await expectAccessible(page);
    await view(page, "Tags").click();
    await openTag(page, "Fear");
    await expectWord(page, "Untag Ash", "Untag");
    await view(page, "Intensity").click();
    await button(page, "Table").click();
    await expectWord(page, "Scene actions for Ash", "Actions");
    await expectAccessible(page);
    await showMyStories(page);
    await expect(myStories(page).locator("[data-touch-word]").first()).toHaveText("More");
  });

  test("a tap does what the button does, and shows no words", async ({ page }) => {
    await openScenes(page);
    await button(page, "Menu of Storm").tap();
    await expect(page.getByRole("menu")).toBeVisible();
    await expect(tip(page)).toHaveCount(0);
  });
});
