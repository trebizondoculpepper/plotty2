// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { useId, useMemo, useState, type KeyboardEvent } from "react";
import { overall, type GraphPoint, type IntensityGraph } from "../../model/intensityGraph.ts";
import type { Chapter, Tag } from "../../model/story.ts";
import { INTENSITY } from "../../model/tagLinks.ts";
import { chapterTitle, sceneTitle } from "../../model/titles.ts";
import { lineOn } from "../../theme/colors.ts";
import { measureOnPage } from "../../ui/measure.ts";
import { useSizeOf } from "../../ui/useSizeOf.ts";
import type { ViewProps } from "../../view.ts";
import styles from "./Intensity.module.css";
import {
  BOTTOM,
  haveRoom,
  layOut,
  nameOf,
  NUMBERS,
  sideBySide,
  spreadNames,
  yOf,
  type Role,
} from "./layout.ts";

interface GraphProps extends Pick<ViewProps, "current" | "onCurrent" | "onOpen"> {
  readonly graph: IntensityGraph;
  readonly chapters: readonly Chapter[];
  readonly tags: readonly Tag[];
  readonly hasOverall: boolean;
  /** The tag whose line stands out. */
  readonly picked: string | null;
  readonly onPick: (tag: string) => void;
  /** The scenes that a filter leaves out. */
  readonly faded: ReadonlySet<string>;
}

interface DrawnPoint extends GraphPoint {
  readonly tag: Tag;
  readonly left: number;
  readonly top: number;
}

const AXIS_WIDTH = 32;
const BAND = 64;
/** What the lines stand on, in every skin so far. */
const PAPER = "#ffffff";
const WHOLE_STEPS = Array.from(
  { length: INTENSITY.max - INTENSITY.min + 1 },
  (_, i) => INTENSITY.max - i,
);

