import type { GuideId } from "./guide.ts";
import { newId } from "./id.ts";
import { FIRST_IMPORTANCE } from "./sceneWeight.ts";
import { newStory, type Story } from "./story.ts";

interface TemplateChapter {
  readonly title: string;
}

/** A placed scene that a template begins with, written as in a story file. */
interface Beat {
  readonly chapter: TemplateChapter;
  readonly title: string;
  readonly prompt: string;
}

/** What a file `….template.ts` exports, under the name `template`. It is only definitions. */
export interface Template {
  readonly name: string;
  readonly group: "structure" | "genre";
  /** Templates of a group stand in the order of these numbers. Leave gaps between them. */
  readonly place: number;
  /** What the hub of the wheel shows in a story that begins with it. null for none. */
  readonly guide: GuideId | null;
  /** One symbol. */
  readonly icon: string;
  readonly description: string;
  /** What makes this kind of story work. A genre has it. */
  readonly dependsOn?: string;
  /** A page elsewhere that explains it. */
  readonly link?: string;
  readonly chapters: readonly TemplateChapter[];
  /** In story order. */
  readonly scenes: readonly Beat[];
}

/** A new story with the chapters and beats of a template, which it then has nothing to do with. */
export function storyFrom(template: Template, title: string): Story {
  const used: string[] = [];
  const freshId = () => {
    const id = newId(used);
    used.push(id);
    return id;
  };
  const ids = new Map(template.chapters.map((chapter) => [chapter, freshId()]));
  return {
    ...newStory(title),
    guide: template.guide,
    chapters: template.chapters.map((chapter) => ({
      id: ids.get(chapter) ?? freshId(),
      title: chapter.title,
      color: null,
      notes: "",
    })),
    scenes: template.scenes.map((beat) => ({
      id: freshId(),
      chapter: ids.get(beat.chapter) ?? null,
      title: beat.title,
      prompt: beat.prompt,
      color: null,
      precis: "",
      text: "",
      notes: "",
      tags: [],
      stamps: [],
      importance: FIRST_IMPORTANCE,
      target: null,
      angle: null,
    })),
  };
}

/** The templates of a group, in their order. */
export function templatesOf(
  templates: readonly Template[],
  group: Template["group"],
): readonly Template[] {
  return templates
    .filter((template) => template.group === group)
    .sort((a, b) => a.place - b.place || a.name.localeCompare(b.name));
}
