import { wordsOf } from "../guides/guide.ts";
import { GUIDES } from "../guides.ts";
import { adviceId, readAdvice, type GuidePlace } from "../model/guide.ts";
import { AdviceText } from "./AdviceText.tsx";
import { FloatingWindow, type InspectorPlace } from "./FloatingWindow.tsx";
import { standOf } from "./inspectorPlaces.ts";

interface AdviceProps {
  readonly id: string | null;
  readonly place: InspectorPlace;
  readonly focusCount: number;
  /** Goes to another word of the guide, in this window. */
  readonly onTurnTo: (id: string) => void;
  readonly onClose: () => void;
}

const LIMITS = { min: { width: 260, height: 220 }, max: { width: 800, height: 900 } };

/** One stage or concept of the guide in more words, beside the page. Nothing can be changed here. */
export function Advice({ id, place, focusCount, onTurnTo, onClose }: AdviceProps) {
  const advice = id === null ? null : readAdvice(id);
  if (!advice) return null;
  const { layer, at } = advice;
  const guide = GUIDES[advice.guide];
  const words = wordsOf(guide, layer);
  const word = words.at(at);
  if (!word) return null;
  const { length } = words;
  const one = layer === "stages" ? "stage" : "concept";
  // Also for a finger, for which the words round the edge are small.
  const other = layer === "stages" ? "concepts" : "stages";
  const go = (to: GuidePlace) => onTurnTo(adviceId(advice.guide, to));
  const title = `${guide.name} — ${word.name}`;
  return (
    <FloatingWindow
      label="Guidance"
      title={title}
      about={title}
      {...standOf("guidance")}
      limits={LIMITS}
      inspector={place}
      focusCount={focusCount}
      onClose={onClose}
      footer={
        <>
          <button type="button" onClick={() => go({ layer, at: (at + length - 1) % length })}>
            Previous {one}
          </button>
          <button type="button" onClick={() => go({ layer, at: (at + 1) % length })}>
            Next {one}
          </button>
          {wordsOf(guide, other).length > 0 && (
            <button type="button" onClick={() => go({ layer: other, at: 0 })}>
              Go to the {other}
            </button>
          )}
        </>
      }
    >
      <AdviceText guide={guide} layer={layer} at={at} />
    </FloatingWindow>
  );
}
