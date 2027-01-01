import { chip, filterBy } from "./filters.ts";
import { asideOptions, toMargin, chooseIn, optionsOf } from "./inspector.ts";
import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import { FIRST_HUB } from "../src/model/hub.ts";
import { editSynopsis, type Story } from "../src/model/story.ts";
import { addNote } from "../src/model/passages.ts";
import { done } from "../src/testing/done.ts";
import { GUIDES } from "../src/guides.ts";
import { GUIDE_IDS } from "../src/model/guide.ts";
import { choosePlace } from "./autosaved.ts";
import { button, expectSaid } from "./byName.ts";
import { chooseGuidance, closeGuidance, guidance, openGuidance } from "./guidance.ts";
import { chooseInMenu, expectCan } from "./open.ts";
import { books, showMyStories, trash } from "./myStories.ts";
import { openScenes } from "./scenes.ts";
import { choose, colorful, throughScreens, view } from "./skins.ts";
import { chooseInText, placeNotes } from "./textOptions.ts";
import { chooseLayout, chooseOption, chooseSize } from "./wheelBar.ts";

// The rule is in doc/spec/common-rules.md, "Settings and views".

type Try = (page: Page) => Promise<void>;

/** Presses a switch and presses it again. */
const twice =
  (name: string, tab: string): Try =>
  async (page) => {
    await view(page, tab).click();
    await button(page, name).click();
    await button(page, name).click();
  };

/** Its own step for Undo, since the choice is saved in the story. */
const chooseGuideNow = chooseGuidance;

