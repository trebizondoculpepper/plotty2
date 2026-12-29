import { useRef } from "react";
import { addType, removeType, renameType } from "../../model/tags.ts";
import { BUILT_IN } from "../../model/tagTypes.ts";
import { attempt } from "../../state/attempt.ts";
import { ConfirmButton } from "../../ui/ConfirmButton.tsx";
import { DraftField } from "../../ui/DraftField.tsx";
import type { ViewProps } from "../../view.ts";
import styles from "./TagLibrary.module.css";
import { focusBeside } from "../../ui/focusBeside.ts";
import { count } from "../../ui/words.ts";

interface TagTypesProps extends Pick<ViewProps, "story" | "change"> {
  readonly onSay: (words: string) => void;
}

/** The story's own list of types. Unknown is always there. */
export function TagTypes({ story, change, onSay }: TagTypesProps) {
  const list = useRef<HTMLUListElement>(null);
  const summary = useRef<HTMLElement>(null);
  return (
    <details className={styles.types}>
      <summary ref={summary}>Types of tags</summary>
      <ul ref={list}>
        {story.tagTypes.map(({ id, name }, at) => {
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
                question={
                  tags === 0
                    ? `Remove ${name}?`
                    : `Remove ${name}? ${count(tags, "tag")} will be Unknown.`
                }
                onAsk={onSay}
                onConfirm={() => {
                  if (!focusBeside(list.current, at)) summary.current?.focus();
                  attempt(story, change, (now) => removeType(now, id));
                  onSay(
                    tags === 0
                      ? `${name} removed.`
                      : `${name} removed. ${count(tags, "tag")} ${tags === 1 ? "is" : "are"} Unknown now.`,
                  );
                }}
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
          const edit = attempt(story, change, (now) => addType(now, name));
          if (!edit.ok) return "A type needs a name.";
          if (edit.story.tagTypes === story.tagTypes)
            return `There is already a type “${edit.thing.name}”.`;
          onSay(`The type ${edit.thing.name} added.`);
          return null;
        }}
      />
    </details>
  );
}
