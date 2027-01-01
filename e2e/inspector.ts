import { expect, type Locator, type Page } from "@playwright/test";

/** An Inspector that shows. One that shares its dock with others is the panel of a tab. */
export const inspectorNamed = (page: Page, name: string | RegExp): Locator =>
  page.getByRole("region", { name }).or(page.getByRole("tabpanel", { name }));

/** The tab of an Inspector that shares its dock with others. */
export const inspectorTab = (page: Page, side: "left" | "right", name: string): Locator =>
  page.getByRole("tablist", { name: `Inspectors on the ${side}` }).getByRole("tab", {
    name,
    exact: true,
  });

/** Selects the card of an idea with the keys, and opens its Inspector. */
export async function inspectIdea(page: Page, card: Locator): Promise<Locator> {
  await card.press("Enter");
  await expect(card).toHaveAttribute("aria-pressed", "true");
  await card.press("Enter");
  const inspector = inspectorNamed(page, /^Idea Inspector/).last();
  await expect(inspector.getByRole("textbox", { name: "Words" })).toBeFocused();
  return inspector;
}

/** The button "⋮" of an Inspector. With a name it is exactly the one of that. */
export const optionsOf = (within: Page | Locator, own?: string): Locator =>
  within.getByRole("button", {
    name: own === undefined ? /^Inspector options/ : `Inspector options: ${own}`,
    exact: true,
  });

/** An item of the menu that is open. */
const option = (page: Page, name: string): Locator =>
  page
    .getByRole("menuitem", { name, exact: true })
    .or(page.getByRole("menuitemradio", { name, exact: true }))
    .or(page.getByRole("menuitemcheckbox", { name, exact: true }));

/** Opens the options of an Inspector and chooses one. */
export async function chooseIn(
  options: Locator,
  name: string,
  how: "keys" | "click" | "tap" = "keys",
): Promise<void> {
  const page = options.page();
  const press = (part: Locator) => {
    if (how === "keys") return part.press("Enter");
    return how === "tap" ? part.tap() : part.click();
  };
  await press(options);
  await press(option(page, name));
  await expect(page.getByRole("menu")).toHaveCount(0);
}

/** Opens the options of an Inspector, looks at them, and closes them with Escape. */
async function lookIn(options: Locator, look: () => Promise<void>): Promise<void> {
  await options.press("Enter");
  await expect(options.page().getByRole("menu")).toBeVisible();
  await look();
  await options.page().keyboard.press("Escape");
  await expect(options).toBeFocused();
}

/** Whether "Keep across tabs" or "Follow selection" is on, or which position it has. */
export const expectOn = (options: Locator, name: string, isOn: boolean): Promise<void> =>
  lookIn(options, () =>
    expect(option(options.page(), name)).toHaveAttribute("aria-checked", String(isOn)),
  );

/** Which options there are, in their order. */
export const expectOptions = (options: Locator, names: readonly string[]): Promise<void> =>
  lookIn(options, async () => {
    const items = options.page().getByRole("menu").locator("[role^=menuitem]");
    await expect(items).toHaveText(names.map((name) => new RegExp(name)));
  });

/** Lets an Inspector show in every view. */
export async function keepAcross(inspector: Locator): Promise<void> {
  await chooseIn(optionsOf(inspector), "Keep across tabs");
  await expectOn(optionsOf(inspector), "Keep across tabs", true);
}

/** The button "⋮" of the Jotter, of a note of Text or of the list of all. */
export const asideOptions = (within: Page | Locator): Locator =>
  within.getByRole("button", { name: /^Options: / });

/** Puts a note, or all of them, back into the margin of Text. */
export const toMargin = (within: Page | Locator): Promise<void> =>
  chooseIn(asideOptions(within), "In margin");
