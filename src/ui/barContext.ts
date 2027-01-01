import { createContext, type ReactNode } from "react";

/** The place in the bar above the view for what belongs to the view that is open. */
export const BarContext = createContext<HTMLElement | null>(null);

/** The buttons for the scene that was clicked last, for a view that places them itself. */
export const ToolsContext = createContext<ReactNode>(null);

/** "Filters" with the choice of chapters, for a view that places it itself. */
export const ChaptersContext = createContext<ReactNode>(null);
