import type { ComponentType } from "react";
import type { Color, IdeaType, Story, Tag } from "./model/story.ts";
import type { TagChoice } from "./model/tagChoice.ts";
import type { TagFilter } from "./model/tagFilter.ts";
import type { AutosaveState, TurnsStore } from "./state/autosave.ts";

export interface ViewProps {
  /** The id of the view, for a screen that is more than one. */
  readonly view: string;
  readonly story: Story;
  /**
   * Changes the story. The function gets the story as it is by then. Changes that follow each other
   * soon are one step for Undo, except for one that stands alone.
   */
  readonly change: (edit: (story: Story) => Story, isAlone?: boolean) => void;
  /** How the copies of the story are doing. */
  readonly saving: AutosaveState;
  /** How far the wheel of this story is turned. */
  readonly wheelTurns: TurnsStore;
  /** Opens the choice of where copies are kept, in System settings. */
  readonly onAutosave: () => void;
  /** Has the browser download the story, as in the menu. */
  readonly onDownload: () => void;
  /** Takes back the last change, for a message that offers it. */
  readonly undo: () => void;
  /** The id of the scene that was last clicked, which all views share. It can be gone by now. */
  readonly current: string | null;
  readonly onCurrent: (id: string) => void;
  /** Called with the ids of the scenes or ideas that are selected in the view, when they change. */
  readonly onSelected: (ids: readonly string[]) => void;
  /** The author selected a tag or an idea, which the Inspector that follows those goes to. */
  readonly onSelect: (kind: "tag" | "idea", id: string) => void;
  /** Opens a scene in the Scene Inspector, at the passage of a note if there is one, and makes it the one that was last clicked. */
  readonly onOpen: (id: string, note?: string) => void;
  /** An idea to show, which was asked for elsewhere. Each time it is a new object. */
  readonly wantedIdea: { readonly id: string } | null;
  /** A linked idea that was made in an Inspector, to bring into sight. Each time it is a new object. */
  readonly madeIdea: { readonly id: string } | null;
  /** Shows an idea in Ideas. */
  readonly onIdea: (id: string) => void;
  /** Opens the Idea Inspector, which stays when another view is opened. */
  readonly onInspectIdea: (id: string) => void;
  /** Opens the Jotter at a chapter. */
  readonly onJotter: (chapter: string) => void;
  /** Opens the Jotter at a scene. */
  readonly onSceneJotter: (id: string) => void;
  /** Opens the title, the notes and the colour of a chapter. */
  readonly onOpenChapter: (chapter: string) => void;
  /** Opens the menu of a chapter at a point of the window. A heading with `data-chapter-menu` has it for a right-click and a long press. */
  readonly onChapterMenu: (chapter: string, x: number, y: number) => void;
  /** The chapter whose menu is open, or null. */
  readonly chapterMenu: string | null;
  /** Set to a new object when the author asks that each click adds a chapter to the selection. */
  readonly severalChapters: object | null;
  /** Called with the ids of the chapters that are selected in the view, when they change. Their menu is then for all of them. */
  readonly onSelectedChapters: (ids: readonly string[]) => void;
  /** The chapters to show, by their ids. With none, a view shows all of them. */
  readonly chosenChapters: readonly string[];
  /** Shows a chapter too, when the author has chosen which ones show. */
  readonly onShowChapter: (id: string) => void;
  /** The tags to show, which every view that draws tags over time shares. */
  readonly tagChoice: TagChoice;
  readonly onTagChoice: (change: (choice: TagChoice) => TagChoice) => void;
  /** The scenes that a view must fade, with `data-dimmed` on each. */
  readonly filter: TagFilter;
  /** Filters by a tag, by its id, or ends that. */
  readonly onFilter: (tag: string | null) => void;
  /** Filters the scenes by a colour that the author gave them, or ends that. */
  readonly onFilterColor: (color: Color | null) => void;
  /** Ends every filter of the scenes, and gives the focus to the view. */
  readonly onClearFilter: () => void;
  /** The colour of the ideas that Ideas doesn't fade. */
  readonly ideaColor: Color | null;
  readonly onIdeaColor: (color: Color | null) => void;
  /** The words of an idea that isn't added yet. They stay while other views are open. */
  readonly ideaDraft: string;
  readonly onIdeaDraft: (text: string) => void;
  /** The type of the next idea, also of one that is made in the Inspector of another. */
  readonly ideaType: IdeaType;
  readonly onIdeaType: (type: IdeaType) => void;
  /** The tags that stand out in this view, by their ids. They can be gone by now. */
  readonly pickedTags: readonly string[];
  readonly onPickTags: (tags: readonly string[]) => void;
  /** The tag whose scenes are the only ones to read. */
  readonly followed: Tag | null;
  /** Reads only the scenes of a tag, by its id, or the whole story again. */
  readonly onFollow: (tag: string | null) => void;
  /** Opens the tag library over the view. */
  readonly onLibrary: () => void;
  /** Opens the window of a tag, which stays when another view is opened. */
  readonly onOpenTag: (id: string) => void;
}

/** What `view.ts` in the folder of a view exports, under the name `view`. */
export interface View {
  /** The words on its tab. */
  readonly name: string;
  /** Tabs stand in the order of these numbers. Leave gaps, so that others fit in between. */
  readonly place: number;
  /** A story opens on this view. Without one, it opens on the first. */
  readonly opensFirst?: boolean;
  /** Whether this is where ideas are shown. */
  readonly hasIdeas?: boolean;
  /** Whether this is where the state of autosave stands, so that its tab has the mark. */
  readonly hasAutosave?: boolean;
  /** Whether the story is read here. */
  readonly isReading?: boolean;
  /**
   * Whether this is the tag library, which other views can open over them. It is about no chapter and
   * no scene, so the bars for these aren't above it.
   */
  readonly isLibrary?: boolean;
  /** Whether it shows the tag filter itself, so that the page needn't say that there is one. */
  readonly hasTagFilter?: boolean;
  /**
   * Where the tools for scenes are. Without it, they stand above the view, beside the scene that was
   * clicked last. "inside": the view shows them itself, with `ToolsContext`. "menu": the menu of a
   * scene is enough, so that the whole row goes, and the view has a place for "Scene actions" with
   * `BarContext`. "none": the view is not about scenes, and has no such row either.
   */
  readonly sceneTools?: "inside" | "menu" | "none";
  /**
   * Whether it shows the choice of chapters itself, with `ChaptersContext`. The bar for these isn't
   * above it then, and chapters are added elsewhere.
   */
  readonly hasChapters?: boolean;
  /**
   * Views with the same word here have the same `Screen`, which stays when the author goes from one to
   * the other. What is selected, picked out and filtered in it stays too.
   */
  readonly sharedBy?: string;
  readonly Screen: ComponentType<ViewProps>;
}

export interface FoundView extends View {
  /** The name of its folder, or what stands before `.view.ts` in the name of its file. */
  readonly id: string;
}

/** Puts views in the order of their tabs, from the files that they were found in. */
export function viewsIn(files: Readonly<Record<string, { readonly view: View }>>): FoundView[] {
  return Object.entries(files)
    .map(([path, { view }]) => ({ ...view, id: idOf(path) }))
    .sort((a, b) => a.place - b.place || a.id.localeCompare(b.id));
}

function idOf(path: string): string {
  const [folder = path, file = ""] = path.split("/").slice(-2);
  return file.endsWith(".view.ts") ? file.slice(0, -".view.ts".length) : folder;
}

export function openingView(views: readonly FoundView[]): FoundView | undefined {
  return views.find(({ opensFirst }) => opensFirst) ?? views[0];
}
