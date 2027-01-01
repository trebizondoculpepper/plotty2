import { expectTitle, rename } from "./storyTitle.ts";
import { inspectorNamed } from "./inspector.ts";
import { chapterBox, chapterChooser, chapterList, chooseChapters } from "./chapterBar.ts";
import { expect, test, type Page } from "@playwright/test";
import type { Idea, Story } from "../src/model/story.ts";
import { expectAccessible } from "./accessible.ts";
import { button, expectSaid } from "./byName.ts";
import { choose, SKIN_NAMES } from "./skins.ts";
import { chooseInMenu, openBlank, expectCan } from "./open.ts";
import { example, openScenes } from "./scenes.ts";
import { results, search, searchIn, searching } from "./search.ts";

const editor = (page: Page) => inspectorNamed(page, "Scene Inspector");
const jotter = (page: Page) => page.getByRole("region", { name: "Jotter", exact: true });
const view = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const active = (page: Page) => results(page).and(page.locator('[aria-selected="true"]'));
const selected = (page: Page) => page.evaluate(() => document.getSelection()?.toString());

async function openCinderella(page: Page): Promise<void> {
  await page.goto("./");
  await page.getByRole("radio", { name: "Cinderella", exact: true }).check();
  await page.getByRole("button", { name: "Create story", exact: true }).press("Enter");
  await expect(page.getByRole("dialog")).toHaveCount(0);
}

/** A story with the word "zebra" in a place of every kind. */
function zebras(): Story {
  const story = example();
  const idea: Idea = {
    ...{ id: "zi", text: "Zebra dream", type: "event", x: 0, y: 0, where: "board", reason: "" },
    ...{ color: null, drawing: "", tags: [], became: [], belongsTo: [], passages: [] },
  };
  const lines = Array.from({ length: 60 }, (_, i) => `<p>Line ${i + 1}.</p>`).join("");
  const texts: Readonly<Record<string, object>> = {
    sash: { title: "Zebra crossing", notes: "<p>A zebra jotted</p>" },
    srose: {
      precis: "<p>One zebra waits</p>",
      text: `${lines}<p>The last ze<strong>bra</strong> runs</p>`,
      tags: [{ tag: "zt", intensity: 5, role: "Zebra keeper" }],
    },
    sfog: { precis: '<p>Fog and <mark data-n="zn">stripes</mark></p>' },
  };
  return {
    ...story,
    synopsis: "<p>Of zebra and men</p>",
    notes: "<p>The zebra book</p>",
    chapters: story.chapters.map((each, i) =>
      i === 1 ? { ...each, title: "Zebra act", notes: "<p>Chapter zebra</p>" } : each,
    ),
    scenes: story.scenes.map((scene) => ({ ...scene, ...texts[scene.id] })),
    tags: [
      {
        ...{ id: "zt", name: "Zoo", type: "location", icon: null, color: null },
        ...{ otherNames: ["Zebra house", "Park"], description: "", notes: "Has a zebra" },
      },
    ],
    ideas: [
      idea,
      { ...idea, id: "zr", text: "Resolved zebra", where: "retired" },
      {
        ...idea,
        id: "zn",
        text: "Zebra note",
        passages: [{ id: "zn", scene: "sfog", words: "stripes" }],
      },
    ],
  };
}

test("by name and by what is said: find Cinders, keep to Scenes, and open one", async ({
  page,
}) => {
  await openCinderella(page);
  await view(page, "Tags").click();
  await search(page).click();
  await expect(search(page)).toHaveAttribute("aria-expanded", "true");
  await search(page).pressSequentially("Cinders", { delay: 30 });
  // Nothing is said at each key.
  await expectSaid(page, /^\d+ results: \d+ in Scenes.*\.$/);
  await expectAccessible(page);

  await searchIn(page, "Scenes").click();
  await expect(searchIn(page, "Scenes")).toHaveAttribute("aria-pressed", "true");
  await expect(search(page)).toHaveValue("Cinders");
  await expectSaid(page, /^\d+ results in Scenes\.$/);
  await expectAccessible(page);

  const first = results(page).first();
  const title = (await first.locator("b").textContent()) ?? "";
  await expect(first).toContainText(/(Title|Précis) · Household/);
  await first.click();
  await expect(search(page)).toHaveAttribute("aria-expanded", "false");
  await expect(editor(page).getByRole("textbox", { name: "Title" })).toHaveValue(title);
  // It is a way to look, and changes no view.
  await expect(view(page, "Tags")).toHaveAttribute("aria-selected", "true");
});

