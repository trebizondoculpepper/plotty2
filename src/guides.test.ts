import { expect, test } from "vite-plus/test";
import { GUIDES } from "./guides.ts";
import { GUIDE_IDS } from "./model/guide.ts";

test.each(GUIDE_IDS)("every stage of %s has a name of its own, and its words", (id) => {
  const { stages } = GUIDES[id];
  expect(new Set(stages.map(({ name }) => name)).size).toBe(stages.length);
  for (const { hint, purpose, link, example } of stages) {
    expect(example?.trim()).toBeTruthy();
    expect(hint).toMatch(/^\p{Lu}.{10,70}\.$/u);
    expect(purpose.length).toBeGreaterThan(40);
    // Straight to the stage, and not to the top of the page.
    if (link !== undefined) expect(link).toMatch(/^https:\/\/.+#.+/);
  }
});

test("the stages are in the order of their guides", () => {
  const names = GUIDE_IDS.map((id) => GUIDES[id].stages.map(({ name }) => name).join(", "));
  expect(names).toEqual([
    "You, Need, Go, Search, Find, Take, Return, Change",
    "Ordinary World, Call to Adventure, Refusal of the Call, Meeting the Mentor, Crossing the Threshold, Tests, Allies, Enemies, Approach to the Cave, Ordeal, Reward, The Road Back, Resurrection, Return with the Elixir",
    "Once, Every day, One day, Because 1, Because 2, Because 3, Finally, Since then",
    "Separation, New values, Trials, Emptiness, Descent, Yearning, Healing, Union",
    "Setup, Confrontation, Resolution",
    "Exposition, Rising action, Climax, Falling action, Resolution",
    "Opening Image, Theme Stated, Set-Up, Catalyst, Debate, Break into Two, B Story, Fun and Games, Midpoint, Bad Guys Close In, All Is Lost, Dark Night of the Soul, Break into Three, Finale, Final Image",
    "Hook, Plot Turn 1, Pinch 1, Midpoint, Pinch 2, Plot Turn 2, Resolution",
    "Introduction, Development, Turn, Conclusion",
    "The call, Refusal, Strange help, The border, Swallowed, Trials, Deep love, Lure, Power, Insight, The prize, Staying, The escape, Rescue, Coming home, Both worlds, Freedom",
  ]);
});
