import { expect, test, type Page } from "@playwright/test";
import { addNoteOn } from "../src/model/ideas.ts";
import type { Story } from "../src/model/story.ts";
import { done } from "../src/testing/done.ts";
import { button } from "./byName.ts";
import { example, openScenes } from "./scenes.ts";
import { choose, SKIN_NAMES, view } from "./skins.ts";
import { chooseLayout } from "./wheelBar.ts";

/** Chapters and scenes with an idea, each once with a colour and once without. */
function lit(): Story {
  const places = [
    { kind: "chapter", id: "carrival" },
    { kind: "chapter", id: "cstorm" },
    { kind: "scene", id: "sash" },
    { kind: "scene", id: "srose" },
    { kind: "scene", id: "sfog" },
  ] as const;
  const story = places.reduce<Story>(
    (before, place) => done(addNoteOn(before, `About ${place.id}`, place)).story,
    example(),
  );
  const paint = <T extends { readonly id: string }>(
    parts: readonly T[],
    id: string,
    color: string,
  ) => parts.map((part) => (part.id === id ? { ...part, color } : part));
  return {
    ...story,
    chapters: paint(story.chapters, "cstorm", "#aed6f1"),
    scenes: paint(story.scenes, "srose", "#f5b7b1"),
  };
}

interface Sign {
  readonly what: string;
  readonly ratio: number;
}

/**
 * The contrast of each menu button of a chapter and each bulb on the page, as they are drawn: with
 * what shows through a ground that isn't solid, and the worst colour of a gradient. Pictures in the
 * ground aren't measured, nor are lines of a pixel or two that a skin draws along an edge.
 */
