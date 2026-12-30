import { expect, test, type Page } from "@playwright/test";
import type { Color, Idea, Story } from "../src/model/story.ts";
import { LABELS } from "../src/theme/palettes.ts";
import { expectAccessible } from "./accessible.ts";
import { button } from "./byName.ts";
import { example, openScenes } from "./scenes.ts";

test.use({ viewport: { width: 1300, height: 900 } });

const colorOf = (name: string) => LABELS.colors.find((each) => each.name === name)?.color ?? null;

/** Ash is red, Storm is teal and the idea about a coach is blue. Nothing else has a colour. */
function colored(): Story {
  const story = example();
  const idea = (id: string, text: string, color: Color | null): Idea => ({
    ...{ id, text, color, type: "event", x: 0, y: 0, where: "board", reason: "" },
    ...{ drawing: "", tags: [], became: [], about: null },
  });
  return {
    ...story,
    ideas: [idea("icoach", "A coach", colorOf("Blue")), idea("imice", "Mice", null)],
    chapters: story.chapters.map((chapter) =>
      chapter.id === "cstorm" ? { ...chapter, color: colorOf("Teal") } : chapter,
    ),
    scenes: story.scenes.map((scene) =>
      scene.id === "sash" ? { ...scene, color: colorOf("Red") } : scene,
    ),
  };
}

const view = (page: Page, name: string) =>
  page.getByRole("tab", { name, exact: true }).press("Enter");

test("the colour of a scene, a chapter and an idea is also there in words", async ({ page }) => {
  await openScenes(page, colored());
  const row = (name: string) => page.getByRole("row", { name, exact: true });
  await expect(row("Ash")).toHaveAccessibleDescription("1 of 2 in Arrival. Coloured Red");
  await expect(row("Snow")).toHaveAccessibleDescription("2 of 2 in Arrival");
  await expect(button(page, "2. Storm: go to this chapter")).toHaveAccessibleDescription(
    "2. Storm. Coloured Teal",
  );
  await expect(button(page, "Colour of Storm")).toHaveAccessibleDescription(
    "Colour of Storm. Coloured Teal",
  );
  await expectAccessible(page);

  await button(page, "Detail").press("Enter");
  await expect(page.getByRole("article", { name: "Ash" })).toHaveAccessibleDescription(
    "1 of 2 in Arrival. Coloured Red",
  );
  await expect(button(page, "Colour of Ash")).toHaveAccessibleDescription(
    "Colour of Ash. Coloured Red",
  );
  await button(page, "List").press("Enter");
  await expect(page.getByRole("option", { name: "Ash" })).toHaveAccessibleDescription(
    "1 of 2 in Arrival. Coloured Red",
  );

  await view(page, "Ideas");
  await expect(page.getByRole("button", { name: /^A coach/ }).first()).toHaveAccessibleDescription(
    /^Coloured Blue\. Not linked\./,
  );
  await expect(page.getByRole("button", { name: /^Mice/ }).first()).toHaveAccessibleDescription(
    /^Not linked\./,
  );

  await view(page, "Wheel");
  await expect(page.getByRole("option", { name: "Ash", exact: true })).toHaveAccessibleDescription(
    /1 of 2 in Arrival\. Coloured Red/,
  );
  await expect(
    page.getByRole("button", { name: "Storm", exact: true }).first(),
  ).toHaveAccessibleDescription(/Coloured Teal/);
  await expectAccessible(page);
});
