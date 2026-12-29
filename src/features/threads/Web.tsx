// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { useId, useState, type KeyboardEvent } from "react";
import { storyOrder } from "../../model/sceneOrder.ts";
import type { Thread } from "../../model/threads.ts";
import { chapterTitle, sceneTitle } from "../../model/titles.ts";
import { lineOn } from "../../theme/colors.ts";
import type { ViewProps } from "../../view.ts";
import styles from "./Web.module.css";
import { COLUMN, HEAD, layOutWeb, LEVEL, type Web as Layout } from "./webLayout.ts";

/** What the lines stand on, in every skin so far. */
const PAPER = "#ffffff";

interface WebProps extends Pick<ViewProps, "story" | "current" | "onOpen" | "onOpenTag"> {
  readonly threads: readonly Thread[];
  readonly picked: string | null;
  readonly onPick: (tag: string) => void;
  /** The scenes that a filter leaves out. */
  readonly faded: ReadonlySet<string>;
}

/** Each tag as a line through its scenes, so that one can see where they meet. */
export function Web(props: WebProps) {
  const { story, threads, picked, onPick, faded, current, onOpen, onOpenTag } = props;
  const web = layOutWeb(threads, storyOrder(story));
  const { columns, unplaced, dots, lines, width, height } = web;
  const [seen, setSeen] = useState<string | null>(null);
  const popUp = useId();
  const under = dots.find(({ scene }) => scene.id === seen);
  const isFaded = (tags: readonly string[]) => picked !== null && !tags.includes(picked);
  // The way in with the Tab key.
  const first = (dots.find(({ scene }) => scene.id === current) ?? dots.at(0))?.scene.id;
  const chapters = story.chapters.flatMap((chapter) => {
    const own = columns.filter(({ scene }) => scene.chapter === chapter.id);
    return own.length === 0 ? [] : [{ chapter, x: own[0].x - COLUMN / 2, count: own.length }];
  });

  function onKeyDown(event: KeyboardEvent<SVGElement>, scene: string) {
    const { key, currentTarget, metaKey, ctrlKey, altKey, shiftKey } = event;
    if (metaKey || ctrlKey || altKey || shiftKey) return;
    if (key === "Enter" || key === " ") onOpen(scene);
    else if (key === "ArrowLeft" || key === "ArrowRight") {
      const all = [...(currentTarget.parentNode?.querySelectorAll<SVGElement>("[data-dot]") ?? [])];
      all[all.indexOf(currentTarget) + (key === "ArrowLeft" ? -1 : 1)]?.focus();
    } else return;
    event.preventDefault();
  }

  return (
    <div className={styles.web}>
      <ul aria-label="Tags in the web" className={styles.names} style={{ paddingTop: HEAD }}>
        {threads.map(({ tag, scenes }) => (
          <li key={tag.id} data-faded={isFaded([tag.id])} style={{ height: LEVEL }}>
            <button
              type="button"
              aria-pressed={tag.id === picked}
              onClick={() => onPick(tag.id)}
              onDoubleClick={() => onOpenTag(tag.id)}
            >
              <span className={styles.swatch} style={{ background: tag.color }} />
              {tag.icon} {tag.name}
            </button>
            {scenes.length === 0 && <span className={styles.quiet}>No scenes yet</span>}
          </li>
        ))}
      </ul>
      <div className={styles.scroller}>
        <div className={styles.sheet} style={{ width, height }}>
          {chapters.map(({ chapter, x, count }) => (
            <div
              key={chapter.id}
              className={styles.chapter}
              style={{ left: x, width: count * COLUMN, height }}
            >
              {chapterTitle(chapter)}
            </div>
          ))}
          {unplaced.length > 0 && (
            <div
              className={styles.chapter}
              style={{ left: unplaced[0].x - COLUMN / 2, width: unplaced.length * COLUMN, height }}
            >
              Unplaced
            </div>
          )}
          {[...columns, ...unplaced].map(({ scene, x }) => (
            <div
              key={scene.id}
              data-column
              data-dimmed={faded.has(scene.id)}
              aria-current={scene.id === current}
              title={sceneTitle(scene)}
              className={styles.title}
              style={{ left: x - COLUMN / 2, width: COLUMN }}
            >
              {sceneTitle(scene)}
            </div>
          ))}
          <svg width={width} height={height} role="group" aria-label="Web">
            {lines.map(({ tag, path }) => (
              <g key={tag.id} data-line={tag.name} data-faded={isFaded([tag.id])}>
                <path d={path} stroke={lineOn(PAPER, tag.color)} className={styles.line} />
              </g>
            ))}
            {dots.map(({ scene, x, y, tags }) => (
              <g
                key={scene.id}
                role="button"
                data-dot
                tabIndex={scene.id === first ? 0 : -1}
                aria-label={labelOf({ scene, tags })}
                aria-describedby={scene.id === seen ? popUp : undefined}
                aria-current={scene.id === current}
                data-unplaced={scene.chapter === null}
                data-dimmed={faded.has(scene.id)}
                data-faded={isFaded(tags.map(({ tag }) => tag.id))}
                style={tags.length === 1 ? { color: lineOn(PAPER, tags[0].tag.color) } : undefined}
                className={styles.dot}
                transform={`translate(${x} ${y})`}
                onClick={() => onOpen(scene.id)}
                onPointerEnter={() => setSeen(scene.id)}
                onPointerLeave={() => setSeen(null)}
                onFocus={() => setSeen(scene.id)}
                onBlur={() => setSeen(null)}
                onKeyDown={(event) => onKeyDown(event, scene.id)}
              >
                <circle r={16} className={styles.reach} />
                <circle r={tags.length === 1 ? 6 : 8} className={styles.spot} />
                {scene.id === current && <circle r={12} className={styles.current} />}
              </g>
            ))}
          </svg>
          {dots.map(
            ({ scene, x, y, tags }) =>
              tags.length === 1 &&
              tags[0].link.role !== "" && (
                <div
                  key={scene.id}
                  data-faded={isFaded([tags[0].tag.id])}
                  className={styles.role}
                  style={{ left: x - COLUMN / 2, width: COLUMN, top: y - 28 }}
                >
                  {tags[0].link.role}
                </div>
              ),
          )}
          {under && (
            <div
              role="tooltip"
              id={popUp}
              className={styles.popUp}
              style={{
                ...(under.x > width / 2 ? { right: width - under.x + 16 } : { left: under.x + 16 }),
                ...(under.y > height / 2
                  ? { bottom: height - under.y + 12 }
                  : { top: under.y + 12 }),
              }}
            >
              <strong>{labelOf(under)}</strong>
              {under.tags.map(({ tag, link, name }) => (
                <span key={tag.id}>
                  {[`${tag.icon} ${tag.name}`.trim(), under.tags.length > 1 && name, link.role]
                    .filter(Boolean)
                    .join(" — ")}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** "Step 1 — title", or the title alone where several tags meet. */
function labelOf({ scene, tags }: Pick<Layout["dots"][number], "scene" | "tags">): string {
  const title = sceneTitle(scene);
  return tags.length === 1 ? `${tags[0].name} — ${title}` : title;
}
