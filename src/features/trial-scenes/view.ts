import type { View } from "../../view.ts";
import { TrialScenes } from "./TrialScenes.tsx";

export const view: View = {
  name: "Trial scenes",
  place: 2,
  opensFirst: true,
  Screen: TrialScenes,
};
