// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { tagColor, tagWords } from "../../model/tags.ts";
import { TagName } from "../../ui/TagName.tsx";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { toPlainText } from "../../model/richText.ts";
import { storyOrder } from "../../model/sceneOrder.ts";
import type { Thread } from "../../model/threads.ts";
import { chapterTitle, sceneTitle } from "../../model/titles.ts";
import type { Scene } from "../../model/story.ts";
import type { ViewProps } from "../../view.ts";
import { scenePlaces } from "../../ui/sceneMoves.ts";
import type { Selecting } from "../../ui/useSelection.ts";
import { dotWords, lineWords } from "./linkWords.ts";
import styles from "./Web.module.css";
import { tagLine } from "../../ui/paint.ts";
import { COLUMN, HEAD, layOutWeb, LEVEL, type Web as Layout } from "./webLayout.ts";

interface WebProps extends Pick<ViewProps, "story" | "current" | "onOpenTag"> {
  readonly threads: readonly Thread[];
  readonly selecting: Selecting;
  readonly picked: string | null;
  readonly onPick: (tag: string) => void;
  /** The scenes that a filter leaves out. */
  readonly faded: ReadonlySet<string>;
}

/** Encounters: each tag as a line through its scenes, so that one can see where they meet. */
export function Web(props: WebProps) {
  const { story, threads, picked, onPick, faded, current, selecting, onOpenTag } = props;
  const { selected, sceneProps } = selecting;
  const web = layOutWeb(threads, storyOrder(story));
  const { columns, unplaced, dots, lines, width, height } = web;
  const [seen, setSeen] = useState<string | null>(null);
  const isSeen = seen !== null;
  /** The dot whose pop-up shows, and the pop-up. */
  const seenDot = useRef<SVGGElement>(null);
  const popUp = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!isSeen) return undefined;
    const put = () => {
      if (seenDot.current && popUp.current) placeBeside(seenDot.current, popUp.current);
    };
    put();
    window.addEventListener("resize", put);
    // The drawing scrolls sideways under it.
    window.addEventListener("scroll", put, true);
    return () => {
      window.removeEventListener("resize", put);
      window.removeEventListener("scroll", put, true);
    };
  }, [isSeen, seen]);
  const look = (dot: SVGGElement, scene: string) => {
    seenDot.current = dot;
    setSeen(scene);
  };
  useEffect(() => {
    if (!isSeen) return undefined;
    // The pop-up can cover other dots.
    const onEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      setSeen(null);
    };
    // Before the selection, which listens on the window.
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [isSeen]);
  const words = useId();
  const places = scenePlaces(story);
  const under = dots.find(({ scene }) => scene.id === seen);
  const isFaded = (tags: readonly string[]) => picked !== null && !tags.includes(picked);
  // The way in with the Tab key.
  const first = (dots.find(({ scene }) => scene.id === current) ?? dots.at(0))?.scene.id;
  const chapters = story.chapters.flatMap((chapter) => {
    const own = columns.filter(({ scene }) => scene.chapter === chapter.id);
    return own.length === 0 ? [] : [{ chapter, x: own[0].x - COLUMN / 2, count: own.length }];
  });

  return (
    <div className={styles.web}>
      <ul aria-label="Tags in Encounters" className={styles.names} style={{ paddingTop: HEAD }}>
        {threads.map((thread) => {
          const { tag, scenes } = thread;
          return (
            <li key={tag.id} data-faded={isFaded([tag.id])} style={{ height: LEVEL }}>
              <button
                type="button"
                aria-pressed={tag.id === picked}
                aria-describedby={`${words}-${tag.id}`}
                onClick={() => onPick(tag.id)}
                onDoubleClick={() => onOpenTag(tag.id)}
              >
                <span className={styles.swatch} style={{ background: tagColor(tag) }} />
                <TagName tag={tag} />
              </button>
              <span hidden id={`${words}-${tag.id}`}>
                {lineWords(thread)}
              </span>
              {scenes.length === 0 && <span className={styles.quiet}>No scenes yet</span>}
            </li>
          );
        })}
      </ul>
      <div className={styles.scroller}>
        <div data-part="drawing" className={styles.sheet} style={{ width, height }}>
          {chapters.map(({ chapter, x, count }) => (
            <div
              key={chapter.id}
              className={styles.chapter}
              style={{ left: x, width: count * COLUMN, height }}
            >
              {chapterTitle(chapter, story)}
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
          <svg width={width} height={height} role="group" aria-label="Encounters">
            {lines.map(({ tag, path }) => (
              <g key={tag.id} data-line={tag.name} data-faded={isFaded([tag.id])}>
                <path
                  d={path}
                  {...tagLine(tagColor(tag))}
                  stroke="currentcolor"
                  className={styles.line}
                />
              </g>
            ))}
            {dots.map(({ scene, x, y, tags }) => (
              <g
                key={scene.id}
                role="button"
                data-dot
                {...sceneProps(scene.id)}
                tabIndex={scene.id === first ? 0 : -1}
                aria-pressed={selected.includes(scene.id)}
                aria-label={labelOf({ scene, tags })}
                aria-describedby={`${words}-${scene.id}`}
                aria-current={scene.id === current}
                data-unplaced={scene.chapter === null}
                data-dimmed={faded.has(scene.id)}
                data-faded={isFaded(tags.map(({ tag }) => tag.id))}
                {...(tags.length === 1 && tagLine(tagColor(tags[0].tag)))}
                className={styles.dot}
                transform={`translate(${x} ${y})`}
                onPointerEnter={({ currentTarget }) => look(currentTarget, scene.id)}
                onPointerLeave={() => setSeen(null)}
                onFocus={({ currentTarget }) => look(currentTarget, scene.id)}
                onBlur={() => setSeen(null)}
                // What a button does with it by itself. The selection takes the other keys.
                onKeyDown={(event) => {
                  if (event.key !== " ") return;
                  event.preventDefault();
                  const { ctrlKey, metaKey, shiftKey, currentTarget } = event;
                  const keys = { bubbles: true, ctrlKey, metaKey, shiftKey };
                  currentTarget.dispatchEvent(new MouseEvent("click", keys));
                }}
              >
                <circle r={16} className={styles.reach} />
                <circle r={tags.length === 1 ? 6 : 8} className={styles.spot} />
                {selected.includes(scene.id) && <circle r={15} className={styles.selected} />}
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
          {/* The pop-up and the drawing show this. A screen reader gets all of it for each dot. */}
          <div hidden>
            {dots.map(({ scene, tags }) => (
              <span key={scene.id} id={`${words}-${scene.id}`}>
                {dotWords(places.get(scene.id), tags, faded.has(scene.id), precisOf(scene))}
              </span>
            ))}
          </div>
          {under && (
            <div ref={popUp} role="tooltip" className={styles.popUp}>
              <strong>{labelOf(under)}</strong>
              {precisOf(under.scene) !== "" && (
                <span className={styles.precis}>{precisOf(under.scene)}</span>
              )}
              {under.tags.map(({ tag, link, name }) => (
                <span key={tag.id}>
                  {[tagWords(tag), under.tags.length > 1 && name, link.role]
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

/** Below the dot, or above it where there is more room, and always inside the window. */
function placeBeside(dot: Element, popUp: HTMLElement) {
  const gap = 8;
  const { left, right, top, bottom } = dot.getBoundingClientRect();
  const { offsetWidth: wide, offsetHeight: high } = popUp;
  const page = document.documentElement;
  const isBelow = bottom + high + 2 * gap <= page.clientHeight || page.clientHeight - bottom > top;
  const x = Math.min((left + right) / 2 + gap, page.clientWidth - wide - gap);
  const y = isBelow ? Math.min(bottom + gap, page.clientHeight - high - gap) : top - high - gap;
  popUp.style.left = `${Math.max(x, gap)}px`;
  popUp.style.top = `${Math.max(y, gap)}px`;
}

/** What the author wrote, without its formatting. */
const precisOf = ({ precis }: Scene) => toPlainText(precis).trim();

/** "Step 1 — title", or the title alone where several tags meet. */
function labelOf({ scene, tags }: Pick<Layout["dots"][number], "scene" | "tags">): string {
  const title = sceneTitle(scene);
  return tags.length === 1 ? `${tags[0].name} — ${title}` : title;
}
