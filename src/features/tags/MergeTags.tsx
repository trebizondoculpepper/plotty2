import { useId, useState } from "react";
import type { Story, Tag } from "../../model/story.ts";
import { previewTagMerge, type DiscardedPart, type TagMerge } from "../../model/tagMerge.ts";
import { isFoundBy } from "../../model/tags.ts";
import { Dialog } from "../../ui/Dialog.tsx";
import { FormattedText } from "../../ui/FormattedText.tsx";
import { Said } from "../../ui/Said.tsx";
import { distinctTitles, scenePlaces } from "../../ui/sceneMoves.ts";
import { TagName } from "../../ui/TagName.tsx";
import { useSaid } from "../../ui/useSaid.ts";
import { count, listed, matchWords } from "../../ui/words.ts";
import styles from "./TagLibrary.module.css";

const PARTS: Readonly<Record<DiscardedPart, string>> = {
  type: "type",
  icon: "icon",
  color: "colour",
  notes: "notes",
};

interface MergeTagsProps {
  readonly story: Story;
  /** The tag that is chosen first when the window opens. */
  readonly first: string;
  readonly onMerge: (ids: readonly string[]) => void;
  readonly onClose: () => void;
}

/** Asks which tags should become one, and shows what that gives before anything changes. */
export function MergeTags({ story, first, onMerge, onClose }: MergeTagsProps) {
  const form = useId();
  const [ids, setIds] = useState<readonly string[]>([first]);
  const [search, setSearch] = useState("");
  const [said, setSaid] = useSaid();
  const plan = previewTagMerge(story, ids);
  const found = story.tags.filter((tag) => isFoundBy(tag, search));

  function turn(tag: Tag, isOn: boolean) {
    const next = isOn ? [...ids, tag.id] : ids.filter((id) => id !== tag.id);
    setIds(next);
    const what = isOn ? `${tag.name} is number ${next.length}.` : `${tag.name} left out.`;
    setSaid(`${what} ${resultWords(story, next)}`);
  }

  return (
    <Dialog
      title="Merge tags"
      onClose={onClose}
      holdsWork={ids.length > 1}
      buttons={
        <>
          <button type="button" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form={form} disabled={!plan.ok}>
            {plan.ok ? `Merge ${ids.length} tags` : "Merge"}
          </button>
        </>
      }
    >
      <form
        id={form}
        className={styles.merge}
        onSubmit={(event) => {
          event.preventDefault();
          if (plan.ok) onMerge(ids);
        }}
      >
        <fieldset>
          <legend>Tags that mean the same</legend>
          <p>Tick them in the order that you want. The first one stays.</p>
          <input
            type="search"
            className={styles.search}
            aria-label="Search the tags to merge"
            placeholder="Search tags…"
            value={search}
            onChange={({ target }) => setSearch(target.value)}
            onKeyDown={(event) => {
              // It only searches. It doesn't merge yet.
              if (event.key === "Enter") event.preventDefault();
            }}
          />
          <Said>{search === "" ? "" : matchWords(found.length, story.tags.length)}</Said>
          {found.length === 0 && <p>No tag matches.</p>}
          <ul className={styles.choices}>
            {found.map((tag) => (
              <Choice key={tag.id} tag={tag} place={ids.indexOf(tag.id)} onTurn={turn} />
            ))}
          </ul>
        </fieldset>
        <section aria-label="What you get" className={styles.result}>
          <h3>What you get</h3>
          <p>{resultWords(story, ids)}</p>
          {plan.ok && <Result story={story} merge={plan.merge} />}
        </section>
      </form>
      <Said>{said}</Said>
    </Dialog>
  );
}

interface ChoiceProps {
  readonly tag: Tag;
  /** Its place among the chosen ones, or -1. */
  readonly place: number;
  readonly onTurn: (tag: Tag, isOn: boolean) => void;
}

function Choice({ tag, place, onTurn }: ChoiceProps) {
  const id = useId();
  return (
    <li>
      <label>
        <input
          type="checkbox"
          checked={place >= 0}
          aria-describedby={place >= 0 ? id : undefined}
          onChange={({ target }) => onTurn(tag, target.checked)}
        />
        <span className={styles.name}>
          <TagName tag={tag} />
        </span>
      </label>
      {place >= 0 && <span id={id}>{place === 0 ? "1, stays" : place + 1}</span>}
    </li>
  );
}

interface ResultProps {
  readonly story: Story;
  readonly merge: TagMerge;
}

function Result({ story, merge }: ResultProps) {
  const { merged, scenes, ideas, pictures, discarded } = merge;
  const several = scenes.filter(({ before }) => before.length > 1);
  const alone = scenes.length - several.length;
  const names = distinctTitles(
    several.map(({ scene }) => scene),
    scenePlaces(story),
  );
  return (
    <>
      {discarded.length > 0 && (
        <div>
          <h4>What is lost, unless you undo it</h4>
          <ul>
            {discarded.map(({ tag, parts }) => (
              <li key={tag.id}>
                {tag.name}: its {listed(parts.map((part) => PARTS[part]))}.
              </li>
            ))}
          </ul>
        </div>
      )}
      <p>Other names: {merged.otherNames.join(", ")}.</p>
      {merged.description !== "" && (
        <div>
          <h4>Description</h4>
          <FormattedText text={merged.description} />
        </div>
      )}
      {several.length > 0 && (
        <div>
          <h4>Scenes with more than one of them</h4>
          <ul>
            {several.map(({ scene, before, link }) => (
              <li key={scene.id}>
                {names.get(scene.id)}: intensity {signed(link.intensity)}, the strongest of{" "}
                {listed(before.map(({ intensity }) => signed(intensity)))}.
                {link.role !== "" && ` Role: ${link.role}.`}
              </li>
            ))}
          </ul>
        </div>
      )}
      {alone > 0 && (
        <p>
          {count(alone, several.length > 0 ? "other scene" : "scene")}{" "}
          {alone === 1 ? "has" : "have"} only one of them, and {alone === 1 ? "keeps" : "keep"} its
          intensity and role.
        </p>
      )}
      {(ideas.length > 0 || pictures.length > 0) && (
        <p>
          {listed(
            [count(ideas.length, "idea"), count(pictures.length, "picture")].filter(
              (_, i) => [ideas, pictures][i].length > 0,
            ),
          )}{" "}
          {ideas.length + pictures.length === 1 ? "goes" : "go"} over to {merged.name}.
        </p>
      )}
    </>
  );
}

/** "3 tags become The stranger, in 4 scenes." */
function resultWords(story: Story, ids: readonly string[]): string {
  const plan = previewTagMerge(story, ids);
  if (!plan.ok) return "Choose at least two tags.";
  const { tags, merged, scenes } = plan.merge;
  return `${tags.length} tags become ${merged.name}, in ${count(scenes.length, "scene")}.`;
}

/** "+4", "−2.5" or "0". */
function signed(intensity: number): string {
  return intensity > 0 ? `+${intensity}` : String(intensity).replace("-", "−");
}
