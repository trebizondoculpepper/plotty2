import { addType, removeType, renameType } from "../../model/tags.ts";
import { BUILT_IN } from "../../model/tagTypes.ts";
import { attempt } from "../../state/attempt.ts";
import { ConfirmButton } from "../../ui/ConfirmButton.tsx";
import { DraftField } from "../../ui/DraftField.tsx";
import type { ViewProps } from "../../view.ts";
import styles from "./TagLibrary.module.css";
import { count } from "../../ui/words.ts";

/** The story's own list of types. Unknown is always there. */
export function TagTypes({ story, change }: Pick<ViewProps, "story" | "change">) {
  return (
    <details className={styles.types}>
      <summary>Types of tags</summary>
      <ul>
        {story.tagTypes.map(({ id, name }) => {
          const tags = story.tags.filter(({ type }) => type === id).length;
          if (id === BUILT_IN.unknown) {
            return (
              <li key={id}>
                {name}{" "}
                <span className={styles.quiet}>is always there, for tags of no other type.</span>
              </li>
            );
          }
          return (
            <li key={id} className={styles.row}>
              <DraftField
                label={`Name of the type ${name}`}
                hideLabel
                value={name}
                onSave={(to) => {
                  const edit = attempt(story, change, (now) => renameType(now, id, to));
                  if (edit.ok) return null;
                  return edit.problem === "taken"
                    ? `Another type is already called “${to.trim()}”.`
                    : "A type needs a name.";
                }}
              />
              <ConfirmButton
                label="Remove"
                name={`Remove the type ${name}`}
                question={tags === 0 ? "Remove?" : `Remove? ${count(tags, "tag")} will be Unknown.`}
                onConfirm={() => attempt(story, change, (now) => removeType(now, id))}
              />
            </li>
          );
        })}
      </ul>
      <DraftField
        label="New type"
        placeholder="Type name, then Enter"
        value=""
        onSave={(name) => {
          attempt(story, change, (now) => addType(now, name));
          return null;
        }}
      />
    </details>
  );
}
