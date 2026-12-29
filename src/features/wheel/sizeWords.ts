import { writtenWords, type SceneSize } from "../../model/sceneSizes.ts";
import { IMPORTANCES } from "../../model/sceneWeight.ts";
import type { Scene } from "../../model/story.ts";
import { count } from "../../ui/words.ts";

/**
 * The title of a scene and what its width stands for, which can't be told from a drawing by ear.
 * The slots on the outer track are all the same, so a scene without a chapter has its title alone.
 */
export function withSize(title: string, scene: Scene, size: SceneSize): string {
  if (size === "equal" || scene.chapter === null) return title;
  return `${title}, ${sizeWords(scene, size)}`;
}

function sizeWords(scene: Scene, size: Exclude<SceneSize, "equal">): string {
  switch (size) {
    case "importance": {
      const { value, name } =
        IMPORTANCES.find((each) => each.value === scene.importance) ?? IMPORTANCES[0];
      return `importance ${value} ${name}`;
    }
    case "target":
      return scene.target === null ? "no target" : `target ${count(scene.target, "word")}`;
    case "actual":
      return count(writtenWords(scene), "word");
  }
}