/** Every setting. A new one gets a line here. */
const SETTINGS: readonly (readonly [string, Try])[] = [
  ["another skin", (page) => choose(page, "Neon")],
  [
    "the margin notes as a floating list and one in its own window, and back",
    async (page) => {
      await view(page, "Text").click();
      await placeNotes(page, "Floating");
      await toMargin(page);
      await page.getByRole("button", { name: /^Note 1 on/ }).click();
      await button(page, "Detach note on “e”").click();
      await toMargin(page);
      // The list of a scene in a dock, in every view.
      await page.evaluate(() => window.scrollTo(0, 0));
      await placeNotes(page, "Floating");
      for (const option of ["Dock left", "Keep across tabs", "Follow selection"])
        await chooseIn(asideOptions(page), option);
      await view(page, "Scenes").click();
      await toMargin(page);
      await view(page, "Text").click();
      // The bar with its buttons hides after scrolling down.
      await page.evaluate(() => window.scrollTo(0, 0));
    },
  ],
  [
    "looking for words in Text, without replacing any",
    async (page) => {
      await view(page, "Text").click();
      await button(page, "Find and Replace").click();
      const panel = page.getByRole("region", { name: "Find and Replace" });
      await panel.getByLabel("Find", { exact: true }).fill("e");
      await panel.getByLabel("Replace with").fill("x");
      await button(page, "Next").click();
      for (const box of await panel.getByRole("group").getByRole("checkbox").all())
        await box.click();
      await button(page, "Close Find and Replace").click();
    },
  ],
  [
    "the computer’s own pointers",
    async (page) => {
      await chooseInMenu(page, "System settings");
      await page.getByRole("switch", { name: "Themed pointers" }).click();
      await page.keyboard.press("Escape");
    },
  ],
  [
    "the guided tours",
    async (page) => {
      await chooseInMenu(page, "System settings");
      await page.getByRole("switch", { name: "Enable guided tours" }).click();
      await button(page, "Reset guided tours").click();
      await page.keyboard.press("Escape");
    },
  ],
  [
    "one Inspector, and several again",
    async (page) => {
      await chooseInMenu(page, "System settings");
      const several = page.getByRole("switch", { name: "Allow several Inspectors" });
      await several.click();
      await expect(several).not.toBeChecked();
      await several.click();
      await page.keyboard.press("Escape");
    },
  ],
  [
    "the figures of the story, following nothing and kept across tabs",
    async (page) => {
      await page.getByRole("heading", { level: 1 }).click({ button: "right" });
      await page.getByRole("menuitem", { name: "Get Info", exact: true }).click();
      await chooseIn(optionsOf(page), "Keep across tabs");
      await button(page, "Close Story info").click();
    },
  ],
  [
    "where Inspectors open",
    async (page) => {
      await chooseInMenu(page, "System settings");
      await page.getByRole("switch", { name: "Dock new Inspectors" }).click();
      await page.getByRole("radio", { name: "Left", exact: true }).check();
      await button(page, "Restore defaults for Inspectors").click();
      await page.keyboard.press("Escape");
    },
  ],
  [
    "the reminder to save",
    async (page) => {
      await chooseInMenu(page, "System settings");
      await page.getByRole("switch", { name: "Remind me to save" }).click();
      await page.keyboard.press("Escape");
    },
  ],
  [
    "the skin that follows the device",
    async (page) => {
      await chooseInMenu(page, "System settings");
      for (const name of ["System", "Paper"])
        await page.getByRole("radio", { name, exact: true }).check();
      await page.keyboard.press("Escape");
    },
  ],
  [
    "whether diagnostics are sent",
    async (page) => {
      await chooseInMenu(page, "System settings");
      const diagnostics = page.getByRole("switch", { name: "Send diagnostics to Sentry" });
      await diagnostics.click();
      await diagnostics.click();
      await page.keyboard.press("Escape");
    },
  ],
  [
    "where copies are kept",
    async (page) => {
      for (const place of ["Off", "This tab only", "Save in this browser"])
        await choosePlace(page, place);
    },
  ],
  [
    "saving a version",
    async (page) => {
      await chooseInMenu(page, "Save story");
      await expectSaid(page, "in My Stories on this browser.");
    },
  ],
  [
    "looking at the stories in this browser",
    async (page) => {
      await showMyStories(page);
      await books(page)
        .first()
        .getByRole("button", { name: /^More for / })
        .click();
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
    },
  ],
  [
    "looking into Trash",
    async (page) => {
      await showMyStories(page);
      await button(page, "Trash (0)").click();
      await expect(trash(page)).toContainText("Trash is empty.");
      await page.keyboard.press("Escape");
      await page.keyboard.press("Escape");
    },
  ],
  [
    "the scenes as a storyboard",
    async (page) => {
      await view(page, "Scenes").click();
      await button(page, "Storyboard").click();
      await button(page, "Next scene").click();
      await button(page, "Overview").click();
    },
  ],
  ["the contents beside the text", twice("Contents", "Text")],
  [
    "what shows beside the prose in Text",
    async (page) => {
      await view(page, "Text").click();
      for (const name of ["Show précis", "Show margin notes", "Prose only"]) {
        await chooseInText(page, name);
        await chooseInText(page, name);
      }
    },
  ],
  [
    "looking at what merging tags would give",
    async (page) => {
      await view(page, "Tags").click();
      await page.locator("button[data-tag]:not([data-tag='new'])").first().dblclick();
      await button(page, "Merge with other tags…").click();
      const merging = page.getByRole("dialog", { name: "Merge tags" });
      await merging.getByRole("checkbox", { checked: false }).first().check();
      await merging.getByRole("button", { name: "Cancel" }).click();
      await button(page, "Close Tag Inspector").click();
    },
  ],
  [
    "looking at an idea in its Inspector",
    async (page) => {
      await view(page, "Ideas").click();
      await page.locator(".react-flow__node").first().dblclick();
      await button(page, "Marker").click();
      await button(page, "Close Idea Inspector").click();
    },
  ],
  [
    "folding the linked ideas of a scene",
    async (page) => {
      await view(page, "Scenes").click();
      await page.locator("[data-scene]").first().dblclick();
      await page.getByRole("button", { name: /^Linked ideas/ }).click();
      await page.getByRole("button", { name: /^Linked ideas/ }).click();
      await button(page, "Close Scene Inspector").click();
    },
  ],
  [
    "an Inspector that follows the selection",
    async (page) => {
      await view(page, "Tags").click();
      const tags = page.locator("button[data-tag]:not([data-tag='new'])");
      await tags.first().dblclick();
      await chooseIn(optionsOf(page, "Tag Inspector"), "Follow selection", "click");
      await tags.last().click();
      await chooseIn(optionsOf(page, "Tag Inspector"), "Follow selection", "click");
      await button(page, "Close Tag Inspector").click();
    },
  ],
  [
    "a second Inspector on one tag",
    async (page) => {
      await view(page, "Tags").click();
      await page.locator("button[data-tag]:not([data-tag='new'])").first().dblclick();
      await chooseIn(optionsOf(page, "Tag Inspector"), "Open another Inspector", "click");
      await page.getByRole("button", { name: /^Close Tag Inspector: .*\(2\)$/ }).click();
      await button(page, "Close Tag Inspector").click();
    },
  ],
  [
    "taking scenes out of the selection in the list of the Wheel",
    async (page) => {
      await page.setViewportSize({ width: 320, height: 700 });
      await view(page, "Wheel").click();
      await page.locator('main [data-scene][tabindex="0"]').focus();
      await page.keyboard.press("ArrowRight");
      await page.keyboard.press("Shift+ArrowRight");
      await page.keyboard.press("Shift+ArrowRight");
      await page.keyboard.press("Shift+ArrowRight");
      await button(page, "4 scenes selected").press("Enter");
      const row = page
        .getByRole("dialog", { name: "Selected scenes" })
        .getByRole("button", { name: /^Deselect/ });
      await expect(row).toHaveCount(4);
      await row.first().press("Enter");
      await expect(row).toHaveCount(3);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
      await page.setViewportSize({ width: 1280, height: 720 });
    },
  ],
  [
    "where the Jotter stands",
    async (page) => {
      const options = page.getByRole("button", { name: "Options: Jotter" });
      await view(page, "Scenes").click();
      await button(page, "Jotter").click();
      await chooseIn(options, "Dock left", "click");
      await chooseIn(options, "Keep across tabs", "click");
      await chooseIn(options, "Collapse", "click");
      await chooseIn(options, "Float", "click");
      await button(page, "Close Jotter").click();
    },
  ],
  [
    "where Stamps stands, with a stamp in hand",
    async (page) => {
      const options = page.getByRole("button", { name: "Options: Stamps" });
      await view(page, "Scenes").click();
      await button(page, "Stamps").click();
      await button(page, "Star").click();
      await chooseIn(options, "Dock left", "click");
      await chooseIn(options, "Keep across tabs", "click");
      await chooseIn(options, "Collapse", "click");
      await chooseIn(options, "Float", "click");
      await button(page, "Close Stamps").click();
    },
  ],
  [
    "keeping an Inspector across tabs",
    async (page) => {
      await view(page, "Tags").click();
      await page.locator("button[data-tag]:not([data-tag='new'])").first().dblclick();
      await chooseIn(optionsOf(page, "Tag Inspector"), "Keep across tabs", "click");
      await view(page, "Scenes").click();
      await chooseIn(optionsOf(page, "Tag Inspector"), "Keep across tabs", "click");
      await button(page, "Close Tag Inspector").click();
    },
  ],
  [
    "another layout of the wheel",
    async (page) => {
      await view(page, "Wheel").click();
      await chooseLayout(page, "By chapter");
      await chooseOption(page, "Arrangement", "Continuum");
      await chooseLayout(page, "Book");
    },
  ],
  [
    "the rotation controls of the wheel hidden, and shown again",
    async (page) => {
      await view(page, "Wheel").click();
      await button(page, "Hide rotation controls").click();
      await button(page, "View options").click();
      await page.getByRole("switch", { name: "Show rotation controls" }).click();
      await page.keyboard.press("Escape");
    },
  ],
  [
    "the unplaced ring of the wheel hidden, and shown again",
    async (page) => {
      await view(page, "Wheel").click();
      await button(page, "View options").click();
      const ring = page.getByRole("switch", { name: "Show unplaced ring" });
      await ring.click();
      await ring.click();
      await page.keyboard.press("Escape");
    },
  ],
  [
    "another size of the scenes",
    async (page) => {
      await view(page, "Wheel").click();
      await chooseSize(page, "Target words");
      await chooseSize(page, "Equal");
    },
  ],
  [
    "the unit of a target that isn’t there",
    async (page) => {
      await view(page, "Setup").click();
      const unit = page.getByRole("combobox", { name: /^Unit of the target/ });
      await unit.selectOption("minutes");
      await unit.selectOption("words");
    },
  ],
  [
    "the filters of the tags in the library",
    async (page) => {
      await view(page, "Tags").click();
      await filterBy(page, "Type", /^Character, /);
      await filterBy(page, "Colour", /^Grey, /);
      await chip(page, "Type: Character").click();
      await filterBy(page, "Colour", "All colours");
    },
  ],
  [
    "the kinds of tags in Threads",
    async (page) => {
      await view(page, "Threads").click();
      await button(page, "Tag kind: All but Utility").click();
      await page.getByRole("checkbox", { name: /^Character, / }).check();
      await page.getByRole("checkbox", { name: "All kinds" }).check();
      await page.getByRole("checkbox", { name: "All but Utility" }).check();
      await page.keyboard.press("Escape");
    },
  ],
  [
    "putting the list of what is selected away, opening it again and clearing it",
    async (page) => {
      await view(page, "Threads").click();
      await page.locator("[data-scene-row] [data-scene]").first().click();
      await button(page, "Close Selected").click();
      await button(page, "1 scene selected").click();
      await page.getByRole("button", { name: /^Deselect / }).click();
      await page.locator("[data-scene-row] [data-scene]").first().click();
      await button(page, "Clear selection").click();
    },
  ],
  [
    "going from Threads to Encounters and back",
    async (page) => {
      await view(page, "Threads").click();
      await view(page, "Encounters").click();
      await view(page, "Threads").click();
    },
  ],
];

