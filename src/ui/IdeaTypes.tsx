import { useId } from "react";
import type { IdeaType } from "../model/story.ts";
import styles from "./IdeaTypes.module.css";
import { TYPE_WORDS } from "./ideaTypes.ts";

interface IdeaTypesProps {
  readonly label: string;
  readonly type: IdeaType;
  readonly onChange: (type: IdeaType) => void;
}

/** A coloured dot for each type of idea, and the name of the chosen one. */
export function IdeaTypes({ label, type, onChange }: IdeaTypesProps) {
  const group = useId();
  return (
    <fieldset className={styles.types}>
      <legend>{label}</legend>
      {TYPE_WORDS.map(([each, name]) => (
        <label key={each} title={name} data-idea-type={each}>
          <input
            type="radio"
            name={group}
            aria-label={name}
            checked={each === type}
            onChange={() => onChange(each)}
          />
        </label>
      ))}
      <span aria-hidden="true">{TYPE_WORDS.find(([each]) => each === type)?.[1]}</span>
    </fieldset>
  );
}
