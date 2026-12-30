import { expect, type Locator, type Page } from "@playwright/test";

/** Whether something has the quiet colour of the skin, instead of its own. */
export async function isFaded(thing: Locator): Promise<boolean> {
  return thing.evaluate((element) => {
    const probe = document.createElement("i");
    probe.style.color = "var(--text-quiet)";
    document.body.append(probe);
    const quiet = getComputedStyle(probe).color;
    probe.remove();
    return getComputedStyle(element).color === quiet;
  });
}

/**
 * Checks the words of everything that fades. Each has the quiet colour, which every skin keeps
 * readable on its page and its surface, nothing makes it paler, and what is behind it is one of
 * those two. Axe says nothing about words in a drawing.
 */
export async function expectReadable(page: Page, atLeast = 1): Promise<void> {
  const faded = page.locator('main :is([data-dimmed="true"], [data-faded="true"])');
  await expect(faded.nth(atLeast - 1)).toBeAttached();
  const problems = await page.evaluate(() => {
    const colorOf = (name: string) => {
      const probe = document.createElement("i");
      probe.style.color = `var(${name})`;
      document.body.append(probe);
      const { color } = getComputedStyle(probe);
      probe.remove();
      return color;
    };
    const quiet = colorOf("--text-quiet");
    const behind = [colorOf("--page"), colorOf("--surface"), "rgba(0, 0, 0, 0)"];
    const faded = [
      ...document.querySelectorAll('main :is([data-dimmed="true"], [data-faded="true"])'),
    ].filter((element) => !element.matches(":hover, :focus-within"));
    const found = new Set<string>();
    for (const thing of faded) {
      const all = document.createTreeWalker(thing, NodeFilter.SHOW_TEXT);
      for (let node = all.nextNode(); node; node = all.nextNode()) {
        const parent = node.parentElement;
        const words = node.textContent?.trim() ?? "";
        // A picture made of letters has its own colours.
        if (!parent || !/[\p{L}\p{N}]/u.test(words) || parent.closest("title, [hidden]")) continue;
        if (parent.checkVisibility() === false) continue;
        const style = getComputedStyle(parent);
        const ink = parent instanceof SVGElement ? style.fill : style.color;
        if (ink !== quiet) found.add(`${words}: is ${ink} and not ${quiet}`);
        for (let each: Element | null = parent; each; each = each.parentElement) {
          const { opacity, backgroundColor } = getComputedStyle(each);
          // What is hidden inside, such as buttons that come with the pointer, has no words to read.
          const isHidden = opacity === "0" && each !== thing && !each.contains(thing);
          if (opacity !== "1" && !isHidden) found.add(`${words}: has opacity ${opacity}`);
          if (thing.contains(each) && !behind.includes(backgroundColor)) {
            found.add(`${words}: is on ${backgroundColor}`);
          }
        }
      }
    }
    return [...found];
  });
  expect(problems).toEqual([]);
}
