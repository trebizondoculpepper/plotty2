// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import { tagColor } from "../../model/tags.ts";
import { useState, type KeyboardEvent } from "react";
import type { Tag } from "../../model/story.ts";
import { tagLine } from "../../ui/paint.ts";
import { usePointerDrag } from "../../ui/usePointerDrag.ts";
import styles from "./Wheel.module.css";
import type { WheelThread } from "./threadLines.ts";

/** A dot that is dragged: where the pointer is, and the scene under it that would get the tag. */
interface Reach {
  readonly tag: string;
  readonly x: number;
  readonly y: number;
  readonly scene: string | null;
}

interface WheelThreadsProps {
  readonly threads: readonly WheelThread[];
  readonly picked: readonly string[];
  /** The tags that stand out now. With none, all are alike. */
  readonly standOut: readonly string[];
  readonly onToggle: (tag: string) => void;
  readonly onHover: (tag: string | null) => void;
  readonly onOpenTag: (tag: string) => void;
  /** What is at a point of the window: where that is in the drawing, and its scene. */
  readonly find: (x: number, y: number) => Omit<Reach, "tag"> | null;
  readonly outlineOf: (scene: string) => string | undefined;
  readonly onLink: (scene: string, tag: string) => void;
}

/** The chosen tags as dots in the hub, with lines to their scenes. */
export function WheelThreads(props: WheelThreadsProps) {
  const { threads, picked, standOut, onToggle, onHover, onOpenTag, find, outlineOf, onLink } =
    props;
  const [reach, setReach] = useState<Reach | null>(null);
  const isFaded = ({ id }: Tag) => standOut.length > 0 && !standOut.includes(id);
  const from = threads.find(({ tag }) => tag.id === reach?.tag);
  const outline = reach?.scene ? outlineOf(reach.scene) : undefined;

  function onKeyDown({ key, currentTarget }: KeyboardEvent<SVGElement>) {
    const direction = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[key];
    if (!direction) return false;
    const dots = [...(currentTarget.parentNode?.querySelectorAll<SVGElement>("[data-tag]") ?? [])];
    dots[dots.indexOf(currentTarget as SVGElement) + direction]?.focus();
    return true;
  }

  return (
    <>
      <g className={styles.threads}>
        {threads.map(({ tag, lines }) => (
          <g
            key={tag.id}
            data-faded={isFaded(tag)}
            {...tagLine(tagColor(tag))}
            stroke="currentcolor"
          >
            {lines.map(({ scene, path, look }) => (
              <path key={scene} d={path} data-look={look} />
            ))}
          </g>
        ))}
      </g>
      <g role="group" aria-label="Tags in the hub">
        {threads.map((thread, i) => (
          <Dot
            key={thread.tag.id}
            thread={thread}
            isPicked={picked.includes(thread.tag.id)}
            isFaded={isFaded(thread.tag)}
            tabIndex={i === 0 ? 0 : -1}
            onToggle={() => onToggle(thread.tag.id)}
            onHover={(isOver) => onHover(isOver ? thread.tag.id : null)}
            onOpen={() => onOpenTag(thread.tag.id)}
            onKeyDown={onKeyDown}
            onReach={(x, y) => {
              const found = find(x, y);
              setReach(found && { ...found, tag: thread.tag.id });
            }}
            onLetGo={(isDropped) => {
              if (isDropped && reach?.scene) onLink(reach.scene, thread.tag.id);
              setReach(null);
            }}
          />
        ))}
      </g>
      {outline !== undefined && <path d={outline} className={styles.landing} />}
      {from && reach && (
        <path
          d={`M ${from.x} ${from.y} L ${reach.x} ${reach.y}`}
          {...tagLine(tagColor(from.tag))}
          stroke="currentcolor"
          className={styles.reach}
        />
      )}
    </>
  );
}

interface DotProps {
  readonly thread: WheelThread;
  readonly isPicked: boolean;
  readonly isFaded: boolean;
  readonly tabIndex: number;
  readonly onToggle: () => void;
  readonly onHover: (isOver: boolean) => void;
  readonly onOpen: () => void;
  /** Says whether the key had a use. */
  readonly onKeyDown: (event: KeyboardEvent<SVGElement>) => boolean;
  readonly onReach: (x: number, y: number) => void;
  readonly onLetGo: (isDropped: boolean) => void;
}

function Dot({ thread, isPicked, isFaded, tabIndex, ...on }: DotProps) {
  const { tag, x, y } = thread;
  const dragging = usePointerDrag({
    // On the others a finger scrolls the page.
    isForFingers: isPicked,
    onMove: ({ clientX, clientY }) => on.onReach(clientX, clientY),
    onEnd: on.onLetGo,
  });
  return (
    <g
      {...dragging}
      role="button"
      tabIndex={tabIndex}
      aria-label={tag.name}
      aria-pressed={isPicked}
      data-tag={tag.id}
      data-faded={isFaded}
      className={styles.dot}
      transform={`translate(${x} ${y})`}
      onClick={on.onToggle}
      onDoubleClick={on.onOpen}
      onPointerEnter={() => on.onHover(true)}
      onPointerLeave={() => on.onHover(false)}
      onKeyDown={(event) => {
        if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        const isUsed = event.key === "Enter" || event.key === " ";
        if (isUsed) on.onToggle();
        if (!isUsed && !on.onKeyDown(event)) return;
        event.preventDefault();
        // The arrows would also select scenes.
        event.stopPropagation();
      }}
    >
      <title>{tag.name}</title>
      <rect x={-15} y={-7.5} width={30} height={15} className={styles.room} />
      <circle r={6} {...tagLine(tagColor(tag))} fill="currentcolor" />
      {isPicked && <circle r={8.5} className={styles.picked} />}
    </g>
  );
}
