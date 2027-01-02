import { activeIdeas } from "../model/ideas.ts";
import { useRef, useState } from "react";
import { RichTextEditor } from "../editor/RichTextEditor.tsx";
import { sameName } from "../model/names.ts";
import type { Story, Tag } from "../model/story.ts";
import { mergeTags } from "../model/tagMerge.ts";
import { scenesWithTag } from "../model/tagScenes.ts";
import { deleteTag, editTag, tagIcon, tagWords } from "../model/tags.ts";
import { TAG_TYPE_IDS } from "../model/tagTypes.ts";
import { tagType } from "../model/tagTypes.ts";
import { attempt } from "../state/attempt.ts";
import { AddNote } from "../ui/AddNote.tsx";
import { ConfirmButton } from "../ui/ConfirmButton.tsx";
import { DraftField } from "../ui/DraftField.tsx";
import { focusBeside } from "../ui/focusBeside.ts";
import { IdeaList } from "../ui/IdeaList.tsx";
import { Illustrate } from "../ui/Illustrate.tsx";
import { usePartName } from "../ui/partName.ts";
import { Pictures } from "../ui/Pictures.tsx";
import { Said } from "../ui/Said.tsx";
import { TagColor } from "../ui/TagColor.tsx";
import { TagNameField } from "../ui/TagNameField.tsx";
import { TypeChoice } from "../ui/TypeChoice.tsx";
import { useSaid } from "../ui/useSaid.ts";
import { count } from "../ui/words.ts";
import type { ViewProps } from "../view.ts";
import { FloatingWindow, type InspectorPlace } from "./FloatingWindow.tsx";
import { standOf } from "./inspectorPlaces.ts";
import { MergeTags } from "./MergeTags.tsx";
import styles from "./TagInspector.module.css";
import { TagLinks } from "./TagLinks.tsx";
import { Tip } from "../ui/Tip.tsx";
import { TouchWord } from "../ui/TouchWord.tsx";

interface TagInspectorProps extends Pick<
  ViewProps,
  "story" | "change" | "current" | "onIdea" | "onOpen" | "onFollow"
> {
  readonly tag: Tag;
  readonly place: InspectorPlace;
  readonly focusCount: number;
  /** Shows another tag in this Inspector. */
  readonly onTurnTo: (tag: string) => void;
  readonly onClose: () => void;
  /** Both get the words that say it. */
  readonly onDeleted: (words: string) => void;
  readonly onMerged: (tag: string, words: string) => void;
}

const LIMITS = { min: { width: 320, height: 160 }, max: { width: 1000, height: 1000 } };

/** Everything about one tag, over any view: what it is, and what it does in each scene. */
export function TagInspector({
  place,
  focusCount,
  onTurnTo,
  onClose,
  ...props
}: TagInspectorProps) {
  const { story, tag } = props;
  return (
    <FloatingWindow
      label="Tag Inspector"
      title={tagWords(tag)}
      about={place.isOneOfSeveral ? tagWords(tag) : undefined}
      inspector={place}
      {...standOf("tag")}
      limits={LIMITS}
      focusCount={focusCount}
      onClose={onClose}
    >
      <div className={styles.parts}>
        {story.tags.length > 1 && (
          <label className={styles.part}>
            Tag
            <select value={tag.id} onChange={({ target }) => onTurnTo(target.value)}>
              {story.tags.map((each) => (
                <option key={each.id} value={each.id}>
                  {tagWords(each)}
                </option>
              ))}
            </select>
          </label>
        )}
        {/* Another tag begins afresh, and the menu keeps the focus. */}
        <TagParts key={tag.id} {...props} />
      </div>
    </FloatingWindow>
  );
}

type TagPartsProps = Omit<TagInspectorProps, "place" | "focusCount" | "onTurnTo" | "onClose">;

