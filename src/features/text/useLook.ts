import { useSwitch } from "../../state/useSwitch.ts";

/** What the author lets show around the prose. */
export interface Look {
  readonly hasPrecis: boolean;
  readonly hasNotes: boolean;
  /** Not even the titles of scenes. */
  readonly isProseOnly: boolean;
}

/** What shows on the page, and the choices of this device that it follows from. */
export function useLook() {
  const [precis, switchPrecis] = useSwitch("text-precis", true);
  const [notes, switchNotes] = useSwitch("text-notes", true);
  const [isProseOnly, switchProseOnly] = useSwitch("text-prose-only", false);
  const look: Look = {
    hasPrecis: precis && !isProseOnly,
    hasNotes: notes && !isProseOnly,
    isProseOnly,
  };
  return { look, precis, notes, switchPrecis, switchNotes, switchProseOnly };
}
