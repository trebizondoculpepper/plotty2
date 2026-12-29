import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { openStory } from "./state/autosave.ts";
import "./theme/paper.css";
import "./theme/base.css";
import { VIEWS } from "./views.ts";

const root = createRoot(document.getElementById("root")!);
const opened = await openStory();
root.render(
  <StrictMode>
    <App views={VIEWS} opened={opened} />
  </StrictMode>,
);
