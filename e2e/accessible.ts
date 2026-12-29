import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

/**
 * Checks everything that is on the page now for names, roles, contrast, structure and the size of
 * targets. A rule is left out only where the test says why.
 */
export async function expectAccessible(page: Page, without: readonly string[] = []): Promise<void> {
  // Half under the bar at the top, a button counts as too small. So look from the top of the page.
  const scrolled = await page.evaluate(() => {
    const before = window.scrollY;
    window.scrollTo(0, 0);
    return before;
  });
  const { violations } = await new AxeBuilder({ page })
    // Axe leaves this rule of WCAG 2.2 out unless it is asked for.
    .options({ rules: { "target-size": { enabled: true } } })
    .disableRules([...without])
    .analyze();
  await page.evaluate((y) => window.scrollTo(0, y), scrolled);
  const problems = violations.flatMap(({ id, help, nodes }) =>
    nodes.map(({ html }) => `${id}: ${help}: ${html}`),
  );
  expect(problems).toEqual([]);
}
