import { createContext } from "react";
import type { Item } from "./SceneMenu.tsx";

/** What a window with the figures of something can be about. */
export type WithInfo = "scene" | "chapter" | "story";

/** Opens the window with the figures of a scene or a chapter, from whichever view shows it. */
export const GetInfoContext = createContext<(kind: WithInfo, id: string) => void>(() => {});

export const GET_INFO = "Get Info";

/** The item of a menu. With several things selected it stays, and says why it does nothing. */
export const getInfoItem = (isOne = true): Omit<Item, "run"> => ({
  label: GET_INFO,
  ...(!isOne && { why: "Select one item to get info." }),
});
