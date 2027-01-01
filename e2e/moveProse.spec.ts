import { expect, test, type Page } from "@playwright/test";
import { addNote } from "../src/model/passages.ts";
import { newStory, type Scene, type Story } from "../src/model/story.ts";
import { done } from "../src/testing/done.ts";
import { expectAccessible } from "./accessible.ts";
import { expectAutosaved } from "./autosaved.ts";
import { button } from "./byName.ts";
import { chooseInMenu, openKept } from "./open.ts";
import { jotter, notesIn } from "./jotterNotes.ts";

const book = (page: Page) => page.getByRole("article", { name: "The story" });
const main = (page: Page, name: string) =>
  book(page).getByRole("textbox", { name: `Main text of ${name}`, exact: true });
const lines = (page: Page, name: string) => main(page, name).locator("p");
const dialog = (page: Page) => page.getByRole("dialog");
const place = (page: Page, name: string | RegExp) => dialog(page).getByRole("radio", { name });

const FLIGHT = ["She runs. The clock strikes. She runs.", "The shoe stays.", "Nobody sees it."];

const scene = (id: string, title: string, text: readonly string[]): Scene => ({
  ...{ id, chapter: "ball", title, prompt: "", precis: "" },
  text: text.map((line) => `<p>${line}</p>`).join(""),
  ...{ notes: "", tags: [], color: null, stamps: [], importance: 2, target: null, angle: null },
});

function example(): Story {
  const story: Story = {
    ...newStory("Cinder"),
    chapters: [{ id: "ball", title: "Ball", color: null }],
    scenes: [
      scene("ash", "Ash", ["She sweeps."]),
      scene("flight", "The flight", FLIGHT),
      scene("search", "The search", ["He looks."]),
    ],
  };
  return done(
    addNote(story, "flight", "text", {
      words: "shoe",
      highlighted: (id) => story.scenes[1].text.replace("shoe", `<mark data-n="${id}">shoe</mark>`),
    }),
  ).story;
}

async function open(page: Page, width = 1300) {
  await page.clock.install();
  await page.setViewportSize({ width, height: 900 });
  await openKept(page, example());
  await page.getByRole("tab", { name: "Text", exact: true }).click();
  await expect(book(page).locator("[data-note]")).toHaveText(["shoe"]);
}

/** Selects from one place in a paragraph of The flight to another, by letters. */
async function select(page: Page, from: readonly [number, number], to: readonly [number, number]) {
  await main(page, "The flight").focus();
  await main(page, "The flight").evaluate(
    (field, [start, end]) => {
      const point = ([line, letter]: readonly [number, number]) => {
        const words = document.createTreeWalker(
          field.querySelectorAll("p")[line],
          NodeFilter.SHOW_TEXT,
          (node) =>
            node.parentElement?.closest("sup")
              ? NodeFilter.FILTER_REJECT
              : NodeFilter.FILTER_ACCEPT,
        );
        let left = letter;
        for (let node = words.nextNode(); node; node = words.nextNode()) {
          const { length } = node.textContent ?? "";
          if (left <= length) return [node, left] as const;
          left -= length;
        }
        throw new Error("not that long");
      };
      getSelection()?.setBaseAndExtent(...point(start), ...point(end));
    },
    [from, to] as const,
  );
}

const ask = (page: Page) => button(page, "Move to…").press("Enter");

test("a sentence goes to the previous scene with the keys, and one Undo brings it back", async ({
  page,
}) => {
  await open(page);
  // The second of two sentences with the same words.
  await select(page, [0, 29], [0, 38]);
  await ask(page);
  await expect(dialog(page)).toHaveAccessibleName("Move 2 words");
  await expect(place(page, "The start of this scene")).toBeFocused();
  await expectAccessible(page);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(place(page, "The end of the previous scene, “Ash”")).toBeChecked();
  await page.keyboard.press("Enter");
  await expect(lines(page, "Ash")).toHaveText(["She sweeps.", "She runs."]);
  await expect(lines(page, "The flight").first()).toHaveText("She runs. The clock strikes.");
  await expect(
    page.getByText("2 words moved to the end of “Ash”. Undo brings them back."),
  ).toBeAttached();
  await expect(page.getByRole("heading", { name: "The flight", exact: true })).toBeFocused();

  await page.keyboard.press("ControlOrMeta+z");
  await expect(lines(page, "Ash")).toHaveText(["She sweeps."]);
  await expect(lines(page, "The flight")).toHaveText(FLIGHT);
  await page.keyboard.press("ControlOrMeta+Shift+z");
  await expect(lines(page, "Ash")).toHaveText(["She sweeps.", "She runs."]);
  await page.clock.runFor(1000);
  await expectAutosaved(page);
  await page.reload();
  await expect(lines(page, "Ash")).toHaveText(["She sweeps.", "She runs."]);
  await expect(lines(page, "The flight").first()).toHaveText("She runs. The clock strikes.");
});

