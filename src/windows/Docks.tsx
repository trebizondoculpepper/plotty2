import { useEffectEvent, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { inspectorId } from "../frame/tabIds.ts";
import { Tabs } from "../frame/Tabs.tsx";
import type { Story } from "../model/story.ts";
import { tabNames, type TabName } from "../model/tabNames.ts";
import type { Docked, Inspector } from "../state/inspectors.ts";
import { useTopHeight } from "../ui/useTopHeight.ts";
import styles from "./Docks.module.css";

type Side = Docked["side"];

const SIDES = ["left", "right", "bottom"] as const;

interface DocksProps {
  readonly inDock: (side: Side) => readonly Inspector[];
  readonly frontOf: (side: Side) => Inspector | null;
  readonly story: Story;
  readonly onShow: (key: number) => void;
  /** Those that show. */
  readonly here: readonly Inspector[];
  /** What the tab of Stamps says too, such as "★ Star", or null. */
  readonly hand: string | null;
  /** Called when one that had the focus went by itself, such as with Undo. */
  readonly onLost: (inspector: Inspector) => void;
  /** Whether there are any, also out of sight. */
  readonly hasAny: boolean;
  /** The Inspectors. They stay the same parts of the page wherever they are, and keep all they have. */
  readonly inspectors: ReactNode;
  /** What lies over the page, between the docks. */
  readonly messages: ReactNode;
  readonly children: ReactNode;
}

/** The page, with the docks at its sides. */
export function Docks({
  inDock,
  frontOf,
  story,
  onShow,
  here,
  hand,
  onLost,
  hasAny,
  inspectors,
  messages,
  children,
}: DocksProps) {
  const top = useTopHeight();
  /** Nothing is told when what has the focus is taken off the page, so it stays here then. */
  const focused = useRef<Inspector | null>(null);
  const keepFocus = useEffectEvent(() => {
    const last = focused.current;
    if (!last || here.some(({ key }) => key === last.key)) return;
    focused.current = null;
    // Whoever closed it by hand moves the focus right after this, and only once.
    queueMicrotask(() => {
      // One that is only hidden has it a moment longer.
      const { activeElement } = document;
      const isLost = activeElement === document.body || activeElement?.closest("[hidden]");
      if (isLost) onLost(last);
    });
  });
  const keys = here.map(({ key }) => key).join();
  useLayoutEffect(() => keepFocus(), [keys]);
  const style: CSSProperties & Record<"--top", string> = { "--top": `${top ?? 0}px` };
  const stateOf = (side: Side) => {
    const front = frontOf(side);
    if (!front) return undefined;
    return front.isCollapsed ? "collapsed" : "open";
  };
  return (
    <div
      className={styles.docks}
      style={style}
      data-left={stateOf("left")}
      data-right={stateOf("right")}
      data-bottom={stateOf("bottom")}
    >
      <div className={styles.page}>{children}</div>
      {hasAny && (
        // They only note where the focus is.
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
        <aside
          aria-label="Inspectors"
          className={styles.inspectors}
          hidden={here.length === 0}
          onFocus={({ target }) => {
            const key = Number(target.closest<HTMLElement>("[data-inspector]")?.dataset.inspector);
            focused.current = here.find((each) => each.key === key) ?? null;
          }}
          onBlur={() => {
            focused.current = null;
          }}
        >
          {SIDES.map((side) => {
            const [all, front] = [inDock(side), frontOf(side)];
            return (
              all.length > 1 &&
              front &&
              !front.isCollapsed && (
                <DockTabs
                  key={side}
                  side={side}
                  names={tabNames(story, all).map((name, i) =>
                    hand !== null && all[i].kind === "stamps"
                      ? { ...name, name: `${name.name}: ${hand}` }
                      : name,
                  )}
                  {...{ all, front, onShow }}
                />
              )
            );
          })}
          {inspectors}
        </aside>
      )}
      {messages}
    </div>
  );
}

interface DockTabsProps extends Pick<DocksProps, "onShow"> {
  readonly side: Side;
  readonly all: readonly Inspector[];
  readonly front: Inspector;
  readonly names: readonly TabName[];
}

/** How much of the next tab stays in sight, in pixels, so that a click on it goes on. */
const PEEK = 32;

/** Scrolls the row, and not the page. */
function showOpen(box: HTMLElement) {
  const tab = box.querySelector('[aria-selected="true"]');
  if (!tab) return;
  const [inside, outside] = [tab.getBoundingClientRect(), box.getBoundingClientRect()];
  const [before, after] = [inside.left - PEEK - outside.left, inside.right + PEEK - outside.right];
  if (before < 0) box.scrollLeft += before;
  else if (after > 0) box.scrollLeft += after;
}

/** A row that scrolls when there are more than fit, and always has the open one in sight. */
function DockTabs({ side, all, front, names, onShow }: DockTabsProps) {
  const strip = useRef<HTMLDivElement>(null);
  const open = inspectorId(front.key);
  const words = names.map(({ name, where }) => `${name} ${where}`).join();

  useLayoutEffect(() => {
    const box = strip.current;
    if (!box) return undefined;
    // Also when the dock gets narrower or wider with the window. It calls once at the start.
    const observer = new ResizeObserver(() => showOpen(box));
    observer.observe(box);
    return () => observer.disconnect();
  }, []);
  useLayoutEffect(() => {
    if (strip.current) showOpen(strip.current);
  }, [open, words]);

  return (
    <div ref={strip} data-dock={side} className={styles.tabs}>
      <Tabs
        label={side === "bottom" ? "Inspectors at the bottom" : `Inspectors on the ${side}`}
        tabs={all.map(({ key }, i) => ({ id: inspectorId(key), ...names[i] }))}
        open={open}
        panel={open}
        onOpen={(id) => {
          const one = all.find(({ key }) => inspectorId(key) === id);
          if (one) onShow(one.key);
        }}
      />
    </div>
  );
}
