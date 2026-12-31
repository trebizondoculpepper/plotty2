import type { Guide } from "../../guides/guide.ts";
import { wordsOf } from "./guideWords.ts";
import type { Place } from "./useStages.ts";
import { Dialog } from "../../ui/Dialog.tsx";

interface StageNoteProps {
  readonly guide: Guide;
  readonly place: Place;
  readonly onPlace: (place: Place) => void;
  readonly onClose: () => void;
}

/** One stage or concept of a guide in more words. It stands on its own, so it needs no other page. */
export function StageNote({ guide, place, onPlace, onClose }: StageNoteProps) {
  const { layer, at } = place;
  const words = wordsOf(guide, layer);
  const { name, hint, purpose, example, link, source = guide.source } = words[at];
  const part = layer === "stages" ? guide.stages[at].part : undefined;
  const { length } = words;
  const [one, One] = layer === "stages" ? ["stage", "Stage"] : ["concept", "Concept"];
  // Also for a finger, for which the words round the edge are small.
  const other = layer === "stages" ? "concepts" : "stages";
  const go = (to: number) => onPlace({ layer, at: to % length });
  return (
    <Dialog
      title={name}
      onClose={onClose}
      buttons={
        <>
          <button type="button" onClick={() => go(at + length - 1)}>
            Previous {one}
          </button>
          <button type="button" onClick={() => go(at + 1)}>
            Next {one}
          </button>
          {wordsOf(guide, other).length > 0 && (
            <button type="button" onClick={() => onPlace({ layer: other, at: 0 })}>
              Go to the {other}
            </button>
          )}
          <button type="button" data-focus-first onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      <div aria-live="polite">
        <p>
          {One} {at + 1} of {length} in {guide.name}.{part && ` Part: ${part}.`}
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
            Read about “{name}” at {source} (opens in a new tab)
          </a>
        </p>
      )}
    </Dialog>
  );
}
