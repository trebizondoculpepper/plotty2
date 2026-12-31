import { useId } from "react";
import { RichTextEditor } from "../../editor/RichTextEditor.tsx";
import { editSynopsis, renameStory } from "../../model/story.ts";
import { storyHeading } from "../../model/titles.ts";
import type { ViewProps } from "../../view.ts";
import { AutosaveStatus } from "./AutosaveStatus.tsx";
import { ChapterSizes } from "./ChapterSizes.tsx";
import { FrequentCharacters } from "./FrequentCharacters.tsx";
import { GuideChoice } from "./GuideChoice.tsx";
import { Numbers } from "./Numbers.tsx";
import { StoryFile } from "./StoryFile.tsx";
import { StoryKindChoice } from "./StoryKindChoice.tsx";
import styles from "./StoryPage.module.css";

/** What is about the whole story, and not about one part of it. */
export function StoryPage({ story, change, saving, onAutosave, onOpenTag }: ViewProps) {
  const title = useId();
  return (
    <div className={styles.page}>
      <h2 className={styles.which}>{storyHeading(story)}</h2>
      <div className={styles.part}>
        <label htmlFor={title}>Title</label>
        <input
          id={title}
          data-story-title
          type="text"
          aria-label="Title of the story"
          placeholder="Untitled plot"
          autoComplete="off"
          value={story.title}
          onChange={({ target }) => change((now) => renameStory(now, target.value))}
        />
      </div>
      <section aria-label="Synopsis" data-part="precis" className={styles.part}>
        <h2>Synopsis</h2>
        <RichTextEditor
          label="Synopsis"
          size="note"
          placeholder="What happens in the story as a whole?"
          value={story.synopsis}
          onChange={(synopsis) => change((now) => editSynopsis(now, synopsis))}
        />
      </section>
      <StoryKindChoice story={story} change={change} />
      <GuideChoice story={story} change={change} />
      <StoryFile story={story} inFile={saving.inFile} />
      <AutosaveStatus saving={saving} onSettings={onAutosave} />
      <Numbers story={story} />
      <ChapterSizes story={story} />
      <FrequentCharacters story={story} onOpenTag={onOpenTag} />
    </div>
  );
}
