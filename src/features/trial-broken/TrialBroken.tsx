import type { ViewProps } from "../../view.ts";

/** Fails until the story has a scene. */
export function TrialBroken({ story }: ViewProps) {
  if (story.scenes.length === 0) throw new Error("This trial view fails on purpose");
  return <p>Repaired</p>;
}
