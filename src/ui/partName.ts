import { createContext, use } from "react";

/** What the Inspector around a part is about, while others are open too. */
export const PartOfContext = createContext<string | null>(null);

/** The name of a part of an Inspector. With several open, a screen reader hears of which it is. */
export function usePartName(name: string): string {
  const about = use(PartOfContext);
  return about === null ? name : `${name}: ${about}`;
}
