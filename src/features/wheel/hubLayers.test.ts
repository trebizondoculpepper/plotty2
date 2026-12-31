import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vite-plus/test";
import type { Concept, Guide, Stage } from "../../guides/guide.ts";
import { GUIDES } from "../../guides.ts";
import { perimeterArcs, quarterName } from "./guideWords.ts";
import { HubPerimeter } from "./HubPerimeter.tsx";
import { HubStages } from "./HubStages.tsx";
import type { Stages } from "./useStages.ts";

const nothing = () => {};
const STAGES: Stages = {
  ...{ hinted: null, open: null, stay: nothing, hint: nothing, leave: nothing },
  ...{ blur: nothing, show: nothing, close: nothing },
};
const explained = (name: string) => ({ name, hint: `${name} is this.`, purpose: "It helps." });
const inner: readonly Stage[] = ["Set out", "Arrive", "Go home"].map(explained);
const concepts: readonly Concept[] = [{ ...explained("Away"), over: 2 }, explained("Back")];
const BARE: Guide = { ...GUIDES["story-circle"], name: "Travel", stages: [], perimeter: undefined };

function hubOf(guide: Guide): string {
  const props = { guide, stages: STAGES, measure: (text: string) => text.length * 0.5, turn: 0 };
  return [HubStages, HubPerimeter]
    .map((layer) => renderToStaticMarkup(createElement(layer, props)))
    .join("");
}
const found = (hub: string, what: RegExp) =>
  [...hub.matchAll(what)].map(([, first]) => first ?? "");
const toolbars = (hub: string) => found(hub, /role="toolbar" aria-label="([^"]*)"/g);
const buttons = (hub: string) => found(hub, /role="button" aria-label="([^"]*)"/g);
const stops = (hub: string) => found(hub, /tabindex="(0)"/g).length;

test("a guide with both layers has them together, each with its explanations", () => {
  const hub = hubOf({ ...BARE, stages: inner, perimeter: { concepts } });
  expect(toolbars(hub)).toEqual(["Stages of Travel", "Concepts of Travel"]);
  expect(buttons(hub)).toEqual(["Set out", "Arrive", "Go home", "Away", "Back"]);
  expect(stops(hub)).toBe(2);
  for (const { hint } of [...inner, ...concepts]) expect(hub).toContain(hint);
});

test("a guide with one layer has nothing where the other would be", () => {
  const onlyInner = hubOf({ ...BARE, stages: inner });
  expect(toolbars(onlyInner)).toEqual(["Stages of Travel"]);
  expect(buttons(onlyInner)).toEqual(["Set out", "Arrive", "Go home"]);
  expect(stops(onlyInner)).toBe(1);
  const onlyAround = hubOf({ ...BARE, perimeter: { concepts } });
  expect(toolbars(onlyAround)).toEqual(["Concepts of Travel"]);
  expect(buttons(onlyAround)).toEqual(["Away", "Back"]);
  expect(stops(onlyAround)).toBe(1);
  expect(hubOf(BARE)).not.toMatch(/button|toolbar|text/);
});

test("a line shows where each concept begins, and one alone has none", () => {
  const lines = (guide: Guide) => /<path aria-hidden="true" d="([^"]*)"/.exec(hubOf(guide))?.[1];
  expect(lines({ ...BARE, stages: inner, perimeter: { concepts } })?.split("L")).toHaveLength(3);
  expect(
    lines({ ...BARE, stages: inner, perimeter: { concepts: [explained("All")] } }),
  ).toBeUndefined();
});

test("concepts share the circle by the stages that they go with", () => {
  expect(perimeterArcs({ concepts })).toEqual([
    { start: 0, width: 240 },
    { start: 240, width: 120 },
  ]);
});

test("in a cross the first word stands at the top, and the words between name the quarters", () => {
  const guide = GUIDES["story-circle"];
  const { perimeter } = guide;
  if (!perimeter) throw new Error("It has none.");
  const middles = perimeterArcs(perimeter).map(({ start, width }) => start + width / 2);
  for (const [i, middle] of middles.entries()) expect(middle).toBeCloseTo(i * 45);
  expect([10, 100, 190, 359].map((angle) => quarterName(guide, angle))).toEqual([
    ...["Familiar", "Unfamiliar", "Death", "Life"],
  ]);
  expect(quarterName(GUIDES["seven-points"], 10)).toBeNull();
  expect(quarterName(null, 10)).toBeNull();
});