const measure = (page: Page): Promise<readonly Sign[]> =>
  page.evaluate(() => {
    type Color = readonly [number, number, number, number];
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const pen = canvas.getContext("2d", { willReadFrequently: true });
    if (!pen) throw new Error("There is nothing to draw on");
    const colorOf = (css: string): Color => {
      pen.clearRect(0, 0, 1, 1);
      pen.fillStyle = css;
      pen.fillRect(0, 0, 1, 1);
      const [r = 0, g = 0, b = 0, a = 0] = pen.getImageData(0, 0, 1, 1).data;
      return [r, g, b, a / 255];
    };
    const over = (top: Color, below: Color): Color => {
      const mix = (at: 0 | 1 | 2) => top[at] * top[3] + below[at] * (1 - top[3]);
      return [mix(0), mix(1), mix(2), 1];
    };
    const light = (color: Color): number => {
      const part = (at: 0 | 1 | 2) => {
        const value = color[at] / 255;
        return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
      };
      return 0.2126 * part(0) + 0.7152 * part(1) + 0.0722 * part(2);
    };
    const contrast = (a: Color, b: Color): number =>
      (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05);
    const clear: Color = [0, 0, 0, 0];

    /** All that can lie behind the sign of a button, from the page up to the button. */
    const groundsOf = (sign: Element): readonly Color[] => {
      const parents: Element[] = [];
      for (let at: Element | null = sign; at; at = at.parentElement) parents.unshift(at);
      return parents.reduce<readonly Color[]>(
        (below, each) => {
          const { backgroundColor, backgroundImage, backgroundSize } = getComputedStyle(each);
          const flat = below.map((ground) => over(colorOf(backgroundColor), ground));
          // The colour counts as a layer of its own at the end, without an image.
          const layers = backgroundImage.match(/-gradient\(|url\(/g)?.length ?? 0;
          const sizes = backgroundSize.split(",").slice(0, layers);
          const areLines = sizes.every((size) => /(?:^|\s)[12]px/.test(size));
          if (areLines || !backgroundImage.includes("gradient")) return flat;
          const stops = backgroundImage.match(/(?:rgba?|color|oklch|oklab)\([^)]*\)/g) ?? [];
          return [clear, ...stops.map(colorOf)].flatMap((stop) =>
            flat.map((ground) => over(stop, ground)),
          );
        },
        [[255, 255, 255, 1]],
      );
    };

    // The bands of the wheel have a menu too, but no sign for it.
    const signs = document.querySelectorAll("button[data-chapter-menu], [data-bulb]");
    return [...signs]
      .filter((sign) => sign.checkVisibility())
      .map((sign) => {
        const drawn = sign instanceof SVGElement ? sign.querySelector("circle") : null;
        const grounds = drawn ? [colorOf(getComputedStyle(drawn).fill)] : groundsOf(sign);
        const shape = sign.querySelector("path, span") ?? sign;
        const style = getComputedStyle(shape);
        const line = style.stroke === "none" ? style.fill : style.stroke;
        const ink = colorOf(shape instanceof SVGElement ? line : style.color);
        const ratio = Math.min(...grounds.map((ground) => contrast(over(ink, ground), ground)));
        const id = sign.getAttribute("data-bulb") ?? sign.getAttribute("data-chapter-menu") ?? "";
        return { what: `${sign.hasAttribute("data-bulb") ? "bulb" : "menu"} ${id}`, ratio };
      });
  });

/** Where they stand, how to get there, and how many there are. */
const places: readonly (readonly [string, (page: Page) => Promise<void>, number])[] = [
  ["the columns of Scenes", async () => {}, 8],
  ["Detail", (page) => button(page, "Detail").click(), 8],
  [
    "the list of Scenes",
    async (page) => {
      await button(page, "Detail").click();
      await button(page, "List").click();
    },
    8,
  ],
  ["the wheel", (page) => view(page, "Wheel").click(), 5],
  [
    "the wheels by chapter",
    async (page) => {
      await view(page, "Wheel").click();
      await chooseLayout(page, "By chapter");
    },
    8,
  ],
  [
    "the contents of Text",
    async (page) => {
      await view(page, "Text").click();
      await button(page, "Contents").click();
    },
    5,
  ],
];
for (const [where, open, count] of places) {
  test(`the menu and the bulb of a chapter, and the bulb of a scene, can be seen in every skin in ${where}`, async ({
    page,
  }) => {
    test.slow();
    await page.setViewportSize({ width: 1400, height: 950 });
    await openScenes(page, lit());
    await open(page);
    for (const skin of SKIN_NAMES) {
      /* oxlint-disable no-await-in-loop -- one skin after the other */
      await choose(page, skin);
      // Nothing is pointed at.
      await page.mouse.move(0, 0);
      const signs = await measure(page);
      /* oxlint-enable no-await-in-loop */
      expect(signs, skin).toHaveLength(count);
      const faint = signs.filter(({ ratio }) => ratio < 4.5);
      expect(faint, skin).toEqual([]);
    }
  });
}

test("the menu of a chapter in the columns of Scenes is only its dots, until it is used, in every skin", async ({
  page,
}) => {
  test.slow();
  await page.setViewportSize({ width: 1400, height: 950 });
  await openScenes(page, lit());
  /** What is drawn around the dots, and the contrast of the dots. */
  const look = async (id: string) => {
    const [box, signs] = await Promise.all([
      page.locator(`button[data-chapter-menu="${id}"]`).evaluate((button) => {
        const style = getComputedStyle(button);
        const { width, height } = button.getBoundingClientRect();
        return {
          ground: style.backgroundColor,
          surface: [style.backgroundImage, style.boxShadow, style.borderTopColor],
          ring: style.outlineStyle,
          isLarge: width >= 24 && height >= 36,
        };
      }),
      measure(page),
    ]);
    return { ...box, ratio: signs.find(({ what }) => what === `menu ${id}`)?.ratio ?? 0 };
  };
  const clear = "rgba(0, 0, 0, 0)";
  for (const skin of SKIN_NAMES) {
    /* oxlint-disable no-await-in-loop -- one skin and one chapter after the other */
    await choose(page, skin);
    for (const [id, title] of [
      ["carrival", "Arrival"],
      ["cstorm", "Storm"],
    ] as const) {
      const where = `${title} in ${skin}`;
      const dots = button(page, `Menu of ${title}`);
      await page.mouse.move(0, 0);
      const rest = await look(id);
      expect(rest.surface, where).toEqual(["none", "none", clear]);
      expect(rest.ground, where).toBe(clear);
      expect(rest.isLarge, where).toBe(true);

      await dots.hover();
      const hovered = await look(id);
      expect(hovered.ground, where).not.toBe(clear);
      await page.mouse.down();
      const pressed = await look(id);
      expect(pressed.ground, where).not.toBe(hovered.ground);
      // Let go elsewhere, so that the menu stays closed.
      await page.mouse.move(0, 0);
      await page.mouse.up();
      const ratios = [rest, hovered, pressed].map(({ ratio }) => ratio);
      expect(Math.min(...ratios), `${where}: ${ratios.join(", ")}`).toBeGreaterThanOrEqual(4.5);

      await button(page, `${title} (${id === "carrival" ? 2 : 1})`).focus();
      await page.keyboard.press("Tab");
      for (let at = 0; at < 2 && !(await dots.evaluate((it) => it.matches(":focus"))); at += 1) {
        await page.keyboard.press("Tab");
      }
      await expect(dots, where).toBeFocused();
      expect((await look(id)).ring, where).not.toBe("none");
    }
    /* oxlint-enable no-await-in-loop */
  }
});
