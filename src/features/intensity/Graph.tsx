// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { tagWords } from "../../model/tags.ts";
import { tagColor } from "../../model/tags.ts";
import { useEffect, useId, useState, type KeyboardEvent, type PointerEvent } from "react";
import { overall, type GraphPoint, type IntensityGraph } from "../../model/intensityGraph.ts";
import type { Tag } from "../../model/story.ts";
import { INTENSITY } from "../../model/tagLinks.ts";
import { chapterPlace, chapterTitle, sceneTitle } from "../../model/titles.ts";
import type { Selection } from "../../state/selection.ts";
import { tagLine } from "../../ui/paint.ts";
import { Said } from "../../ui/Said.tsx";
import { distinctTitles, scenePlaces } from "../../ui/sceneMoves.ts";
import { useMeasure } from "../../ui/useMeasure.ts";
import { useSizeOf } from "../../ui/useSizeOf.ts";
import type { ViewProps } from "../../view.ts";
import styles from "./Intensity.module.css";
import { Point } from "./Point.tsx";
import { usePointActions, type PointId } from "./usePointActions.tsx";
import {
  BOTTOM,
  haveRoom,
  layOut,
  isUnderArrows,
  NUMBERS,
  sideBySide,
  spreadNames,
  yOf,
  type Role,
} from "./layout.ts";

interface GraphProps extends Pick<
  ViewProps,
  "story" | "change" | "current" | "onCurrent" | "onOpen"
> {
  readonly graph: IntensityGraph;
  readonly hasOverall: boolean;
  /** The tag whose line stands out. */
  readonly picked: string | null;
  readonly onPick: (tag: string) => void;
  /** Shows a point at another intensity while it is dragged, and null puts it back. */
  readonly onPull: (pull: Pull | null) => void;
  /** The scenes that a filter leaves out. */
  readonly faded: ReadonlySet<string>;
  /** The points that are selected, which stay so while the table shows. */
  readonly selection: Selection;
  readonly onSelection: (selection: Selection) => void;
}

/** Where a point is while it is dragged. */
export interface Pull extends PointId {
  readonly intensity: number;
}

interface DrawnPoint extends GraphPoint {
  readonly tag: Tag;
  readonly left: number;
  readonly top: number;
}

const AXIS_WIDTH = 32;
const BAND = 64;
const WHOLE_STEPS = Array.from(
  { length: INTENSITY.max - INTENSITY.min + 1 },
  (_, i) => INTENSITY.max - i,
);

