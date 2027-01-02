import { expect, test, type Locator, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { button } from "./byName.ts";
import { openScenes } from "./scenes.ts";
import { choose, colorful, SKIN_NAMES } from "./skins.ts";

const tags = (page: Page) => page.getByRole("region", { name: "Tags", exact: true });
const pill = (page: Page, name: string) =>
  tags(page).getByRole("listitem").filter({ hasText: name });

/** What breaks the one shape of a tag, or makes a part of it hard to use. Nothing, when all is well. */
const flaws = (tag: Locator): Promise<readonly string[]> =>
  tag.evaluate((whole) => {
    const corners = (each: Element) => getComputedStyle(each).borderRadius;
    const edges = whole.getBoundingClientRect();
    return [...whole.querySelectorAll("button")].flatMap((part) => {
      const style = getComputedStyle(part);
      const box = part.getBoundingClientRect();
      const ring = Number.parseFloat(style.outlineWidth) + Number.parseFloat(style.outlineOffset);
      const found = {
        "an edge": style.borderWidth !== "0px",
        "a shadow": style.boxShadow !== "none",
        "a ground":
          style.backgroundImage !== "none" || style.backgroundColor !== "rgba(0, 0, 0, 0)",
        // That of the tag can be read on its ground. A skin has its own for a pressed button.
        "another colour of the words": style.color !== getComputedStyle(whole).color,
        "other corners": corners(part) !== corners(whole),
        "too small": box.width < 36 || box.height < 36,
        "outside the tag":
          box.left < edges.left ||
          box.right > edges.right ||
          box.top < edges.top ||
          box.bottom > edges.bottom,
        "a focus that can't be seen":
          part.matches(":focus-visible") && (style.outlineStyle === "none" || ring > 0),
      };
      return Object.entries(found)
        .filter(([, isSo]) => isSo)
        .map(([flaw]) => `${part.textContent}: ${flaw}`);
    });
  });

test("a tag and its “×” are one shape in every skin, also while it asks", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 1300, height: 900 });
  await openScenes(page, colorful());
  const fear = pill(page, "Fear");
  const name = fear.getByRole("button", { name: /^Fear/ });
  const remove = fear.getByRole("button", { name: "Delete Fear from 2 scenes" });
  for (const skin of SKIN_NAMES) {
    await choose(page, skin);
    await page.mouse.move(1, 1);
    expect(await flaws(fear), skin).toEqual([]);
    await remove.hover();
    expect(await flaws(fear), `${skin}, pointed at`).toEqual([]);
    await name.focus();
    await page.keyboard.press("Tab");
    await expect(remove).toBeFocused();
    expect(await flaws(fear), `${skin}, with the focus`).toEqual([]);
    await page.keyboard.press("Enter");
    await expect(button(page, "delete?")).toBeFocused();
    expect(await flaws(fear), `${skin}, asking`).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(remove).toBeFocused();
    // One with a light ground and one with a dark one.
    for (const tag of [pill(page, "Kindness"), fear]) {
      const choice = tag.getByRole("button", { name: /^(Kindness|Fear)/ });
      await choice.press("Enter");
      await expect(choice).toHaveAttribute("aria-pressed", "true");
      expect(await flaws(tag), `${skin}, chosen`).toEqual([]);
    }
    await name.press("Enter");
    await expect(name).toHaveAttribute("aria-pressed", "false");
  }
});

// A zoom of 400% on a window of 1280 pixels is 320 wide.
for (const skin of ["Paper", "Windows NT 4"])
  test(`a long tag and a short one keep to one shape in a narrow window, in ${skin}`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 900 });
    const long = "The kindness of strangers who never say why they came to the house by the lake";
    const story = colorful();
    const named = story.tags.map((tag) =>
      tag.name === "Fear"
        ? { ...tag, name: long }
        : tag.name === "Hope"
          ? { ...tag, name: "Æ" }
          : tag,
    );
    await openScenes(page, { ...story, tags: named });
    await choose(page, skin);
    for (const name of [long, "Æ"]) {
      const tag = pill(page, name);
      await tag.scrollIntoViewIfNeeded();
      expect(await flaws(tag)).toEqual([]);
      const remove = tag.getByRole("button", { name: `Delete ${name} from 2 scenes` });
      await remove.press("Enter");
      await expect(tag.getByRole("button", { name: "delete?" })).toBeFocused();
      expect(await flaws(tag)).toEqual([]);
      const box = await tag.boundingBox();
      expect(box?.x).toBeGreaterThanOrEqual(0);
      expect((box?.x ?? 0) + (box?.width ?? 999)).toBeLessThanOrEqual(320);
      await page.keyboard.press("Escape");
    }
    await expectAccessible(page);
  });