test("paragraphs take their note to a new unplaced scene, and the Jotter says why it can’t", async ({
  page,
}) => {
  await open(page);
  await select(page, [1, 0], [2, 15]);
  await ask(page);
  await expect(place(page, /^A new note on this scene, in the Jotter/)).toBeDisabled();
  await expect(dialog(page)).toContainText(
    "It can’t hold the note on “shoe” on these words. A new unplaced scene can",
  );
  await expect(place(page, /^The end of this scene/)).toBeDisabled();
  await place(page, /^A new unplaced scene/).check();
  await button(page, "Move").click();
  await expect(lines(page, "The flight")).toHaveText([FLIGHT[0]]);
  await expect(page.getByText("1 unplaced scene isn’t part of it")).toBeVisible();

  await page.getByRole("tab", { name: "Ideas", exact: true }).click();
  const card = page.getByRole("region", { name: "Board" }).getByRole("button", { name: /shoe/ });
  await expect(card).toHaveCount(1);
  await expect(card).toContainText("¶ New Card");
  await chooseInMenu(page, "Undo");
  await expect(card).toContainText("¶ The flight");
  await page.getByRole("tab", { name: "Text", exact: true }).click();
  await expect(lines(page, "The flight")).toHaveText(FLIGHT);
  await expect(page.getByText(/unplaced scene/)).toHaveCount(0);
});

test("a selection that cuts through a note says so, and Escape goes back to the words", async ({
  page,
}) => {
  await open(page);
  await select(page, [1, 0], [1, 6]);
  await ask(page);
  await expect(dialog(page)).toContainText(
    "The selection cuts through the passage of the note on “shoe”.",
  );
  await expectAccessible(page);
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toHaveCount(0);
  await expect(main(page, "The flight")).toBeFocused();
  await expect(lines(page, "The flight")).toHaveText(FLIGHT);
  await expect(page.getByText("2 selected")).toBeVisible();
});

test("without words it says to select some", async ({ page }) => {
  await open(page);
  await main(page, "The flight").focus();
  await ask(page);
  await expect(page.getByText("Highlight some text first")).toBeVisible();
  await expect(dialog(page)).toHaveCount(0);
});

test("cut words become a note of their own in the Jotter", async ({ page }) => {
  await open(page);
  await select(page, [2, 0], [2, 15]);
  await ask(page);
  await place(page, "A new note on this scene, in the Jotter").check();
  await button(page, "Move").click();
  await expect(lines(page, "The flight")).toHaveText(FLIGHT.slice(0, 2));
  await page.getByRole("button", { name: "Jotter", exact: true }).click();
  await expect(notesIn(jotter(page))).toHaveText("Nobody sees it.");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 320, height: 700 }, hasTouch: true, isMobile: true });

  test("another scene is chosen with taps, and everything fits", async ({ page }) => {
    await open(page, 320);
    await select(page, [2, 0], [2, 15]);
    await button(page, "Move to…").tap();
    await place(page, "Another scene").tap();
    await dialog(page).getByRole("combobox", { name: "Scene" }).selectOption("The search");
    await dialog(page)
      .getByRole("combobox", { name: "Position" })
      .selectOption("At the start of its text");
    await expectAccessible(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      320,
    );
    await button(page, "Move").tap();
    await expect(lines(page, "The search")).toHaveText(["Nobody sees it.", "He looks."]);
  });
});
