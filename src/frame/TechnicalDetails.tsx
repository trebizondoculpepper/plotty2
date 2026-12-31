import { useEffect, useId, useRef, useState } from "react";
import styles from "./TechnicalDetails.module.css";

interface TechnicalDetailsProps {
  /** Made by `detailsOf`, so that it holds nothing private. */
  readonly details: string;
  /** What failed, where several of these can be on the page. */
  readonly about?: string;
}

/** What helps to find a mistake in the app. It is closed at first, and is sent nowhere. */
export function TechnicalDetails({ details, about }: TechnicalDetailsProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [said, setSaid] = useState({ words: "", times: 0 });
  const field = useRef<HTMLTextAreaElement>(null);
  const answer = useRef<HTMLOutputElement>(null);
  const content = useId();
  const which = about === undefined ? "" : `: ${about}`;

  useEffect(() => {
    if (said.times > 0) answer.current?.scrollIntoView({ block: "nearest" });
  }, [said]);

  async function copy() {
    const isCopied = await copyText(details);
    if (!isCopied) {
      field.current?.focus();
      field.current?.select();
    }
    const words = isCopied
      ? "Copied."
      : "The browser doesn’t let Plotty copy. The details are selected, so you can copy them yourself, for example with Ctrl+C or ⌘C.";
    setSaid(({ times }) => ({ words, times: times + 1 }));
  }

  return (
    <div className={styles.details}>
      <button
        type="button"
        aria-label={`Technical details${which}`}
        aria-expanded={isOpen}
        aria-controls={isOpen ? content : undefined}
        onClick={() => {
          setIsOpen(!isOpen);
          setSaid({ words: "", times: 0 });
        }}
      >
        Technical details
      </button>
      {isOpen && (
        <div id={content} className={styles.content}>
          <p>
            For whoever looks for the mistake. Nothing of your story is in it, and it isn’t sent.
          </p>
          <button type="button" aria-label={`Copy details${which}`} onClick={() => void copy()}>
            Copy details
          </button>
          {/* Above the text, which gets the focus and is scrolled to. */}
          <output ref={answer}>
            {said.words !== "" && <span key={said.times}>{said.words}</span>}
          </output>
          <textarea
            ref={field}
            readOnly
            aria-label={`Text of the technical details${which}`}
            rows={Math.min(details.split("\n").length, 8)}
            value={details}
          />
        </div>
      )}
    </div>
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
