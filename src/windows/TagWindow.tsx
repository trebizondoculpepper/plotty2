import { useId, useRef, useState } from "react";
import type { Story, Tag } from "../model/story.ts";
import { sceneTitle } from "../model/titles.ts";
import { storyOrder } from "../model/sceneOrder.ts";
import { addTaggedScene, linkTag, unlinkTag } from "../model/tagLinks.ts";
import { deleteTag, editTag, tagIcon, tagWords } from "../model/tags.ts";
import { threads } from "../model/threads.ts";
import { attempt } from "../state/attempt.ts";
import { ConfirmButton } from "../ui/ConfirmButton.tsx";
import { DraftField } from "../ui/DraftField.tsx";
import { Illustrate } from "../ui/Illustrate.tsx";
import { LinkFields } from "../ui/LinkFields.tsx";
import { Pictures } from "../ui/Pictures.tsx";
import { TagColor } from "../ui/TagColor.tsx";
import { TagNameField } from "../ui/TagNameField.tsx";
import { distinctTitles, scenePlaces } from "../ui/sceneMoves.ts";
import { focusBeside } from "../ui/focusBeside.ts";
import { Said } from "../ui/Said.tsx";
import type { ViewProps } from "../view.ts";
import { FloatingWindow, type InspectorPlace } from "./FloatingWindow.tsx";
import styles from "./TagWindow.module.css";
import { usePartName } from "../ui/partName.ts";
import { useSaid } from "../ui/useSaid.ts";

interface TagWindowProps extends Pick<
  ViewProps,
  "story" | "change" | "current" | "onOpenTag" | "onFollow"
> {
  readonly tag: Tag;
  readonly place: InspectorPlace;
  readonly focusCount: number;
  readonly onOpen: (scene: string) => void;
  readonly onLibrary: (tag: string) => void;
  readonly onClose: () => void;
  readonly onDeleted: () => void;
}

const WIDTH = 480;
const LIMITS = { min: { width: 320, height: 160 }, max: { width: 1000, height: 1000 } };

