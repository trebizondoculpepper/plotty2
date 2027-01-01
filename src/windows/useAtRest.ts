import { useState } from "react";
import type { NoteChoice } from "../state/inspectors.ts";
import { atRest } from "../state/noteWindows.ts";

/**
 * The note that is open. The one that was open already when this is drawn for the first time doesn't
 * take the focus, since it isn't the author who opens it then.
 */
export function useAtRest(note: NoteChoice | null): NoteChoice | null {
  const [first] = useState(() => ({ had: note, now: atRest(note) }));
  return note === first.had ? first.now : note;
}
