// @vitest-environment jsdom
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test";
import { Warnings, type Warning } from "./Warnings.tsx";

let place: HTMLElement;
let root: Root;
const onGone = vi.fn<() => void>();

beforeEach(() => {
  onGone.mockClear();
  place = document.createElement("div");
  document.body.append(place);
  root = createRoot(place);
});
afterEach(() => {
  flushSync(() => root.unmount());
  place.remove();
});

const show = (...all: readonly Warning[]) =>
  flushSync(() => root.render(<Warnings all={all} onGone={onGone} />));
const box = (id: string) => place.querySelector(`[data-warning="${id}"]`);
const alertOf = (id: string) => box(id)?.querySelector('[role="alert"]') ?? null;
/** By what a screen reader says. */
const button = (name: string) => {
  const found = [...place.querySelectorAll("button")].find(
    (each) => (each.getAttribute("aria-label") ?? each.textContent) === name,
  );
  if (!found) throw new Error(`There is no button “${name}”.`);
  return found;
};
const press = (name: string) => {
  const it = button(name);
  it.focus();
  flushSync(() => it.click());
};

const autosave = (ids = ["failed"], words = "Download the story."): Warning => ({
  id: "autosave",
  troubles: [{ ids, heading: "Autosave is unavailable.", words }],
  ways: <button type="button">Try again</button>,
});
/** Made up, until there is a second kind. */
const edit = (onClose = () => {}): Warning => ({
  id: "edit",
  troubles: [{ ids: ["edit 1"], heading: "Changed in two tabs.", words: "The latest is kept." }],
  onClose,
});

test("each warning is told once, and nothing takes the focus", () => {
  const field = document.createElement("input");
  place.before(field);
  field.focus();
  show();
  expect(place.textContent).toBe("");
  show(autosave());
  const first = alertOf("autosave");
  expect(first?.textContent).toBe("Autosave is unavailable. Download the story.");
  expect(place.querySelector("section")?.getAttribute("aria-label")).toBe("Warnings");

  // Another one is told by itself, and the first is the same element with the same words.
  show(autosave(), edit());
  expect(alertOf("autosave")).toBe(first);
  expect(first?.textContent).toBe("Autosave is unavailable. Download the story.");
  expect(alertOf("edit")?.textContent).toBe("Changed in two tabs. The latest is kept.");
  expect(document.activeElement).toBe(field);
  field.remove();
});

test("what is new in a warning is told again, and other words for the same aren’t", () => {
  show(autosave(["one"]), edit());
  const other = alertOf("edit");
  press("Hide details: Autosave is unavailable.");
  expect(alertOf("autosave")).toBeNull();
  expect(box("autosave")?.textContent).not.toContain("Download the story.");
  show(autosave(["one"], "In other words."), edit());
  expect(alertOf("autosave")).toBeNull();
  show(autosave(["one", "two"]), edit());
  expect(alertOf("autosave")?.textContent).toContain("Download the story.");
  expect(alertOf("edit")).toBe(other);
});

test("the buttons say what they are about only where there are several warnings", () => {
  show(autosave());
  expect(button("Hide details").getAttribute("aria-expanded")).toBe("true");
  show(autosave(), edit());
  press("Hide details: Changed in two tabs.");
  const closed = button("Show details: Changed in two tabs.");
  expect(closed.getAttribute("aria-expanded")).toBe("false");
  expect(document.activeElement).toBe(closed);
  expect(button("Hide details: Autosave is unavailable.").getAttribute("aria-expanded")).toBe(
    "true",
  );
});

test("closing one leaves the other, and the focus goes there", () => {
  show(
    autosave(),
    edit(() => show(autosave())),
  );
  press("Got it: Changed in two tabs.");
  expect(box("edit")).toBeNull();
  expect(box("autosave")).not.toBeNull();
  expect(document.activeElement).toBe(button("Try again"));
  expect(onGone).not.toHaveBeenCalled();
});

test("one that goes by itself moves the focus only if it had it", () => {
  show(autosave(), edit());
  button("Got it: Changed in two tabs.").focus();
  show(edit());
  expect(document.activeElement).toBe(button("Got it"));
  show(autosave(), edit());
  button("Try again").focus();
  show(edit());
  expect(document.activeElement).toBe(button("Got it"));
  show();
  expect(onGone).toHaveBeenCalledTimes(1);
});

test("when all go at once, the focus isn’t left in one of them", () => {
  for (const name of ["Try again", "Got it: Changed in two tabs."]) {
    onGone.mockClear();
    show(autosave(), edit());
    button(name).focus();
    show();
    expect(onGone).toHaveBeenCalledTimes(1);
  }
});

test("another warning that comes in its place takes the focus", () => {
  show(autosave());
  button("Try again").focus();
  show(edit());
  expect(document.activeElement).toBe(button("Got it"));
  expect(onGone).not.toHaveBeenCalled();
});
