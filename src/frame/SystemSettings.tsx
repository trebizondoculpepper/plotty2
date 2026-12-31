import { useId, useState, useSyncExternalStore } from "react";
import { areReportsWaiting, canReport } from "../reports/reports.ts";
import {
  allowDiagnostics,
  areDiagnosticsAllowed,
  onDiagnosticsChange,
} from "../state/diagnostics.ts";
import { areToursOn, onToursChange, resetTours, turnTours } from "../state/tours.ts";
import { turnPointers, useThemedPointers } from "../theme/pointers.ts";
import { chooseSkin, SKINS, useSkin } from "../theme/skins.ts";
import type { Autosave, AutosaveState } from "../state/autosave.ts";
import { Dialog } from "../ui/Dialog.tsx";
import { AutosaveChoice } from "./AutosaveChoice.tsx";
import styles from "./SystemSettings.module.css";

/** What can be changed here. */
export type Setting = "skin" | "pointers" | "tours" | "resetTours" | "autosave" | "diagnostics";

interface SystemSettingsProps {
  /** Which of them has the focus first. */
  readonly wanted: Setting;
  readonly onClose: () => void;
  readonly autosave: Autosave;
  readonly saving: AutosaveState;
}

/** Choices about the app. This device remembers them, and they never go into a story. */
export function SystemSettings({ wanted, onClose, autosave, saving }: SystemSettingsProps) {
  const skin = useSkin();
  const hasPointers = useThemedPointers();
  const hasTours = useSyncExternalStore(onToursChange, areToursOn);
  const [isReset, setIsReset] = useState(false);
  return (
    <Dialog
      title="System settings"
      onClose={onClose}
      buttons={
        <button type="button" onClick={onClose}>
          Close
        </button>
      }
    >
      <fieldset className={styles.choice}>
        <legend>Skin</legend>
        {SKINS.map(({ id, name }) => (
          <label key={id}>
            <input
              type="radio"
              name="skin"
              data-focus-first={(wanted === "skin" && id === skin) || undefined}
              checked={id === skin}
              onChange={() => chooseSkin(id)}
            />
            {name}
          </label>
        ))}
      </fieldset>
      <p className={styles.about}>
        What the app looks like. It is remembered on this device, and changes no story.
      </p>
      <label className={styles.switch}>
        <input
          type="checkbox"
          role="switch"
          data-focus-first={wanted === "pointers" || undefined}
          checked={hasPointers}
          aria-checked={hasPointers}
          aria-describedby="about-pointers"
          onChange={(event) => turnPointers(event.target.checked)}
        />
        Themed pointers
      </label>
      <p id="about-pointers" className={styles.about}>
        Each skin has a mouse pointer of its own. Off, the pointer of your computer shows.
      </p>
      <label className={styles.switch}>
        <input
          type="checkbox"
          role="switch"
          data-focus-first={wanted === "tours" || undefined}
          checked={hasTours}
          aria-checked={hasTours}
          aria-describedby="about-tours"
          onChange={(event) => turnTours(event.target.checked)}
        />
        Enable guided tours
      </label>
      <p id="about-tours" className={styles.about}>
        Short messages that explain each view once. Off, none shows, and Plotty remembers which ones
        you have seen.
      </p>
      <div className={styles.reset}>
        <button
          type="button"
          data-focus-first={wanted === "resetTours" || undefined}
          onClick={() => {
            resetTours();
            // The notice about autosave is a message of the same kind.
            autosave.tellAgain();
            setIsReset(true);
          }}
        >
          Reset guided tours
        </button>
        <output>
          {isReset &&
            (hasTours
              ? "The guided tours start again."
              : "The guided tours start again once they are enabled.")}
        </output>
      </div>
      <AutosaveChoice autosave={autosave} saving={saving} isWanted={wanted === "autosave"} />
      <Diagnostics isWanted={wanted === "diagnostics"} />
    </Dialog>
  );
}

/** Whether Plotty may tell its makers how it does. */
function Diagnostics({ isWanted }: { readonly isWanted: boolean }) {
  const id = useId();
  const isAllowed = useSyncExternalStore(onDiagnosticsChange, areDiagnosticsAllowed);
  const isWaiting = useSyncExternalStore(onDiagnosticsChange, areReportsWaiting);
  return (
    <section aria-labelledby={`${id}-title`} className={styles.part}>
      <h3 id={`${id}-title`}>Privacy and diagnostics</h3>
      <label className={styles.switch}>
        <input
          type="checkbox"
          role="switch"
          data-focus-first={isWanted || undefined}
          checked={isAllowed}
          aria-checked={isAllowed}
          aria-describedby={`${id}-about`}
          onChange={(event) => allowDiagnostics(event.target.checked)}
        />
        Send diagnostics to Sentry
      </label>
      <p id={`${id}-about`} className={styles.about}>
        On, Plotty sends reports by itself to Sentry, a service that collects them: what failed, a
        short log, how fast the page was, how often each view and a few features are used, and
        sometimes a recording of where the pointer went, with every word and picture hidden. Your
        story is never in it. Off, none is sent.
        {!canReport() && " This copy of Plotty never sends any."}
      </p>
      <output>
        {isWaiting && "Reports start again when you refresh the page or next open Plotty."}
      </output>
    </section>
  );
}