/** The lines of the tags, over an axis that stays in sight while the scenes scroll. */
export function Graph(props: GraphProps) {
  const { graph, chapters, tags, hasOverall, picked, onPick, faded } = props;
  const { current, onCurrent, onOpen } = props;
  const { columns, unplaced, lines } = graph;
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const { width: room } = useSizeOf(box);
  const measure = useMemo(() => measureOnPage(), []);
  const [seen, setSeen] = useState<{ readonly tag: string; readonly scene: string } | null>(null);
  const popUp = useId();

  const layout = layOut(graph, room, measure);
  const offset = sideBySide(lines);
  const drawn = lines.map((line) => {
    const { tag, points, stretches } = line;
    const height = (x: number, intensity: number) => yOf(intensity) + offset(tag.id, x, intensity);
    const last = stretches.at(-1)?.to;
    return {
      line,
      color: lineOn(PAPER, tag.color),
      end: last && height(last.x, last.intensity),
      stretches: stretches.map(({ from, to, isSolid }) => ({
        isSolid,
        path: `M${layout.x(from.x)} ${height(from.x, from.intensity)}L${layout.x(to.x)} ${height(to.x, to.intensity)}`,
      })),
      points: [
        ...points.map((point): DrawnPoint => ({
          ...point,
          tag,
          left: layout.x(point.x),
          top: height(point.x, point.intensity),
        })),
        ...line.unplaced.map((point): DrawnPoint => ({
          ...point,
          tag,
          left: layout.unplacedX(point.x),
          top: yOf(point.intensity),
        })),
      ],
    };
  });
  const named = drawn.flatMap(({ line, color, end }) =>
    end === undefined ? [] : [{ tag: line.tag, color, end }],
  );
  const names = spreadNames(named.map(({ end }) => end));
  const roles = drawn.flatMap(({ points }) =>
    points
      .filter(({ role }) => role !== "")
      .map(({ tag, role, left, top }): Role => ({ tag: tag.id, text: role, x: left, y: top - 12 })),
  );
  const shownRoles = haveRoom(roles, measure)
    ? roles
    : roles.filter(({ tag }) => tag === (seen?.tag ?? picked));
  const sums = overall(lines, columns.length);
  const highest = Math.max(1, ...sums);
  const bandTop = Math.max(NUMBERS, ...names) + 24;
  const height = bandTop + (hasOverall ? BAND + 8 : 0);
  const isFaded = (tag: string) => picked !== null && tag !== picked;
  const starts = columns.flatMap(({ scene }, i) => {
    if (i > 0 && scene.chapter === columns[i - 1].scene.chapter) return [];
    const next = columns.findIndex((other, at) => at > i && other.scene.chapter !== scene.chapter);
    const chapter = chapters.find(({ id }) => id === scene.chapter);
    const width = ((next < 0 ? columns.length : next) - i) * layout.columnWidth;
    return chapter ? [{ chapter, x: layout.x(i - 0.5), width }] : [];
  });

  const all = drawn.flatMap(({ points }) => points);
  const under = all.find(({ tag, scene }) => tag.id === seen?.tag && scene.id === seen.scene);
  const sameSpot = under
    ? all.filter(({ scene, intensity }) => scene === under.scene && intensity === under.intensity)
    : [];

  function onKeyDown(event: KeyboardEvent<SVGElement>, { scene }: DrawnPoint) {
    const { key, currentTarget, metaKey, ctrlKey, altKey, shiftKey } = event;
    if (metaKey || ctrlKey || altKey || shiftKey) return;
    if (key === "Enter") onOpen(scene.id);
    else if (key === " ") onCurrent(scene.id);
    else if (key === "ArrowLeft" || key === "ArrowRight") {
      const points = [
        ...(currentTarget.parentNode?.querySelectorAll<SVGElement>("[data-point]") ?? []),
      ];
      points[points.indexOf(currentTarget) + (key === "ArrowLeft" ? -1 : 1)]?.focus();
    } else return;
    event.preventDefault();
  }

  return (
    <div className={styles.graph}>
      <svg width={AXIS_WIDTH} height={height} aria-hidden="true" className={styles.axis}>
        {WHOLE_STEPS.map((step) => (
          <text key={step} x={AXIS_WIDTH - 6} y={yOf(step)}>
            {step}
          </text>
        ))}
      </svg>
      <div ref={setBox} className={styles.scroller}>
        <div className={styles.sheet} style={{ width: layout.width, height }}>
          <svg width={layout.width} height={height} role="group" aria-label="Graph">
            {WHOLE_STEPS.map((step) => (
              <path
                key={step}
                d={`M0 ${yOf(step)}H${layout.namesAt}${unplaced.length > 0 ? `M${layout.unplacedX(-0.5)} ${yOf(step)}H${layout.width}` : ""}`}
                className={step === 0 ? styles.zero : styles.step}
              />
            ))}
            {starts.map(({ chapter, x, width }) => (
              <g key={chapter.id}>
                <path d={`M${x} 8V${BOTTOM}`} className={styles.chapter} />
                <svg x={x} y={4} width={width} height={22}>
                  <title>{chapterTitle(chapter)}</title>
                  <text x={6} y={15} className={styles.heading}>
                    {chapterTitle(chapter)}
                  </text>
                </svg>
              </g>
            ))}
            {columns.map(({ scene, number }, i) => (
              <text
                key={scene.id}
                x={layout.x(i)}
                y={NUMBERS}
                className={scene.id === current ? styles.current : styles.number}
                data-dimmed={faded.has(scene.id)}
              >
                <title>{sceneTitle(scene)}</title>
                {number}
              </text>
            ))}
            {unplaced.length > 0 && (
              <text x={layout.unplacedX(-0.5)} y={19} className={styles.heading}>
                Unplaced
              </text>
            )}
            {hasOverall && (
              <g role="img" aria-label={`Overall: ${sums.join(", ")}`}>
                {sums.map((sum, i) => {
                  const size = (sum / highest) * BAND;
                  return (
                    <rect
                      key={columns[i].scene.id}
                      x={layout.x(i - 0.5) + 2}
                      y={bandTop + BAND - size}
                      width={layout.columnWidth - 4}
                      height={size}
                      className={styles.overall}
                    >
                      <title>{`Overall ${sum}`}</title>
                    </rect>
                  );
                })}
              </g>
            )}
            {drawn.map(({ line: { tag }, color, stretches }) => (
              <g
                key={tag.id}
                data-faded={isFaded(tag.id)}
                stroke={color}
                onClick={() => onPick(tag.id)}
              >
                <path d={stretches.map(({ path }) => path).join("")} className={styles.reach} />
                {stretches.map(({ path, isSolid }) => (
                  <path key={path} d={path} className={isSolid ? styles.solid : styles.dotted} />
                ))}
              </g>
            ))}
            {drawn.map(({ line: { tag }, color, points }) => (
              <g
                key={tag.id}
                role="group"
                aria-label={tag.name}
                data-faded={isFaded(tag.id)}
                color={color}
              >
                {points.map((point, i) => (
                  <g
                    key={point.scene.id}
                    data-point={point.name.replace(/ \d+$/, "")}
                    role="button"
                    tabIndex={i === 0 ? 0 : -1}
                    aria-label={`${tag.name}, intensity ${point.intensity}, in ${sceneTitle(point.scene)}`}
                    aria-describedby={point === under ? popUp : undefined}
                    className={styles.point}
                    data-dimmed={faded.has(point.scene.id)}
                    transform={`translate(${point.left} ${point.top})`}
                    onPointerEnter={() => setSeen({ tag: tag.id, scene: point.scene.id })}
                    onPointerLeave={() => setSeen(null)}
                    onFocus={() => setSeen({ tag: tag.id, scene: point.scene.id })}
                    onBlur={() => setSeen(null)}
                    onClick={() => onCurrent(point.scene.id)}
                    onDoubleClick={() => onOpen(point.scene.id)}
                    onKeyDown={(event) => onKeyDown(event, point)}
                  >
                    <circle r={12} className={styles.reach} />
                    <PointShape name={point.name} />
                  </g>
                ))}
              </g>
            ))}
            {shownRoles.map(({ tag, text, x, y }) => (
              <text
                key={`${tag} ${x}`}
                x={x}
                y={y}
                data-faded={isFaded(tag)}
                className={styles.role}
              >
                {text}
              </text>
            ))}
            {named.map(({ tag, color, end }, i) => (
              <g key={tag.id} data-faded={isFaded(tag.id)} onClick={() => onPick(tag.id)}>
                <path
                  d={`M${layout.namesAt} ${end}L${layout.namesAt + 12} ${names[i]}`}
                  stroke={color}
                  className={styles.leader}
                />
                <svg
                  x={layout.namesAt + 16}
                  y={names[i] - 10}
                  width={layout.namesWidth - 16}
                  height={20}
                >
                  <title>{tag.name}</title>
                  <text y={15} className={styles.name}>
                    {nameOf(tag)}
                  </text>
                </svg>
              </g>
            ))}
          </svg>
          {under && (
            <div
              role="tooltip"
              id={popUp}
              className={styles.popUp}
              style={
                under.left > layout.width / 2
                  ? { right: layout.width - under.left + 16, top: under.top + 12 }
                  : { left: under.left + 16, top: under.top + 12 }
              }
            >
              <PopUp points={sameSpot} chapters={chapters} tags={tags} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function PointShape({ name }: Pick<GraphPoint, "name">) {
  if (name === "Introduced") return <circle r={6} className={styles.hollow} />;
  if (name === "Unplaced") return <circle r={6} className={styles.dashed} />;
  if (name !== "Last seen") return <circle r={4} className={styles.filled} />;
  return (
    <>
      <circle r={9} className={styles.hollow} />
      <circle r={6} className={styles.filled} />
    </>
  );
}

interface PopUpProps {
  /** Of one scene, at one height. */
  readonly points: readonly DrawnPoint[];
  readonly chapters: readonly Chapter[];
  readonly tags: readonly Tag[];
}

function PopUp({ points, chapters, tags }: PopUpProps) {
  const [{ scene }] = points;
  const chapter = chapters.find(({ id }) => id === scene.chapter);
  const listed = new Set(points.map(({ tag }) => tag.id));
  const others = scene.tags
    .filter(({ tag }) => !listed.has(tag))
    .flatMap(({ tag }) => tags.find(({ id }) => id === tag)?.name ?? []);
  return (
    <>
      <strong>{sceneTitle(scene)}</strong>
      <span>{chapter ? chapterTitle(chapter) : "Unplaced"}</span>
      {points.map(({ tag, name, role, intensity }) => (
        <span key={tag.id}>
          {nameOf(tag)}: {name === "Unplaced" ? "" : `${name}, `}
          {role !== "" && `${role}, `}intensity {intensity}
        </span>
      ))}
      {others.length > 0 && <span>Also: {others.join(", ")}</span>}
    </>
  );
}
