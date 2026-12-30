import type { Mistake } from "../storage/readStory.ts";
import styles from "./Mistakes.module.css";

interface MistakesProps {
  readonly id?: string;
  readonly mistakes: readonly Mistake[];
}

/** What wasn't right in a file or a copy, and what became of each. */
export function Mistakes({ id, mistakes }: MistakesProps) {
  return (
    // The keyboard scrolls a long one.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
    <ul id={id} tabIndex={0} aria-label="What wasn’t right" className={styles.mistakes}>
      {mistakes.map(({ line, thing, problem, result }, i) => (
        // The list never changes, and two mistakes can read the same.
        // oxlint-disable-next-line react/no-array-index-key
        <li key={i}>
          {thing && <strong>{thing}, </strong>}
          {thing ? "line" : "Line"} {line}: {problem} {result}
        </li>
      ))}
    </ul>
  );
}