/** A story in which everything is filled in, also the words in the hub that an older version let the author change. */
function full(): Story {
  const story = editSynopsis(colorful(), "<p>A shoe is lost.</p>");
  const inner = ["Home", "Wish", "Leave", "Try", "Win", "Pay", "Back", "Free"];
  // For the margin of Text.
  const [{ id, text }] = story.scenes.filter(
    (scene) => scene.text !== "" && scene.chapter !== null,
  );
  const noted = done(
    addNote(story, id, "text", {
      words: "e",
      highlighted: (note) => text.replace(/e(?=[^<>]*<)/, `<mark data-n="${note}">e</mark>`),
    }),
  );
  // The first has the colour of its type, and so a label to filter by.
  const tags = noted.story.tags.map((tag, at) => (at === 0 ? { ...tag, color: null } : tag));
  return { ...noted.story, tags, hub: { ...FIRST_HUB, inner, hidden: ["outer"] } };
}

const title = (page: Page) => page.getByRole("textbox", { name: "Title of the story" });

const ideaBox = (page: Page) => page.getByRole("textbox", { name: "New idea" });

async function savedFile(page: Page, isUnchanged = false): Promise<string> {
  const download = page.waitForEvent("download");
  await chooseInMenu(page, "Download story");
  if (isUnchanged) await button(page, "Download anyway").click();
  return readFile(await (await download).path(), "utf8");
}

