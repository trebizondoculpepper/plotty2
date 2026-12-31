import { CurvedLabel } from "./CurvedLabel.tsx";
import { middleOf, point, wedgePath } from "./geometry.ts";
import { isOnLine, perimeterArcs } from "./guideWords.ts";
import { HubLayer } from "./HubLayer.tsx";
import type { HubLayerOf } from "./HubStages.tsx";
import { hubLabel } from "./labels.ts";
import styles from "./Wheel.module.css";

/** Around the stages, and nearer to the middle if there are none. */
const AROUND = { band: { inner: 154, outer: 188 }, largest: 13 };
const ALONE = { band: { inner: 84, outer: 176 }, largest: 18 };
/** Along the circle, between a word and the end of its part. */
const GAP = 5;

/** The broader concepts of a guide, whose words follow the edge of the hub. */
export function HubPerimeter({ guide, stages, measure, turn }: HubLayerOf) {
  const { perimeter } = guide;
  if (!perimeter) return null;
  const { band, largest } = guide.stages.length > 0 ? AROUND : ALONE;
  // A part that went all the way round would have no outline.
  const arcs = perimeterArcs(perimeter).map(({ start, width }) => ({
    start: start + turn,
    width: Math.min(width, 359),
  }));

  function draw(i: number) {
    const arc = arcs[i];
    const { name } = guide.perimeter?.concepts[i] ?? { name: "" };
    const isMain = Boolean(perimeter?.isCross) && isOnLine(i);
    const room = middleOf(band) * Math.min(arc.width, 170) * (Math.PI / 180) - 2 * GAP;
    // Capitals have a space of 1 between them, and are bold.
    const label = isMain
      ? hubLabel(name.toUpperCase(), largest, room, (text) => measure(text) * 1.17)
      : hubLabel(name, largest, room, measure);
    return (
      <>
        <path data-shape d={wedgePath(band, arc)} />
        <CurvedLabel
          label={label}
          arc={arc}
          band={band}
          className={isMain ? styles.axis : undefined}
        />
      </>
    );
  }

  // The two lines of a cross, or one where each part begins, so that its stages can be told.
  const lines = perimeter.isCross
    ? `M 0 -${band.inner} V ${band.inner} M -${band.inner} 0 H ${band.inner}`
    : arcs
        .map(({ start }) => `M ${point(band.inner, start)} L ${point(band.outer, start)}`)
        .join(" ");

  return (
    <g className={styles.perimeter}>
      {perimeter.concepts.length > 1 && (
        <path
          aria-hidden="true"
          d={lines}
          transform={perimeter.isCross ? `rotate(${turn})` : undefined}
          className={perimeter.isCross ? styles.axes : styles.ends}
        />
      )}
      <HubLayer guide={guide} layer="concepts" stages={stages} draw={draw} />
    </g>
  );
}
