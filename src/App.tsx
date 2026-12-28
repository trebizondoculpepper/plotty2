import { VersionLabel } from "./ui/VersionLabel.tsx";

/** The page around the views. It is empty until the first view is built. */
export function App() {
  return (
    <>
      <main>
        <h1>Plotty</h1>
      </main>
      <VersionLabel {...__BUILD__} />
    </>
  );
}