test("every setting and view leaves the story, its undo and what is unsaved as they are", async ({
  page,
}) => {
  test.slow();
  await openScenes(page, full());
  const before = await savedFile(page, true);
  await view(page, "Setup").click();
  await title(page).fill("Cinder and Ash");
  await title(page).blur();
  await chooseInMenu(page, "Undo");
  await chooseInMenu(page, "Redo");
  await view(page, "Ideas").click();
  await ideaBox(page).fill("A pumpkin that");

  for (const [name, change] of SETTINGS) {
    await test.step(name, async () => {
      await change(page);
      await expect(page).toHaveTitle("Plotty: Cinder and Ash");
      await expectCan(page, "Undo", true);
      await expectCan(page, "Redo", false);
    });
  }
  await throughScreens(page, async () => {});
  await view(page, "Ideas").click();
  await expect(ideaBox(page)).toHaveValue("A pumpkin that");

  // The last step is still the edit from before, so nothing in between was one.
  await chooseInMenu(page, "Undo");
  await expect(page).toHaveTitle("Plotty: Cinder");
  await choose(page, "Paper");
  await chooseInMenu(page, "Redo");
  const after = await savedFile(page);
  expect(after).toContain('"Cinder and Ash"');
  expect(after.replace('"Cinder and Ash"', '"Cinder"')).toBe(before);
});

