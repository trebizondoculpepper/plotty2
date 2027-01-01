import type { ReactNode } from "react";
import { Tooltip, TooltipTrigger } from "react-aria-components/Tooltip";
import type { Side } from "../state/inspectors.ts";
import styles from "./Tip.module.css";

/** How long the pointer rests on a button before its tip comes, in milliseconds. */
const DELAY = 500;

interface TipProps {
  readonly words: string;
  /** The side of the page with a strip in which the buttons stand one below the other, or null. */
  readonly strip: Side | null;
  /** A button of React Aria. It has a name, so the tip is no description of it. */
  readonly children: ReactNode;
}

/** Says what a button with only a sign does, for the pointer and for the focus that came by key. */
export function Tip({ words, strip, children }: TipProps) {
  const inward = strip === "left" ? "right" : "left";
  return (
    <TooltipTrigger delay={DELAY}>
      {children}
      <Tooltip
        placement={strip ? inward : "bottom end"}
        offset={4}
        containerPadding={4}
        className={styles.tip}
        data-tip
        // A screen reader has the name of the button, and would find the same words again at the end.
        render={(props) => <div {...props} aria-hidden="true" />}
      >
        {words}
      </Tooltip>
    </TooltipTrigger>
  );
}
