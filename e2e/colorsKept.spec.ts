import { readFile } from "node:fs/promises";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { addIdea, editIdea } from "../src/model/ideas.ts";
import { addNote } from "../src/model/passages.ts";
import type { Story } from "../src/model/story.ts";
import { writeStory } from "../src/storage/writeStory.ts";
import { done } from "../src/testing/done.ts";
import { expectAccessible } from "./accessible.ts";
import { inspectIdea } from "./inspector.ts";
import { chooseInMenu, expectCan, undoAll } from "./open.ts";
import { pick, picker } from "./picker.ts";
import { example, openScenes } from "./scenes.ts";
import { view } from "./skins.ts";
import { openTag } from "./tagType.ts";

const button = (within: Page | Locator, name: string) =>
  within.getByRole("button", { name, exact: true });

const TEXT =
  '<p>The <span style="color:#c0392b">first bell</span> rings. ' +
  '<span style="background-color:#ffe08a">Nobody</span> hears it.</p>';

/** A colour on each thing that can have one, also some that no palette has. */
function coloured(): Story {
  const story = example();
  const noted = done(
    addNote(
      {
        ...story,
        chapters: story.chapters.map((each) =>
          each.id === "carrival" ? { ...each, color: "#c8dcf5" } : each,
        ),
        scenes: story.scenes.map((each) =>
          each.id === "sash" ? { ...each, color: "#abcdef", text: TEXT } : each,
        ),
        tags: [
          {
            ...{ id: "tmara", type: "character", name: "Mara", color: "#123456", icon: "" },
            ...{ description: "", otherNames: [], notes: "" },
          },
        ],
      },
      "sash",
      "text",
      {
        words: "hears",
        highlighted: (id) => TEXT.replace("hears", `<mark data-n="${id}">hears</mark>`),
      },
    ),
  );
  const named = done(editIdea(noted.story, noted.thing.id, { text: "<p>Who?</p>" })).story;
  const { story: all, thing: card } = done(
    addIdea(named, "A mill", "location", { x: 300, y: 200 }),
  );
  return {
    ...all,
    ideas: all.ideas.map((each) => ({
      ...each,
      color: each.id === card.id ? "#fedcba" : "#bada55",
    })),
  };
}

async function file(page: Page, isUnchanged = false): Promise<string> {
  const download = page.waitForEvent("download");
  await chooseInMenu(page, "Download story");
  if (isUnchanged) await button(page, "Download anyway").click();
  return readFile(await (await download).path(), "utf8");
}

test("a story keeps every colour through its file, each small picker, and Undo", async ({
  page,
}) => {
  test.slow();
  await page.setViewportSize({ width: 1500, height: 1000 });
  const story = coloured();
  await openScenes(page, story);
  const before = await file(page, true);
  expect(before).toBe(writeStory(story));

  /** Takes the colour away, and looks that nothing but the small picker opened for it. */
  async function clear(opener: Locator, name: string, none: string) {
    await opener.click();
    await expect(picker(page, name)).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(1);
    await expect(page.getByRole("dialog").getByRole("tab")).toHaveCount(0);
    await pick(page, name, none);
  }

  await page.getByRole("row", { name: "Ash", exact: true }).press("Enter");
  const scene = page.getByRole("region", { name: "Scene Inspector" });
  await clear(
    scene.getByRole("button", { name: "Colour of this scene" }),
    "Colour of Ash",
    "Automatic colour",
  );
  await button(page, "Close Scene Inspector").click();
  await clear(button(page, "Colour of Arrival"), "Colour of Arrival", "No colour");

  await view(page, "Tags").click();
  await openTag(page, "Mara");
  await clear(
    page.getByRole("region", { name: "Tag Inspector" }).getByRole("button", { name: /^Colour: / }),
    "Colour of Mara",
    "Colour of its type",
  );
  await button(page, "Close Tag Inspector").click();

  await view(page, "Ideas").click();
  await inspectIdea(page, page.locator(".react-flow__node").filter({ hasText: "A mill" }));
  await clear(
    page.getByRole("region", { name: "Idea Inspector" }).getByRole("button", { name: /^Colour/ }),
    "Colour of A mill",
    "Automatic colour",
  );
  await button(page, "Close Idea Inspector").click();

  await view(page, "Text").click();
  await page.getByRole("button", { name: /^Note 1 on/ }).click();
  await clear(button(page, "Colour of the note on “hears”"), "Colour of Who?", "Automatic colour");
  const text = page.getByRole("textbox", { name: "Main text of Ash", exact: true });
  const tools = page.getByRole("toolbar", { name: "Format of Main text of Ash", exact: true });
  await text.getByText("first bell").dblclick();
  await page.keyboard.press("ControlOrMeta+a");
  await clear(button(tools, "Text colour"), "Text colour of the selected words", "Default");
  await clear(button(tools, "Highlight"), "Highlight of the selected words", "No highlight");
  await expectAccessible(page);

  const without = await file(page);
  for (const color of [
    "#abcdef",
    "#c8dcf5",
    "#123456",
    "#fedcba",
    "#bada55",
    "#c0392b",
    "#ffe08a",
  ]) {
    expect(before).toContain(color);
    expect(without).not.toContain(color);
  }
  // The words and the note are as they were.
  expect(without).toContain("hears</mark>");

  await undoAll(page);
  await expectCan(page, "Undo", false);
  expect(await file(page)).toBe(before);
});