test("the words of an idea that isn’t added yet don’t go into another story", async ({ page }) => {
  await openScenes(page);
  await view(page, "Ideas").click();
  await ideaBox(page).fill("A pumpkin that");
  await chooseInMenu(page, "New story");
  await page.getByRole("dialog", { name: "New story" }).getByRole("radio").first().check();
  await button(page, "Create story").click();
  await view(page, "Ideas").click();
  await expect(ideaBox(page)).toHaveValue("");
});

test("a guide changes nothing in the story but itself, and Undo goes on to earlier work", async ({
  page,
}) => {
  await page.clock.install();
  await openScenes(page, full());
  const before = await savedFile(page, true);
  await view(page, "Setup").click();
  await title(page).fill("Cinder and Ash");
  await title(page).blur();
  await page.clock.runFor(1000);
  await view(page, "Ideas").click();
  await ideaBox(page).fill("A pumpkin that");

  const [circle, journey] = GUIDE_IDS.map((id) => GUIDES[id].name);
  for (const name of [circle, journey]) {
    // One choice after the other.
    /* oxlint-disable no-await-in-loop */
    await chooseGuideNow(page, name);
    await page.clock.runFor(1000);
    /* oxlint-enable no-await-in-loop */
  }
  const guided = await savedFile(page);
  expect(guided).toContain('  guide: "heros-journey",\n');
  const plain = (file: string) =>
    file.replace('"Cinder and Ash"', '"Cinder"').replace(/^ {2}guide: .*\n/m, "");
  expect(plain(guided)).toBe(before);

  await page.clock.runFor(5000);
  await page.reload();
  await openGuidance(page);
  await expect(guidance(page)).toHaveValue("heros-journey");
  await closeGuidance(page);
  await chooseGuideNow(page, "Off");
  await page.clock.runFor(1000);
  expect(plain(await savedFile(page))).toBe(before);
  await page.clock.runFor(5000);
  await page.reload();
  await openGuidance(page);
  await expect(guidance(page)).toHaveValue("");
});

test("Undo takes back a guide, and then the work before it", async ({ page }) => {
  await page.clock.install();
  await openScenes(page, full());
  await view(page, "Setup").click();
  await title(page).fill("Cinder and Ash");
  await title(page).blur();
  await page.clock.runFor(1000);
  await view(page, "Ideas").click();
  await ideaBox(page).fill("A pumpkin that");
  await chooseGuideNow(page, GUIDES["story-circle"].name);
  await page.clock.runFor(1000);
  await view(page, "Ideas").click();
  await expect(ideaBox(page)).toHaveValue("A pumpkin that");
  await chooseInMenu(page, "Undo");
  await expect(page).toHaveTitle("Plotty: Cinder and Ash");
  await chooseInMenu(page, "Undo");
  await expect(page).toHaveTitle("Plotty: Cinder");
});
