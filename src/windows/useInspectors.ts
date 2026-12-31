import { useEffect, useState } from "react";
import type { Story } from "../model/story.ts";
import { count } from "../reports/reports.ts";
import {
  arrived,
  bringForward,
  closeInspector,
  countAbove,
  dockedIn,
  float,
  followClick,
  inspect,
  inspectClicked,
  isIn,
  isInspected,
  isShown,
  isUnsaved,
  setInspector,
  stillThere,
  turnKept,
  turnTo,
  type Inspected,
  type Inspector,
  type Inspectors,
  type Side,
} from "../state/inspectors.ts";
import { useSwitch } from "../state/useSwitch.ts";
import type { InspectorPlace } from "./FloatingWindow.tsx";
import { useDockRoom } from "./useDockRoom.ts";

/**
 * The Inspectors that are open over the page. Which they are belongs to the page, not to the story.
 * Each shows in the view where it was opened, or in all of them when the author keeps it.
 */
export function useInspectors(story: Story, view: string | undefined) {
  const [isFollowing, turnFollowing] = useSwitch("edit-scene-open", false);
  /** Whether a new one shows the notes of its scene: what was chosen last in any of them. */
  const [showsNotes, turnNotes] = useSwitch("notes", false);
  const [kept, setKept] = useState<Inspectors>(() =>
    isFollowing ? inspectClicked([], story, null, null, showsNotes) : [],
  );
  const all = arrived(stillThere(kept, story), view);
  if (all !== kept) setKept(all);
  const open = all.filter((each) => isShown(each, story));
  /** Those that show in this view. The others stay as they are, out of sight. */
  const here = open.filter((each) => isIn(each, view));
  const follower = here.find(({ follows }) => follows) ?? null;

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
  const inDock = (side: Side) => here.filter(({ key }) => docks.get(key)?.side === side);

  const placeOf = (one: Inspector): InspectorPlace => {
    const { key, kind, id, slot } = one;
    const docked = docks.get(key);
    return {
      key,
      id,
      slot,
      dock: docked
        ? {
            ...docked,
            isTab: inDock(docked.side).length > 1,
            onMove: () =>
              setKept((now) => bringForward(now, key, docked.side === "left" ? "right" : "left")),
            onFloat: () => setKept((now) => float(now, key)),
          }
        : null,
      isElsewhere: !here.includes(one),
      isKept: one.isKept,
      onKeep() {
        if (!one.isKept) count("inspector.keep");
        setKept((now) => turnKept(now, key, view));
      },
      above: countAbove(here, docks, one),
      onUse: () => setKept((now) => bringForward(now, key)),
      onDock: room === 0 ? null : (side) => setKept((now) => bringForward(now, key, side)),
      isAlone: here.length === 1,
      isOneOfSeveral: here.filter((each) => each.kind === kind).length > 1,
    };
  };

  return {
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
    frontOf: (side: Side) => inDock(side).find(({ key }) => docks.get(key)?.isFront) ?? null,
    /** Whether opening this would only bring forward an Inspector that is in this view for it. */
    isOpen: (kind: Inspected, id: string) => isInspected(here, story, kind, id),
    show: (key: number) => setKept((now) => bringForward(now, key)),
    inspect(kind: Inspected, id: string, details: Partial<Pick<Inspector, "note" | "wantedText">>) {
      const from = document.activeElement;
      setKept((now) => inspect(now, story, kind, id, { ...details, from, showsNotes }));
    },
    /** Opens the one that follows, at the scene that was clicked last. */
    inspectClicked(id: string | null) {
      const from = document.activeElement;
      if (!isFollowing) turnFollowing();
      setKept((now) => inspectClicked(now, story, id, from, showsNotes));
    },
    follow: (id: string) => setKept((now) => followClick(now, story, id, (one) => isIn(one, view))),
    turnTo: (key: number, id: string) => setKept((now) => turnTo(now, story, key, id)),
    set: (key: number, changes: Parameters<typeof setInspector>[2]) =>
      setKept((now) => setInspector(now, key, changes)),
    turnNotes({ key, ...one }: Inspector) {
      if (one.showsNotes === showsNotes) turnNotes();
      setKept((now) => setInspector(now, key, { showsNotes: !one.showsNotes }));
    },
    close({ key, follows }: Inspector) {
      if (follows && isFollowing) turnFollowing();
      setKept((now) => closeInspector(now, key));
    },
  };
}
