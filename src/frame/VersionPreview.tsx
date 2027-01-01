import { countWords } from "../model/richText.ts";
import type { Scene, Story } from "../model/story.ts";
import { chapterPlace, ideaText, sceneTitle, storyHeading, storyTitle } from "../model/titles.ts";
import { Dialog } from "../ui/Dialog.tsx";
import { FormattedText } from "../ui/FormattedText.tsx";
import { count } from "../ui/words.ts";
import styles from "./VersionPreview.module.css";

/** An earlier state that the author looks at. */
export interface Shown {
  readonly story: Story;
  /** Everything in it could be read, so that it can be restored. */
  readonly isWhole: boolean;
  /** Which state it is, in words. */
  readonly about: string;
  /** Why it wasn't restored, and a number that is new each time. */
  readonly failure: { readonly why: string; readonly number: number } | null;
}

interface VersionPreviewProps extends Shown {
  readonly onRestore: () => void;
  readonly onClose: () => void;
}

/** An earlier state of a story, to read. Nothing in it can be changed. */
export function VersionPreview(props: VersionPreviewProps) {
  const { story, isWhole, about, failure, onRestore, onClose } = props;
  return (
    <Dialog
      title={`“${storyTitle(story)}”. ${about}`}
      onClose={onClose}
      isWide
      buttons={
        <>
          <button type="button" data-focus-first onClick={onClose}>
            Cancel
          </button>
          {isWhole && (
            <button type="button" onClick={onRestore}>
              Restore this version
            </button>
          )}
        </>
      }
    >
      {failure && (
        <p key={failure.number} role="alert">
          <strong>Nothing was changed.</strong> {failure.why}
        </p>
      )}
      <p>
        {isWhole
          ? "This is to read only. “Restore this version” puts it in the place of the story as it is now, which Plotty keeps first. Undo takes it back."
          : "This is to read only. Not all of it can be read, so it can’t be restored."}
      </p>
      <StoryToRead story={story} />
    </Dialog>
  );
}

function StoryToRead({ story }: { readonly story: Story }) {
  const { chapters, unplacedChapters, scenes, tags, ideas, pictures } = story;
  const loose = scenes.filter(({ chapter }) => chapter === null);
  const words = scenes.reduce((sum, { text }) => sum + countWords(text), 0);
  const parts = [
    count(chapters.length + unplacedChapters.length, "chapter"),
    count(scenes.length, "scene"),
    count(words, "word"),
    count(tags.length, "tag"),
    count(ideas.length, "idea"),
    count(pictures.length, "picture"),
  ];
  return (
    <div className={styles.story}>
      <p>{parts.join(", ")}.</p>
      {countWords(story.synopsis) > 0 && (
        <>
          <h3>{storyHeading(story)}</h3>
          <FormattedText text={story.synopsis} />
        </>
      )}
      {[...chapters, ...unplacedChapters].map(({ id }) => (
        <section key={id}>
          <h3>{chapterPlace(story, id)}</h3>
          <Scenes scenes={scenes.filter(({ chapter }) => chapter === id)} />
        </section>
      ))}
      {loose.length > 0 && (
        <section>
          <h3>{chapterPlace(story, null)}</h3>
          <Scenes scenes={loose} />
        </section>
      )}
      {tags.length > 0 && (
        <section>
          <h3>Tags</h3>
          <ul>
            {tags.map(({ id, name, description }) => (
              <li key={id}>
                {name}
                {countWords(description) > 0 && <FormattedText text={description} />}
              </li>
            ))}
          </ul>
        </section>
      )}
      {ideas.length > 0 && (
        <section>
          <h3>Ideas</h3>
          <ul>
            {ideas.map((idea) => (
              <li key={idea.id}>
                <FormattedText text={ideaText(idea)} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Scenes({ scenes }: { readonly scenes: readonly Scene[] }) {
  if (scenes.length === 0) return <p>No scenes.</p>;
  return scenes.map((scene) => (
    <article key={scene.id}>
      <h4>{sceneTitle(scene)}</h4>
      {countWords(scene.precis) > 0 && (
        <FormattedText text={scene.precis} className={styles.precis} />
      )}
      {countWords(scene.text) > 0 && <FormattedText text={scene.text} />}
    </article>
  ));
}
