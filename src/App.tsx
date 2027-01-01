import type { News } from "./state/notices.ts";
import { shownScenes } from "./model/chapters.ts";
import type { Found } from "./model/search.ts";
import type { JotterChoice } from "./model/jotter.ts";
import { foundPlace } from "./frame/foundPlace.ts";
import { Search } from "./frame/Search.tsx";
import { showFound } from "./ui/showFound.ts";
import { SelectedNames } from "./frame/SelectedNames.tsx";
import { StoryTitle } from "./frame/StoryTitle.tsx";
import { useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import styles from "./App.module.css";
import { useStillPage } from "./ui/useStillPage.ts";
import { AutosaveNews, CopyProblems, LostSteps, TrashNews } from "./frame/AutosaveNews.tsx";
import { StoryWarnings } from "./frame/StoryWarnings.tsx";
import { autosaveMark } from "./frame/autosaveMark.ts";
import { PANEL_ID, tabId, VIEW_START_ID } from "./frame/tabIds.ts";
import { ChapterBar } from "./frame/ChapterBar.tsx";
import { ChapterFilters } from "./frame/ChapterFilters.tsx";
import { ChapterActions, type ChapterTask } from "./frame/ChapterActions.tsx";
import { FilterNews } from "./frame/FilterNews.tsx";
import { Messages } from "./frame/Messages.tsx";
import { SameFile } from "./frame/SameFile.tsx";
import { useNotices } from "./frame/useNotices.ts";
import { restoredWords, useTrash } from "./frame/useTrash.ts";
import { useSaveReminder } from "./frame/useSaveReminder.ts";
import { ExportMarkdown } from "./frame/ExportMarkdown.tsx";
import { History } from "./frame/History.tsx";
import { useEditLog } from "./frame/useEditLog.ts";
import { MainMenu } from "./frame/MainMenu.tsx";
import { appCommands } from "./frame/commands.ts";
import { FileChooser } from "./frame/Files.tsx";
import { NewStory } from "./frame/NewStory.tsx";
import { Welcome, type WayOn } from "./frame/Welcome.tsx";
import { endWelcome, isWelcomed, turnTours } from "./state/tours.ts";
import { writeOnce } from "./frame/pencil.ts";
import { lastParts, useFiles } from "./frame/useFiles.ts";
import { UploadConflict } from "./frame/UploadConflict.tsx";
import { useReplacing } from "./frame/useReplacing.ts";
import type { Restoring } from "./frame/Versions.tsx";
import { useUpload } from "./frame/useUpload.ts";
import { KeepFirst } from "./frame/KeepFirst.tsx";
import { MyStories } from "./frame/MyStories.tsx";
import { leadsTo, useMyStories } from "./frame/useMyStories.ts";
import { Tabs } from "./frame/Tabs.tsx";
import { SystemSettings, type Setting } from "./frame/SystemSettings.tsx";
import { NameStory } from "./frame/NameStory.tsx";
import { useSaveStory } from "./frame/useSaveStory.ts";
import { useUndoKeys } from "./frame/useUndoKeys.ts";
import { chapterAt, chapterOnPage } from "./ui/chapterOnPage.ts";
import { ideaOnPage } from "./ui/ideaOnPage.ts";
import { MadeSceneContext } from "./ui/madeScene.ts";
import { TakenOutContext } from "./ui/takenOut.ts";
import { useMenuPress } from "./ui/useMenuPress.ts";
import { ViewGuard } from "./frame/ViewGuard.tsx";
import type { FoundNote } from "./model/allNotes.ts";
import { quarters } from "./model/quarters.ts";
import {
  newStory,
  renameStory,
  type Belonging,
  type Color,
  type IdeaType,
  type Story,
} from "./model/story.ts";
import { storyFrom } from "./model/template.ts";
import { withUtilityTags } from "./model/utilityTags.ts";
import { chooseTags, NEW_CHOICE } from "./model/tagChoice.ts";
import { filterBy } from "./model/tagFilter.ts";
import { sceneTitle, storyTitle } from "./model/titles.ts";
import { SKINS } from "./theme/skins.ts";
import type { OpenedSteps, OpenedStory } from "./state/autosave.ts";
import { originOf } from "./state/history.ts";
import { NOTHING, present, type Selection } from "./state/selection.ts";
import type { Screen } from "./storage/screens.ts";
import { useAutosave } from "./state/useAutosave.ts";
import { useStory } from "./state/useStory.ts";
import { Dialog } from "./ui/Dialog.tsx";
import { ColorDot } from "./ui/ColorDot.tsx";
import { scenePaint } from "./ui/paint.ts";
import { FOLLOWED_ID } from "./ui/followedId.ts";
import { sceneInText, sceneOnPage } from "./ui/sceneOnPage.ts";
import { BarContext, ChaptersContext, ToolsContext } from "./ui/barContext.ts";
import type { Details } from "./storage/saves.ts";
import { FailureContext } from "./frame/failures.ts";
import { changeWords } from "./ui/changeWords.ts";
import { Said } from "./ui/Said.tsx";
import { countLinks } from "./model/ideas.ts";
import { GET_INFO, GetInfoContext, type WithInfo } from "./ui/getInfo.ts";
import { AdviceContext } from "./ui/advice.ts";
import { Advice } from "./windows/Advice.tsx";
import { InfoWindow } from "./windows/InfoWindow.tsx";
import { IdeaLightsContext } from "./ui/ideaLights.ts";
import { TurnsContext, useSaid } from "./ui/useSaid.ts";
import { useAfterClosing } from "./ui/useAfterClosing.ts";
import { GuidedTour } from "./tours/GuidedTour.tsx";
import { VersionLabel } from "./ui/VersionLabel.tsx";
import { WholeStory } from "./ui/WholeStory.tsx";
import { EXAMPLES } from "./examples.ts";
import type { Start } from "./frame/TemplateChoice.tsx";
import { TEMPLATES } from "./templates.ts";
import { openingView, type FoundView, type ViewProps } from "./view.ts";
import {
  isAside,
  isInfo,
  DRAFT_FIELDS,
  isOvertaken,
  isSameThing,
  isUnsaved,
  WHOLE_STORY,
  type Inspector,
} from "./state/inspectors.ts";
import { inspectorNames } from "./windows/inspectorNames.ts";
import { dropJotterDrafts, hasJotterDrafts, useJotterDraftsKept } from "./state/jotterDrafts.ts";
import { saveDrafts } from "./windows/saveDrafts.ts";
import { UnsavedFirst } from "./windows/UnsavedFirst.tsx";
import { Docks } from "./windows/Docks.tsx";
import { DetachedNote } from "./windows/DetachedNote.tsx";
import { NotesPanel } from "./windows/NotesPanel.tsx";
import { TextNotesContext } from "./windows/textNotes.ts";
import { useTextNotes } from "./windows/useTextNotes.ts";
import { AllNotes } from "./windows/AllNotes.tsx";
import { SceneInspector } from "./windows/SceneInspector.tsx";
import { Jotter } from "./windows/Jotter.tsx";
import { StampsWindow } from "./windows/StampsWindow.tsx";
import { IdeaInspector } from "./windows/IdeaInspector.tsx";
import { TagInspector } from "./windows/TagInspector.tsx";
import { TagMenu, type TagTask } from "./frame/TagMenu.tsx";
import { tagAt, tagOnPage } from "./ui/tagAt.ts";
import { ChapterInspector } from "./windows/ChapterInspector.tsx";
import { isBeside } from "./windows/inspectorPlaces.ts";
import { useInspectors, type OpenInspector } from "./windows/useInspectors.ts";
import { allChapters } from "./model/placement.ts";
import { pickedName, useStamping } from "./windows/useStamping.ts";
import { canHaveFocus } from "./ui/canHaveFocus.ts";
import { count } from "./reports/reports.ts";
import { viewUse } from "./reports/uses.ts";

interface AppProps {
  readonly views: readonly FoundView[];
  readonly opened: OpenedStory;
}

/** The colours that filter the things of each kind. */
type Colors = Readonly<Record<"scene" | "chapter" | "idea", Color | null>>;

const ANY_COLOR: Colors = { scene: null, chapter: null, idea: null };

/** A story that begins, with the tags that each one has at first. */
const begun = (name: string, from: Start) => withUtilityTags(startOf(name, from));

/** An example keeps its own title until the author gives another. */
function startOf(name: string, from: Start): Story {
  if (from === null) return newStory(name);
  if ("group" in from) return storyFrom(from, name);
  const story = from.read();
  return name === "" ? story : renameStory(story, name);
}

/** What the page is called in index.html, for bookmarks and links. A story without a title keeps it. */
const PLOTTY = "Plotty — A visual story planner for writers";

/** The page around the views. */
export function App({ views, opened }: AppProps) {
  const { story, past, future, change, replace, start, turn, turns, before, after, ...rest } =
    useStory(opened.steps.history);
  const { attempt, takeBack, ...history } = rest;
  useUndoKeys(history);
  const [said, setSaid] = useSaid(turns);
  const moment = { story: originOf(story), turns };
  const notices = useNotices(moment);
  /** Tells it near the bottom of the page. An error is said there too. */
  const tell = (news: News) => {
    if (news.kind === "notice") setSaid(news.title);
    notices.tell(news);
  };
  /** For what was done to the story, until the next Undo. */
  const tellDone = (words: string) =>
    tell({ kind: "notice", about: words, title: words, at: moment });
  const [bar, setBar] = useState<HTMLElement | null>(null);
  const { autosave, problems } = opened;
  const saving = useAutosave(autosave, { past, story, future });
  const edits = useEditLog({ past, story, future, before, turn }, autosave);
  // Not when the page opens, since nothing was saved yet.
  useEffect(() => {
    document.title = story.title.trim() === "" ? PLOTTY : `Plotty: ${story.title}`;
  }, [story.title]);
  useEffect(() => (saving.saves > 0 ? writeOnce() : undefined), [saving.saves]);
  const mark = autosaveMark(saving);
  const storyTab = views.find(({ hasAutosave }) => hasAutosave);
  const [openId, setOpenId] = useState(
    () => (views.find(({ id }) => id === opened.screen?.view) ?? openingView(views))?.id,
  );
  // The screen for a new story shows by itself when there is none, and at any time when asked for.
  const [beginning, setBeginning] = useState<"first" | "asked" | null>(
    opened.isNew ? "first" : null,
  );
  // Before anything else, over the story that the browser kept or before the screen for a new one.
  const [isWelcoming, setIsWelcoming] = useState(() => !isWelcomed());
  const [wantsExample, setWantsExample] = useState(false);
  /** How many steps were gone when each story opened, until the author has seen it. */
  const [lostSteps, setLostSteps] = useState<ReadonlyMap<Story, number>>(
    () => new Map([[originOf(story), opened.steps.lost]]),
  );
  const lost = lostSteps.get(originOf(story)) ?? 0;
  const [madeScene, setMadeScene] = useState<{ readonly id: string } | null>(null);
  const [keptChapters, setChapterChoice] = useState(NOTHING);
  /** The chapter with the focus in the open list of chapters, or null while that is closed. */
  const [chaptersOpenAt, setChaptersOpenAt] = useState<string | null>(null);
  const chapterChoice = present(
    keptChapters,
    story.chapters.map(({ id }) => id),
  );
  const files = useFiles({
    story,
    autosave,
    edits,
    inFile: saving.inFile,
    onOpen: show,
    onTell: tell,
    onSettled: notices.settle,
  });
  const versions = useSaveStory({
    ...{ story, change, autosave },
    onTell: tell,
    onSettled: notices.settle,
  });
  const reminder = useSaveReminder(autosave, files.askToSave);
  const [current, setCurrent] = useState<string | null>(null);
  useJotterDraftsKept();
  const [jotterPage, setJotterPage] = useState<JotterChoice | null>(null);
  const [chapterTask, setChapterTask] = useState<ChapterTask | null>(null);
  const [severalChapters, setSeveralChapters] = useState<object | null>(null);
  const [selectedChapters, setSelectedChapters] = useState<readonly string[]>([]);
  const chapterChooser = useRef<HTMLButtonElement>(null);
  const openChapterMenu = (id: string, x: number, y: number) =>
    setChapterTask({ what: "menu", id, x, y });
  const chapterPress = useMenuPress(chapterAt, openChapterMenu);
  const [tagTask, setTagTask] = useState<TagTask | null>(null);
  const tagPress = useMenuPress(tagAt, (id, x, y) => setTagTask({ id, x, y }));
  const jotterButton = useRef<HTMLButtonElement>(null);
  const stampsButton = useRef<HTMLButtonElement>(null);
  const [isListingNotes, setIsListingNotes] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isLookingBack, setIsLookingBack] = useState(false);
  const [setting, setSetting] = useState<Setting | null>(null);
  const chooser = useRef<HTMLInputElement>(null);
  const afterList = useAfterClosing(isListingNotes);
  const afterSettings = useAfterClosing(setting !== null);
  const [madeIdea, setMadeIdea] = useState<{ readonly id: string } | null>(null);
  const [wantedIdea, setWantedIdea] = useState<{ readonly id: string } | null>(null);
  const [tagChoice, setTagChoice] = useState(NEW_CHOICE);
  const [filterTag, setFilterTag] = useState(() => tagIn(opened.story, opened.screen));
  const [colors, setColors] = useState(ANY_COLOR);
  const [ideaDraft, setIdeaDraft] = useState("");
  const [ideaType, setIdeaType] = useState<IdeaType>("event");
  const [pickedTags, setPickedTags] = useState<readonly string[]>([]);
  const [followedId, setFollowedId] = useState<string | null>(null);
  const followed = story.tags.find(({ id }) => id === followedId) ?? null;
  // It was deleted. Undo brings the tag back, but not the reading of it.
  if (followedId !== null && !followed) {
    setFollowedId(null);
    setPickedTags([]);
  }
  const [followCount, setFollowCount] = useState(0);
  useEffect(() => {
    if (followCount === 0) return;
    window.scrollTo({ top: 0, behavior: "instant" });
    document.getElementById(FOLLOWED_ID)?.focus({ preventScroll: true });
  }, [followCount]);
  /** The ids of the scenes or ideas that are selected in the open view. */
  const [selected, setSelected] = useState<readonly string[]>([]);
  const [takenOut, setTakenOut] = useState<{ readonly id: string } | null>(null);
  const inspectors = useInspectors(story, openId, current);
  const stamping = useStamping({
    story,
    change,
    turns,
    isHere: inspectors.here.some(({ kind }) => kind === "stamps"),
  });
  const { dimmedBy, setDimmedBy } = stamping;
  const linkCounts = useMemo(() => countLinks(story.ideas), [story.ideas]);
  const filter = useMemo(
    () => filterBy(story, filterTag, dimmedBy, colors.scene),
    [story, filterTag, dimmedBy, colors.scene],
  );
  const filteredBy = filter.tag?.id ?? null;
  useEffect(() => {
    if (openId !== undefined) autosave.look({ view: openId, tag: filteredBy });
  }, [autosave, openId, filteredBy]);
  const isNarrowed =
    followed !== null ||
    filter.tag !== null ||
    filter.stamp !== null ||
    colors !== ANY_COLOR ||
    story.tags.some(({ id }) => pickedTags.includes(id));
  const [wasNarrowed, setWasNarrowed] = useState(false);
  if (isNarrowed && !wasNarrowed) setWasNarrowed(true);
  // "Clear filters" can take a line of its own.
  useStillPage(isNarrowed, openId);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const afterLibrary = useAfterClosing(isLibraryOpen);
  const library = views.find(({ isLibrary }) => isLibrary);
  const open = views.find(({ id }) => id === openId);
  const scene = story.scenes.find(({ id }) => id === current);

  const unfinished = () => [
    ...(inspectors.holdsWork ? ["Changes in an Inspector"] : []),
    ...(hasJotterDrafts() ? ["A new note in the Jotter"] : []),
    ...(ideaDraft.trim() === "" ? [] : ["What you typed for a new idea"]),
  ];
  const myStories = useMyStories({
    autosave,
    onOpenCopy: files.openCopy,
    onGiveUp: files.giveUpOpening,
    onDownloadCopy: files.downloadCopy,
    onDownload: files.save,
    onTell: tell,
    unfinished,
  });
  /** The story that was open went to Trash, and no other is open yet. */
  const [isLeft, setIsLeft] = useState(false);
  const trash = useTrash({
    autosave,
    unfinished: () => [...unfinished(), ...autosave.leftBehind().map(leadsTo)],
    onLeave: () => {
      const blank = begun("", null);
      autosave.begin(blank, { isBlank: true });
      show(blank, null, null);
      openView(openingView(views)?.id, null);
      setIsLeft(true);
    },
  });
  const { asked } = myStories;
  const replacing = useReplacing({
    autosave,
    onOpenCopy: files.openCopy,
    onReplace: replaceThis,
  });
  const uploading = useUpload({
    ...{ autosave, files, myStories, replacing },
    onSave: versions.saveOther,
  });

  /** Puts an earlier state in the place of its story. */
  function restore({ book, story: earlier, words, onFailed }: Restoring) {
    const title = `“${storyTitle(earlier)}” is as it was then.`;
    const more = [`${words}. Undo brings back what was there before.`];
    myStories.openNext(
      replacing.opening({
        ...{ book, story: earlier, onFailed, use: "version.restore" },
        words: "An earlier version took the place of the story.",
        onOpened: () => tell({ kind: "notice", about: "my-stories", title, more }),
      }),
    );
  }
  // Another tab gives this story another title, and it has to be there before it is kept.
  useEffect(
    () =>
      autosave.renameWith({
        rename: (title) => flushSync(() => attempt((now) => renameStory(now, title))),
        takeBack: () => flushSync(takeBack),
      }),
    [autosave, attempt, takeBack],
  );
  const tellApart = useEffectEvent((title: string) =>
    tell({
      kind: "notice",
      about: "apart",
      title: `“${title}” changed in another tab too.`,
      more: ["Your changes here are kept as a story of their own. Both are in My Stories."],
    }),
  );
  useEffect(() => autosave.whenApart((title) => tellApart(title)), [autosave]);
  const editButton = useRef<HTMLButtonElement>(null);
  const [wereWaiting, setWereWaiting] = useState(0);
  if (inspectors.waiting !== wereWaiting) {
    setWereWaiting(inspectors.waiting);
    if (inspectors.waiting > wereWaiting) {
      tellDone("Changes in an Inspector weren’t saved. Undo brings them back.");
    }
  }

  // The screen came by itself, so there is no button that the focus could go back to.
  const cameByItself = useRef(opened.isNew || isWelcoming);
  useEffect(() => {
    if (isWelcoming || beginning !== null || !cameByItself.current) return;
    cameByItself.current = false;
    if (openId !== undefined) document.getElementById(tabId(openId))?.focus();
  }, [isWelcoming, beginning, openId]);

  /** For when what had the focus is gone. */
  function focusTab() {
    if (openId !== undefined) document.getElementById(tabId(openId))?.focus();
  }

  /** Some views have no buttons that open the windows. */
  function focusOr(element: HTMLElement | SVGElement | null) {
    if (element) element.focus();
    else focusTab();
  }

  /** Lets go of what was begun in the story before, which the author agreed to. */
  function startAfresh() {
    inspectors.giveUpWork();
    dropJotterDrafts();
    setFollowedId(null);
    setColors(ANY_COLOR);
    setIdeaDraft("");
  }

  /** Puts a file or an earlier state in the place of the story, as a step that Undo takes back. */
  function replaceThis(other: Story) {
    edits.settle();
    // It has to be there before it is saved.
    flushSync(() => {
      change(() => other, true);
      startAfresh();
      setBeginning(null);
    });
  }

  function show(other: Story, screen: Screen | null, steps: OpenedSteps | null) {
    // It goes on by itself, and Undo never leads out of it.
    start(other, steps?.history);
    startAfresh();
    autosave.forgetBehind();
    setIsLeft(false);
    setLostSteps((all) => new Map(all).set(originOf(other), steps?.lost ?? 0));
    if (screen) {
      if (views.some(({ id }) => id === screen.view)) openView(screen.view, null);
      setFilterTag(tagIn(other, screen));
    }
    setBeginning(null);
  }

  function create(name: string, from: Start) {
    const isBlank = name === "" && from === null;
    myStories.giveUp();
    setBeginning(null);
    if (name === "" && (from === null || "group" in from)) {
      tell({
        kind: "notice",
        about: "unnamed",
        title: "You can start writing now. You’ll need a name when you choose “Save story”.",
      });
    }
    // It is there already.
    if (beginning === "first" && isBlank) return;
    setFollowedId(null);
    setColors(ANY_COLOR);
    setIdeaDraft("");
    const story = begun(name, from);
    edits.settle();
    autosave.begin(story, { isBlank, isBegun: true });
    autosave.did(`“${storyTitle(story)}” was begun.`);
    if (beginning === "first") start(story);
    else replace(story);
    openView(openingView(views)?.id, null);
  }

  function leaveWelcome(way: WayOn) {
    endWelcome();
    setIsWelcoming(false);
    if (way === "skip") turnTours(false);
    if (way === "example") {
      setWantsExample(true);
      if (beginning === null) setBeginning("asked");
    }
    if (way === "tour") {
      turnTours(true);
      // A blank story has nothing that a tour could explain.
      if (beginning === "first") create("", EXAMPLES[0]);
      else
        tell({
          kind: "notice",
          about: "tour",
          title: "The guided tour is on. Each view explains itself once.",
        });
    }
  }

  function setScene(id: string) {
    setCurrent(id);
    inspectors.follow("scene", id);
  }

  /** Takes a scene out of what is selected in the view. The bar goes on with one that is left. */
  function deselect(id: string) {
    setTakenOut({ id });
    const left = selected.filter((other) => other !== id).at(-1);
    if (id === current && left !== undefined) setScene(left);
  }

  /**
   * Tags are picked out only for the view that it was done in and the one that shares its screen, but
   * one that is followed is picked out in the next view too.
   */
  function openView(id: string | undefined, following = followed) {
    setWantedIdea(null);
    const next = views.find((view) => view.id === id);
    const isShared =
      next?.sharedBy !== undefined && next.sharedBy === open?.sharedBy && next.id !== openId;
    if (!isShared) {
      setPickedTags(following ? [following.id] : []);
      // It can't stand out where it doesn't show.
      if (following) setTagChoice((choice) => chooseTags(choice, [following.id], true));
    }
    setOpenId(id);
  }

  /** The author goes to a view, where `openView` can also be the app that opens one. */
  function goToView(id: string | undefined) {
    countView(id);
    openView(id);
  }

  function countView(id: string | undefined) {
    const use = id === undefined || id === open?.id ? null : viewUse(id);
    if (use) count(use);
  }

  /** `isCounted` is false for one that a search found, which is a use of the search. */
  function inspectScene(
    id: string,
    details: Parameters<typeof inspectors.inspect>[2],
    isCounted = true,
  ) {
    const isUse = isCounted && !inspectors.isOpen("scene", id);
    inspectors.inspect("scene", id, details, () => {
      if (isUse) count("scene.open");
    });
  }

  /** Opens a scene that was clicked in a view. */
  function openScene(id: string, details: Parameters<typeof inspectors.inspect>[2]) {
    setCurrent(id);
    inspectors.follow("scene", id);
    inspectScene(id, details);
  }

  /** Opens the figures of something, which are of what it is at any time. */
  function getInfo(kind: WithInfo, id: string) {
    const isUse = !inspectors.isOpen(`${kind}-info`, id);
    inspectors.inspect(`${kind}-info`, id, {}, () => {
      if (isUse) count("info.open");
    });
  }

  /** Shows what a guide says about one of its words, in the one window for that. */
  const openAdvice = (id: string) => inspectors.inspect("guidance", id, {});

  function showIdea(id: string) {
    goToView(views.find(({ hasIdeas }) => hasIdeas)?.id ?? openId);
    setWantedIdea({ id });
  }

  /** Shows the scene that was clicked last, and from then on each one that is clicked. */
  function openEditor() {
    const isOpen = inspectors.open.some(
      ({ kind, id, follows }) => kind === "scene" && id === current && !follows,
    );
    // The only one there may be follows from now on, instead of a second one.
    if (current !== null && isOpen && !inspectors.isSingle) {
      inspectScene(current, {});
      return;
    }
    // Without a scene it opens empty, and waits for a click.
    const isUse = scene !== undefined && !isOpen && !inspectors.follower;
    inspectors.inspectClicked(current, () => {
      if (isUse) count("scene.open");
    });
  }

  function showListed({ passage, scene: { id } }: FoundNote) {
    setIsListingNotes(false);
    afterList(() => showNote(passage.id, id));
  }

  function showNote(passage: string, scene: string, isCounted = true) {
    goToScene(scene);
    inspectScene(scene, { note: { id: passage, why: "list" } }, isCounted);
  }

  /** Makes it the current scene, and shows its chapter if the views leave that out. */
  function goToScene(id: string) {
    const scene = story.scenes.find((each) => each.id === id);
    if (scene && !shownScenes(story, chapterChoice.chosen)(scene)) setChapterChoice(NOTHING);
    setScene(id);
  }

  function showResult(found: Found, words: string) {
    const { source } = found;
    switch (source.what) {
      case "scene":
      case "role":
        setScene(source.id);
        inspectScene(
          source.id,
          {
            wantedText:
              source.what === "scene" && source.field === "text" ? { id: source.id } : null,
          },
          false,
        );
        break;
      case "note":
        showNote(source.id, source.scene, false);
        break;
      case "tag":
      case "otherName":
        inspectors.inspect("tag", source.id, {});
        break;
      case "idea":
        if (story.ideas.some(({ id, where }) => id === source.id && where === "retired")) {
          goToView(views.find(({ hasIdeas }) => hasIdeas)?.id ?? openId);
          break;
        }
        showIdea(source.id);
        return;
      case "story":
        goToView(storyTab?.id ?? openId);
        break;
      case "chapter":
        setChaptersOpenAt(source.id);
        break;
      case "unplacedChapter":
        inspectors.inspect("chapter", source.id, {});
        break;
    }
    showFound(foundPlace(found), words);
  }

  /** Gives the focus back to what had it, also when that is in an Inspector behind another one. */
  function focusAgain(from: Element | null): boolean {
    if (!canHaveFocus(from)) return false;
    const behind = from.closest<HTMLElement>("[data-inspector][hidden]");
    if (behind) flushSync(() => inspectors.show(Number(behind.dataset.inspector)));
    from.focus();
    return document.activeElement === from;
  }

  function closeInspector(inspector: Inspector) {
    const { kind, from } = inspector;
    if (kind === "stamps") stamping.pick(null);
    // At once, since what gets the focus can be in the one that shows after this.
    flushSync(() => inspectors.close(inspector));
    // From a scene or a card, back to the one that the window shows by now.
    const isSame =
      canHaveFocus(from) &&
      (((kind === "scene" || kind === "scene-info") && from.dataset.scene !== undefined) ||
        (kind === "idea" && from.matches(".react-flow__node")));
    if (!isSame && focusAgain(from)) return;
    // The link that led here can be gone by now. Then it says what is near it.
    const { orFocus } = from instanceof HTMLElement ? from.dataset : {};
    if (orFocus !== undefined && focusAgain(document.getElementById(orFocus))) return;
    focusInsteadOf(inspector);
  }

  /** For when an Inspector is gone that had the focus. */
  function focusInsteadOf({ kind, id }: Inspector) {
    if (kind === "scene" || kind === "scene-info") {
      focusOr(sceneInText(id) ?? sceneOnPage(id) ?? editButton.current);
    } else if (kind === "chapter" || kind === "chapter-info") {
      focusOr((id === null ? null : chapterOnPage(id)) ?? chapterChooser.current);
    } else if (kind === "idea") {
      focusOr(ideaOnPage(id));
    } else if (kind === "jotter") {
      focusOr(jotterButton.current);
    } else if (kind === "stamps") {
      focusOr(stampsButton.current);
    } else if (kind === "tag" && id !== null) {
      // Its name is another element once it stands in the group of another type.
      focusOr(tagOnPage(id));
    } else focusTab();
  }

  function openJotter(page: JotterChoice | null) {
    setJotterPage(page);
    inspectors.openTool("jotter");
  }

  /** Where the story is read. */
  const reading = views.find(({ isReading }) => isReading)?.id ?? openId;

  const textNotes = useTextNotes({
    story,
    isReading: open?.isReading ?? false,
    inspectors,
    onText(id) {
      goToScene(id);
      goToView(reading);
    },
    onClose: closeInspector,
    onGone(words) {
      tellDone(words);
      focusTab();
    },
  });

  function follow(id: string | null) {
    setFollowedId(id);
    setPickedTags(id === null ? [] : [id]);
    if (id === null) {
      focusTab();
      return;
    }
    setTagChoice((choice) => chooseTags(choice, [id], true));
    setWantedIdea(null);
    countView(reading);
    setOpenId(reading);
    setFollowCount((count) => count + 1);
  }

  /** Of the things of one kind, those with another colour fade. */
  function filterColor(kind: keyof Colors, color: Color | null) {
    setColors((now) => {
      const next = { ...now, [kind]: color };
      return Object.values(next).every((each) => each === null) ? ANY_COLOR : next;
    });
  }

  function clearFilter() {
    // The button goes together with the filter.
    focusTab();
    setFilterTag(null);
    setDimmedBy(null);
    filterColor("scene", null);
  }

  function openTag(id: string) {
    const open = () => inspectors.inspect("tag", id, {});
    if (!isLibraryOpen) return open();
    // The library would lie over it. The focus goes back to what opened that, and later there again.
    afterLibrary(open);
    setIsLibraryOpen(false);
  }

  const menu = {
    onNew: () => {
      setWantsExample(false);
      setBeginning("asked");
    },
    onOpen: myStories.show,
    onUpload: () => chooser.current?.click(),
    onSave: versions.save,
    onDownload: files.askToSave,
    onExport: () => setIsExporting(true),
    onSettings: () => setSetting("skin"),
    onHistory: () => {
      edits.settle();
      setIsLookingBack(true);
    },
  };

  /** Asked for only when the search needs them. */
  function commandsNow() {
    return appCommands({
      ...history,
      views,
      skins: [...SKINS.map(({ name }) => name), "System"],
      onView: (id) => {
        goToView(id);
        document.getElementById(tabId(id))?.focus();
      },
      onSetting: setSetting,
      windows: {
        "Scene Inspector": openEditor,
        Jotter: () => openJotter(null),
        Stamps: () => inspectors.openTool("stamps"),
        "All notes": () => setIsListingNotes(true),
        "Tag library": () => setIsLibraryOpen(true),
        [GET_INFO]: () => getInfo("story", WHOLE_STORY),
      },
      menu: {
        "New story": menu.onNew,
        "Open story": menu.onOpen,
        "Upload story": menu.onUpload,
        "Save story": menu.onSave,
        "Download story": menu.onDownload,
        "Export Markdown": menu.onExport,
        "System settings": menu.onSettings,
        History: menu.onHistory,
      },
    });
  }

  const lights = {
    counts: linkCounts,
    onOpen({ kind, id }: Belonging) {
      const wantedIdeas = { id };
      if (kind === "scene") openScene(id, { wantedIdeas });
      else inspectors.inspect("chapter", id, { wantedIdeas });
    },
  };

  const viewProps: Omit<ViewProps, "view"> = {
    story,
    chosenChapters: chapterChoice.chosen,
    onShowChapter: (id) =>
      setChapterChoice((choice) =>
        choice.chosen.length === 0 ? choice : { ...choice, chosen: [...choice.chosen, id] },
      ),
    change,
    wheelTurns: autosave.turns,
    undo: history.undo,
    current,
    onCurrent: setScene,
    onSelected: setSelected,
    onSelect: inspectors.follow,
    wantedIdea,
    madeIdea,
    onIdea: showIdea,
    onJotter: (chapter) => openJotter({ tab: "chapter", chapter }),
    onSceneJotter(id) {
      setScene(id);
      openJotter({ tab: "scene" });
    },
    onOpenChapter: (id) => inspectors.inspect("chapter", id, {}),
    onChapterMenu: openChapterMenu,
    chapterMenu: chapterTask?.what === "menu" ? chapterTask.id : null,
    severalChapters,
    onSelectedChapters: setSelectedChapters,
    tagChoice,
    onTagChoice: setTagChoice,
    filter,
    onFilter: setFilterTag,
    onFilterColor: (color) => filterColor("scene", color),
    onClearFilter: clearFilter,
    ideaColor: colors.idea,
    onIdeaColor: (color) => filterColor("idea", color),
    ideaDraft,
    onAutosave: () => setSetting("autosave"),
    onDownload: files.askToSave,
    saving,
    onIdeaDraft: setIdeaDraft,
    ideaType,
    onIdeaType: setIdeaType,
    onInspectIdea: (id) => inspectors.inspect("idea", id, {}),
    pickedTags,
    onPickTags(ids) {
      setPickedTags(ids);
      const last = ids.at(-1);
      if (last !== undefined) inspectors.follow("tag", last);
    },
    followed,
    onFollow: follow,
    onLibrary: () => setIsLibraryOpen(true),
    onOpenTag: openTag,
    onOpen: (id, about) =>
      openScene(id, { note: about === undefined ? null : { id: about, why: "note" } }),
  };

  /** Whether something else changed a chapter since its changes were begun here. */
  function holdsOvertaken({ id, draft }: Inspector): boolean {
    const chapter = allChapters(story).find((one) => one.id === id);
    return (
      chapter !== undefined && DRAFT_FIELDS.some((field) => isOvertaken(draft, chapter, field))
    );
  }

  /** Those in all views, for the choice which one stays. */
  function openInspectors() {
    const all = inspectors.open
      .filter(({ kind }) => !isAside(kind))
      .toSorted((a, b) => b.used - a.used);
    const names = inspectorNames(story, all);
    return all.map((each, i) => ({
      key: each.key,
      thing: `${each.kind} ${each.id}`,
      name: names[i],
      isUnsaved: isUnsaved(each, story),
      isOvertaken: holdsOvertaken(each),
    }));
  }

  function keepOnlyInspector(key: number, saves: boolean): boolean {
    const stays = inspectors.open.find((each) => each.key === key);
    const others = inspectors.open.filter(
      (each) => each !== stays && !(stays && isSameThing(each, stays)) && isUnsaved(each, story),
    );
    if (saves && !saveDrafts(story, change, others)) return false;
    inspectors.keepOnly(key);
    return true;
  }

  function inspectorWindow(each: OpenInspector) {
    const { key, kind, id, focusCount } = each;
    const own = { story, change, focusCount, place: inspectors.placeOf(each) };
    const onClose = () => closeInspector(each);
    if (kind === "jotter") {
      return (
        <ViewGuard key={key} name="Jotter">
          <Jotter
            {...own}
            current={current}
            chosenChapters={chapterChoice.chosen}
            wantedPage={jotterPage}
            onClose={onClose}
          />
        </ViewGuard>
      );
    }
    if (kind === "stamps") {
      return (
        <ViewGuard key={key} name="Stamps">
          <StampsWindow
            {...own}
            stamping={stamping}
            selected={open?.hasIdeas ? [] : selected}
            onFirst={() => inspectors.openTool("stamps")}
            onClose={onClose}
          />
        </ViewGuard>
      );
    }
    if (kind === "note" || kind === "notes") {
      const parts = { story, change, one: each, place: own.place, actions: textNotes.actions };
      return (
        <ViewGuard key={key} name="Margin notes">
          {kind === "note" ? (
            <DetachedNote {...parts} onOpenInIdeas={showIdea} />
          ) : (
            <NotesPanel
              {...parts}
              notes={textNotes.notes}
              listed={textNotes.listed}
              hasText={open?.isReading ?? false}
              onBody={textNotes.onListBody}
              onShowAll={inspectors.showAllNotes}
              onOpenInIdeas={showIdea}
            />
          )}
        </ViewGuard>
      );
    }
    if (isInfo(kind)) {
      return (
        <ViewGuard key={key} name="Info">
          <InfoWindow story={story} {...{ kind, id, focusCount, onClose }} place={own.place} />
        </ViewGuard>
      );
    }
    if (kind === "guidance") {
      const onTurnTo = (other: string) => inspectors.turnTo(key, other);
      return (
        <ViewGuard key={key} name="Guidance">
          <Advice {...{ id, focusCount, onTurnTo, onClose }} place={own.place} />
        </ViewGuard>
      );
    }
    if (kind === "scene") {
      return (
        <ViewGuard key={key} name="Scene Inspector">
          <SceneInspector
            {...own}
            current={id}
            note={each.note}
            wantedText={each.wantedText}
            wantedIdeas={each.wantedIdeas}
            onNote={(note) => inspectors.set(key, { note })}
            showsNotes={each.showsNotes}
            turnNotes={() => inspectors.turnNotes(each)}
            onOpenInIdeas={showIdea}
            onInspectIdea={viewProps.onInspectIdea}
            onClose={onClose}
            onDeleted={(name) => {
              tellDone(`“${name}” deleted. Undo brings it back.`);
              inspectors.close(each);
              focusOr(editButton.current);
            }}
          />
        </ViewGuard>
      );
    }
    if (kind === "chapter") {
      const chapters = allChapters(story);
      const chapter = chapters.find((one) => one.id === id);
      const awaited = inspectors.awaitedBy(each);
      return (
        chapter && (
          <ViewGuard key={key} name="Chapter Inspector">
            <ChapterInspector
              {...own}
              chapter={chapter}
              draft={each.draft}
              onInspectIdea={viewProps.onInspectIdea}
              onDraft={(draft) => inspectors.set(key, { draft })}
              isShared={inspectors.hasTwin(each)}
              wantedIdeas={each.wantedIdeas}
              awaited={chapters.find((one) => one.id === awaited) ?? null}
              onDone={() => {
                if (awaited !== null) return inspectors.goOn(key);
                // For others about the same chapter too.
                inspectors.set(key, { draft: {} });
                onClose();
              }}
              onClose={onClose}
            />
          </ViewGuard>
        )
      );
    }
    if (kind === "idea") {
      const idea = story.ideas.find((one) => one.id === id);
      return (
        idea && (
          <ViewGuard key={key} name="Idea Inspector">
            <IdeaInspector
              {...own}
              idea={idea}
              nextType={ideaType}
              onMade={(made) => setMadeIdea({ id: made })}
              onOpen={viewProps.onOpen}
              onOpenChapter={viewProps.onOpenChapter}
              onOpenTag={openTag}
              onGoTo={(other) => {
                showIdea(other);
                // Over the page or below it, it could hide the card.
                if (isBeside(own.place)) inspectors.turnTo(key, other);
                else inspectors.close(each);
              }}
              onClose={onClose}
              onReopened={(words) => {
                tellDone(words);
                // Its words can be changed now, and get the focus.
                inspectors.inspect("idea", idea.id, {});
              }}
              onGone={(words) => {
                tellDone(words);
                flushSync(() => inspectors.close(each));
                // The button that opened it can be about another idea by now. Then what is near it counts.
                const { orFocus } = each.from instanceof HTMLElement ? each.from.dataset : {};
                if (orFocus !== undefined && focusAgain(document.getElementById(orFocus))) return;
                focusOr(ideaOnPage(null));
              }}
            />
          </ViewGuard>
        )
      );
    }
    const tag = story.tags.find((one) => one.id === id);
    return (
      tag && (
        <ViewGuard key={key} name="Tag Inspector">
          <TagInspector
            {...own}
            tag={tag}
            current={current}
            onTurnTo={(other) => inspectors.turnTo(key, other)}
            onFollow={(tagId) => {
              follow(tagId);
              // What it leads to is what counts from here.
              inspectors.close(each);
            }}
            onOpen={viewProps.onOpen}
            onIdea={(idea) => {
              showIdea(idea);
              // Over the page or below it, it could hide the idea.
              if (!isBeside(own.place)) inspectors.close(each);
            }}
            onClose={onClose}
            onDeleted={(words) => {
              tellDone(words);
              onClose();
            }}
            onMerged={(other, words) => {
              tellDone(words);
              inspectors.turnTo(key, other);
              inspectors.inspect("tag", other, {});
            }}
          />
        </ViewGuard>
      )
    );
  }

  function chooseChapters(choice: Selection) {
    setChapterChoice(choice);
    const { last, chosen } = choice;
    if (last !== null && chosen.includes(last)) inspectors.follow("chapter", last);
  }

  const chapterFilters = (
    <ChapterFilters
      story={story}
      choice={chapterChoice}
      onChoose={chooseChapters}
      openAt={chaptersOpenAt}
      onOpenAt={setChaptersOpenAt}
      chooser={chapterChooser}
    />
  );

  const tools = (
    <>
      <button
        ref={editButton}
        type="button"
        aria-expanded={inspectors.follower?.isCollapsed === false}
        onClick={() =>
          inspectors.follower?.isCollapsed === false
            ? closeInspector(inspectors.follower)
            : openEditor()
        }
      >
        Scene Inspector
      </button>
      <button
        ref={jotterButton}
        type="button"
        aria-expanded={inspectors.seenTool("jotter") !== undefined}
        onClick={() => {
          const jotter = inspectors.seenTool("jotter");
          if (jotter) closeInspector(jotter);
          else openJotter(null);
        }}
      >
        Jotter
      </button>
      <button
        ref={stampsButton}
        type="button"
        aria-expanded={inspectors.seenTool("stamps") !== undefined}
        onClick={() => {
          const stamps = inspectors.seenTool("stamps");
          if (stamps) closeInspector(stamps);
          else inspectors.openTool("stamps");
        }}
      >
        Stamps
      </button>
      <span ref={setBar} className={styles.bar} />
    </>
  );

  /** For History, since what the page says of it goes when the author goes elsewhere. */
  function noteFailure(name: string, details: Details) {
    edits.settle();
    autosave.did(`${name} couldn’t be shown.`, { isDone: false, details });
  }

  return (
    <TurnsContext value={turns}>
      <IdeaLightsContext value={lights}>
        <GetInfoContext value={getInfo}>
          <AdviceContext value={openAdvice}>
            <FailureContext value={noteFailure}>
              {open && (
                <a href={`#${VIEW_START_ID}`} className={styles.skip}>
                  Skip to the view
                </a>
              )}
              <header data-part="top" className={styles.top}>
                <StoryTitle
                  story={story}
                  onInfo={() => getInfo("story", WHOLE_STORY)}
                  onSettings={() => {
                    goToView(storyTab?.id ?? openId);
                    showFound({ within: "[data-story-title]" }, "");
                  }}
                />
                <Search
                  story={story}
                  commandsNow={commandsNow}
                  onOpen={showResult}
                  onAllNotes={() => setIsListingNotes(true)}
                  focusElsewhere={focusTab}
                />
                {open && (
                  <Tabs
                    label="Views"
                    tabs={views}
                    open={open.id}
                    mark={mark && storyTab ? { ...mark, tab: storyTab.id } : null}
                    onOpen={goToView}
                  />
                )}
                <button
                  type="button"
                  className={styles.clear}
                  data-shown={isNarrowed}
                  onClick={() => {
                    clearFilter();
                    setColors(ANY_COLOR);
                    setFollowedId(null);
                    setPickedTags([]);
                  }}
                >
                  Clear filters
                </button>
                <output className={styles.unseen}>
                  {wasNarrowed && !isNarrowed && "Nothing is filtered now."}
                </output>
                <Said>{said}</Said>
                <Said>{reminder.words}</Said>
                {/* Its window can be collapsed or behind a tab. */}
                <Said>{stamping.said}</Said>
                <output className={styles.unseen}>
                  {turn && (
                    // The same words twice are said twice.
                    <span key={turns}>
                      {turn.how}. {changeWords(turn.before, turn.after)}
                    </span>
                  )}
                </output>
                <MainMenu
                  {...{ story, before, after }}
                  cameBack={
                    originOf(story) === originOf(opened.story) &&
                    opened.steps.history.past.length > 0
                  }
                  undo={history.undo}
                  redo={history.redo}
                  {...menu}
                />
                <FileChooser ref={chooser} onUpload={(file) => void uploading.upload(file)} />
              </header>
              <Docks
                inDock={inspectors.inDock}
                frontOf={inspectors.frontOf}
                story={story}
                onShow={inspectors.show}
                here={inspectors.here}
                hasAny={inspectors.open.length > 0}
                onLost={(gone) => {
                  // It stayed in the view that was open before.
                  if (inspectors.open.some(({ key }) => key === gone.key)) focusTab();
                  // The board takes the card away a moment later.
                  else if (gone.kind === "idea") focusOr(ideaOnPage(null));
                  else focusInsteadOf(gone);
                }}
                inspectors={inspectors.open.map(inspectorWindow)}
                hand={pickedName(story, stamping.picked)}
                messages={
                  <Messages
                    all={[...reminder.all, ...notices.all]}
                    onHeard={notices.hear}
                    onClose={(key) => reminder.close(key) || notices.close(key)}
                    ways={{
                      ...reminder.ways,
                      save: { "Try again": files.save },
                      version: { "Try again": versions.save, "Download story": files.askToSave },
                    }}
                    focusElsewhere={focusTab}
                  />
                }
              >
                <CopyProblems
                  problems={problems}
                  story={opened.story}
                  autosave={autosave}
                  onGone={focusTab}
                />
                {lost > 0 && (
                  <LostSteps
                    steps={lost}
                    onSeen={() => {
                      autosave.acceptLoss();
                      setLostSteps((all) => new Map(all).set(originOf(story), 0));
                      focusTab();
                    }}
                  />
                )}
                {saving.gone && (
                  <TrashNews
                    gone={saving.gone}
                    onRestore={async () => {
                      const came = await autosave.bringBack();
                      if (came.how !== "restored") return false;
                      tellDone(restoredWords(came.was, came));
                      return true;
                    }}
                    onSaveFile={files.save}
                    onGone={focusTab}
                  />
                )}
                <StoryWarnings
                  autosave={autosave}
                  state={saving}
                  story={story}
                  onSaveFile={files.save}
                  onGone={focusTab}
                />
                {saving.isNews && (
                  <AutosaveNews
                    autosave={autosave}
                    onSettings={() => setSetting("autosave")}
                    onGone={focusTab}
                  />
                )}
                {!open?.isLibrary && !open?.hasChapters && (
                  <div
                    data-part="bars"
                    className={styles.bars}
                    data-one-row={open?.sceneTools === "inside"}
                  >
                    <ChapterBar
                      story={story}
                      change={change}
                      choice={chapterChoice}
                      onChoose={chooseChapters}
                      openAt={chaptersOpenAt}
                      onOpenAt={setChaptersOpenAt}
                      filterColor={colors.chapter}
                      onFilterColor={(color) => filterColor("chapter", color)}
                      chooser={chapterChooser}
                    />
                    {open?.sceneTools !== "none" && open?.sceneTools !== "menu" && (
                      <section aria-label="This view" data-part="bar" className={styles.view}>
                        <div className={styles.current}>
                          <SelectedNames
                            {...{ story, change }}
                            ids={selected}
                            hasIdeas={open?.hasIdeas ?? false}
                            onDeselect={open?.sceneTools === "inside" ? deselect : undefined}
                          >
                            {scene && (
                              <ColorDot
                                {...{ story, change, id: scene.id }}
                                part="scenes"
                                name="the scene clicked last"
                                color={scene.color}
                                paint={scenePaint(scene.color, quarters(story).get(scene.id))}
                              />
                            )}
                            <span>{scene ? sceneTitle(scene) : "click a scene"}</span>
                          </SelectedNames>
                        </div>
                        {open?.sceneTools !== "inside" && tools}
                      </section>
                    )}
                  </div>
                )}
                {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- the headings of the chapters take the keys */}
                <main {...chapterPress}>
                  {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the names of the tags take the keys */}
                  <div {...tagPress}>
                    {open && (
                      <div role="tabpanel" id={PANEL_ID} aria-labelledby={tabId(open.id)}>
                        <p id={VIEW_START_ID} tabIndex={-1} className={styles.skip}>
                          {open.name}
                        </p>
                        {!(open.hasTagFilter && (filter.tag || filter.color !== null)) && (
                          <FilterNews story={story} filter={filter} onClear={clearFilter} />
                        )}
                        <ViewGuard key={open.sharedBy ?? open.id} name={open.name}>
                          <BarContext value={bar}>
                            <ToolsContext value={open.sceneTools === "inside" ? tools : null}>
                              <ChaptersContext value={open.hasChapters ? chapterFilters : null}>
                                <MadeSceneContext value={madeScene}>
                                  <TakenOutContext value={takenOut}>
                                    <TextNotesContext value={textNotes.notes}>
                                      <open.Screen {...viewProps} view={open.id} />
                                    </TextNotesContext>
                                  </TakenOutContext>
                                </MadeSceneContext>
                              </ChaptersContext>
                            </ToolsContext>
                          </BarContext>
                        </ViewGuard>
                      </div>
                    )}
                  </div>
                </main>
              </Docks>
              <ChapterActions
                story={story}
                change={change}
                task={chapterTask}
                selected={selectedChapters}
                onSelectSeveral={() => setSeveralChapters({})}
                onTask={setChapterTask}
                onInspect={(id) => inspectors.inspect("chapter", id, {})}
                onOpenScene={(id) => {
                  setScene(id);
                  setMadeScene({ id });
                  inspectScene(id, {});
                }}
                choice={chapterChoice}
                onChoose={setChapterChoice}
                onSaid={setSaid}
                focusElsewhere={() => chapterChooser.current?.focus()}
              />
              <TagMenu task={tagTask} onClose={() => setTagTask(null)} onInspect={openTag} />
              {isLibraryOpen && library && (
                <Dialog
                  title="Tag library"
                  holdsView
                  onClose={() => setIsLibraryOpen(false)}
                  buttons={
                    <button type="button" onClick={() => setIsLibraryOpen(false)}>
                      Close
                    </button>
                  }
                >
                  <WholeStory story={story} chosenChapters={chapterChoice.chosen} />
                  <ViewGuard name={library.name}>
                    {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the names of the tags take the keys */}
                    <div {...tagPress}>
                      <library.Screen {...viewProps} view={library.id} />
                    </div>
                  </ViewGuard>
                </Dialog>
              )}
              {isExporting && (
                <ExportMarkdown
                  story={story}
                  initial={lastParts()}
                  onExport={files.exportOutline}
                  onClose={() => setIsExporting(false)}
                />
              )}
              {isLookingBack && (
                <History
                  autosave={autosave}
                  saving={saving}
                  onClose={() => setIsLookingBack(false)}
                />
              )}
              {inspectors.asked && (
                <UnsavedFirst
                  key={inspectors.asked.one.key}
                  {...{ story, ...inspectors.asked }}
                  isOvertaken={holdsOvertaken(inspectors.asked.one)}
                  onKeep={() => inspectors.asked && inspectors.keepChanges(inspectors.asked.one)}
                  onDiscard={() => inspectors.asked && inspectors.goOnToAsked(inspectors.asked.one)}
                  onSave={() => {
                    if (!inspectors.asked) return;
                    const { one } = inspectors.asked;
                    if (saveDrafts(story, change, [one])) inspectors.goOnToAsked(one);
                    else inspectors.keepChanges(one);
                  }}
                />
              )}
              {setting && (
                <SystemSettings
                  inspectors={{ open: openInspectors(), onKeepOnly: keepOnlyInspector }}
                  wanted={setting}
                  autosave={autosave}
                  saving={saving}
                  onClose={() => {
                    // What opened them can be gone, such as the notice about autosave once that is off.
                    afterSettings(() => {
                      if (document.activeElement === document.body) focusTab();
                    });
                    setSetting(null);
                  }}
                />
              )}
              {isListingNotes && (
                <AllNotes
                  story={story}
                  change={change}
                  onOpen={showListed}
                  onClose={() => setIsListingNotes(false)}
                />
              )}
              {isWelcoming && <Welcome saving={saving} onGoOn={leaveWelcome} />}
              {beginning && !isWelcoming && (
                <NewStory
                  initial={wantsExample ? EXAMPLES[0] : null}
                  autosave={autosave}
                  templates={TEMPLATES}
                  examples={EXAMPLES}
                  isFirst={beginning === "first"}
                  isUnsaved={saving.inFile === null && !autosave.isUntouched()}
                  onCreate={create}
                  onOpen={myStories.show}
                  onUpload={(file) => void uploading.upload(file)}
                  onDownload={files.save}
                  onClose={() => {
                    myStories.giveUp();
                    setBeginning(null);
                  }}
                />
              )}
              {myStories.isOpen && (
                <MyStories
                  autosave={autosave}
                  onOpen={myStories.open}
                  onRename={myStories.rename}
                  onDownload={myStories.download}
                  onRestore={restore}
                  onGiveUp={() => {
                    if (replacing.isBusy()) return false;
                    myStories.giveUp();
                    return true;
                  }}
                  {...{ trash, isLeft }}
                  onClose={() => {
                    myStories.close();
                    if (isLeft) setBeginning("first");
                    setIsLeft(false);
                  }}
                />
              )}
              {uploading.asked && (
                <UploadConflict
                  {...uploading.asked}
                  onKeepBoth={uploading.keepBoth}
                  onReplace={uploading.replace}
                  onClose={uploading.giveUp}
                />
              )}
              {asked && (
                <KeepFirst
                  {...{ story, saving, unfinished: asked.unfinished }}
                  next={asked.next.title}
                  isSafe={!autosave.wouldLose()}
                  onOpen={() => void myStories.goTo(asked.next)}
                  onWithout={() => void myStories.secureFirst(asked.next)}
                  onTryAgain={() => myStories.secureFirst(asked.next)}
                  onSave={() => myStories.saveFirst(asked.next, versions.saveNow)}
                  onDownload={files.save}
                  onClose={myStories.giveUp}
                />
              )}
              {versions.isNaming && (
                <NameStory onName={versions.saveAs} onClose={versions.closeNaming} />
              )}
              {files.sameAs !== null && (
                <SameFile name={files.sameAs} onClose={files.closeQuestion} onSave={files.save} />
              )}
              <GuidedTour view={open?.id} isNarrow={!inspectors.isWide} focusElsewhere={focusTab} />
              <footer>
                <VersionLabel {...__BUILD__} />
              </footer>
            </FailureContext>
          </AdviceContext>
        </GetInfoContext>
      </IdeaLightsContext>
    </TurnsContext>
  );
}

/** The tag that a story was filtered by, unless it is gone. */
function tagIn({ tags }: Story, screen: Screen | null): string | null {
  return tags.find(({ id }) => id === screen?.tag)?.id ?? null;
}
