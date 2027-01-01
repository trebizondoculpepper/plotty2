// @vitest-environment jsdom
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { expect, test } from "vite-plus/test";
import { ViewGuard } from "./ViewGuard.tsx";

test("a view that failed doesn’t keep another one with the same screen from showing", () => {
  const place = document.createElement("div");
  // React tells the console about it as well.
  const root = createRoot(place, { onCaughtError: () => {} });
  const Part = ({ fails }: { readonly fails: boolean }) => {
    if (fails) throw new Error("No");
    return "Here";
  };
  const show = (name: string, fails: boolean) =>
    flushSync(() =>
      root.render(
        <ViewGuard name={name}>
          <Part fails={fails} />
        </ViewGuard>,
      ),
    );
  show("Encounters", true);
  expect(place.textContent).toContain("Encounters can’t be shown");
  show("Encounters", false);
  expect(place.textContent).toContain("Encounters can’t be shown");
  show("Threads", false);
  expect(place.textContent).toBe("Here");
  root.unmount();
});
