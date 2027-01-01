// @vitest-environment jsdom
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vite-plus/test";
import { addChapter, addScene, newStory, type Story } from "../../model/story.ts";
import { NEW_CHOICE } from "../../model/tagChoice.ts";
import { filterBy } from "../../model/tagFilter.ts";
import type { ViewProps } from "../../view.ts";
import { BookWheel } from "./BookWheel.tsx";
import { UNTURNED, type Turns } from "../../storage/screens.ts";

vi.mock("../../ui/useMeasure.ts", () => ({
  useMeasure: () => (text: string) => text.length * 0.5,
}));

/** Two chapters with scenes, and outside one with a scene, one without any and a loose scene. */
function story(): Story {
  let now = newStory();
  for (const title of ["One", "Two"]) now = addChapter(now, { title }).story;
  for (const title of ["Cut", "Empty"]) {
    now = addChapter(now, { title }, "unplacedChapters").story;
  }
  const chapters = [...now.chapters.slice(-2), now.unplacedChapters[0]].map(({ id }) => id);
  for (const chapter of [...chapters, ...chapters, null]) {
    const added = addScene(now, chapter);
    if (added.ok) now = added.story;
  }
  return { ...now, guide: "story-circle" };
}
const STORY = story();

const nothing = () => {};
/** What the page gives to a view, where nothing is chosen. */
const PROPS: ViewProps = {
  story: STORY,
  saving: {
    ...{ place: "off", savedAt: null, failed: null, leftOut: [], unkept: 0, trims: 0, saves: 0 },
    noSnapshot: null,
    downloads: { at: null, failedAt: null },
    version: null,
    ...{ isPending: false, isDeleted: false, gone: null, isNews: false, inFile: null },
  },
  current: null,
  wantedIdea: null,
  madeIdea: null,
  chosenChapters: [],
  tagChoice: NEW_CHOICE,
  filter: filterBy(STORY, null),
  ideaColor: null,
  ideaDraft: "",
  ideaType: "event",
  pickedTags: [],
  followed: null,
  change: nothing,
  wheelTurns: { subscribe: () => nothing, get: () => UNTURNED, set: nothing },
  onAutosave: nothing,
  onSave: nothing,
  onStories: nothing,
  onDownload: nothing,
  undo: nothing,
  onCurrent: nothing,
  onSelected: nothing,
  onSelect: nothing,
  onSceneColor: nothing,
  onChapterColor: nothing,
  onSelectedColor: nothing,
  onOpen: nothing,
  onNoteColor: nothing,
  onIdea: nothing,
  onInspectIdea: nothing,
  onJotter: nothing,
  onSceneJotter: nothing,
  onOpenChapter: nothing,
  onChapterMenu: nothing,
  onShowChapter: nothing,
  onTagChoice: nothing,
  onFilter: nothing,
  onFilterColor: nothing,
  onClearFilter: nothing,
  onIdeaColor: nothing,
  onIdeaDraft: nothing,
  onIdeaType: nothing,
  onPickTags: nothing,
  onFollow: nothing,
  onLibrary: nothing,
  onOpenTag: nothing,
};

/** The drawing at two angles: what turns with the story, and what with the unplaced scenes. */
function drawnAt(turns: Turns) {
  const page = document.createElement("div");
  page.innerHTML = renderToStaticMarkup(
    createElement(BookWheel, {
      ...PROPS,
      ...{ size: "equal", turns },
      ...{ onTurn: nothing, onTurnTo: nothing, onGuidance: nothing },
    }),
  );
  const parts = (names: readonly string[]) =>
    names.map((name) => {
      const part = page.querySelector(`[aria-label="${name}"], [data-band="${name}"]`);
      if (!part) throw new Error(`The drawing has no ${name}`);
      return part.outerHTML;
    });
  return {
    story: parts(["Placed scenes", "Chapters", "Stages of Dan Harmon’s Story Circle"]),
    unplaced: parts(["Unplaced scenes", "Unplaced chapters", ""]),
  };
}

test("each part of the wheel is drawn at its own angle, whatever the other is", () => {
  const at = (story: number, unplaced: number) => drawnAt({ story, unplaced });
  for (const [one, other] of [
    [0, 90],
    [350, 10],
    [200, 45],
  ]) {
    const apart = at(one, other);
    expect(apart.story).toEqual(at(one, one).story);
    expect(apart.unplaced).toEqual(at(other, other).unplaced);
    expect(apart.story).not.toEqual(at(other, other).story);
    expect(apart.unplaced).not.toEqual(at(one, one).unplaced);
  }
});
