import { countWords } from "../model/richText.ts";
import type { RichText } from "../model/story.ts";
import { FormattedText } from "../ui/FormattedText.tsx";
import styles from "./RichTextEditor.module.css";

interface WaitingTextProps {
  readonly label: string;
  readonly describedBy?: string;
  readonly value: RichText;
  readonly placeholder: string;
  readonly onFocus: () => void;
}

/**
 * What a `RichTextEditor` on paper shows, without the editor. A long page has too many texts for an
 * editor each. It has the same size, and with the focus it is to be replaced by the editor.
 */
export function WaitingText(props: WaitingTextProps) {
  const { label, describedBy, value, placeholder, onFocus } = props;
  return (
    <div className={styles.paper}>
      <div className={styles.field}>
        <div
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- it holds formatted text
          role="textbox"
          tabIndex={0}
          aria-multiline="true"
          aria-label={label}
          aria-describedby={describedBy}
          className={styles.text}
          onFocus={onFocus}
        >
          {countWords(value) === 0 ? (
            <p className={styles.waiting}>{placeholder}</p>
          ) : (
            <FormattedText text={value} />
          )}
        </div>
      </div>
    </div>
  );
}
