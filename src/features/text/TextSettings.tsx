import { useId, useState, type RefObject } from "react";
import type { NotesPlace } from "../../state/noteWindows.ts";
import { Switch } from "../../ui/Switch.tsx";
import { ViewOptions } from "../../ui/ViewOptions.tsx";
import styles from "./TextSettings.module.css";
import type { useLook } from "./useLook.ts";

/** Where all notes can be, in the words of the menu of their window. */
const POSITIONS: readonly (readonly [NotesPlace | "margin", string])[] = [
  ["margin", "In margin"],
  ["float", "Floating"],
  ["left", "Dock left"],
  ["right", "Dock right"],
];

interface TextSettingsProps {
  readonly choices: ReturnType<typeof useLook>;
  /** The word for chapters. */
  readonly many: string;
  /** Before something shows or goes. */
  readonly onTurn: () => void;
  readonly gear: RefObject<HTMLButtonElement | null>;
  /** Where the notes are, or come back to. */
  readonly position: NotesPlace | "margin";
  /** Why they can't be anywhere else now. */
  readonly whyNot: string | null;
  readonly onPosition: (position: NotesPlace | "margin") => void;
}

/** What shows on the page besides the prose. */
export function TextSettings({ choices, many, onTurn, gear, ...notesAre }: TextSettingsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { precis, notes, switchPrecis, switchNotes, switchProseOnly } = choices;
  const { isProseOnly } = choices.look;
  const { position, whyNot, onPosition } = notesAre;
  const about = useId();
  const said = (isOn: boolean) => (isOn ? "On" : "Off");
  const where = POSITIONS.find(([id]) => id === position)?.[1].toLowerCase();
  const turn = (run: () => void) => () => {
    onTurn();
    run();
  };
  return (
    <ViewOptions
      label="Text settings"
      gear={gear}
      now={
        isProseOnly
          ? "Prose only: On"
          : `Précis: ${said(precis)}. Margin notes: ${notes ? `On, ${where}` : "Off"}. Prose only: Off`
      }
      isOpen={isOpen}
      onOpen={() => setIsOpen(true)}
      onClose={() => setIsOpen(false)}
    >
      <Switch
        label="Show précis"
        isOn={precis}
        isDisabled={isProseOnly}
        isFirst={!isProseOnly}
        onTurn={turn(switchPrecis)}
      >
        The précis of each scene, above its text.
      </Switch>
      <Switch
        label="Show margin notes"
        isOn={notes}
        isDisabled={isProseOnly}
        onTurn={turn(switchNotes)}
      >
        The notes on passages, and their highlights in the text.
      </Switch>
      <div>
        <label className={styles.position}>
          Position of margin notes
          <select
            value={position}
            disabled={whyNot !== null}
            aria-describedby={about}
            onChange={({ target }) => {
              const chosen = POSITIONS.find(([id]) => id === target.value);
              if (chosen) onPosition(chosen[0]);
            }}
          >
            {POSITIONS.map(([id, words]) => (
              <option key={id} value={id}>
                {words}
              </option>
            ))}
          </select>
        </label>
        <p id={about} className={styles.about}>
          {whyNot ?? "Beside their passages, or all as one list. A detached note keeps its place."}
        </p>
      </div>
      <Switch
        label="Prose only"
        isOn={isProseOnly}
        isFirst={isProseOnly}
        onTurn={turn(switchProseOnly)}
      >
        Only the text and the titles of the {many}, with a small mark between scenes. Off, the
        choices above count again.
      </Switch>
    </ViewOptions>
  );
}
