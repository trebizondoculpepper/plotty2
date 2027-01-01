import { useEffect, useState } from "react";
import type { Story } from "../model/story.ts";
import { count } from "../reports/reports.ts";
import {
  arrived,
  awaitedBy,
  bringForward,
  closeInspector,
  countAbove,
  dockedIn,
  float,
  followClick,
  goOn,
  hasThing,
  hasTwin,
  inspect,
  inspectClicked,
  isAside,
  isIn,
  isInfo,
  isInspected,
  isShown,
  isUnsaved,
  openAnother,
  openTool,
  setInspector,
  stillThere,
  turnFollowing,
  turnKept,
  turnTo,
  viewOf,
  type InfoKind,
  type Inspected,
  type Inspector,
  type Inspectors,
  type NoteChoice,
  type ToolKind,
  onTop,
  type Docked,
} from "../state/inspectors.ts";
import { keepToolPlace, readToolPlace } from "../state/toolPlace.ts";
import {
  backInMargin,
  chooseNote,
  detachNote,
  followScene,
  placeNotes,
  putBack,
  type NotesPlace,
  showAllNotes,
} from "../state/noteWindows.ts";
import {
  inspectAlone,
  inspectClickedAlone,
  keepOnly,
  letCome,
  onlyOne,
  onlyOneOpen,
  withoutDraft,
  wouldLose,
  type Wanted,
} from "../state/singleInspector.ts";
import { useInspectorStart, useSingleInspector } from "../state/useInspectorStart.ts";
import { useSwitch } from "../state/useSwitch.ts";
import type { InspectorPlace } from "./FloatingWindow.tsx";
import { standOf } from "./inspectorPlaces.ts";
import { useDockRoom } from "./useDockRoom.ts";

/** One that is open. */
export interface OpenInspector extends Inspector {
  /** Which one it is of several about the same thing, from 1, or null. */
  readonly view: number | null;
}

interface Asked extends Wanted {
  /** Opens it, once the changes are saved or given up. */
  readonly open: () => void;
}

const TOOLS: readonly ToolKind[] = ["jotter", "stamps"];

/**
 * The Inspectors that are open over the page, and the Jotter, Stamps and the notes of Text, which stand and move like them. Which they are belongs to the page, not to the story.
 * Each shows in the view where it was opened, or in all of them when the author keeps it.
 */
