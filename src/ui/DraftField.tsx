import { useId, useState, type KeyboardEvent } from "react";
import { isSaveKey } from "./keys.ts";
import styles from "./DraftField.module.css";

interface DraftFieldProps {
  readonly label: string;
  /** For a field in a list, where the words before it already say what it is. */
  readonly hideLabel?: boolean;
  /** Ends the name of the field, for one of many with the same label. It isn't shown. */
  readonly where?: string;
  readonly value: string;
  /** Keeps what was typed, or says why it can't. */
  readonly onSave: (value: string) => string | null;
  readonly lines?: number;
  readonly placeholder?: string;
  readonly inputMode?: "decimal" | "numeric";
  /** Return was pressed, and the text is kept. */
  readonly onEnter?: () => void;
  /** Words that the field suggests. */
  readonly suggestions?: readonly string[];
}

/**
 * A field whose text is kept when the author leaves it or, on one line, presses Return. Escape
 * brings back what was there. What is refused goes when the author leaves the field.
 */
export function DraftField({
  label,
  hideLabel = false,
  where,
  value,
  onSave,
  lines = 1,
  suggestions,
  onEnter,
  ...rest
}: DraftFieldProps) {
  const id = useId();
  const [typed, setTyped] = useState<{ readonly from: string; readonly to: string } | null>(null);
  // Newer words from elsewhere are never replaced by what was begun before them.
  const draft = typed?.from === value ? typed.to : null;
  const setDraft = (to: string | null) => setTyped(to === null ? null : { from: value, to });
  const [problem, setProblem] = useState<string | null>(null);

  function save(): boolean {
    if (draft === null) return true;
    const refused = draft === value ? null : onSave(draft);
    setProblem(refused);
    if (refused === null) setDraft(null);
    return refused === null;
  }

  function onKeyDown(event: KeyboardEvent) {
    // What is typed here belongs to the story that is saved.
    if (isSaveKey(event)) save();
    if (event.key === "Escape" && draft !== null) {
      event.preventDefault();
      setDraft(null);
      setProblem(null);
    }
    // Return also ends a word that is being composed, such as one in Japanese.
    if (event.key === "Enter" && lines === 1 && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (save()) onEnter?.();
    }
  }

  const props = {
    ...rest,
    id,
    value: draft ?? value,
    "aria-label": where ? `${label}, ${where}` : hideLabel ? label : undefined,
    "aria-invalid": problem !== null,
    "aria-describedby": problem === null ? undefined : `${id}-problem`,
    onKeyDown,
    onBlur() {
      if (!save()) setDraft(null);
    },
  };
  return (
    <div className={styles.field}>
      {!hideLabel && <label htmlFor={id}>{label}</label>}
      {lines === 1 ? (
        <input
          {...props}
          type="text"
          autoComplete="off"
          list={suggestions && `${id}-suggestions`}
          onChange={({ target }) => setDraft(target.value)}
        />
      ) : (
        <textarea {...props} rows={lines} onChange={({ target }) => setDraft(target.value)} />
      )}
      {suggestions && (
        <datalist id={`${id}-suggestions`}>
          {suggestions.map((words) => (
            <option key={words}>{words}</option>
          ))}
        </datalist>
      )}
      {problem !== null && (
        <p role="alert" id={`${id}-problem`} className={styles.problem}>
          {problem}
        </p>
      )}
    </div>
  );
}
