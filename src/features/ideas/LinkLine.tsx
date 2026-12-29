import {
  EdgeLabelRenderer,
  getStraightPath,
  Handle,
  Position,
  type Edge,
  type EdgeProps,
} from "@xyflow/react";
import type { Pair } from "../../model/ideaLinks.ts";
import styles from "./Ideas.module.css";

export type LinkEdge = Edge<
  { readonly label: string; readonly between: Pair; readonly onOpen: (between: Pair) => void },
  "link"
>;

/** The library draws lines between these. Both lie in the middle of the card, where none shows. */
export function LineEnds() {
  return (["source", "target"] as const).map((type) => (
    <Handle
      key={type}
      type={type}
      position={Position.Top}
      isConnectable={false}
      className={styles.lineEnd}
    />
  ));
}

/** The line between two cards, from middle to middle. The cards lie over it. */
export function LinkLine({ sourceX, sourceY, targetX, targetY, data }: EdgeProps<LinkEdge>) {
  const [path, x, y] = getStraightPath({ sourceX, sourceY, targetX, targetY });
  return (
    <>
      <path d={path} className={styles.line} />
      <path d={path} className={styles.lineReach} />
      {data && data.label !== "" && (
        <EdgeLabelRenderer>
          <button
            type="button"
            // The keyboard finds the links of a card beside the board.
            tabIndex={-1}
            title={data.label}
            className={styles.lineLabel}
            style={{ transform: `translate(-50%, -50%) translate(${x}px, ${y}px)` }}
            onClick={() => data.onOpen(data.between)}
          >
            {data.label}
          </button>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

export type HiddenEdge = Edge<Record<string, never>, "hidden">;

/** The dashed line between two cards that are joined through ideas that don't show. */
export function HiddenLine({ sourceX, sourceY, targetX, targetY }: EdgeProps<HiddenEdge>) {
  const [path] = getStraightPath({ sourceX, sourceY, targetX, targetY });
  return <path d={path} data-hidden="true" className={styles.line} />;
}
