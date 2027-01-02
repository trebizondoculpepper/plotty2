import { useEffect, useRef, useState } from "react";
import { tagColor } from "../../model/tags.ts";
import type { Story, Tag } from "../../model/story.ts";
import { count as countUse } from "../../reports/reports.ts";
import { focusBeside } from "../../ui/focusBeside.ts";
import { Said } from "../../ui/Said.tsx";
import { sceneOnPage } from "../../ui/sceneOnPage.ts";
import { SelectedScenes } from "../../ui/SelectedScenes.tsx";
import rows from "../../ui/SelectedScenes.module.css";
import { TagName } from "../../ui/TagName.tsx";
import { useAfterClosing } from "../../ui/useAfterClosing.ts";
import { useSwitch } from "../../state/useSwitch.ts";
import { count } from "../../ui/words.ts";
import styles from "./Selection.module.css";
import { Tip } from "../../ui/Tip.tsx";

interface SelectionProps {
  readonly story: Story;
  /** The ids of the selected scenes, in the order of the story. */
  readonly scenes: readonly string[];
  /** The tags that are picked out. */
  readonly tags: readonly Tag[];
  readonly onDeselect: (scene: string) => void;
  readonly onUnpick: (tag: string) => void;
  /** Lets all of them go. */
  readonly onClear: () => void;
  /** Gives the place for "Scene actions". */
  readonly onBar: (bar: HTMLElement | null) => void;
}

/**
 * What is selected, in a panel over the chart, or as a count once the author has put that away. The
 * chart never moves for it.
 */
export function Selection(props: SelectionProps) {
  const { story, scenes, tags, onDeselect, onUnpick, onClear, onBar } = props;
  const [isOpen, turn] = useSwitch("selection-list", true);
  const panel = useRef<HTMLElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const tagList = useRef<HTMLUListElement>(null);
  const afterTurning = useAfterClosing(isOpen);
  const afterOpening = useAfterClosing(!isOpen);
  const isEmpty = scenes.length + tags.length === 0;
  const [hadAny, setHadAny] = useState(false);
  if (!isEmpty && !hadAny) setHadAny(true);
  const nothing = hadAny ? "Nothing is selected." : "";
  const words = [
    scenes.length > 0 && count(scenes.length, "scene"),
    tags.length > 0 && count(tags.length, "tag"),
  ]
    .filter(Boolean)
    .join(", ");

  /** Where the focus goes when the panel does. */
  const afterAll = useRef<(() => HTMLElement | null) | null>(null);
  useEffect(() => {
    const find = afterAll.current;
    afterAll.current = null;
    if (scenes.length + tags.length === 0) find?.()?.focus();
  }, [scenes.length, tags.length]);
  const onScene = (id: string) => () => sceneOnPage(id);
  const onTag = (id: string) => () =>
    document.querySelector<HTMLElement>(`main [data-tag-menu="${CSS.escape(id)}"]`);

  function close() {
    afterTurning(() => opener.current?.focus());
    turn();
    countUse("threads.selection");
  }

  return (
    <div className={styles.foot}>
      <Said>{isEmpty ? nothing : `${words} selected`}</Said>
      {!isEmpty && !isOpen && (
        <div className={styles.row}>
          <button
            ref={opener}
            type="button"
            aria-expanded={false}
            onClick={() => {
              afterOpening(() => panel.current?.focus());
              turn();
              countUse("threads.selection");
            }}
          >
            {words} selected <span aria-hidden="true">▴</span>
          </button>
          <span ref={onBar} className={styles.bar} />
        </div>
      )}
      {!isEmpty && isOpen && (
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- Escape closes it from everything in it
        <section
          ref={panel}
          aria-label="Selected"
          tabIndex={-1}
          data-window="selection"
          className={styles.panel}
          onKeyDown={(event) => {
            if (event.key !== "Escape" || event.defaultPrevented) return;
            event.preventDefault();
            close();
          }}
        >
          <div data-part="caption" className={styles.caption}>
            <h3>Selected</h3>
            <Tip>
              <button type="button" aria-label="Close Selected" onClick={close}>
                ×
              </button>
            </Tip>
          </div>
          <div data-part="content" className={styles.content}>
            {scenes.length > 0 && (
              <>
                <h4>Scenes ({scenes.length})</h4>
                <SelectedScenes
                  story={story}
                  ids={scenes}
                  isInPanel
                  onDeselect={(id) => {
                    if (scenes.length === 1) leave(onScene(id));
                    onDeselect(id);
                  }}
                />
              </>
            )}
            {tags.length > 0 && (
              <>
                <h4>Tags ({tags.length})</h4>
                <ul ref={tagList} aria-label="Selected tags" className={rows.list}>
                  {tags.map((tag, at) => (
                    <li key={tag.id}>
                      <span
                        aria-hidden="true"
                        className={rows.dot}
                        style={{ background: tagColor(tag) }}
                      />
                      <span className={rows.title}>
                        <TagName tag={tag} />
                      </span>
                      <button
                        type="button"
                        aria-label={`Deselect ${tag.name}`}
                        onClick={() => {
                          if (!focusBeside(tagList.current, at)) leave(onTag(tag.id));
                          onUnpick(tag.id);
                        }}
                      >
                        Deselect
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <div data-part="buttons" className={styles.buttons}>
            <span ref={onBar} className={styles.bar} />
            <button
              type="button"
              onClick={() => {
                const last = scenes.at(-1);
                leave(last === undefined ? onTag(tags[0].id) : onScene(last));
                onClear();
              }}
            >
              Clear selection
            </button>
          </div>
        </section>
      )}
    </div>
  );

  /** For when a list loses its last one. The panel keeps the focus while it has another. */
  function leave(to: () => HTMLElement | null) {
    afterAll.current = to;
    panel.current?.focus();
  }
}
