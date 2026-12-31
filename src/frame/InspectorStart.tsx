import { useId, useState } from "react";
import { count } from "../reports/reports.ts";
import type { Side } from "../state/inspectors.ts";
import { useInspectorStart } from "../state/useInspectorStart.ts";
import { Switch } from "../ui/Switch.tsx";
import { SeveralInspectors, type OpenInspectors } from "./SeveralInspectors.tsx";
import type { Setting } from "./SystemSettings.tsx";
import styles from "./SystemSettings.module.css";

const SIDES: readonly (readonly [Side, string])[] = [
  ["left", "Left"],
  ["right", "Right"],
];

interface InspectorStartProps extends OpenInspectors {
  /** What has the focus first. */
  readonly wanted: Setting;
}

/** Whether new Inspectors are docked, on which side, and whether there can be several. */
export function InspectorStart({ wanted, ...several }: InspectorStartProps) {
  const start = useInspectorStart();
  const name = useId();
  const [isRestored, setIsRestored] = useState(false);
  const changed = () => {
    count("settings.inspectors");
    setIsRestored(false);
  };
  return (
    <section aria-label="Inspectors" className={styles.part}>
      <h3>Inspectors</h3>
      <Switch
        label="Dock new Inspectors"
        isOn={start.docks}
        onTurn={() => {
          changed();
          start.turnDocks();
        }}
        isFirst={wanted === "inspectors"}
      >
        A new Inspector opens at the side of the page. Off, it floats over the page. Those that are
        open stay where they are.
      </Switch>
      <fieldset className={styles.choice}>
        <legend>Side for new Inspectors</legend>
        {SIDES.map(([side, words]) => (
          <label key={side}>
            <input
              type="radio"
              name={name}
              checked={start.side === side}
              onChange={() => {
                changed();
                start.choose(side);
              }}
            />
            {words}
          </label>
        ))}
      </fieldset>
      {!start.docks && (
        <p className={styles.about}>The side counts again once new Inspectors are docked.</p>
      )}
      <SeveralInspectors
        {...several}
        isWanted={wanted === "severalInspectors"}
        onTurned={changed}
      />
      <div className={styles.reset}>
        <button
          type="button"
          onClick={() => {
            start.restore();
            setIsRestored(true);
          }}
        >
          Restore defaults for Inspectors
        </button>
        <output>
          {isRestored && "New Inspectors are docked at the right, and several can be open."}
        </output>
      </div>
    </section>
  );
}
