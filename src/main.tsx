import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import { openStory } from "./state/autosave.ts";
import "./theme/base.css";
import { showChosenPointers } from "./theme/pointers.ts";
import { wearChosenSkin } from "./theme/skins.ts";
import { VIEWS } from "./views.ts";

wearChosenSkin();
showChosenPointers();
const root = createRoot(document.getElementById("root")!);
const opened = await openStory();
root.render(
  <StrictMode>
    <App views={VIEWS} opened={opened} />
  </StrictMode>,
);
