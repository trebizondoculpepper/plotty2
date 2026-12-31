import type { CSSProperties, ReactNode } from "react";
import { inspectorId } from "../frame/tabIds.ts";
import { Tabs } from "../frame/Tabs.tsx";
import type { Inspector, Side } from "../state/inspectors.ts";
import { useTopHeight } from "../ui/useTopHeight.ts";
import styles from "./Docks.module.css";

const SIDES = ["left", "right"] as const;

interface DocksProps {
  readonly inDock: (side: Side) => readonly Inspector[];
  readonly frontOf: (side: Side) => Inspector | null;
  /** The name of the thing that one is about. */
  readonly nameOf: (inspector: Inspector) => string;
  readonly onShow: (key: number) => void;
  readonly hasAny: boolean;
  /** The Inspectors. They stay the same parts of the page wherever they are, and keep all they have. */
  readonly inspectors: ReactNode;
  readonly children: ReactNode;
}

/** The page, with the docks at its sides. */
export function Docks({
  inDock,
  frontOf,
  nameOf,
  onShow,
  hasAny,
  inspectors,
  children,
}: DocksProps) {
  const top = useTopHeight();
  const style: CSSProperties & Record<"--top", string> = { "--top": `${top}px` };
  return (
    <div
      className={styles.docks}
      style={style}
      data-left={inDock("left").length > 0}
      data-right={inDock("right").length > 0}
    >
      <div className={styles.page}>{children}</div>
      {hasAny && (
        <aside aria-label="Inspectors" className={styles.inspectors}>
          {SIDES.map((side) => {
            const [all, front] = [inDock(side), frontOf(side)];
            return (
              all.length > 1 &&
              front && (
                <div key={side} data-dock={side} className={styles.tabs}>
                  <Tabs
                    label={`Inspectors on the ${side}`}
                    tabs={all.map((each) => ({ id: inspectorId(each.key), name: nameOf(each) }))}
                    open={inspectorId(front.key)}
                    panel={inspectorId(front.key)}
                    onOpen={(id) => {
                      const one = all.find(({ key }) => inspectorId(key) === id);
                      if (one) onShow(one.key);
                    }}
                  />
                </div>
              )
            );
          })}
          {inspectors}
        </aside>
      )}
    </div>
  );
}