/** Types all of it and presses keys at once, before the page can show the new results. */
async function typeAtOnce(page: Page, words: string, ...keys: string[]) {
  await search(page).evaluate(
    async (field, [text, pressed]) => {
      if (!(field instanceof HTMLInputElement)) throw new Error("No field");
      field.focus();
      field.select();
      document.execCommand("insertText", false, text);
      for (const key of pressed) {
        field.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
        // The page knows of each key before the next, but hasn't drawn the results yet.
        // oxlint-disable-next-line no-await-in-loop -- one key after the other
        await Promise.resolve();
      }
    },
    [words, keys] as const,
  );
}

test("keys right after a letter go by the results of all that was typed", async ({ page }) => {
  await openScenes(page, zebras());
  await search(page).fill("zebra");
  const all = await results(page).count();
  const second = (await results(page).nth(1).textContent()) ?? "";
  await search(page).fill("e");
  await expect.poll(() => results(page).count()).toBeGreaterThan(all);

  await typeAtOnce(page, "zebra", "ArrowUp");
  await expect(results(page)).toHaveCount(all);
  await expect(results(page).last()).toHaveAttribute("aria-selected", "true");
  await search(page).fill("e");
  await expect.poll(() => results(page).count()).toBeGreaterThan(all);
  await typeAtOnce(page, "zebra", "ArrowDown", "ArrowDown");
  await expect(active(page)).toHaveText(second);

  await search(page).fill("e");
  await typeAtOnce(page, "xyzzy", "ArrowDown", "Enter");
  await expect(search(page)).toHaveAttribute("aria-expanded", "true");
  await typeAtOnce(page, "snow", "ArrowUp", "ArrowDown", "Enter");
  await expect(editor(page).getByRole("textbox", { name: "Title" })).toHaveValue("Snow");
});

