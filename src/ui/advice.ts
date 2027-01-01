import { createContext } from "react";

/** Opens the advice about a word of the guide, by its `adviceId`. */
export const AdviceContext = createContext<(id: string) => void>(() => {});