/** The window of one tag, over any view: what it is, and what it does in each scene. */
export function TagWindow({ place, focusCount, onClose, ...props }: TagWindowProps) {
  const { story, tag, onOpenTag } = props;
  return (
    <FloatingWindow
      label="Tag window"
      title={tagWords(tag)}
      about={place.isOneOfSeveral ? tagWords(tag) : undefined}
      inspector={place}
      name="tag"
      start={{ x: (window.innerWidth - WIDTH) / 2, y: 80, width: WIDTH, height: 640 }}
      limits={LIMITS}
      focusCount={focusCount}
      onClose={onClose}
    >
      <div className={styles.parts}>
        {story.tags.length > 1 && (
          <label className={styles.part}>
            Tag
            <select value={tag.id} onChange={({ target }) => onOpenTag(target.value)}>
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

function TagParts(props: Omit<TagWindowProps, "place" | "focusCount" | "onClose">) {
  const { story, change, tag, current, onOpen, onFollow, onLibrary, onDeleted } = props;
  const edit = (details: Partial<Omit<Tag, "id">>) =>
    attempt(story, change, (now) => editTag(now, tag.id, details));
  const [said, setSaid] = useSaid();
  const own = usePartName("Scenes with this tag");
  const list = useRef<HTMLUListElement>(null);
  const reading = useRef<HTMLButtonElement>(null);
  const scenes = threads(story).find((thread) => thread.tag.id === tag.id)?.scenes ?? [];
  const names = distinctTitles(
    scenes.map(({ scene }) => scene),
    scenePlaces(story),
  );
  return (
    <div className={styles.parts}>
      <DraftField
        label="Icon (one symbol, or none)"
        value={tagIcon(tag)}
        onSave={(icon) => {
          edit({ icon });
          return null;
        }}
      />
      <TagNameField story={story} change={change} tag={tag} />
      <TagColor key={tag.id} story={story} change={change} tag={tag} />

      <section aria-label={own} className={styles.part}>
        <h3>Scenes with this tag</h3>
        {scenes.length === 0 && <p>None yet.</p>}
        <div>
          <button ref={reading} type="button" onClick={() => onFollow(tag.id)}>
            Read only its scenes
          </button>
        </div>
        <ul ref={list}>
          {scenes.map(({ scene, link, name }, at) => {
            const title = sceneTitle(scene);
            const own = names.get(scene.id) ?? title;
            return (
              <li key={scene.id} aria-label={own} className={styles.scene}>
                <div className={styles.row}>
                  <button
                    type="button"
                    aria-current={scene.id === current}
                    aria-label={`${name} — ${own}`}
                    className={styles.title}
                    onClick={() => onOpen(scene.id)}
                  >
                    {name} — {title}
                  </button>
                  <button
                    type="button"
                    aria-label={`Untag ${own}`}
                    onClick={() => {
                      if (!focusBeside(list.current, at)) reading.current?.focus();
                      attempt(story, change, (now) => unlinkTag(now, scene.id, tag.id));
                      setSaid(`${tag.name} taken off ${own}.`);
                    }}
                  >
                    ×
                  </button>
                </div>
                <div className={styles.link}>
                  <LinkFields
                    story={story}
                    change={change}
                    sceneId={scene.id}
                    link={link}
                    where={own}
                  />
                </div>
              </li>
            );
          })}
        </ul>
        <AddScene story={story} change={change} tag={tag} onSay={setSaid} />
        <NewCard story={story} change={change} tag={tag} onSay={setSaid} />
      </section>

      <label className={styles.part}>
        Notes / commentary
        <textarea
          rows={4}
          placeholder="Paste a quote and citation, or write commentary about this tag..."
          value={tag.notes}
          onChange={({ target }) => edit({ notes: target.value })}
        />
      </label>

      <Pictures story={story} change={change} of={tag.id} heading="h3" />

      <div className={styles.row}>
        <button type="button" onClick={() => onLibrary(tag.id)}>
          Open in the library
        </button>
        <Illustrate key={tag.id} story={story} change={change} of={tag.id} />
        <ConfirmButton
          label="Delete this tag"
          question="Click again to confirm"
          asks={`Delete ${tag.name}? The scenes stay.`}
          onConfirm={() => {
            if (attempt(story, change, (now) => deleteTag(now, tag.id)).ok) onDeleted();
          }}
        />
      </div>
      <Said>{said}</Said>
    </div>
  );
}

interface AddProps extends Pick<ViewProps, "change"> {
  readonly story: Story;
  readonly tag: Tag;
  readonly onSay: (words: string) => void;
}

/** Gives the tag to a scene that doesn't have it. */
function AddScene({ story, change, tag, onSay }: AddProps) {
  const [wanted, setWanted] = useState("");
  const others = storyOrder(story).filter(({ tags }) => tags.every((link) => link.tag !== tag.id));
  const names = distinctTitles(others, scenePlaces(story));
  const chosen = others.find(({ id }) => id === wanted)?.id ?? "";
  return (
    <form
      className={styles.row}
      onSubmit={(event) => {
        event.preventDefault();
        const edit = attempt(story, change, (now) => linkTag(now, chosen, tag.id));
        if (edit.ok) onSay(`${names.get(chosen)} now has ${tag.name}.`);
      }}
    >
      <select
        aria-label="Scene to add"
        className={styles.wide}
        required
        value={chosen}
        onChange={({ target }) => setWanted(target.value)}
      >
        <option value="">Choose a scene…</option>
        {others.map((scene) => (
          <option key={scene.id} value={scene.id}>
            {names.get(scene.id)}
          </option>
        ))}
      </select>
      <button type="submit">+ Add scene</button>
    </form>
  );
}

/** Asks for the title of a new scene that gets the tag. */
function NewCard({ story, change, tag, onSay }: AddProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const id = useId();
  return (
    <div className={styles.part}>
      <div>
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={isOpen ? id : undefined}
          onClick={() => setIsOpen(!isOpen)}
        >
          + New unplaced card
        </button>
      </div>
      {isOpen && (
        <form
          id={id}
          className={styles.part}
          onSubmit={(event) => {
            event.preventDefault();
            const words = title.trim();
            if (words === "") return;
            const edit = attempt(story, change, (now) => addTaggedScene(now, tag.id, words));
            if (!edit.ok) return;
            setTitle("");
            onSay(`${words} added, with ${tag.name}.`);
          }}
        >
          <div className={styles.row}>
            <input
              type="text"
              aria-label="Title of the new card"
              placeholder="Title of the new card"
              autoComplete="off"
              required
              className={styles.wide}
              value={title}
              onChange={({ target }) => setTitle(target.value)}
            />
            <button type="submit">Create</button>
          </div>
          <p className={styles.quiet}>Unplaced scenes wait in Scenes until they are placed.</p>
        </form>
      )}
    </div>
  );
}
