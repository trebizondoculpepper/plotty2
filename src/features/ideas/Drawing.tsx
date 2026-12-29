import { useId, type ReactNode } from "react";
import { readDrawing, SHEET, type Stroke } from "../../model/drawing.ts";
import styles from "./Drawing.module.css";

const { width, height } = SHEET;

interface DrawingProps {
  /** As the story keeps it. */
  readonly drawing: string;
  /** What is being drawn at the moment. */
  readonly live?: Stroke | null;
  /** For a copy so small that the lines of the pen would hardly show. */
  readonly isSmall?: boolean;
}

/** The strokes of a sketch, for an SVG that is as large as the sheet. */
export function Drawing({ drawing, live = null, isSmall = false }: DrawingProps) {
  const id = useId();
  const kept = readDrawing(drawing);
  const strokes = live ? [...kept, live] : kept;

  // An eraser takes away from all that was drawn before it, and from nothing after.
  let picture: ReactNode = null;
  runsOf(strokes).forEach((run, i) => {
    const paths = run.map((stroke, n) => <Line key={n} stroke={stroke} isSmall={isSmall} />);
    if (run[0].tool !== "eraser") {
      picture = (
        <>
          {picture}
          {paths}
        </>
      );
      return;
    }
    picture = (
      <>
        <mask
          id={`${id}-${i}`}
          maskUnits="userSpaceOnUse"
          x={0}
          y={0}
          width={width}
          height={height}
        >
          {/* A mask goes by how light it is: what is white stays. */}
          <rect width={width} height={height} fill="white" />
          <g stroke="black">{paths}</g>
        </mask>
        <g mask={`url(#${id}-${i})`}>{picture}</g>
      </>
    );
  });
  return <g className={styles.drawing}>{picture}</g>;
}

interface LineProps {
  readonly stroke: Stroke;
  readonly isSmall: boolean;
}

function Line({ stroke: { tool, ink, width: own, points }, isSmall }: LineProps) {
  const [first, ...rest] = points;
  // A line without a length is a dot, because its ends are round.
  const path = `M${first.x} ${first.y}${(rest.length === 0 ? [first] : rest).map(({ x, y }) => `L${x} ${y}`).join("")}`;
  return (
    <path
      d={path}
      strokeWidth={isSmall && tool === "pen" ? own * 4 : own}
      data-tool={tool}
      data-ink={tool === "eraser" ? undefined : ink}
    />
  );
}

/** The strokes in groups that follow each other, of erasers and of the rest. */
function runsOf(strokes: readonly Stroke[]): readonly (readonly Stroke[])[] {
  const runs: Stroke[][] = [];
  for (const stroke of strokes) {
    const last = runs.at(-1);
    if (last && (last[0].tool === "eraser") === (stroke.tool === "eraser")) last.push(stroke);
    else runs.push([stroke]);
  }
  return runs;
}