function TagParts(props: TagPartsProps) {
  const { story, change, tag, onIdea, onDeleted, onMerged } = props;
  const [said, setSaid] = useSaid();
  const [isMerging, setIsMerging] = useState(false);
  const [isNoting, setIsNoting] = useState(false);
  const icon = useRef<HTMLDivElement>(null);
  const sourcesName = usePartName("From idea");
  const taggedName = usePartName("On ideas");
  const edit = (details: Partial<Omit<Tag, "id">>) =>
    attempt(story, change, (now) => editTag(now, tag.id, details));
  const sources = activeIdeas(story).filter(({ became }) => became.some(({ id }) => id === tag.id));
  const tagged = activeIdeas(story).filter(({ tags }) => tags.includes(tag.id));
  const scenes = scenesWithTag(story, tag.id).length;

  function merge(ids: readonly string[]) {
    setIsMerging(false);
    const done = attempt(story, change, (now) => mergeTags(now, ids));
    if (!done.ok) return;
    const { id, name } = done.thing;
    const where = count(scenesWithTag(done.story, id).length, "scene");
    onMerged(id, `${ids.length} tags are now ${name}, in ${where}.`);
  }

  return (
    <div className={styles.parts}>
      <TagNameField story={story} change={change} tag={tag} />
      <div ref={icon}>
        <DraftField
          label="Icon (one symbol, or none)"
          value={tagIcon(tag)}
          onSave={(symbol) => {
            edit({ icon: symbol });
            return null;
          }}
        />
      </div>
      <TypeChoice
        label="Type"
        types={TAG_TYPE_IDS}
        type={tag.type}
        onChoose={(type) => edit({ type })}
      />
      <TagColor story={story} change={change} tag={tag} />
      {(tag.icon !== null || tag.color !== null) && (
        <div>
          <button
            type="button"
            onClick={() => {
              // The button goes, so the focus moves on to the field for the icon.
              icon.current?.querySelector("input")?.focus();
              edit({ icon: null, color: null });
              setSaid(`${tag.name} has the icon and colour of ${tagType(tag.type).name} again.`);
            }}
          >
            Reset to defaults
          </button>
        </div>
      )}
      <div className={styles.part}>
        <span aria-hidden="true">Description</span>
        <RichTextEditor
          label="Description"
          size="note"
          value={tag.description}
          onChange={(description) => edit({ description })}
        />
      </div>
      <OtherNames story={story} tag={tag} onEdit={edit} onSay={setSaid} />
      <TagLinks {...props} onSay={setSaid} />
      {sources.length > 0 && (
        <section aria-label={sourcesName} className={styles.part}>
          <h3>From idea:</h3>
          <IdeaList ideas={sources} onIdea={onIdea} />
        </section>
      )}
      <section aria-label={taggedName} className={styles.part}>
        <h3>On ideas:</h3>
        {tagged.length > 0 && <IdeaList ideas={tagged} onIdea={onIdea} />}
        <div>
          <button type="button" onClick={() => setIsNoting(true)}>
            Add note…
          </button>
        </div>
      </section>
      <label className={styles.part}>
        Notes
        <textarea
          data-in-story
          rows={4}
          placeholder="Paste a quote and citation, or write commentary about this tag..."
          value={tag.notes}
          onChange={({ target }) => edit({ notes: target.value })}
        />
      </label>
      <Pictures story={story} change={change} of={tag.id} heading="h3" />
      <div className={styles.row}>
        <Illustrate story={story} change={change} of={tag.id} />
        {story.tags.length > 1 && (
          <button type="button" onClick={() => setIsMerging(true)}>
            Merge with other tags…
          </button>
        )}
        <ConfirmButton
          label="Delete"
          name={`Delete the tag ${tag.name}`}
          asks={`Delete ${tag.name}? The scenes stay.`}
          question={scenes === 0 ? "Delete tag?" : `Delete tag from ${count(scenes, "scene")}?`}
          onConfirm={() => {
            const done = attempt(story, change, (now) => deleteTag(now, tag.id));
            if (done.ok) onDeleted(`${tag.name} deleted. Undo brings it back.`);
          }}
        />
      </div>
      {isNoting && (
        <AddNote
          story={story}
          change={change}
          link={{ kind: "tag", id: tag.id }}
          name={tag.name}
          onSaid={setSaid}
          onClose={() => setIsNoting(false)}
        />
      )}
      {isMerging && (
        <MergeTags
          story={story}
          first={tag.id}
          onMerge={merge}
          onClose={() => setIsMerging(false)}
        />
      )}
      <Said>{said}</Said>
    </div>
  );
}

interface OtherNamesProps {
  readonly story: Story;
  readonly tag: Tag;
  readonly onEdit: (details: Pick<Tag, "otherNames">) => void;
  readonly onSay: (words: string) => void;
}

function OtherNames({ story, tag, onEdit, onSay }: OtherNamesProps) {
  const own = usePartName("Other names");
  const names = useRef<HTMLUListElement>(null);
  const newName = useRef<HTMLDivElement>(null);
  const shared = (name: string) =>
    story.tags.filter(
      (other) =>
        other.id !== tag.id &&
        [other.name, ...other.otherNames].some((each) => sameName(each, name)),
    );
  return (
    <section aria-label={own} className={styles.part}>
      <h3>Other names</h3>
      <ul ref={names}>
        {tag.otherNames.map((name, at) => {
          const others = shared(name);
          return (
            <li key={name}>
              <div className={styles.name}>
                <span tabIndex={-1} data-other-name={name}>
                  {name}
                </span>
                <Tip>
                  <button
                    type="button"
                    aria-label={`Remove the name ${name}`}
                    onClick={() => {
                      if (!focusBeside(names.current, at)) {
                        newName.current?.querySelector("input")?.focus();
                      }
                      onEdit({ otherNames: tag.otherNames.filter((other) => other !== name) });
                      onSay(`The name ${name} removed.`);
                    }}
                  >
                    ×<TouchWord>Remove</TouchWord>
                  </button>
                </Tip>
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
          onSave={(name) => {
            onEdit({ otherNames: [...tag.otherNames, name] });
            return null;
          }}
        />
      </div>
    </section>
  );
}
