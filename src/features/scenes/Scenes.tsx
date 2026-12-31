import { useState } from "react";
import { useFolded } from "../../state/useFolded.ts";
import type { ViewProps } from "../../view.ts";
import { Detail } from "./Detail.tsx";
import { Overview } from "./Overview.tsx";
import styles from "./Scenes.module.css";
import { Storyboard } from "./Storyboard.tsx";
import { TagFilterRow } from "./TagFilterRow.tsx";

const FORMS = ["Overview", "Detail", "Storyboard"] as const;
const DETAILS = ["Cards", "List"] as const;

/** Every scene under its chapter: on a board, in detail as cards or a list, or one by one. */
export function Scenes(props: ViewProps) {
  const { story, current } = props;
  const [form, setForm] = useState<(typeof FORMS)[number]>("Overview");
  const [detail, setDetail] = useState<(typeof DETAILS)[number]>("Cards");
  const [folded, fold] = useFolded("folded-chapters");

  /** Detail opens at a scene, also in a folded chapter. */
  function goTo(id: string | null, how = detail) {
    const chapter = story.scenes.find((scene) => scene.id === id)?.chapter;
    if (chapter) fold([chapter], false);
    setDetail(how);
    setForm("Detail");
  }

  return (
    <div className={styles.scenes}>
      <div className={styles.forms}>
        <Choice
          label="Show scenes as"
          choices={FORMS}
          chosen={form}
          onChoose={(next) => (next === "Detail" ? goTo(current) : setForm(next))}
        />
        {form === "Detail" && (
          <Choice
            label="Detail as"
            choices={DETAILS}
            chosen={detail}
            onChoose={(next) => goTo(current, next)}
          />
        )}
      </div>
      <TagFilterRow {...props} />
      {form === "Detail" ? (
        // Each starts afresh, at the scene that was last clicked.
        <Detail key={detail} {...props} isList={detail === "List"} folded={folded} onFold={fold} />
      ) : form === "Storyboard" ? (
        <Storyboard {...props} />
      ) : (
        <Overview {...props} />
      )}
    </div>
  );
}

interface ChoiceProps<Name extends string> {
  readonly label: string;
  readonly choices: readonly Name[];
  readonly chosen: Name;
  readonly onChoose: (name: Name) => void;
}

function Choice<Name extends string>({ label, choices, chosen, onChoose }: ChoiceProps<Name>) {
  return (
    <fieldset aria-label={label}>
      {choices.map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={name === chosen}
          onClick={() => {
            if (name !== chosen) onChoose(name);
          }}
        >
          {name}
        </button>
      ))}
    </fieldset>
  );
}
