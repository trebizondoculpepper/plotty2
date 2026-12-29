import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App.tsx";
import "./theme/paper.css";
import "./theme/base.css";
import { VIEWS } from "./views.ts";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App views={VIEWS} />
  </StrictMode>,
);
