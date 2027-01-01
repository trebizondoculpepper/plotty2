import { createRequire } from "node:module";
import { readFile } from "node:fs/promises";
import { expect, type Page } from "@playwright/test";
import type axe from "axe-core";

declare global {
  interface Window {
    axe?: typeof axe;
  }
}

const AXE = await readFile(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");

/**
 * Checks everything that is on the page now for names, roles, contrast, structure and the size of
 * targets. A rule is left out only where the test says why.
 *
 * Axe stays in the page for the next check. Its own package for Playwright loads it again each
 * time and opens another page for the result, which took nine times as long.
 */
export async function expectAccessible(page: Page, without: readonly string[] = []): Promise<void> {
  // Axe would leave out what is in a frame.
  expect(page.frames()).toHaveLength(1);
  if (!(await page.evaluate(() => window.axe !== undefined))) await page.evaluate(AXE);
  const problems = await page.evaluate(async (off) => {
    if (!window.axe) throw new Error("Axe isn’t there");
    // A test can have put its own clock into the page, and then `requestAnimationFrame` runs by that and
    // not when the page is drawn. An animation always needs a real frame.
    const frames = async () => {
      const frame = () => document.body.animate(null, { duration: 1 }).finished;
      await frame();
      await frame();
    };
    // Half under the bar at the top, a button counts as too small. So look from the top of the page.
    const before = window.scrollY;
    window.scrollTo(0, 0);
    // Scrolling lets some parts slide in, such as the bar of Text, and on their way they lie over
    // others. A test can have scrolled just before this too.
    await frames();
    const slides = () => document.getAnimations().filter((each) => each instanceof CSSTransition);
    // One that turns round on its way ends, and another one begins in its place.
    while (slides().length > 0) {
      // oxlint-disable-next-line no-await-in-loop -- one after another
      await Promise.allSettled(slides().map(({ finished }) => finished));
    }
    const { violations, passes } = await window.axe.run(document, {
      resultTypes: ["violations"],
      rules: {
        // Axe leaves this rule of WCAG 2.2 out unless it is asked for.
        "target-size": { enabled: true },
        ...Object.fromEntries(off.map((rule) => [rule, { enabled: false }])),
      },
    });
    window.scrollTo(0, before);
    // What stands beside something moves after the page has scrolled, in the next frame.
    if (before > 0) await frames();
    if (passes.length === 0) throw new Error("Axe found nothing to check");
    return violations.flatMap(({ id, help, nodes }) =>
      nodes.map(({ html }) => `${id}: ${help}: ${html}`),
    );
  }, without);
  expect(problems).toEqual([]);
}
