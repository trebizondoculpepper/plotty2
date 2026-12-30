// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { useId } from "react";
import { FIRST_HUB as HUB } from "../../model/hub.ts";
import type { Story } from "../../model/story.ts";
import type { Measure } from "../../ui/measure.ts";
import { textPath } from "./geometry.ts";
import { centerLabel, hubLabel, LINE, type Label } from "./labels.ts";
import styles from "./Wheel.module.css";

const CONTRAST_RADIUS = 168;
/** Along the circle, where one of each together has a quarter: 264 units. */
const ROOM = { axis: 148, diagonal: 108 };

/** The middle, while there are no stages around it. */
const CENTER = { room: 210, radius: 122, largest: 22, gap: 8 };

interface HubProps {
  readonly story: Pick<Story, "title" | "guide">;
  readonly measure: Measure;
  /** How far the wheel is turned, in degrees. The words stay level, or follow the circle. */
  readonly turn: number;
}

/** The title and the link, while there is no guide. A guide has its own stages there, which are buttons. */
function partsOf({ story, measure }: Pick<HubProps, "story" | "measure">) {
  const title = story.title.trim() === "" ? "Untitled" : story.title.trim();
  return { title, center: story.guide ? null : centerOf(title, measure) };
}

/** The words in the middle, the same in every story but for its title. They don't depend on the scenes. */
export function Hub({ story, measure, turn }: HubProps) {
  const { title, center } = partsOf({ story, measure });
  const gap = center?.radius ?? 0;
  const said = [
    "The hub.",
    ...(center ? [`Story: ${title}.`] : []),
    `Contrasts: ${[...HUB.outer, ...HUB.middle].join(", ")}.`,
  ];
  // Two places can have the same word.
  /* oxlint-disable react/no-array-index-key */
  return (
    <g role="img" aria-label={said.join(" ")} className={styles.hub}>
      <path
        d={`M 0 -152 V ${-gap} M 0 ${gap} V 152 M -152 0 H ${-gap} M ${gap} 0 H 152`}
        transform={`rotate(${turn})`}
        className={styles.axes}
      />
      {HUB.outer.map((word, i) => (
        <Around
          key={i}
          // Capitals have a space of 1 between them, and are bold.
          label={hubLabel(word.toUpperCase(), 13, ROOM.axis, (text) => measure(text) * 1.17)}
          angle={i * 90 + turn}
          className={styles.axis}
        />
      ))}
      {HUB.middle.map((word, i) => (
        <Around
          key={i}
          label={hubLabel(word, 13, ROOM.diagonal, measure)}
          angle={i * 90 + 45 + turn}
        />
      ))}
      {center && <Lines {...center.name} className={styles.name} />}
    </g>
  );
  /* oxlint-enable react/no-array-index-key */
}

/** Where the title and the link stand while guidance is off, one below the other. */
function centerOf(title: string, measure: Measure) {
  const { room, radius, largest } = CENTER;
  // The title is bold.
  const name = centerLabel(title, { largest, room, most: 3 }, (text) => measure(text) * 1.1);
  const link = centerLabel("Choose story guidance", { largest: 14, room, most: 2 }, measure);
  const [first, second] = [name, link].map(({ size, lines }) => size * LINE * lines.length);
  const top = -(first + CENTER.gap + second) / 2;
  return {
    radius,
    name: { label: name, top },
    link: { label: link, top: top + first + CENTER.gap },
  };
}

interface GuidanceLinkProps extends Omit<HubProps, "turn"> {
  readonly onGuidance: () => void;
}

/** The way to a guide, while there is none. It lies over the hub, and comes after the scenes. */
export function GuidanceLink({ onGuidance, ...hub }: GuidanceLinkProps) {
  const { center } = partsOf(hub);
  if (!center) return null;
  return (
    <a
      href="#view"
      aria-label="Choose story guidance"
      className={styles.guidance}
      onClick={(event) => {
        event.preventDefault();
        onGuidance();
      }}
    >
      <circle r={center.radius} />
      <Lines {...center.link} className={styles.link} />
    </a>
  );
}

interface LinesProps {
  readonly label: Label;
  readonly top: number;
  readonly className: string;
}

function Lines({ label: { size, lines }, top, className }: LinesProps) {
  return lines.map((line, i) => (
    // oxlint-disable-next-line react/no-array-index-key -- two lines can be the same
    <text key={i} y={top + (i + 0.5) * size * LINE} fontSize={size} className={className}>
      {/* With a space, or the lines would be read as one word. */}
      {`${line} `}
    </text>
  ));
}

interface AroundProps {
  readonly label: Label;
  readonly angle: number;
  readonly className?: string;
}

/** A word that follows the circle. */
function Around({ label, angle, className }: AroundProps) {
  const id = useId();
  return (
    <>
      <path id={id} d={textPath(CONTRAST_RADIUS, { start: angle - 45, width: 90 })} fill="none" />
      <text fontSize={label.size} className={className}>
        <textPath href={`#${id}`} startOffset="50%">
          {label.lines}
        </textPath>
      </text>
    </>
  );
}
