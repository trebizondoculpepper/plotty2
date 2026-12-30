import { INTENSITY } from "../model/tagLinks.ts";

/** The number that an author typed, with either sign for minus and for decimals. Empty is null. */
export function typedIntensity(text: string): number | null {
  const typed = text.trim().replace("−", "-").replace(",", ".");
  return typed === "" ? null : Number(typed);
}

const { min, max, step } = INTENSITY;

/** What to say about anything else. */
export const INTENSITY_HINT = `From ${min} to ${max}, in steps of ${step}.`;
