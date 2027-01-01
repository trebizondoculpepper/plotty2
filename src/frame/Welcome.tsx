import { useId, useState, useSyncExternalStore } from "react";
import { canReport } from "../reports/reports.ts";
import {
  allowDiagnostics,
  areDiagnosticsAllowed,
  isDiagnosticsDecided,
  onDiagnosticsChange,
} from "../state/diagnostics.ts";
import type { AutosaveState } from "../state/autosave.ts";
import { chooseSkin, DARK, LIGHT, SYSTEM, useSkinChoice } from "../theme/skins.ts";
import { Dialog } from "../ui/Dialog.tsx";
import { Slideshow } from "./Slideshow.tsx";
import settings from "./SystemSettings.module.css";
import styles from "./Welcome.module.css";

/** The way on that the author chose. */
export type WayOn = "tour" | "example" | "skip";

interface WelcomeProps {
  readonly saving: Pick<AutosaveState, "place" | "failed">;
  readonly onGoOn: (way: WayOn) => void;
}

const APPEARANCES = [
  { id: LIGHT, name: "Light" },
  { id: DARK, name: "Dark" },
  { id: SYSTEM, name: "System" },
];

/** The first thing that an author sees in this browser, once. Everything in it can be chosen later too. */
export function Welcome({ saving, onGoOn }: WelcomeProps) {
  const safety = useId();
  // An answer given here doesn't take the question away.
  const [isAsking] = useState(() => canReport() && !isDiagnosticsDecided());
  const skin = useSkinChoice();
  const [isShowing, setIsShowing] = useState(false);

  function goOn(way: WayOn) {
    // Leaving without an answer is a no. The other two ways are about something else.
    if (way === "skip" && isAsking && !isDiagnosticsDecided()) allowDiagnostics(false);
    onGoOn(way);
  }
  return (
    <Dialog
      title="Welcome to Plotty"
      describedBy={safety}
      onClose={() => goOn("skip")}
      buttons={
        <>
          <button type="button" onClick={() => goOn("skip")}>
            Skip
          </button>
          <button type="button" onClick={() => goOn("example")}>
            Open an example
          </button>
          <button type="button" className={styles.start} onClick={() => goOn("tour")}>
            Start guided tour
          </button>
        </>
      }
    >
      <p>
        Plan a story here, scene by scene. In the guided tour, short messages explain each view when
        you open it. “Skip” leaves them off. You can start them later in System settings, in the
        menu.
      </p>
      <button type="button" className={styles.show} onClick={() => setIsShowing(true)}>
        See Plotty in action
      </button>
      {isShowing && <Slideshow onClose={() => setIsShowing(false)} />}
      {/* When it changes while this is open, the new words are said. */}
      <output className={styles.safety}>
        <span id={safety}>
          <Safety {...saving} />
        </span>
      </output>
      <fieldset className={settings.choice}>
        <legend>Appearance</legend>
        {APPEARANCES.map(({ id, name }) => (
          <label key={id}>
            <input
              type="radio"
              name="appearance"
              // The first choice, and not the link above it.
              data-focus-first={id === skin || undefined}
              checked={id === skin}
              onChange={() => chooseSkin(id)}
            />
            {name}
          </label>
        ))}
      </fieldset>
      <p className={settings.about}>
        System follows your device. There are more in System settings.
      </p>
      {isAsking && <Question />}
    </Dialog>
  );
}

/** How the work can be lost, and how to keep a copy of it elsewhere. */
function Safety({ place, failed }: WelcomeProps["saving"]) {
  // What the menu calls it.
  const download = <strong>Download story</strong>;
  if (place === "off" || failed) {
    return (
      <>
        Plotty is not keeping a copy of your story in this browser. Use {download} to download a
        file, or your work can be lost.
      </>
    );
  }
  return place === "tab" ? (
    <>
      Plotty keeps your story only while this tab is open. Use {download} regularly to download a
      backup file.
    </>
  ) : (
    <>
      Plotty keeps autosaved stories in this browser on this device. Clearing browser data can erase
      them. Use {download} regularly to download a backup file.
    </>
  );
}

/** Whether Plotty may send reports. Nothing is chosen until the author does. */
function Question() {
  const id = useId();
  const answer = useSyncExternalStore(onDiagnosticsChange, () =>
    isDiagnosticsDecided() ? areDiagnosticsAllowed() : null,
  );
  return (
    <section aria-labelledby={`${id}-title`} className={styles.question}>
      <h3 id={`${id}-title`}>Help improve Plotty?</h3>
      <p id={`${id}-about`}>
        With your permission, Plotty sends Sentry error reports, diagnostic logs, performance
        timings, notes of visits, feature usage counts and occasional masked session replays, to
        help us fix bugs and improve features. Story content stays private.
      </p>
      <div>
        <button
          type="button"
          aria-pressed={answer === true}
          aria-describedby={`${id}-about`}
          onClick={() => allowDiagnostics(true)}
        >
          Enable telemetry
        </button>
        <button
          type="button"
          aria-pressed={answer === false}
          aria-describedby={`${id}-about`}
          onClick={() => allowDiagnostics(false)}
        >
          No thanks
        </button>
      </div>
      <output>
        {answer === true && "Telemetry is on."}
        {answer === false && "Telemetry is off."}
      </output>
      <p>
        You can read all about it and change it at any time in Menu → System settings → Privacy and
        diagnostics.
      </p>
    </section>
  );
}
