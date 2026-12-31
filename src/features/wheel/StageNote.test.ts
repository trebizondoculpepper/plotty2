import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vite-plus/test";
import { GUIDES } from "../../guides.ts";
import type { Stage } from "../../guides/guide.ts";
import { StageNote } from "./StageNote.tsx";

function noteOf(stage: Stage): string {
  const guide = { ...GUIDES["story-circle"], source: "Elsewhere", stages: [stage] };
  const nothing = () => {};
  return renderToStaticMarkup(
    createElement(StageNote, {
      guide,
      place: { layer: "stages", at: 0 },
      onPlace: nothing,
      onClose: nothing,
    }),
  );
}

const PLAIN: Stage = { name: "Leap", hint: "Someone jumps.", purpose: "It starts things." };

test("a stage without a page elsewhere has its note, and no link", () => {
  const note = noteOf(PLAIN);
  expect(note).toContain("Someone jumps.");
  expect(note).toContain("It starts things.");
  expect(note).toContain("Close");
  expect(note).not.toContain("<a ");
  expect(note).not.toContain("For example");
});

test("a page elsewhere is named, and opens in a tab of its own", () => {
  const note = noteOf({ ...PLAIN, link: "https://example.org/#leap", example: "A frog." });
  expect(note).toContain('href="https://example.org/#leap" target="_blank"');
  expect(note).toContain("Read about “Leap” at Elsewhere (opens in a new tab)");
  expect(note).toContain("A frog.");
});

test("a page of another site than the guide’s is named by its own", () => {
  const note = noteOf({ ...PLAIN, link: "https://example.org/#leap", source: "Example" });
  expect(note).toContain("at Example (opens in a new tab)");
});
