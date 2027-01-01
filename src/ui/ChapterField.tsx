import { useRef } from "react";
import { isSaveKey } from "./keys.ts";

interface ChapterFieldProps {
  readonly label: string;
  readonly placeholder?: string;
  /** Called once, with null when the author gave up. */
  readonly onDone: (title: string | null, how: "key" | "left") => void;
}

/** Takes the title of a new chapter where it will stand. */
export function ChapterField({ label, placeholder, onDone }: ChapterFieldProps) {
  // The field goes when it is done, and is left by that.
  const isDone = useRef(false);
  function finish(value: string | null, how: "key" | "left") {
    if (isDone.current) return;
    isDone.current = true;
    onDone(value, how);
  }
  return (
    <input
      ref={(field) => {
        if (field && !isDone.current) field.focus();
      }}
      type="text"
      aria-label={label}
      placeholder={placeholder}
      autoComplete="off"
      onBlur={({ target }) => finish(target.value, "left")}
      onKeyDown={(event) => {
        // What is typed here belongs to the story that is saved.
        if (isSaveKey(event)) return finish(event.currentTarget.value, "key");
        // Return also ends a word that is being composed, such as one in Japanese.
        if (event.nativeEvent.isComposing) return;
        if (event.key === "Enter") finish(event.currentTarget.value, "key");
        else if (event.key === "Escape") finish(null, "key");
        else return;
        event.preventDefault();
      }}
    />
  );
}
