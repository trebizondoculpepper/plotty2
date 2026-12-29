import { useState } from "react";
import type { ViewProps } from "../../view.ts";
import { BookWheel } from "./BookWheel.tsx";
import { ChapterWheels } from "./ChapterWheels.tsx";
import { EditHub } from "./EditHub.tsx";
import { useFollowedTags } from "./useFollowedTags.ts";
import styles from "./Wheel.module.css";

/** The story as one circle, or each chapter as one. */
export function Wheel(props: ViewProps) {
  const { story, change, onPickTags, onOpenTag } = props;
  const [isByChapter, setIsByChapter] = useState(false);
  const [isInLine, setIsInLine] = useState(false);
  const [hasThreads, setHasThreads] = useState(false);
  const following = useFollowedTags(props, hasThreads);
  const { followed, picked, toggle } = following;
  return (
    <>
      <div className={styles.bar}>
        <fieldset aria-label="Book or chapters">
          <button type="button" aria-pressed={!isByChapter} onClick={() => setIsByChapter(false)}>
            Book
          </button>
          <button type="button" aria-pressed={isByChapter} onClick={() => setIsByChapter(true)}>
            By chapter
          </button>
        </fieldset>
        {isByChapter ? (
          <fieldset aria-label="Arrangement">
            <button type="button" aria-pressed={!isInLine} onClick={() => setIsInLine(false)}>
              Wrap
            </button>
            <button type="button" aria-pressed={isInLine} onClick={() => setIsInLine(true)}>
              Continuum
            </button>
          </fieldset>
        ) : (
          <>
            <fieldset aria-label="Story or threads">
              <button type="button" aria-pressed={!hasThreads} onClick={() => setHasThreads(false)}>
                Story
              </button>
              <button type="button" aria-pressed={hasThreads} onClick={() => setHasThreads(true)}>
                Threads
              </button>
            </fieldset>
            {hasThreads && (
              <fieldset aria-label="Tags to follow">
                {followed.length > 0 && (
                  <button
                    type="button"
                    aria-pressed={picked.length === 0}
                    onClick={() => onPickTags([])}
                  >
                    All tags
                  </button>
                )}
                {followed.map(({ tag }) => (
                  <button
                    key={tag.id}
                    type="button"
                    aria-pressed={picked.includes(tag.id)}
                    onClick={() => {
                      if (!picked.includes(tag.id)) toggle([tag.id]);
                      onOpenTag(tag.id);
                    }}
                  >
                    <span className={styles.swatch} style={{ background: tag.color }} />
                    {tag.icon} {tag.name}
                  </button>
                ))}
              </fieldset>
            )}
            <EditHub story={story} change={change} />
          </>
        )}
      </div>
      {isByChapter ? (
        <ChapterWheels {...props} isInLine={isInLine} />
      ) : (
        <BookWheel {...props} hasThreads={hasThreads} following={following} />
      )}
    </>
  );
}
