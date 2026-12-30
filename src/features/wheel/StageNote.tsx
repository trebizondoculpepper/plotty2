import type { Guide } from "../../guides/guide.ts";
import { Dialog } from "../../ui/Dialog.tsx";

interface StageNoteProps {
  readonly guide: Guide;
  /** From 0. */
  readonly stage: number;
  readonly onStage: (stage: number) => void;
  readonly onClose: () => void;
}

/** One stage of a guide in more words. It stands on its own, so it needs no other page. */
export function StageNote({ guide, stage: at, onStage, onClose }: StageNoteProps) {
  const { name, part, hint, purpose, example, link } = guide.stages[at];
  const { length } = guide.stages;
  return (
    <Dialog
      title={name}
      onClose={onClose}
      buttons={
        <>
          <button type="button" onClick={() => onStage((at + length - 1) % length)}>
            Previous stage
          </button>
          <button type="button" onClick={() => onStage((at + 1) % length)}>
            Next stage
          </button>
          <button type="button" data-focus-first onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      <div aria-live="polite">
        <p>
          Stage {at + 1} of {length} in {guide.name}.{part && ` Part: ${part}.`}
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
        <p>
          <a href={link} target="_blank" rel="noopener noreferrer">
            Read about “{name}” at {guide.source} (opens in a new tab)
          </a>
        </p>
      )}
    </Dialog>
  );
}
