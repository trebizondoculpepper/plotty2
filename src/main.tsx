import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { count, followChoice, note, reportCaught } from "./reports/reports.ts";
import { openStory } from "./state/autosave.ts";
import "./theme/base.css";
import { showChosenPointers } from "./theme/pointers.ts";
import { wearChosenSkin } from "./theme/skins.ts";
import { VIEWS } from "./views.ts";

followChoice();
wearChosenSkin();
showChosenPointers();
const root = createRoot(document.getElementById("root")!, {
  onCaughtError: reportCaught,
});
const opened = await openStory();
if (opened.problems.length > 0) note("A story opened with mistakes");
root.render(
  <StrictMode>
    <App views={VIEWS} opened={opened} />
  </StrictMode>,
);
count("app.start");
