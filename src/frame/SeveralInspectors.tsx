import { useId, useRef, useState } from "react";
import { useSingleInspector } from "../state/useInspectorStart.ts";
import { Switch } from "../ui/Switch.tsx";
import styles from "./SystemSettings.module.css";

/** An Inspector that is open, for the choice which one stays. */
interface OpenInspector {
  readonly key: number;
  /** What it is about. Several can show the same, with the same changes. */
  readonly thing: string;
  readonly name: string;
  readonly isUnsaved: boolean;
  /** Whether saving its changes would replace newer ones. */
  readonly isOvertaken: boolean;
}

interface SeveralInspectorsProps {
  /** Whether it has the focus first. */
  readonly isWanted: boolean;
  /** Those that are open in any view, the one that was used last first. */
  readonly open: readonly OpenInspector[];
  /** Closes the others, and says whether it could: it can't when saving their changes fails. */
  readonly onKeepOnly: (key: number, saves: boolean) => boolean;
  /** The author changed whether there can be several. */
  readonly onTurned: () => void;
}

/** What the page knows about them. */
export type OpenInspectors = Pick<SeveralInspectorsProps, "open" | "onKeepOnly">;

/** Whether several Inspectors can be open. Which one stays is asked before any of them closes. */
export function SeveralInspectors(props: SeveralInspectorsProps) {
  const { isWanted, open, onKeepOnly, onTurned } = props;
  const { isSingle, turnSingle } = useSingleInspector();
  const area = useRef<HTMLDivElement>(null);
  const name = useId();
  const [isAsking, setIsAsking] = useState(false);
  const [chosen, setChosen] = useState<number | null>(null);
  const [said, setSaid] = useState("");
  const kept = open.find(({ key }) => key === chosen) ?? open.at(0);
  const warning = useId();
  const unsaved = open.filter(
    (each, i) =>
      each.isUnsaved &&
      each.thing !== kept?.thing &&
      open.findIndex(({ thing }) => thing === each.thing) === i,
  );
  const overtaken = unsaved.filter((each) => each.isOvertaken);

  function turn() {
    onTurned();
    turnSingle();
  }

  function stopAsking(words: string) {
    setIsAsking(false);
    setSaid(words);
    // The buttons go, and the switch says how it is.
    area.current?.querySelector<HTMLElement>("[role='switch']")?.focus();
  }

  function keepOnly(saves: boolean) {
    if (!kept) return;
    if (!onKeepOnly(kept.key, saves)) {
      setSaid("The changes couldn’t be saved, so all of them stay open.");
      return;
    }
    turn();
    stopAsking("The others are closed.");
  }

  return (
    <div ref={area}>
      <Switch
        label="Allow several Inspectors"
        isFirst={isWanted}
        isOn={!isSingle}
        onTurn={() => {
          setSaid("");
          if (isSingle || open.length < 2) turn();
          else setIsAsking(!isAsking);
        }}
      >
        Off, there is one Inspector, which shows what you open next in place of what it had.
      </Switch>
      {isAsking && kept && (
        <>
          <fieldset className={styles.choice} data-column>
            <legend>Which one stays open?</legend>
            {open.map((each) => (
              <label key={each.key}>
                <input
                  type="radio"
                  name={name}
                  ref={each === open[0] ? focusOnce : undefined}
                  checked={each === kept}
                  onChange={() => setChosen(each.key)}
                />
                <span>
                  {each.name}
                  {each.isUnsaved && ", with changes that aren’t saved"}
                </span>
              </label>
            ))}
          </fieldset>
          {overtaken.length > 0 && (
            <p id={warning} className={styles.warning}>
              Some of what is in {overtaken.map((each) => `“${each.name}”`).join(" and ")} changed
              somewhere else meanwhile. Saving puts yours in its place.
            </p>
          )}
          <div className={styles.reset}>
            {unsaved.length === 0 ? (
              <button type="button" onClick={() => keepOnly(false)}>
                Close the others
              </button>
            ) : (
              <>
                <button
                  type="button"
                  aria-describedby={overtaken.length > 0 ? warning : undefined}
                  onClick={() => keepOnly(true)}
                >
                  Save their changes and close the others
                </button>
                <button type="button" onClick={() => keepOnly(false)}>
                  Discard their changes and close the others
                </button>
              </>
            )}
            <button type="button" onClick={() => stopAsking("All of them stay open.")}>
              Cancel
            </button>
          </div>
        </>
      )}
      <output>{said}</output>
    </div>
  );
}

function focusOnce(choice: HTMLElement | null) {
  choice?.focus();
}
