import type { View } from "../../view.ts";
import { StoryPage } from "./StoryPage.tsx";

export const view: View = {
  name: "Story",
  place: 5,
  hasAutosave: true,
  sceneTools: "none",
  Screen: StoryPage,
};
