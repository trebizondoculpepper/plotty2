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
  isIn,
  isInfo,
  isInspected,
  isShown,
  isUnsaved,
  openAnother,
  openJotter,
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
  onTop,
  type Docked,
} from "../state/inspectors.ts";
import { keepJotterPlace, readJotterPlace } from "../state/jotterPlace.ts";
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

/**
 * The Inspectors that are open over the page, and the Jotter, which stands and moves like them. Which they are belongs to the page, not to the story.
 * Each shows in the view where it was opened, or in all of them when the author keeps it.
 */
export function useInspectors(story: Story, view: string | undefined) {
  /** Whether one that follows the scenes opens with the page. */
  const [opensAgain, turnOpensAgain] = useSwitch("edit-scene-open", false);
  /** Whether a new one shows the notes of its scene: what was chosen last in any of them. */
  const [showsNotes, turnNotes] = useSwitch("notes", false);
  const { docks: isDocked, side: newSide } = useInspectorStart();
  const start = { showsNotes, side: newSide, floats: !isDocked };
  const [kept, setKept] = useState<Inspectors>(() => {
    const first = opensAgain ? inspectClicked([], story, null, null, start) : [];
    const { isOpen, isCollapsed, side } = readJotterPlace();
    return isOpen
      ? openJotter(first, story, { from: null, side }).map((each) =>
          each.kind === "jotter" ? { ...each, isCollapsed } : each,
        )
      : first;
  });
  const { isSingle } = useSingleInspector();
  const there = stillThere(kept, story);
  const all = arrived(isSingle ? onlyOneOpen(there, story) : there, view);
  if (all !== kept) setKept(all);
  const only = isSingle ? onlyOne(all, story) : null;
  const jotter = all.find(({ kind }) => kind === "jotter");
  useEffect(() => keepJotterPlace(jotter), [jotter]);
  const shown = all.filter((each) =>
    isSingle ? each === only || each === jotter : isShown(each, story),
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
      isInspector: kind !== "jotter",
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
        isSingle || isInfo(kind) || kind === "guidance" || !hasThing(one, story)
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
      canFollow: kind !== "story-info" && kind !== "guidance" && hasThing(one, story),
      follows: one.follows,
      onFollow() {
        if (!one.follows) count("inspector.follow");
        if (kind === "scene" && opensAgain === one.follows) turnOpensAgain();
        setKept((now) => turnFollowing(now, key));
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
      // The Jotter has no field that one of them has too.
      isAlone: here.filter((each) => each.kind !== "jotter").length === 1,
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
      if (one.id !== null && one.kind !== "jotter") {
        const { kind, id } = one;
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
    /** Whether the Jotter can be seen in this view, or is collapsed or behind another tab. */
    seesJotter: here.some(
      ({ kind, key, isCollapsed }) =>
        kind === "jotter" && !isCollapsed && docks.get(key)?.isFront !== false,
    ),
    openJotter() {
      const from = document.activeElement;
      setKept((now) => openJotter(now, story, { from, side: readJotterPlace().side }));
    },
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
        const followed = followClick(now, story, kind, id, isHere);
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
