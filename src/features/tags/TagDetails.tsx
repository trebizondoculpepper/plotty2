import { TagName } from "../../ui/TagName.tsx";
import { useRef, useState } from "react";
import { RichTextEditor } from "../../editor/RichTextEditor.tsx";
import { sameName } from "../../model/names.ts";
import type { Tag } from "../../model/story.ts";
import { editTag, tagIcon } from "../../model/tags.ts";
import { tagType } from "../../model/tagTypes.ts";
import { attempt } from "../../state/attempt.ts";
import { ConfirmButton } from "../../ui/ConfirmButton.tsx";
import { DraftField } from "../../ui/DraftField.tsx";
import { IdeaList } from "../../ui/IdeaList.tsx";
import { TagColor } from "../../ui/TagColor.tsx";
import { TagTypeChoice } from "../../ui/TagTypeChoice.tsx";
import { TagNameField } from "../../ui/TagNameField.tsx";
import type { ViewProps } from "../../view.ts";
import styles from "./TagLibrary.module.css";
import { MergeTags } from "./MergeTags.tsx";
import { TagScenes } from "./TagScenes.tsx";
import { focusBeside } from "../../ui/focusBeside.ts";
import { count } from "../../ui/words.ts";

interface TagDetailsProps extends Pick<ViewProps, "story" | "change" | "onIdea" | "onFollow"> {
  readonly tag: Tag;
  /** The tags that become one, in the order in which they were chosen. */
  readonly onMerge: (ids: readonly string[]) => void;
  readonly onDelete: () => void;
  readonly onSay: (words: string) => void;
}

/** Everything that one tag has. */
export function TagDetails(props: TagDetailsProps) {
  const { story, change, tag, onIdea, onFollow, onMerge, onDelete, onSay } = props;
  const [isMerging, setIsMerging] = useState(false);
  const icon = useRef<HTMLDivElement>(null);
  const names = useRef<HTMLUListElement>(null);
  const newName = useRef<HTMLDivElement>(null);
  const edit = (details: Partial<Omit<Tag, "id">>) =>
    attempt(story, change, (now) => editTag(now, tag.id, details));
  const keep = (details: Partial<Omit<Tag, "id">>) => {
    edit(details);
    return null;
  };
  const scenes = story.scenes.filter(({ tags }) => tags.some((link) => link.tag === tag.id)).length;
  const sources = story.ideas.filter(({ became }) => became.some(({ id }) => id === tag.id));
  const tagged = story.ideas.filter(({ tags }) => tags.includes(tag.id));
  const shared = (name: string) =>
    story.tags.filter(
      (other) =>
        other.id !== tag.id &&
        [other.name, ...other.otherNames].some((each) => sameName(each, name)),
    );

  return (
    <section aria-label={`The tag ${tag.name}`} className={styles.details}>
      <h3>
        <TagName tag={tag} />
      </h3>
      <TagNameField story={story} change={change} tag={tag} />
      <div ref={icon}>
        <DraftField
          label="Icon (one symbol, or none)"
          value={tagIcon(tag)}
          onSave={(icon) => keep({ icon })}
        />
      </div>
      <TagTypeChoice type={tag.type} onChoose={(type) => edit({ type })} />
      <TagColor key={tag.id} story={story} change={change} tag={tag} />
      {(tag.icon !== null || tag.color !== null) && (
        <div>
          <button
            type="button"
            onClick={() => {
              // The button goes, so the focus moves on to the field for the icon.
              icon.current?.querySelector("input")?.focus();
              edit({ icon: null, color: null });
              onSay(`${tag.name} has the icon and colour of ${tagType(tag.type).name} again.`);
            }}
          >
            Reset to defaults
          </button>
        </div>
      )}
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
                  <span tabIndex={-1} data-other-name={name}>
                    {name}
                  </span>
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

      {sources.length > 0 && (
        <section aria-label="From idea" className={styles.types}>
          <h4>From idea:</h4>
          <IdeaList ideas={sources} onIdea={onIdea} />
        </section>
      )}
      {tagged.length > 0 && (
        <section aria-label="On ideas" className={styles.types}>
          <h4>On ideas:</h4>
          <IdeaList ideas={tagged} onIdea={onIdea} />
        </section>
      )}

      <TagScenes story={story} change={change} tag={tag} onFollow={onFollow} onSay={onSay} />

      <div className={styles.buttons}>
        {story.tags.length > 1 && (
          <button type="button" onClick={() => setIsMerging(true)}>
            Merge with other tags…
          </button>
        )}
        <ConfirmButton
          label="Delete"
          name={`Delete the tag ${tag.name}`}
          question={scenes === 0 ? "Delete tag?" : `Delete tag from ${count(scenes, "scene")}?`}
          onConfirm={onDelete}
        />
      </div>
      {isMerging && (
        <MergeTags
          story={story}
          first={tag.id}
          onMerge={(ids) => {
            setIsMerging(false);
            onMerge(ids);
          }}
          onClose={() => setIsMerging(false)}
        />
      )}
    </section>
  );
}
