import { createContext } from "react";

/**
 * A scene that the author took out of the selection outside the view, in a list of what is selected.
 * The view that holds the selection lets go of it. Each time it is a new object.
 */
export const TakenOutContext = createContext<{ readonly id: string } | null>(null);