/** The lines of the tags, over an axis that stays in sight while the scenes scroll. */
export function Graph(props: GraphProps) {
  const { graph, hasOverall, picked, onPick, faded } = props;
  const { story, change, current, onCurrent, onOpen, onPull } = props;
  const { columns, unplaced, lines } = graph;
  const [box, setBox] = useState<HTMLDivElement | null>(null);
  const { width: room } = useSizeOf(box);
  const measure = useMeasure();
  const [seen, setSeen] = useState<PointId | null>(null);
  /** The column that the pointer is over. */
  const [column, setColumn] = useState<number | null>(null);
  const words = useId();
  const isSeen = seen !== null;
  useEffect(() => {
    if (!isSeen) return undefined;
    const onEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) setSeen(null);
    };
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [isSeen]);
  const places = scenePlaces(story);
  const titles = distinctTitles([...columns.map(({ scene }) => scene), ...unplaced], places);

  const actions = usePointActions({
    story,
    change,
    onCurrent,
    onOpen,
    selection: props.selection,
    onSelection: props.onSelection,
    points: lines.flatMap(({ tag, points, unplaced: loose }) =>
      [...points, ...loose].map(({ scene }) => ({ scene: scene.id, tag: tag.id })),
    ),
  });

  const layout = layOut(graph, room, measure);
  const offset = sideBySide(lines);
  const drawn = lines.map((line) => {
    const { tag, points, stretches } = line;
    const height = (x: number, intensity: number) => yOf(intensity) + offset(tag.id, x, intensity);
    const last = stretches.at(-1)?.to;
    return {
      line,
      paint: tagLine(tagColor(tag)),
      passing: line.assumed
        .filter(({ x }) => x === column)
        .map(({ x, intensity }) => ({ x, intensity, top: height(x, intensity) })),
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
  const named = drawn.flatMap(({ line, paint, end }) =>
    end === undefined ? [] : [{ tag: line.tag, paint, end }],
  );
  const names = spreadNames(named.map(({ end }) => end));
  const roles = drawn.flatMap(({ points }) =>
    points
      .filter(({ role }) => role !== "")
      .map(({ tag, role, left, top }): Role => ({ tag: tag.id, text: role, x: left, y: top - 12 })),
  );
  const shownRoles = haveRoom(roles, measure)
    ? roles
    : roles.filter(({ tag }) => tag === (seen?.tag ?? picked) || actions.hasSelected(tag));
  const sums = overall(lines, columns.length);
  const highest = Math.max(1, ...sums);
  const bandTop = Math.max(NUMBERS, ...names) + 24;
  const height = bandTop + (hasOverall ? BAND + 8 : 0);
  const all = drawn.flatMap(({ points }) => points);
  const under = all.find(({ tag, scene }) => tag.id === seen?.tag && scene.id === seen.scene);
  const isFaded = (tag: string) => picked !== null && tag !== picked;
  const starts = columns.flatMap(({ scene }, i) => {
    if (i > 0 && scene.chapter === columns[i - 1].scene.chapter) return [];
    const next = columns.findIndex((other, at) => at > i && other.scene.chapter !== scene.chapter);
    const chapter = story.chapters.find(({ id }) => id === scene.chapter);
    const width = ((next < 0 ? columns.length : next) - i) * layout.columnWidth;
    return chapter ? [{ chapter, x: layout.x(i - 0.5), width }] : [];
  });

  const sameSpot = under
    ? all.filter(({ scene, intensity }) => scene === under.scene && intensity === under.intensity)
    : [];

  function onKeyDown(event: KeyboardEvent<SVGElement>, point: DrawnPoint) {
    const { scene } = point;
    const { key, currentTarget, metaKey, ctrlKey, altKey, shiftKey } = event;
    if (metaKey || ctrlKey || altKey || (shiftKey && key !== " ")) return;
    if (key === "Enter") onOpen(scene.id);
    else if (key === " ") actions.select(idOf(point), shiftKey);
    else if (key === "ArrowUp") actions.step(idOf(point), point.intensity, 1);
    else if (key === "ArrowDown") actions.step(idOf(point), point.intensity, -1);
    else if (key === "ArrowLeft" || key === "ArrowRight") {
      const points = [
        ...(currentTarget.parentNode?.querySelectorAll<SVGElement>("[data-point]") ?? []),
      ];
      points[points.indexOf(currentTarget) + (key === "ArrowLeft" ? -1 : 1)]?.focus();
    } else return;
    event.preventDefault();
  }

  function findColumn({ currentTarget, clientX }: PointerEvent) {
    const x = clientX - currentTarget.getBoundingClientRect().left;
    setColumn(Math.floor((x - layout.x(-0.5)) / layout.columnWidth));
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
        {/* The keys for all of this are on the points. */}
        {/* oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
        <div
          data-part="drawing"
          className={styles.sheet}
          style={{ width: layout.width, height }}
          {...actions.areaProps}
        >
          <svg
            width={layout.width}
            height={height}
            role="group"
            aria-label="Graph"
            onPointerMove={findColumn}
            onPointerDown={findColumn}
            // A finger leaves whenever it is lifted.
            onPointerLeave={({ pointerType }) => pointerType === "mouse" && setColumn(null)}
          >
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
                  <title>{chapterTitle(chapter, story)}</title>
                  <text x={6} y={15} className={styles.heading}>
                    {chapterTitle(chapter, story)}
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
            {drawn.map(({ line: { tag }, paint, stretches }) => (
              <g
                key={tag.id}
                data-faded={isFaded(tag.id)}
                {...paint}
                stroke="currentcolor"
                onClick={() => onPick(tag.id)}
              >
                <path d={stretches.map(({ path }) => path).join("")} className={styles.reach} />
                {stretches.map(({ path, isSolid }) => (
                  <path key={path} d={path} className={isSolid ? styles.solid : styles.dotted} />
                ))}
              </g>
            ))}
            {drawn.map(({ line: { tag }, paint, passing }) =>
              passing.map(({ x, intensity, top }) => {
                const { scene } = columns[x];
                return (
                  // With the keys, a tag is linked in the Scene Inspector.
                  // oxlint-disable-next-line jsx-a11y/click-events-have-key-events
                  <g
                    key={tag.id}
                    role="button"
                    tabIndex={-1}
                    aria-label={`Tag ${sceneTitle(scene)} with ${tag.name}, intensity ${intensity}`}
                    data-faded={isFaded(tag.id)}
                    {...paint}
                    className={styles.add}
                    transform={`translate(${layout.x(x)} ${top})`}
                    onClick={() => actions.link({ scene: scene.id, tag: tag.id }, intensity)}
                  >
                    <circle r={12} className={styles.reach} />
                    <circle r={8} className={styles.hollow} />
                    <path d="M-4 0H4M0 -4V4" className={styles.plus} />
                  </g>
                );
              }),
            )}
            {drawn.map(({ line: { tag }, paint, points }) => (
              <g
                key={tag.id}
                role="group"
                aria-label={tag.name}
                data-faded={isFaded(tag.id)}
                {...paint}
              >
                {points.map((point, i) => (
                  <Point
                    key={point.scene.id}
                    {...actions.pointProps(idOf(point))}
                    name={point.name}
                    intensity={point.intensity}
                    isSelected={actions.isSelected(idOf(point))}
                    isSeen={point === under}
                    onPull={(intensity) =>
                      onPull(intensity === null ? null : { ...idOf(point), intensity })
                    }
                    onSet={(intensity) => actions.set(idOf(point), intensity)}
                    tabIndex={i === 0 ? 0 : -1}
                    aria-label={`${tag.name}, intensity ${point.intensity}, in ${titles.get(point.scene.id)}`}
                    aria-describedby={`${words}-${tag.id}-${point.scene.id}`}
                    data-dimmed={faded.has(point.scene.id)}
                    transform={`translate(${point.left} ${point.top})`}
                    onPointerEnter={() => setSeen(idOf(point))}
                    onPointerLeave={() => setSeen(null)}
                    onFocus={() => setSeen(idOf(point))}
                    onBlur={() => setSeen(null)}
                    onKeyDown={(event) => onKeyDown(event, point)}
                  />
                ))}
              </g>
            ))}
            {shownRoles
              .filter((role) => !(under && isUnderArrows(role, under, measure)))
              .map(({ tag, text, x, y }) => (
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
            {named.map(({ tag, paint, end }, i) => (
              <g key={tag.id} data-faded={isFaded(tag.id)} onClick={() => onPick(tag.id)}>
                <path
                  d={`M${layout.namesAt} ${end}L${layout.namesAt + 12} ${names[i]}`}
                  {...paint}
                  stroke="currentcolor"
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
                    {tagWords(tag)}
                  </text>
                </svg>
              </g>
            ))}
          </svg>
          <div hidden>
            {all.map(({ tag, scene, name, role }) => (
              <span key={`${tag.id} ${scene.id}`} id={`${words}-${tag.id}-${scene.id}`}>
                {[
                  places.get(scene.id),
                  name !== "Unplaced" && name,
                  role || "no role",
                  faded.has(scene.id) && "left out by the filter",
                ]
                  .filter(Boolean)
                  .join(", ")}
              </span>
            ))}
          </div>
          {under && (
            <div
              role="tooltip"
              className={styles.popUp}
              style={
                under.left > layout.width / 2
                  ? { right: layout.width - under.left + 16, top: under.top + 12 }
                  : { left: under.left + 16, top: under.top + 12 }
              }
            >
              <PopUp points={sameSpot} story={story} />
            </div>
          )}
        </div>
      </div>
      {actions.menuButton}
      {actions.menu}
      <Said>{actions.said}</Said>
    </div>
  );
}

const idOf = ({ scene, tag }: DrawnPoint): PointId => ({ scene: scene.id, tag: tag.id });

interface PopUpProps extends Pick<ViewProps, "story"> {
  /** Of one scene, at one height. */
  readonly points: readonly DrawnPoint[];
}

function PopUp({ points, story }: PopUpProps) {
  const [{ scene }] = points;
  const listed = new Set(points.map(({ tag }) => tag.id));
  const others = scene.tags
    .filter(({ tag }) => !listed.has(tag))
    .flatMap(({ tag }) => story.tags.find(({ id }) => id === tag)?.name ?? []);
  return (
    <>
      <strong>{sceneTitle(scene)}</strong>
      <span>{chapterPlace(story, scene.chapter)}</span>
      {points.map(({ tag, name, role, intensity }) => (
        <span key={tag.id}>
          {tagWords(tag)}: {name === "Unplaced" ? "" : `${name}, `}
          {role !== "" && `${role}, `}intensity {intensity}
        </span>
      ))}
      {others.length > 0 && <span>Also: {others.join(", ")}</span>}
    </>
  );
}
