import type { View } from "../../view.ts";
import { Threads } from "./Threads.tsx";

export const view: View = {
  name: "Threads",
  place: 40,
  sceneTools: "menu",
  sharedBy: "threads",
  Screen: Threads,
};
