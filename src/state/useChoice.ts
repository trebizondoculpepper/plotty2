import { useState } from "react";
import { keepChoice, readChoice } from "../storage/device.ts";

/** One of several choices, which this device remembers. */
export function useChoice<Choice extends string>(
  name: string,
  choices: readonly Choice[],
  initial: Choice,
): readonly [Choice, (choice: Choice) => void] {
  const [chosen, setChosen] = useState(() => readChoice(name, choices, initial));
  return [
    chosen,
    (choice) => {
      keepChoice(name, choice);
      setChosen(choice);
    },
  ];
}
