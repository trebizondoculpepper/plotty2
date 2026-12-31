import { useId, useSyncExternalStore } from "react";
import { areReportsWaiting, canReport } from "../reports/reports.ts";
import {
  allowDiagnostics,
  areDiagnosticsAllowed,
  onDiagnosticsChange,
} from "../state/diagnostics.ts";
import styles from "./SystemSettings.module.css";

/** Whether Plotty may tell its makers how it does, and all that this means. */
export function Diagnostics({ isWanted }: { readonly isWanted: boolean }) {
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
      <Explanation />
    </section>
  );
}

/**
 * What is said here has to be true of everything that leaves the page. `e2e/reports.spec.ts` fails
 * when a kind of report is sent that the list doesn’t have.
 */
function Explanation() {
  return (
    <>
      <h4>Why Sentry</h4>
      <p>
        When something fails in your browser, the makers of Plotty can’t see it. Sentry collects
        such reports, and they read them there to mend mistakes and to see what is used.
      </p>
      <h4>What is sent while this is on</h4>
      <ul>
        <li>
          <strong>Errors:</strong> each one, with its kind, its place in Plotty’s code, the time,
          the open view, what was clicked just before, such as “button”, your browser and kind of
          system, and the version of Plotty.
        </li>
        <li>
          <strong>Visits:</strong> when Plotty was opened, whether an error happened, and how many
          reports were left out.
        </li>
        <li>
          <strong>Logs:</strong> a fixed sentence when a story can’t be opened, saved or autosaved.
        </li>
        <li>
          <strong>Times:</strong> in one visit of ten, how long loading and reacting took.
        </li>
        <li>
          <strong>Counts:</strong> how often Plotty, each view and a few features are used. Each
          count goes by itself, with nothing in it that joins it to another.
        </li>
        <li>
          <strong>Recordings:</strong> in one visit of ten, and around each error: the layout, the
          pointer and the clicks. Every letter is an asterisk. Drawings, pictures, links and
          formatted texts are empty boxes. Colours and the length of words can be seen.
        </li>
      </ul>
      <h4>What stays private</h4>
      <p>
        Your story: its texts, titles, notes, ideas and pictures, the names of tags and files, and
        what you search for. Your name isn’t sent either, since Plotty doesn’t know it. As with
        every website, Sentry can see the network address that a report comes from. It is told not
        to keep it.
      </p>
      <h4>Reports that you send yourself</h4>
      <p>
        On the published page, “Report this bug” beside an error shows you one report, and sends it
        to Sentry only when you say so. That works whether this is on or off, and changes nothing
        here. A report that you write on GitHub is something else: everyone can read it.
      </p>
      <h4>Changing your mind</h4>
      <p>
        This starts off, and you can turn it off at any time. Then it stops at once, and what wasn’t
        sent yet is dropped. What was sent before stays at Sentry.
      </p>
    </>
  );
}
