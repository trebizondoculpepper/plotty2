import { useState } from "react";
import styles from "./App.module.css";
import { PANEL_ID, tabId } from "./frame/tabIds.ts";
import { Tabs } from "./frame/Tabs.tsx";
import { ViewGuard } from "./frame/ViewGuard.tsx";
import { newStory, renameStory } from "./model/story.ts";
import { VersionLabel } from "./ui/VersionLabel.tsx";
import { openingView, type FoundView } from "./view.ts";

/** The page around the views. */
export function App({ views }: { readonly views: readonly FoundView[] }) {
  const [story, change] = useState(() => newStory());
  const [openId, setOpenId] = useState(() => openingView(views)?.id);
  const open = views.find(({ id }) => id === openId);
  const title = story.title.trim();

  return (
    <>
      <title>{title === "" ? "Plotty" : `${title} — Plotty`}</title>
      <header className={styles.top}>
        <h1>Plotty</h1>
        {open && <Tabs label="Views" tabs={views} open={open.id} onOpen={setOpenId} />}
      </header>
      <div className={styles.story}>
        <input
          type="text"
          aria-label="Title of the story"
          placeholder="Untitled plot"
          autoComplete="off"
          value={story.title}
          onChange={({ target }) => change((now) => renameStory(now, target.value))}
        />
      </div>
      <main>
        {open && (
          <div role="tabpanel" id={PANEL_ID} aria-labelledby={tabId(open.id)}>
            <ViewGuard key={open.id} name={open.name}>
              <open.Screen story={story} change={change} />
            </ViewGuard>
          </div>
        )}
      </main>
      <VersionLabel {...__BUILD__} />
    </>
  );
}
