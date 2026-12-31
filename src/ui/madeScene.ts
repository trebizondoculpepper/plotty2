import { createContext } from "react";

/**
 * A scene that was just made outside the view, such as from the menu of a chapter. The view selects
 * it, as it does with one that it makes itself. Each time it is a new object.
 */
export const MadeSceneContext = createContext<{ readonly id: string } | null>(null);
