import { wordsOf, type Guide } from "../guides/guide.ts";
import type { GuidePlace } from "../model/guide.ts";
import styles from "./Advice.module.css";

interface AdviceTextProps extends GuidePlace {
  readonly guide: Guide;
}

/** What a stage or a concept of a guide is. It stands on its own, so it needs no other page. */
export function AdviceText({ guide, layer, at }: AdviceTextProps) {
  const words = wordsOf(guide, layer);
  const { name, hint, purpose, example, link, source = guide.source } = words[at];
  const part = layer === "stages" ? guide.stages[at].part : undefined;
  return (
    <>
      <div aria-live="polite">
        <h3>{name}</h3>
        <p>
          {layer === "stages" ? "Stage" : "Concept"} {at + 1} of {words.length} in {guide.name}.
          {part && ` Part: ${part}.`}
        </p>
        <p>
          <strong>{hint}</strong> {purpose}
        </p>
        {example && (
          <p>
            <strong>For example:</strong> {example}
          </p>
        )}
      </div>
      {link && (
        <p className={styles.more}>
          <a href={link} target="_blank" rel="noopener noreferrer">
            Read about “{name}” at {source} (opens in a new tab)
          </a>
        </p>
      )}
    </>
  );
}
