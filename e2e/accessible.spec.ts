import { expect, test, type Page } from "@playwright/test";
import { expectAccessible } from "./accessible.ts";
import { openScenes } from "./scenes.ts";
import { choose, view } from "./skins.ts";

// Everything else trusts this check, so it must find what is wrong, also when it is used again.

const problems = (page: Page, without?: readonly string[]) =>
  expectAccessible(page, without).then(
    () => "",
    (error: unknown) => String(error),
  );

test("words that can’t be read are found, in the skin that has them", async ({ page }) => {
  await openScenes(page);
  await choose(page, "Paper");
  await expectAccessible(page);
  await page.addStyleTag({
    content: `@container style(--skin-name: "Neon") {
      [role="tab"] { color: #333 !important; background: #222 !important; }
    }`,
  });
  await expectAccessible(page);
  await choose(page, "Neon");
  expect(await problems(page)).toContain("color-contrast");
  await choose(page, "Paper");
  await expectAccessible(page);
});

test("a button without a name, and one that is too small, are found", async ({ page }) => {
  await openScenes(page);
  await view(page, "Tags").evaluate((tab) => {
    for (const words of ["", "a", "b"]) {
      const button = document.createElement("button");
      button.textContent = words;
      button.style.cssText = "all: unset; width: 9px; height: 9px; display: inline-block";
      document.querySelector("main")?.append(button);
    }
    tab.focus();
  });
  const found = await problems(page);
  expect(found).toContain("button-name");
  expect(found).toContain("target-size");
  const others = await problems(page, ["button-name"]);
  expect(others).not.toContain("button-name");
  expect(others).toContain("target-size");
});