test("with keys alone: the shortcut, the list, the kinds and the way back", async ({ page }) => {
  await openCinderella(page);
  await view(page, "Scenes").click();
  await page.keyboard.press("ControlOrMeta+k");
  await expect(search(page)).toBeFocused();
  await page.keyboard.type("prince");
  await expect(results(page).first()).toContainText(/prince/i);
  await expect(active(page)).toHaveCount(0);
  await page.keyboard.press("ArrowDown");
  await expect(active(page)).toHaveText((await results(page).first().textContent()) ?? "");
  const id = (await active(page).getAttribute("id")) ?? "";
  await expect(search(page)).toHaveAttribute("aria-activedescendant", id);
  await page.keyboard.press("ArrowUp");
  await expect(results(page).last()).toHaveAttribute("aria-selected", "true");
  await expect(results(page).last()).toBeInViewport();
  await page.keyboard.press("Alt+Home");
  await expect(results(page).first()).toHaveAttribute("aria-selected", "true");

  // To the clear button, All and Scenes.
  for (let i = 0; i < 3; i += 1) await page.keyboard.press("Tab");
  await expect(searchIn(page, "Scenes")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(searchIn(page, "Scenes")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Enter");
  await expect(searchIn(page, "All")).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Shift+Tab");
  await expect(button(page, "Clear search")).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(search(page)).toBeFocused();
  await expect(search(page)).toHaveValue("");

  await page.keyboard.type("xyzzy");
  await expectSaid(page, "Nothing found.");
  await expect(results(page)).toHaveCount(0);
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(search(page)).toHaveAttribute("aria-expanded", "false");
  await expect(view(page, "Scenes")).toBeFocused();

  await page.keyboard.press("ControlOrMeta+k");
  await page.keyboard.type("slipper");
  // Return counts for all that was typed, however soon it comes.
  await page.keyboard.press("Enter");
  await expect(editor(page)).toBeVisible();
  expect(
    await page.evaluate(() => document.activeElement?.closest("[data-window]")),
  ).not.toBeNull();
});

test("each kind of result leads to its own place", async ({ page }) => {
  await openScenes(page, zebras());
  const open = async (text: RegExp) => {
    await search(page).fill("zebra");
    await results(page).filter({ hasText: text }).click();
  };
  const field = (name: string) => editor(page).getByRole("textbox", { name, exact: true });

  await open(/Zebra crossing.*Title · Arrival/);
  await expect(field("Title")).toBeFocused();
  await editor(page).getByRole("button", { name: "Close Scene Inspector" }).click();
  await open(/Précis/);
  await expect(field("Précis")).toBeFocused();
  await expect.poll(() => selected(page)).toBe("zebra");
  await field("Précis").press("Escape");

  await open(/Main text/);
  await expect(field("Main text")).toBeFocused();
  await expect.poll(() => selected(page)).toBe("zebra");
  await expect(field("Main text").getByText("runs")).toBeInViewport();

  await open(/Role of Zoo/);
  await expect(
    editor(page).getByRole("listitem", { name: "Zoo" }).getByRole("combobox", { name: /^Role/ }),
  ).toBeFocused();
  await editor(page).getByRole("button", { name: "Close Scene Inspector" }).click();

  await open(/^Zebra act Chapter$/);
  await expect(chapterBox(page, "Zebra act")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(chapterList(page)).toHaveCount(0);
  // Where the search was opened from.
  await expect(view(page, "Scenes")).toBeFocused();

  await open(/Zoo.*Notes/);
  const tag = page.getByRole("region", { name: /^Tag Inspector/ });
  await expect(tag.getByRole("textbox", { name: "Notes", exact: true })).toBeFocused();
  await tag.getByRole("button", { name: /^Close Tag Inspector/ }).click();
  await expect(tag).toHaveCount(0);

  await open(/Zoo.*Other name/);
  await expect(tag.getByText("Zebra house", { exact: true })).toBeFocused();
  await expect.poll(() => selected(page)).toBe("Zebra");
  await tag.getByRole("button", { name: /^Close Tag Inspector/ }).click();
  await expect(tag).toHaveCount(0);

  await open(/Zebra note/);
  await expect(editor(page).locator('[data-chosen="true"]')).toContainText("stripes");
  await expect(editor(page).getByRole("textbox", { name: "Note on “stripes”" })).toBeFocused();
  await search(page).fill("stripes");
  await results(page).filter({ hasText: "Passage" }).click();
  await expect(editor(page).getByRole("button", { name: /^1 “stripes”/ })).toBeFocused();
  await expect.poll(() => selected(page)).toBe("stripes");
  await editor(page).getByRole("button", { name: "Close Scene Inspector" }).click();

  for (const [found, text] of [
    [/Zebra crossing.*Jotter/, "A zebra jotted"],
    [/Zebra act.*Jotter/, "Chapter zebra"],
    [/The zebra book/, "The zebra book"],
  ] as const) {
    await open(found);
    const notes = jotter(page).getByRole("textbox", { name: "Jotter notes" });
    await expect(notes).toHaveText(text);
    await expect(notes).toBeFocused();
    await expect.poll(() => selected(page)).toBe("zebra");
  }
  await jotter(page).getByRole("button", { name: "Close Jotter" }).click();

  await open(/Zebra dream/);
  await expect(view(page, "Ideas")).toHaveAttribute("aria-selected", "true");
  await expect(page.locator('.react-flow__node[data-id="zi"]')).toBeInViewport();
  await open(/Resolved zebra/);
  await expect(page.locator('[data-resolved="zr"]')).toBeFocused();

  await open(/Synopsis/);
  await expect(view(page, "Setup")).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("textbox", { name: "Synopsis" })).toBeFocused();
  await expect.poll(() => selected(page)).toBe("zebra");
});

test("a result keeps the chosen chapters, and asks for the main text only once", async ({
  page,
}) => {
  await openScenes(page, zebras());
  await chooseChapters(page, "Zebra act");
  const chosen = chapterChooser(page);
  await expect(chosen).toHaveAccessibleName("Chapters: Zebra act");
  await search(page).fill("Zebra crossing");
  await results(page).first().click();
  await expect(editor(page).getByRole("textbox", { name: "Title" })).toHaveValue("Zebra crossing");
  await expect(chosen).toHaveAccessibleName("Chapters: Zebra act");
  await button(page, "Close Scene Inspector").click();

  await search(page).fill("runs");
  await results(page).filter({ hasText: "Main text" }).click();
  const fold = editor(page).getByRole("button", { name: /^Main text/ });
  await expect(fold).toHaveAttribute("aria-expanded", "true");
  await fold.click();
  await button(page, "Close Scene Inspector").click();
  await button(page, "Scene Inspector").click();
  await expect(fold).toHaveAttribute("aria-expanded", "false");
  await search(page).fill("runs");
  await results(page).filter({ hasText: "Main text" }).click();
  await expect(fold).toHaveAttribute("aria-expanded", "true");
});

test("whoever goes on typing keeps the focus, however late a result opens", async ({ page }) => {
  // As on a slow computer.
  await page.addInitScript(() => {
    const next = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (run) => Number(setTimeout(() => next(run), 150));
  });
  await openScenes(page, zebras());
  await search(page).fill("Zebra crossing");
  await results(page).first().click();
  await expect(editor(page).getByRole("textbox", { name: "Title" })).toHaveValue("Zebra crossing");
  await search(page).fill("runs");
  await page.waitForTimeout(800);
  await expect(search(page)).toBeFocused();
  await results(page).filter({ hasText: "Main text" }).click();
  await expect(editor(page).getByRole("textbox", { name: "Main text" })).toBeFocused();
});

for (const from of ["its scene", "the button"]) {
  test(`Scene Inspector, asked for from its own field, closes to ${from}`, async ({ page }) => {
    await openScenes(page, zebras());
    const scene = page.locator('main [data-scene="sash"]').first();
    const opener = from === "its scene" ? scene : button(page, "Scene Inspector");
    await scene.click();
    await opener.press("Enter");
    const title = editor(page).getByRole("textbox", { name: "Title" });
    for (let again = 0; again < 2; again++) {
      // One after the other.
      /* oxlint-disable no-await-in-loop */
      await title.click();
      await search(page).fill("scene inspector");
      await results(page).filter({ hasText: "Scene Inspector" }).first().click();
      await expect(search(page)).toHaveAttribute("aria-expanded", "false");
      /* oxlint-enable no-await-in-loop */
    }
    await button(page, "Close Scene Inspector").press("Enter");
    await expect(editor(page)).toHaveCount(0);
    await expect(opener).toBeFocused();

    await opener.press("Enter");
    await button(page, "Close Scene Inspector").press("Enter");
    await expect(opener).toBeFocused();
  });
}

test("a note whose passage is gone is found by it all the same", async ({ page }) => {
  const story = zebras();
  const scenes = story.scenes.map((scene) =>
    scene.id === "sfog" ? { ...scene, precis: "<p>Fog</p>" } : scene,
  );
  await openScenes(page, { ...story, scenes });
  await search(page).fill("stripes");
  await results(page).filter({ hasText: "Passage" }).click();
  await expect(editor(page).getByText("“stripes” · passage gone")).toBeFocused();
  await expect.poll(() => selected(page)).toBe("stripes");
});

test("the shortcut leaves a text and an open dialog alone", async ({ page }) => {
  await openScenes(page, zebras());
  await search(page).fill("One zebra");
  await results(page).first().click();
  await expect(editor(page).getByRole("textbox", { name: "Précis" })).toBeFocused();
  await page.keyboard.press("ControlOrMeta+k");
  await expect(search(page)).not.toBeFocused();
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.keyboard.press("ControlOrMeta+k");
  await expect(search(page)).not.toBeFocused();
});

test("searching changes nothing in the story, and follows a change to it", async ({ page }) => {
  await openScenes(page, zebras());
  await rename(page, "Stripes");
  await search(page).fill("zebra");
  await expect(searchIn(page, "Text")).toHaveText("Text 1");
  await page.getByRole("heading", { level: 1 }).click({ force: true, position: { x: 1, y: 1 } });
  await expect(search(page)).toHaveAttribute("aria-expanded", "false");
  await chooseInMenu(page, "Undo");
  await expectTitle(page, "Cinder");
  await expectCan(page, "Undo", false);
  await search(page).fill("giraffe");
  await expect(searching(page).getByText("Nothing found.")).toBeVisible();
  await search(page).fill("Zebra crossing");
  await results(page).first().click();
  await editor(page).getByRole("textbox", { name: "Title" }).fill("Giraffe crossing");
  await search(page).fill("giraffe");
  await expect(results(page)).toHaveCount(1);
});

test("a blank story says so, and Notes without words shows the notes", async ({ page }) => {
  await openBlank(page);
  await search(page).click();
  await expect(searching(page)).toContainText("Type to search everything you wrote");
  await search(page).fill("anything");
  await expect(searching(page).getByText("Nothing found.")).toBeVisible();
  await searchIn(page, "Notes").click();
  await button(page, "Clear search").click();
  await expect(searching(page)).toContainText("No notes yet.");
});

test("Notes lists every note without a word typed", async ({ page }) => {
  await openScenes(page, zebras());
  await search(page).click();
  await searchIn(page, "Notes").click();
  await expectSaid(page, "1 note.");
  await expect(results(page)).toHaveText([/“stripes”.*Zebra note/, /Filter and sort notes/]);
  await searchIn(page, "Ideas").click();
  await search(page).fill("crossing");
  await expect(searching(page).getByText("Nothing in Ideas. 1 elsewhere.")).toBeVisible();
});

test("a long list is cut, and more of it can be asked for", async ({ page }) => {
  const story = example();
  const [scene] = story.scenes;
  const scenes = Array.from({ length: 120 }, (_, i) => ({
    ...scene,
    id: `s${i}`,
    title: `Owl ${i}`,
  }));
  await openScenes(page, { ...story, scenes });
  await search(page).fill("owl");
  await expect(results(page)).toHaveCount(5);
  await results(page).filter({ hasText: "Show all 120 in Scenes" }).click();
  await expect(search(page)).toBeFocused();
  await expect(results(page)).toHaveCount(51);
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("Enter");
  await expect(results(page)).toHaveCount(101);
});

for (const width of [390, 320]) {
  test.describe(`on a phone ${width} wide`, () => {
    test.use({ hasTouch: true, isMobile: true, viewport: { width, height: 700 } });

    test("the list fits below the field, and taps do everything", async ({ page }) => {
      await openScenes(page, zebras());
      await search(page).tap();
      await search(page).fill("zebra");
      await expect(results(page).first()).toBeVisible();
      const box = await searching(page).boundingBox();
      const list = await searching(page).getByRole("listbox").boundingBox();
      const input = await search(page).boundingBox();
      if (!box || !list || !input) throw new Error("It isn't there.");
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
      expect(list.y).toBeGreaterThanOrEqual(input.y + input.height);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await expectAccessible(page);
      await searchIn(page, "Scenes").tap();
      await results(page).first().tap();
      await expect(editor(page)).toBeVisible();
    });
  });
}

test("the list can be read in every skin", async ({ page }) => {
  test.slow();
  await openScenes(page, zebras());
  for (const skin of SKIN_NAMES) {
    // One page has one skin at a time.
    /* oxlint-disable no-await-in-loop */
    await choose(page, skin);
    await search(page).fill("zebra");
    await expect(results(page).first()).toBeVisible();
    await page.keyboard.press("ArrowDown");
    await test.step(skin, () => expectAccessible(page));
    await page.keyboard.press("Escape");
    /* oxlint-enable no-await-in-loop */
  }
});

test("commands are found after the story, and do what their buttons do", async ({ page }) => {
  await openScenes(page, zebras());
  await view(page, "Scenes").click();
  const run = async (words: string, name: RegExp) => {
    await search(page).fill(words);
    await expect(search(page)).toHaveValue(words);
    await results(page).filter({ hasText: name }).click();
  };
  await run("tags", /^Tags View$/);
  await expect(view(page, "Tags")).toHaveAttribute("aria-selected", "true");
  await expect(view(page, "Tags")).toBeFocused();

  // A window gives the focus back to where the author was before the search.
  await run("export", /^Export Markdown Menu$/);
  await expect(page.getByRole("dialog", { name: "Export Markdown" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(view(page, "Tags")).toBeFocused();

  for (const [name, id] of [
    ["Jotter", "jotter"],
    ["Stamps", "stamps"],
    ["Scene Inspector", "edit-scene"],
  ] as const) {
    // The second time it is open already, and stays so.
    for (let i = 0; i < 2; i += 1) {
      await run(name, new RegExp(`^${name} Window$`));
      await expect
        .poll(() =>
          page.evaluate(() =>
            document.activeElement?.closest("[data-window]")?.getAttribute("data-window"),
          ),
        )
        .toBe(id);
    }
  }
  await run("library", /^Tag library Window$/);
  await expect(page.getByRole("dialog", { name: "Tag library" })).toBeVisible();
  await page.keyboard.press("Escape");

  const chooser = page.waitForEvent("filechooser", { timeout: 20_000 });
  await run("load", /^Load story Menu$/);
  await chooser;

  // Each of the two does its own.
  await run("download", /^Download story Menu$/);
  await page
    .getByRole("dialog", { name: "No changes since your last file" })
    .getByRole("button", { name: "Cancel" })
    .click();
  await run("save story", /^Save story Menu$/);
  await expectSaid(page, "in My Stories on this browser.");
});

test("Undo is a command while there is something to undo, and says what it did", async ({
  page,
}) => {
  await openScenes(page, zebras());
  await search(page).fill("undo");
  await expect(searching(page).getByText("Nothing found.")).toBeVisible();
  await search(page).fill("Zebra crossing");
  await results(page).first().click();
  await editor(page).getByRole("textbox", { name: "Title" }).fill("Giraffe crossing");
  await search(page).fill("redo");
  await expect(searching(page).getByText("Nothing found.")).toBeVisible();
  await search(page).fill("undo");
  await expect(results(page)).toHaveText(["Undo Menu"]);
  await page.keyboard.press("Enter");
  await expectSaid(page, /^Undone\./);
  await search(page).fill("redo");
  await expect(results(page)).toHaveText(["Redo Menu"]);
});

test("Undo from the search leaves the focus on the view when what had it is gone", async ({
  page,
}) => {
  await openScenes(page, zebras());
  await button(page, "Add a chapter").click();
  await page.keyboard.type("Moth");
  await page.keyboard.press("Enter");
  await chooseChapters(page, "Moth");
  await button(page, "Menu of Moth").focus();
  await page.keyboard.press("ControlOrMeta+k");
  await page.keyboard.type("undo");
  await page.keyboard.press("Enter");
  await expect(chapterChooser(page)).toHaveAccessibleName("Chapters: All");
  await expect(view(page, "Scenes")).toBeFocused();
});

for (const skin of ["Paper", "Neon"]) {
  test(`a setting is found by what it offers, and is opened and not changed, in ${skin}`, async ({
    page,
  }) => {
    await openBlank(page);
    await choose(page, skin);
    await view(page, "Ideas").click();
    await page.keyboard.press("ControlOrMeta+k");
    await searchIn(page, "Commands").click();
    await expectSaid(page, /^\d+ commands\.$/);
    await expect(results(page).first()).toContainText("View");
    await expectAccessible(page);

    const settings = page.getByRole("dialog", { name: "System settings" });
    const chosen = settings.getByRole("radio", { name: skin, exact: true });
    await search(page).fill("neon");
    await expect(results(page)).toHaveCount(1);
    await expect(settings).toHaveCount(0);
    await page.keyboard.press("Enter");
    await expect(chosen).toBeFocused();
    await expect(chosen).toBeChecked();
    await page.keyboard.press("Escape");
    await expect(view(page, "Ideas")).toBeFocused();

    await search(page).fill("pointers");
    await page.keyboard.press("Enter");
    await expect(settings.getByRole("switch", { name: "Themed pointers" })).toBeFocused();
    await page.keyboard.press("Escape");
    await search(page).fill("enable guided");
    await page.keyboard.press("Enter");
    await expect(settings.getByRole("switch", { name: "Enable guided tours" })).toBeFocused();
    await page.keyboard.press("Escape");
    await search(page).fill("reset guided");
    await page.keyboard.press("Enter");
    await expect(settings.getByRole("button", { name: "Reset guided tours" })).toBeFocused();
    await page.keyboard.press("Escape");
    await search(page).fill("dock new");
    await page.keyboard.press("Enter");
    await expect(settings.getByRole("switch", { name: "Dock new Inspectors" })).toBeFocused();
    await page.keyboard.press("Escape");
    await search(page).fill("several");
    await page.keyboard.press("Enter");
    await expect(settings.getByRole("switch", { name: "Allow several Inspectors" })).toBeFocused();
  });
}
