import { useState } from "react";
import styles from "./App.module.css";
import { PANEL_ID, tabId } from "./frame/tabIds.ts";
import { Tabs } from "./frame/Tabs.tsx";
import { UndoButtons } from "./frame/UndoButtons.tsx";
import { ViewGuard } from "./frame/ViewGuard.tsx";
import { renameStory } from "./model/story.ts";
import { useStory } from "./state/useStory.ts";
import { VersionLabel } from "./ui/VersionLabel.tsx";
import { openingView, type FoundView } from "./view.ts";

/** The page around the views. */
export function App({ views }: { readonly views: readonly FoundView[] }) {
  const { story, change, ...history } = useStory();
  const [openId, setOpenId] = useState(() => openingView(views)?.id);
  const [current, setCurrent] = useState<string | null>(null);
  const open = views.find(({ id }) => id === openId);
  const title = story.title.trim();

  return (
    <>
      <title>{title === "" ? "Plotty" : `${title} — Plotty`}</title>
      <header className={styles.top}>
        <h1>Plotty</h1>
        {open && <Tabs label="Views" tabs={views} open={open.id} onOpen={setOpenId} />}
        <UndoButtons {...history} />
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
      </section>
      <main>
        {open && (
          <div role="tabpanel" id={PANEL_ID} aria-labelledby={tabId(open.id)}>
            <ViewGuard key={open.id} name={open.name}>
              <open.Screen story={story} change={change} current={current} onCurrent={setCurrent} />
            </ViewGuard>
          </div>
        )}
      </main>
      <footer>
        <VersionLabel {...__BUILD__} />
      </footer>
    </>
  );
}
