import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import type { Details } from "../storage/saves.ts";
import { canReport } from "../reports/reports.ts";
import { onSent, type Report, reportOf, send, sentReport } from "../reports/send.ts";
import { areDiagnosticsAllowed, onDiagnosticsChange } from "../state/diagnostics.ts";
import styles from "./TechnicalDetails.module.css";

interface TechnicalDetailsProps {
  readonly details: Details;
  /** What failed, where several of these can be on the page. */
  readonly about?: string;
}

/**
 * What is open below the buttons, as it was when it opened, so that it stays what it says. Only a
 * report that was sent from another place shows what went from there.
 */
type Open =
  | { readonly part: "details"; readonly text: string }
  | { readonly part: "report"; readonly report: Report };

/** What helps to find a mistake in the app, to copy or to send. Both are closed at first. */
export function TechnicalDetails({ details, about }: TechnicalDetailsProps) {
  const [open, setOpen] = useState<Open | null>(null);
  const [said, setSaid] = useState({ words: "", times: 0 });
  const [isSending, setIsSending] = useState(false);
  const sent = useSyncExternalStore(onSent, () =>
    open?.part === "report" ? sentReport(open.report.number) : null,
  );
  const text = open?.part === "report" ? (sent ?? open.report).text : (open?.text ?? "");
  const field = useRef<HTMLTextAreaElement>(null);
  const answer = useRef<HTMLOutputElement>(null);
  const reportButton = useRef<HTMLButtonElement>(null);
  const content = useId();
  const which = about === undefined ? "" : `: ${about}`;

  useEffect(() => {
    if (said.times > 0) answer.current?.scrollIntoView({ block: "nearest" });
  }, [said]);

  const say = (words: string) => setSaid(({ times }) => ({ words, times: times + 1 }));

  function show(next: Open | null) {
    // What came of it is said here.
    if (isSending) return;
    setOpen(next);
    setSaid({ words: "", times: 0 });
  }

  async function copy() {
    const isCopied = await copyText(text);
    if (!isCopied) {
      field.current?.focus();
      field.current?.select();
    }
    say(
      isCopied
        ? "Copied."
        : "The browser doesn’t let Plotty copy. The details are selected, so you can copy them yourself, for example with Ctrl+C or ⌘C.",
    );
  }

  async function sendIt(report: Report) {
    if (isSending) return;
    setIsSending(true);
    say("Sending…");
    const isSent = await send(report);
    // The button that was pressed goes away.
    if (isSent) reportButton.current?.focus();
    setIsSending(false);
    say(
      isSent
        ? "The report was sent."
        : "The report wasn’t sent. You may be offline, or something in the browser blocks Sentry. You can try again, or copy the details to keep them.",
    );
  }

  const toggle = (part: Open["part"]) => ({
    type: "button" as const,
    "aria-expanded": open?.part === part,
    "aria-controls": open?.part === part ? content : undefined,
  });
  const name = open?.part === "report" ? "Text of the report" : "Text of the technical details";

  return (
    <div className={styles.details}>
      <div className={styles.row}>
        <button
          {...toggle("details")}
          aria-label={`Technical details${which}`}
          onClick={() =>
            show(open?.part === "details" ? null : { part: "details", text: details.text })
          }
        >
          Technical details
        </button>
        {canReport() && (
          <button
            {...toggle("report")}
            ref={reportButton}
            aria-label={`Report this bug${which}`}
            onClick={() => {
              if (open?.part === "report") {
                show(null);
                return;
              }
              const report = reportOf(details);
              show({ part: "report", report });
            }}
          >
            Report this bug
          </button>
        )}
      </div>
      {open && (
        <div id={content} className={styles.content}>
          {open.part === "report" ? (
            <About isSent={sent !== null} />
          ) : (
            <p>
              For whoever looks for the mistake. Nothing of your story is in it, and it isn’t sent.
            </p>
          )}
          <textarea
            ref={field}
            readOnly
            aria-label={`${name}${which}`}
            rows={Math.min(text.split("\n").length, 8)}
            value={text}
          />
          <div className={styles.row}>
            {open.part === "report" && sent === null && (
              <>
                <button
                  type="button"
                  aria-label={`Send report${which}`}
                  aria-disabled={isSending}
                  onClick={() => void sendIt(open.report)}
                >
                  Send report
                </button>
                <button
                  type="button"
                  aria-label={`Cancel the report${which}`}
                  aria-disabled={isSending}
                  onClick={() => {
                    if (isSending) return;
                    reportButton.current?.focus();
                    show(null);
                  }}
                >
                  Cancel
                </button>
              </>
            )}
            <button type="button" aria-label={`Copy details${which}`} onClick={() => void copy()}>
              Copy details
            </button>
          </div>
          <output ref={answer}>
            {said.words !== "" && <span key={said.times}>{said.words}</span>}
          </output>
        </div>
      )}
    </div>
  );
}

/** What sending it means, or that it was sent. */
function About({ isSent }: { readonly isSent: boolean }) {
  const isAutomatic = useSyncExternalStore(onDiagnosticsChange, areDiagnosticsAllowed);
  if (isSent) return <p>You have sent this report. If you ask about it, give its number.</p>;
  return (
    <>
      <p>
        This sends one diagnostic report to Sentry.{" "}
        {isAutomatic
          ? "Automatic telemetry is on and stays on, so Sentry may know of this already."
          : "Automatic telemetry will remain off."}
      </p>
      <p>
        Sentry is a service where the makers of Plotty read reports. Yours isn’t a public issue on
        GitHub, and nobody answers it. The text below is what is sent, and nothing of your story is
        in it.
      </p>
    </>
  );
}

/** Whether it worked. Some browsers refuse, and some have no way to do it on such a page. */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
