import { useRef, useState } from "react";
import styles from "./App.module.css";
import { AutosaveMenu, AutosaveNews, CopyProblems } from "./frame/AutosaveMenu.tsx";
import { PANEL_ID, tabId } from "./frame/tabIds.ts";
import { FileButtons, FileState } from "./frame/Files.tsx";
import { Tabs } from "./frame/Tabs.tsx";
import { UndoButtons } from "./frame/UndoButtons.tsx";
import { ViewGuard } from "./frame/ViewGuard.tsx";
import { renameStory } from "./model/story.ts";
import { NEW_CHOICE } from "./model/tagChoice.ts";
import { sceneTitle } from "./model/titles.ts";
import type { OpenedStory } from "./state/autosave.ts";
import { useAutosave } from "./state/useAutosave.ts";
import { useStory } from "./state/useStory.ts";
import { useSwitch } from "./state/useSwitch.ts";
import { VersionLabel } from "./ui/VersionLabel.tsx";
import { openingView, type FoundView } from "./view.ts";
import { EditScene } from "./windows/EditScene.tsx";

interface AppProps {
  readonly views: readonly FoundView[];
  readonly opened: OpenedStory;
}

/** The page around the views. */
export function App({ views, opened }: AppProps) {
  const { story, change, replace, ...history } = useStory(opened.story);
  const { autosave, problems } = opened;
  const saving = useAutosave(autosave, story);
  const [openId, setOpenId] = useState(() => openingView(views)?.id);
  const [current, setCurrent] = useState<string | null>(null);
  const [tagChoice, setTagChoice] = useState(NEW_CHOICE);
  const open = views.find(({ id }) => id === openId);
  const title = story.title.trim();
  const scene = story.scenes.find(({ id }) => id === current);

  const [editing, turnEditing] = useSwitch("edit-scene-open", false);
  // A window that was open when the page closed opens again, and then doesn't take the focus.
  const [focusCount, setFocusCount] = useState(0);
  const editButton = useRef<HTMLButtonElement>(null);
  const openedFrom = useRef<Element | null>(null);

  function openEditor() {
    openedFrom.current = document.activeElement;
    if (!editing) turnEditing();
    setFocusCount((count) => count + 1);
  }

  function closeEditor() {
    const from = openedFrom.current;
    // From a scene, back to the scene that the window shows by now.
    const back =
      from instanceof HTMLElement && from.dataset.scene === undefined
        ? from
        : document.querySelector<HTMLElement>(`[data-scene="${CSS.escape(current ?? "")}"]`);
    if (back?.isConnected && back !== document.body) back.focus();
    else editButton.current?.focus();
    turnEditing();
  }

  return (
    <>
      <title>{title === "" ? "Plotty" : `${title} — Plotty`}</title>
      <header className={styles.top}>
        <h1>Plotty</h1>
        {open && <Tabs label="Views" tabs={views} open={open.id} onOpen={setOpenId} />}
        <UndoButtons {...history} />
        <FileButtons story={story} autosave={autosave} inFile={saving.inFile} onLoad={replace} />
      </header>
      <section aria-label="Story" className={styles.story}>
        <input
          type="text"
          aria-label="Title of the story"
          placeholder="Untitled plot"
          autoComplete="off"
          value={story.title}
          onChange={({ target }) => change((now) => renameStory(now, target.value))}
        />
        <FileState inFile={saving.inFile} />
        <AutosaveMenu autosave={autosave} state={saving} />
      </section>
      <CopyProblems problems={problems} />
      {saving.isNews && <AutosaveNews autosave={autosave} />}
      <section aria-label="This view" className={styles.view}>
        <span>{scene ? sceneTitle(scene) : "click a scene"}</span>
        <button
          ref={editButton}
          type="button"
          aria-expanded={editing}
          onClick={editing ? closeEditor : openEditor}
        >
          Edit scene
        </button>
      </section>
      <main>
        {open && (
          <div role="tabpanel" id={PANEL_ID} aria-labelledby={tabId(open.id)}>
            <ViewGuard key={open.id} name={open.name}>
              <open.Screen
                story={story}
                change={change}
                current={current}
                onCurrent={setCurrent}
                tagChoice={tagChoice}
                onTagChoice={setTagChoice}
                onOpen={(id) => {
                  setCurrent(id);
                  openEditor();
                }}
              />
            </ViewGuard>
          </div>
        )}
      </main>
      {editing && (
        <ViewGuard name="Edit scene">
          <EditScene
            story={story}
            change={change}
            current={current}
            focusCount={focusCount}
            onClose={closeEditor}
            onDeleted={() => {
              turnEditing();
              editButton.current?.focus();
            }}
          />
        </ViewGuard>
      )}
      <footer>
        <VersionLabel {...__BUILD__} />
      </footer>
    </>
  );
}
