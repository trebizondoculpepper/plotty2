import type { Side } from "./inspectors.ts";
import { useSwitch } from "./useSwitch.ts";

/** Where the next Inspector opens. This device remembers it, and those that are open stay. */
export function useInspectorStart() {
  const [docks, turnDocks] = useSwitch("inspectors-dock", true);
  const [isLeft, turnLeft] = useSwitch("inspectors-left", false);
  const { isSingle, turnSingle } = useSingleInspector();
  const side: Side = isLeft ? "left" : "right";
  return {
    docks,
    side,
    turnDocks,
    choose(wanted: Side) {
      if (wanted !== side) turnLeft();
    },
    restore() {
      if (!docks) turnDocks();
      if (isLeft) turnLeft();
      if (isSingle) turnSingle();
    },
  };
}

/** Whether only one Inspector can be open. This device remembers it. */
export function useSingleInspector() {
  const [isSingle, turnSingle] = useSwitch("inspectors-single", false);
  return { isSingle, turnSingle };
}
