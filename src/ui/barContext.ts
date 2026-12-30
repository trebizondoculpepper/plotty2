import { createContext } from "react";

/** The place in the bar above the view for what belongs to the view that is open. */
export const BarContext = createContext<HTMLElement | null>(null);
