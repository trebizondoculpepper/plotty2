// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import type { Story } from "../../model/story.ts";
import type { Measure } from "../../ui/measure.ts";
import { centerLabel, LINE, type Label } from "./labels.ts";
import styles from "./Wheel.module.css";

/** The middle, while there are no stages around it. */
const CENTER = { room: 210, radius: 122, largest: 22, gap: 8 };

interface HubProps {
  readonly story: Pick<Story, "title" | "guide">;
  readonly measure: Measure;
}

/** The title and the link, while there is no guide. A guide has its own stages there, which are buttons. */
function partsOf({ story, measure }: HubProps) {
  const title = story.title.trim() === "" ? "Untitled" : story.title.trim();
  return { title, center: story.guide ? null : centerOf(title, measure) };
}

/** The title of the story, while there is no guide. It doesn't depend on the scenes. */
export function Hub({ story, measure }: HubProps) {
  const { title, center } = partsOf({ story, measure });
  if (!center) return null;
  return (
    <g role="img" aria-label={`The hub. Story: ${title}.`} className={styles.hub}>
      <Lines {...center.name} className={styles.name} />
    </g>
  );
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

interface GuidanceLinkProps extends HubProps {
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
        // Safari doesn't focus a link that is clicked, and the drawer gives the focus back.
        event.currentTarget.focus();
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
