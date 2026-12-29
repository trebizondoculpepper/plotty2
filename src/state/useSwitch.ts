import { useState } from "react";
import { keepSwitch, readSwitch } from "../storage/device.ts";

/** A choice that this device remembers, and the way to turn it round. */
export function useSwitch(name: string, initial: boolean): readonly [boolean, () => void] {
  const [on, setOn] = useState(() => readSwitch(name, initial));
  return [
    on,
    () => {
      keepSwitch(name, !on);
      setOn(!on);
    },
  ];
}
