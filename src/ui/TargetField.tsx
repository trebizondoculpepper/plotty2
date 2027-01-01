import { useId, useState } from "react";
import { isGoal, readGoal, UNITS, type Goal, type Unit } from "../model/goal.ts";
import { DraftField } from "./DraftField.tsx";
import styles from "./TargetField.module.css";

interface TargetFieldProps {
  readonly goal: Goal | null;
  /** What the unit is while there is no target and the author hasn't chosen one. */
  readonly firstUnit: Unit;
  /** Ends the names of both, where the page can have another target. It isn't shown. */
  readonly where?: string;
  readonly onSave: (goal: Goal | null) => void;
  /** What was typed can't be a target, so the one from before stays. */
  readonly onRefuse?: () => void;
  /** Return was pressed, and what was typed is kept. */
  readonly onEnter?: () => void;
}

const WRONG: Readonly<Record<Unit, string>> = {
  words: "Type a whole number of words, up to 1,000,000.",
  minutes: "Type a whole number of minutes, from 1 to 1,000,000.",
};

/** How long something is meant to become: a number, and whether that is words or minutes. */
export function TargetField({ goal, firstUnit, where, ...on }: TargetFieldProps) {
  const problemId = useId();
  /** The unit of a target that isn't there yet, or not any more. */
  const [chosen, setChosen] = useState<Unit | null>(null);
  /** The target whose number can't have the other unit. */
  const [stuck, setStuck] = useState<Goal | null>(null);
  const unit = goal?.unit ?? chosen ?? firstUnit;
  const isStuck = stuck !== null && stuck === goal;
  return (
    <div data-sets-target className={styles.target}>
      <DraftField
        // What was wrong with a number of words may be right for minutes.
        key={unit}
        label="Target"
        where={where}
        inputMode="numeric"
        placeholder="None"
        value={goal === null ? "" : goal.number.toLocaleString("en")}
        onSave={(typed) => {
          const next = readGoal(typed, unit);
          if (next === "wrong") {
            on.onRefuse?.();
            return WRONG[unit];
          }
          setChosen(unit);
          on.onSave(next);
          return null;
        }}
        onEnter={on.onEnter}
      />
      <select
        aria-label={`Unit of the target${where ? `, ${where}` : ""}`}
        aria-invalid={isStuck}
        aria-describedby={isStuck ? problemId : undefined}
        value={unit}
        onChange={({ target }) => {
          const next = UNITS.find((each) => each === target.value) ?? unit;
          const other = goal && { ...goal, unit: next };
          if (other && !isGoal(other)) return setStuck(goal);
          setStuck(null);
          setChosen(next);
          if (other) on.onSave(other);
        }}
      >
        {UNITS.map((each) => (
          <option key={each}>{each}</option>
        ))}
      </select>
      {isStuck && (
        <p role="alert" id={problemId} className={styles.problem}>
          0 minutes can’t be a target. Type another number first, or leave the field empty.
        </p>
      )}
    </div>
  );
}
