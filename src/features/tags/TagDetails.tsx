import { useRef } from "react";
import { RichTextEditor } from "../../editor/RichTextEditor.tsx";
import { sameName } from "../../model/names.ts";
import type { Tag } from "../../model/story.ts";
import { editTag } from "../../model/tags.ts";
import { attempt } from "../../state/attempt.ts";
import { ConfirmButton } from "../../ui/ConfirmButton.tsx";
import { DraftField } from "../../ui/DraftField.tsx";
import { IdeaList } from "../../ui/IdeaList.tsx";
import { TagColor } from "../../ui/TagColor.tsx";
import { TagNameField } from "../../ui/TagNameField.tsx";
import type { ViewProps } from "../../view.ts";
import styles from "./TagLibrary.module.css";
import { TagScenes } from "./TagScenes.tsx";
import { focusBeside } from "../../ui/focusBeside.ts";
import { count } from "../../ui/words.ts";

interface TagDetailsProps extends Pick<ViewProps, "story" | "change" | "onIdea" | "onFollow"> {
  readonly tag: Tag;
  readonly onDelete: () => void;
  readonly onSay: (words: string) => void;
}

/** Everything that one tag has. */
export function TagDetails(props: TagDetailsProps) {
  const { story, change, tag, onIdea, onFollow, onDelete, onSay } = props;
  const names = useRef<HTMLUListElement>(null);
  const newName = useRef<HTMLDivElement>(null);
  const edit = (details: Partial<Omit<Tag, "id">>) =>
    attempt(story, change, (now) => editTag(now, tag.id, details));
  const keep = (details: Partial<Omit<Tag, "id">>) => {
    edit(details);
    return null;
  };
  const scenes = story.scenes.filter(({ tags }) => tags.some((link) => link.tag === tag.id)).length;
  const ideas = story.ideas.filter(({ became }) => became.some(({ id }) => id === tag.id));
  const shared = (name: string) =>
    story.tags.filter(
      (other) =>
        other.id !== tag.id &&
        [other.name, ...other.otherNames].some((each) => sameName(each, name)),
    );

  return (
    <section aria-label={`The tag ${tag.name}`} className={styles.details}>
      <h3>
        {tag.icon} {tag.name}
      </h3>
      <TagNameField story={story} change={change} tag={tag} />
      <DraftField
        label="Icon (one symbol, or none)"
        value={tag.icon}
        onSave={(icon) => keep({ icon })}
      />
      <label className={styles.types}>
        Type
        <select value={tag.type} onChange={({ target }) => edit({ type: target.value })}>
          {story.tagTypes.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <TagColor key={tag.id} story={story} change={change} tag={tag} />
      <div className={styles.types}>
        <span aria-hidden="true">Description</span>
        <RichTextEditor
          label="Description"
          size="note"
          value={tag.description}
          onChange={(description) => edit({ description })}
        />
      </div>
      <DraftField label="Notes" lines={4} value={tag.notes} onSave={(notes) => keep({ notes })} />

      <section aria-label="Other names" className={styles.types}>
        <h4>Other names</h4>
        <ul ref={names}>
          {tag.otherNames.map((name, at) => {
            const others = shared(name);
            return (
              <li key={name}>
                <div className={styles.row}>
                  <span>{name}</span>
                  <button
                    type="button"
                    aria-label={`Remove the name ${name}`}
                    onClick={() => {
                      if (!focusBeside(names.current, at)) {
                        newName.current?.querySelector("input")?.focus();
                      }
                      edit({ otherNames: tag.otherNames.filter((other) => other !== name) });
                      onSay(`The name ${name} removed.`);
                    }}
                  >
                    ×
                  </button>
                </div>
                {others.length > 0 && (
                  <span className={styles.quiet}>
                    Also a name of {others.map((other) => other.name).join(", ")}.
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        <div ref={newName}>
          <DraftField
            label="Add another name"
            placeholder="Name, then Enter"
            value=""
            onSave={(name) => keep({ otherNames: [...tag.otherNames, name] })}
          />
        </div>
      </section>

      {ideas.length > 0 && (
        <section aria-label="From idea" className={styles.types}>
          <h4>From idea:</h4>
          <IdeaList ideas={ideas} onIdea={onIdea} />
        </section>
      )}

      <TagScenes story={story} change={change} tag={tag} onFollow={onFollow} onSay={onSay} />

      <div>
        <ConfirmButton
          label="Delete"
          name={`Delete the tag ${tag.name}`}
          question={scenes === 0 ? "Delete tag?" : `Delete tag from ${count(scenes, "scene")}?`}
          onAsk={onSay}
          onConfirm={onDelete}
        />
      </div>
    </section>
  );
}
