import { useId, useRef, useState } from "react";
import { FULL, INKS, readDrawing, SHEET, type Stroke, type Tool } from "../model/drawing.ts";
import type { Idea } from "../model/story.ts";
import { ideaWords } from "../model/titles.ts";
import { ConfirmButton } from "../ui/ConfirmButton.tsx";
import { Said } from "../ui/Said.tsx";
import { usePartName } from "../ui/partName.ts";
import { count } from "../ui/words.ts";
import { Drawing } from "../ui/Drawing.tsx";
import styles from "./Sketch.module.css";
import { useDrawing, type Pen } from "./useDrawing.ts";
import { useSaid } from "../ui/useSaid.ts";

const TOOLS: readonly (readonly [Tool, string])[] = [
  ["pen", "Pen"],
  ["marker", "Marker"],
  ["eraser", "Eraser"],
];
/** The share of the room from which on it says that little is left. */
const NEARLY = 0.8;

interface SketchProps {
  readonly idea: Idea;
  readonly pen: Pen;
  readonly onPen: (pen: Pen) => void;
  /** Says whether there was room for it. */
  readonly onStroke: (stroke: Stroke) => boolean;
  readonly onErase: (which: "last" | "all") => void;
}

/** The sheet of an idea, and what to draw on it with. */
export function Sketch({ idea, pen, onPen, onStroke, onErase }: SketchProps) {
  const { drawing } = idea;
  const inks = useId();
  const name = usePartName("Sketch");
  const sheet = useRef<SVGSVGElement>(null);
  /** The drawing that had no room for a stroke. The message goes as soon as it changes. */
  const [refused, setRefused] = useState<string | null>(null);
  const { live, handlers } = useDrawing(sheet, pen, (stroke) => {
    setRefused(onStroke(stroke) ? null : drawing);
  });
  const isEmpty = drawing === "";
  const strokes = readDrawing(drawing).length;
  const [said, setSaid] = useSaid();
  return (
    <section aria-label={name} className={styles.sketch}>
      <div className={styles.tools}>
        {TOOLS.map(([tool, name]) => (
          <button
            key={tool}
            type="button"
            aria-pressed={tool === pen.tool}
            onClick={() => onPen({ ...pen, tool })}
          >
            {name}
          </button>
        ))}
        <fieldset aria-label="Ink" className={styles.inks}>
          {INKS.map((ink) => (
            <label key={ink} data-ink={ink}>
              <input
                type="radio"
                name={inks}
                aria-label={`Ink ${ink + 1}`}
                checked={ink === pen.ink}
                onChange={() =>
                  onPen({ ...pen, ink, tool: pen.tool === "eraser" ? "pen" : pen.tool })
                }
              />
            </label>
          ))}
        </fieldset>
        <button
          type="button"
          aria-label="Undo the last stroke"
          aria-disabled={isEmpty}
          onClick={() => {
            if (isEmpty) return;
            onErase("last");
            setSaid(`Last stroke undone. ${count(strokes - 1, "stroke")} left.`);
          }}
        >
          Undo
        </button>
        <ConfirmButton
          key={idea.id}
          label="Clear"
          name="Clear the sketch"
          question="Sure?"
          asks="Clear the sketch?"
          onConfirm={() => {
            onErase("all");
            setSaid("Sketch cleared.");
          }}
        />
      </div>
      <div className={styles.paper}>
        <svg
          ref={sheet}
          role="img"
          aria-label={`Sketch of ${ideaWords(idea)}, ${isEmpty ? "empty" : count(strokes, "stroke")}`}
          viewBox={`0 0 ${SHEET.width} ${SHEET.height}`}
          {...handlers}
        >
          <Drawing drawing={drawing} live={live} />
        </svg>
      </div>
      <div className={styles.tools}>
        <label>
          <input
            type="checkbox"
            checked={pen.fingerDraws}
            onChange={({ target }) => onPen({ ...pen, fingerDraws: target.checked })}
          />{" "}
          Finger draws
        </label>
        <span>
          {(drawing.length / 1024).toFixed(1)} KB of {FULL / 1024} KB.
        </span>
      </div>
      <output>
        {refused === drawing
          ? "This sketch is full. Undo, erase or clear some of it to keep drawing."
          : drawing.length > FULL * NEARLY && "Nearly full."}
      </output>
      <Said>{said}</Said>
    </section>
  );
}
