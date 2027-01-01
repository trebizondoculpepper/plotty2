import type { View } from "../../view.ts";
import { view as threads } from "./view.ts";

/** The same tags as in Threads, drawn so that one sees where they meet. */
export const view: View = { ...threads, name: "Encounters", place: 41 };