export function useInspectors(
  story: Story,
  view: string | undefined,
  /** The id of the scene that was last clicked. */
  current: string | null,
) {
  /** Whether one that follows the scenes opens with the page. */
  const [opensAgain, turnOpensAgain] = useSwitch("edit-scene-open", false);
  /** Whether a new one shows the notes of its scene: what was chosen last in any of them. */
  const [showsNotes, turnNotes] = useSwitch("notes", false);
  const { docks: isDocked, side: newSide } = useInspectorStart();
  const start = { showsNotes, side: newSide, floats: !isDocked };
  const [kept, setKept] = useState<Inspectors>(() => {
    const first = opensAgain ? inspectClicked([], story, null, null, start) : [];
    return TOOLS.reduce<Inspectors>((open, tool) => {
      const { isOpen, isCollapsed, side } = readToolPlace(tool);
      if (!isOpen) return open;
      return openTool(open, story, tool, { from: null, side }).map((each) =>
        each.kind === tool ? { ...each, isCollapsed } : each,
      );
    }, first);
  });
  const { isSingle } = useSingleInspector();
  const there = stillThere(backInMargin(kept, story, view), story);
  const all = arrived(isSingle ? onlyOneOpen(there, story) : there, view);
  if (all !== kept) setKept(all);
  const only = isSingle ? onlyOne(all, story) : null;
  const jotter = all.find(({ kind }) => kind === "jotter");
  useEffect(() => keepToolPlace("jotter", jotter), [jotter]);
  const stamps = all.find(({ kind }) => kind === "stamps");
  useEffect(() => keepToolPlace("stamps", stamps), [stamps]);
  const shown = all.filter((each) =>
    isSingle && !isAside(each.kind) ? each === only : isShown(each, story),
  );
  const open = shown.map((each): OpenInspector => ({ ...each, view: viewOf(shown, each) }));
  /** The only one that showed in this view last. */
  const [lastHere, setLastHere] = useState<number | null>(null);
  const isHere = only !== null && isIn(only, view);
  // Its changes waited behind the one that is gone from here, so they show in its place.
  if (only && !isHere && view !== undefined && lastHere !== null && lastHere !== only.key) {
    setKept(letCome(all, only.key));
  } else if (lastHere !== (isHere ? only.key : null)) {
    setLastHere(isHere ? only.key : null);
  }
  /** What is to open in the only one, which has changes that aren't saved. */
  const [asked, setAsked] = useState<Asked | null>(null);
  // It went with its chapter, or has nothing to save any more.
  if (asked && !(only && isUnsaved(only, story))) setAsked(null);
  /** Those that show in this view. The others stay as they are, out of sight. */
  const here = open.filter((each) => isIn(each, view));
  const follower = here.find(({ kind, follows }) => kind === "scene" && follows) ?? null;

  // Changes that aren't saved are in no copy of the story.
  const holdsWork = all.some((each) => isUnsaved(each, story));
  useEffect(() => {
    if (!holdsWork) return undefined;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [holdsWork]);

  const room = useDockRoom();
  const docks = dockedIn(here, room);
  const inDock = (side: Docked["side"]) => here.filter(({ key }) => docks.get(key)?.side === side);

  const placeOf = (one: OpenInspector): InspectorPlace => {
    const { key, kind, id, slot, standsAs } = one;
    const docked = docks.get(key);
    const isWide = room > 0;
    return {
      key,
      id,
      isInspector: !isAside(kind),
      slot,
      stand: standOf(standsAs),
      dock: docked
        ? {
            ...docked,
            isTab: inDock(docked.side).length > 1 && !one.isCollapsed,
            others: inDock(docked.side).length - 1,
            onFloat: isWide ? () => setKept((now) => float(now, key)) : null,
          }
        : null,
      isElsewhere: !here.includes(one),
      view: one.view,
      // Where only one may be open, and for one that waits for a scene, there is nothing to open.
      // A second one with the same figures would say nothing new.
      onAnother:
        isSingle || isInfo(kind) || isAside(kind) || kind === "guidance" || !hasThing(one, story)
          ? null
          : () => {
              count("inspector.another");
              // The menu that has the focus now is gone by then.
              const from = document.querySelector(`[data-inspector="${key}"] [data-options]`);
              setKept((now) => openAnother(now, story, key, { ...start, from }));
            },
      isKept: one.isKept,
      onKeep() {
        if (!one.isKept) count("inspector.keep");
        setKept((now) => turnKept(now, key, view));
      },
      canFollow:
        kind === "notes" ||
        (kind !== "story-info" && kind !== "guidance" && !isAside(kind) && hasThing(one, story)),
      follows: one.follows,
      onFollow() {
        if (!one.follows) count("inspector.follow");
        if (kind === "scene" && opensAgain === one.follows) turnOpensAgain();
        setKept((now) => {
          const turned = turnFollowing(now, key);
          // Those of the scene that is selected already.
          return kind === "notes" && current !== null ? followScene(turned, current) : turned;
        });
      },
      isCollapsed: one.isCollapsed,
      onCollapse() {
        if (!one.isCollapsed) count("inspector.collapse");
        setKept((now) => setInspector(now, key, { isCollapsed: !one.isCollapsed }));
      },
      above: countAbove(here, docks, one),
      isLastUsed: here.every(({ used }) => used <= one.used),
      onUse: () => setKept((now) => onTop(now, key)),
      onDock: (to) => setKept((now) => bringForward(now, key, to)),
      // The Jotter, Stamps and the notes have no field that one of them has too.
      isAlone: here.filter((each) => !isAside(each.kind)).length === 1,
      isOneOfSeveral: here.filter((each) => each.kind === kind).length > 1,
    };
  };

  /** Opens it, or asks first what becomes of changes that would go. */
  function openOrAsk(wanted: Wanted, run: () => void) {
    if (isSingle && wouldLose(all, story, wanted)) setAsked({ ...wanted, open: run });
    else run();
  }

  return {
    /** Whether there is room for a dock beside the page. Without it nothing can be moved or floats. */
    isWide: room > 0,
    /** Whether only one may be open. */
    isSingle,
    /** What the only one is to show, and the changes in it that aren't saved. */
    asked: asked && only ? { wanted: asked, one: only } : null,
    /** The changes stay, and show in this view. */
    keepChanges(one: Inspector) {
      setAsked(null);
      const from = document.activeElement;
      const { kind, id } = one;
      if (id !== null && !isAside(kind)) {
        setKept((now) => inspect(now, story, kind, id, { from }));
      }
    },
    /** The changes were saved or given up. */
    goOnToAsked(one: Inspector) {
      if (!asked) return;
      const without = withoutDraft(all, one);
      setKept(without);
      // Another one with changes, which waited behind it, is asked about next.
      if (wouldLose(without, story, asked)) return;
      setAsked(null);
      asked.open();
    },
    /** Closes all others, whatever they hold. */
    keepOnly(key: number) {
      if (opensAgain && !all.some((each) => each.key === key && followsScenes(each)))
        turnOpensAgain();
      setKept((now) => keepOnly(now, story, key));
    },
    /** Whether one of them has changes that aren't in the story yet. */
    holdsWork,
    /** Lets go of those changes. */
    giveUpWork: () => setKept((now) => now.reduce(withoutDraft, now)),
    /** All of them, also those that are out of sight in another view. */
    open,
    here,
    /** The one that goes to each scene that is clicked. */
    follower,
    /** How many wait for Undo, with changes that aren't saved. */
    waiting: all.length - open.length,
    placeOf,
    /** Those in one dock, in the order in which they were opened. */
    inDock,
    /** Which of them shows there. */
    frontOf: (side: Docked["side"]) =>
      inDock(side).find(({ key }) => docks.get(key)?.isFront) ?? null,
    /** Whether opening this would only bring forward an Inspector that is in this view for it. */
    isOpen: (kind: Inspected, id: string) => isInspected(here, story, kind, id),
    show: (key: number) => setKept((now) => bringForward(now, key)),
    /** `onOpen` runs only if it opens, which an answer about changes can prevent. */
    inspect(
      kind: Inspected,
      id: string,
      details: Partial<Pick<Inspector, "note" | "wantedText" | "wantedIdeas">>,
      onOpen?: () => void,
    ) {
      const from = document.activeElement;
      const run = isSingle ? inspectAlone : inspect;
      openOrAsk({ kind, id }, () => {
        onOpen?.();
        // The one that followed the scenes shows this now.
        if (isSingle && kind !== "scene" && opensAgain) turnOpensAgain();
        const isHere = (one: Inspector) => isIn(one, view);
        setKept((now) => run(now, story, kind, id, { ...details, ...start, from, isHere }));
      });
    },
    /** The Jotter or Stamps, if it can be seen in this view and isn't collapsed or behind another tab. */
    seenTool: (tool: ToolKind) =>
      here.find(
        ({ kind, key, isCollapsed }) =>
          kind === tool && !isCollapsed && docks.get(key)?.isFront !== false,
      ),
    openTool(tool: ToolKind) {
      const from = document.activeElement;
      setKept((now) => openTool(now, story, tool, { from, side: readToolPlace(tool).side }));
    },
    /** Takes a note out of the margin of Text, or gives the focus to its window. */
    detachNote(id: string) {
      const from = document.activeElement;
      setKept((now) => detachNote(now, story, id, from));
    },
    /** Puts all of them there as a list, with this one open if they were in the margin. */
    placeNotes: (place: NotesPlace, note: NoteChoice | null) =>
      setKept((now) => placeNotes(now, story, place, note)),
    /** Opens that list again as it was. */
    putNotesBack: (list: Inspector, note: NoteChoice | null) =>
      setKept((now) => {
        const back = putBack(now, list, note);
        // Another scene can have been selected meanwhile.
        return current === null ? back : followScene(back, current);
      }),
    /** Opens a note in that list, or closes the one that is open. */
    chooseNote: (note: NoteChoice | null, scene: string | null) =>
      setKept((now) => chooseNote(now, note, scene)),
    showAllNotes: () => setKept(showAllNotes),
    /** Puts those back that the author doesn't keep in every view. */
    returnNotes: () =>
      setKept((now) =>
        now.filter(({ kind, isKept }) => isKept || (kind !== "note" && kind !== "notes")),
      ),
    /** Opens the one that follows, at the scene that was clicked last. */
    inspectClicked(id: string | null, onOpen: () => void) {
      const from = document.activeElement;
      const run = isSingle ? inspectClickedAlone : inspectClicked;
      openOrAsk({ kind: "scene", id }, () => {
        onOpen();
        if (!opensAgain) turnOpensAgain();
        setKept((now) => run(now, story, id, from, start));
      });
    },
    /** Something was selected, which the one that follows its kind goes to. */
    follow: (kind: Exclude<Inspected, InfoKind | "guidance">, id: string) => {
      const isHere = (one: Inspector) => isIn(one, view);
      setKept((now) => {
        const noted = kind === "scene" ? followScene(now, id) : now;
        const followed = followClick(noted, story, kind, id, isHere);
        return kind === "scene" || kind === "chapter"
          ? followClick(followed, story, `${kind}-info`, id, isHere)
          : followed;
      });
    },
    /** What one goes to once its changes are saved or given up. */
    awaitedBy: (one: Inspector) => awaitedBy(all, story, one),
    goOn: (key: number) => setKept((now) => goOn(now, story, key)),
    turnTo: (key: number, id: string) => setKept((now) => turnTo(now, story, key, id)),
    set: (key: number, changes: Parameters<typeof setInspector>[2]) =>
      setKept((now) => setInspector(now, key, changes)),
    turnNotes({ key, ...one }: Inspector) {
      if (one.showsNotes === showsNotes) turnNotes();
      setKept((now) => setInspector(now, key, { showsNotes: !one.showsNotes }));
    },
    /** Whether another one holds the same changes that aren't saved. */
    hasTwin: (one: Inspector) => hasTwin(all, one),
    close(one: Inspector) {
      if (followsScenes(one) && opensAgain) turnOpensAgain();
      setKept((now) => closeInspector(now, one.key));
    },
  };
}

function followsScenes({ kind, follows }: Inspector): boolean {
  return kind === "scene" && follows;
}
