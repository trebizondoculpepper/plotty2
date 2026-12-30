import type { View } from "../../view.ts";
import { Wheel } from "./Wheel.tsx";

export const view: View = {
  name: "Wheel",
  place: 20,
  opensFirst: true,
  placesTools: true,
  Screen: Wheel,
};
