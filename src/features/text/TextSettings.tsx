import { useState } from "react";
import { Switch } from "../../ui/Switch.tsx";
import { ViewOptions } from "../../ui/ViewOptions.tsx";
import type { useLook } from "./useLook.ts";

interface TextSettingsProps {
  readonly choices: ReturnType<typeof useLook>;
  /** The word for chapters. */
  readonly many: string;
  /** Before something shows or goes. */
  readonly onTurn: () => void;
}

/** What shows on the page besides the prose. */
export function TextSettings({ choices, many, onTurn }: TextSettingsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { precis, notes, switchPrecis, switchNotes, switchProseOnly } = choices;
  const { isProseOnly } = choices.look;
  const said = (isOn: boolean) => (isOn ? "On" : "Off");
  const turn = (run: () => void) => () => {
    onTurn();
    run();
  };
  return (
    <ViewOptions
      label="Text settings"
      now={
        isProseOnly
          ? "Prose only: On"
          : `Précis: ${said(precis)}. Margin notes: ${said(notes)}. Prose only: Off`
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
      <Switch
        label="Prose only"
        isOn={isProseOnly}
        isFirst={isProseOnly}
        onTurn={turn(switchProseOnly)}
      >
        Only the text and the titles of the {many}, with a small mark between scenes. Off, the two
        choices above count again.
      </Switch>
    </ViewOptions>
  );
}
