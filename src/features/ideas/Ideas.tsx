import { colorWords } from "../../theme/palettes.ts";
import { ReactFlowProvider, useReactFlow } from "@xyflow/react";
import { useEffect, useCallback, useRef, useState } from "react";
import { useSizeOf } from "../../ui/useSizeOf.ts";
import {
  boardFor,
  indexInRows,
  inRows,
  movedTogether,
  APART,
  randomSpot,
  snapped,
  spotOnSide,
  tidied,
  type Spot,
  isPlaced,
} from "../../model/ideaBoard.ts";
import {
  addIdea,
  isUsed,
  mergeIdeas,
  moveIdeas,
  orderIdea,
  activeIdeas,
  resolveIdeas,
  reopenIdea,
} from "../../model/ideas.ts";
import {
  addLinkedIdea,
  labelLink,
  linkable,
  linkBetween,
  linkIdeas,
  linksOf,
  activeLinks,
  unlinkIdeas,
  type Pair,
} from "../../model/ideaLinks.ts";
import { hiddenPaths } from "../../model/ideaPaths.ts";
import { recolor } from "../../model/recolor.ts";
import type { Color, Idea, Story, StoryEdit } from "../../model/story.ts";
import { ideaWords, sceneTitle } from "../../model/titles.ts";
import { attempt } from "../../state/attempt.ts";
import { Said } from "../../ui/Said.tsx";
import { count } from "../../ui/words.ts";
import {
  ideaNames,
  ideaNumbers,
  PLACE_WORDS,
  placeAmong,
  placeInOrder,
  type Place,
} from "../../ui/ideaNames.ts";
import { MoveIdea } from "./MoveIdea.tsx";
import { ColorFilter } from "../../ui/ColorFilter.tsx";
import { SceneMenu, type MenuItems } from "../../ui/SceneMenu.tsx";
import { useAfterClosing } from "../../ui/useAfterClosing.ts";
import { useTellSelected } from "../../ui/useTellSelected.ts";
import { useMenuPress } from "../../ui/useMenuPress.ts";
import type { ViewProps } from "../../view.ts";
import { AddToScene } from "../../ui/AddToScene.tsx";
import { addToScene, toScenes, toTag } from "../../ui/ideaActions.ts";
import { ideaOnPage } from "../../ui/ideaOnPage.ts";
import { Board, BoardMap, type Placed } from "./Board.tsx";
import { dropProps, placeUnder } from "./dropPlaces.ts";
import { SceneColumn } from "./SceneColumn.tsx";
import { useDropPlace } from "./useDropPlace.ts";
import { Burst } from "./Burst.tsx";
import styles from "./Ideas.module.css";
import { LinkWindow, type Linking } from "../../ui/LinkWindow.tsx";
import { TypeChoice } from "../../ui/TypeChoice.tsx";
import { IDEA_TYPE_IDS } from "../../model/tagTypes.ts";
import { SelectedIdeas } from "./SelectedIdeas.tsx";
import { Resolved } from "./Resolved.tsx";
import { Unplaced } from "./Unplaced.tsx";
import { useSaid } from "../../ui/useSaid.ts";

/** How far an arrow key moves a card, in pixels, without and with Shift. */
const STEP = 10;
const FAR = 50;
const COLUMNS = [2, 3, 4, 5, 6, 7, 8];
/** How far a new card stays from the edge of what can be seen. */
const EDGE = 20;

type Usage = "all" | "used" | "unused";
const USAGES = [
  ["all", "All"],
  ["used", "Used"],
  ["unused", "Unused"],
] as const satisfies readonly (readonly [Usage, string])[];

function isOf(usage: Usage, idea: Idea): boolean {
  return usage === "all" || isUsed(idea) === (usage === "used");
}

/** The cards on the board, as the library marks them. */
const CARDS = ".react-flow__node";

/** A board to put ideas on as they come. */
export function Ideas(props: ViewProps) {
  return (
    <ReactFlowProvider>
      <IdeasOnBoard {...props} />
    </ReactFlowProvider>
  );
}

function IdeasOnBoard(props: ViewProps) {
  const { story, change, wantedIdea, madeIdea, onOpen, onSelected } = props;
  const { ideaColor, onIdeaColor, ideaDraft: text, onIdeaDraft: setText } = props;
  const { ideaType: type, onIdeaType: setType, onInspectIdea } = props;
  const [isGrid, setIsGrid] = useState(false);
  const [columns, setColumns] = useState(4);
  const [snaps, setSnaps] = useState(false);
  const [several, setSeveral] = useState(false);
  /** Which ideas show. It changes nothing in the story. */
  const [usage, setUsage] = useState<Usage>("all");
  const [bursting, setBursting] = useState(false);
  const [news, setNews] = useState("");
  /** For screen readers, about what everyone else sees. */
  const [said, setSaid] = useSaid();
  const [going, setGoing] = useState<ViewProps["wantedIdea"]>(null);
  const [moving, setMoving] = useState<string | null>(null);
  const afterMoving = useAfterClosing(moving !== null);
  const [kept, setKept] = useState<readonly string[]>([]);
  const [shown, setShown] = useState<ViewProps["wantedIdea"]>(null);
  const [held, setHeld] = useState<{
    readonly id: string;
    readonly cards: readonly Placed[];
  } | null>(null);
  const { over, list, hold, look, release } = useDropPlace();
  const [menu, setMenu] = useState<{ id: string; x: number; y: number } | null>(null);
  const [adding, setAdding] = useState<string | null>(null);
  const [linking, setLinking] = useState<Linking | null>(null);
  const afterMenu = useAfterClosing(menu !== null);
  const afterAdding = useAfterClosing(adding !== null);
  const afterLinking = useAfterClosing(linking !== null);
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLInputElement>(null);
  const details = useRef<HTMLElement>(null);
  /** What is below the board stays where it is while a card is dragged there. */
  const [height, setHeight] = useState<number>();
  const [area, setArea] = useState<HTMLElement | null>(null);
  const view = useSizeOf(area);
  const flow = useReactFlow();

  if (wantedIdea !== shown) {
    setShown(wantedIdea);
    setGoing(wantedIdea);
    if (wantedIdea) {
      setKept([wantedIdea.id]);
      reveal(wantedIdea.id);
    }
  }
  const names = ideaNames(story.ideas);
  const numbers = ideaNumbers(story.ideas);
  const nameOf = (id: string) => names.get(id) ?? "";
  const active = activeIdeas(story);
  /** The cards. The others wait in a list of their own. */
  const all = active.filter(isPlaced);
  const unplaced = active.filter((idea) => !isPlaced(idea));
  const waits = (id: string) => unplaced.some((idea) => idea.id === id);
  const joined = activeLinks(story).filter(({ between }) => !between.some(waits));
  const shownIdeas = all.filter((idea) => isOf(usage, idea));
  const shownIds = new Set(shownIdeas.map(({ id }) => id));
  // Whatever changed the story, also an Inspector. Another filter is the author's own choice.
  const [madeBefore, setMadeBefore] = useState(madeIdea);
  /** One that was made just now, here or in an Inspector. It comes into sight. */
  const [made, setMade] = useState<ViewProps["madeIdea"]>(null);
  const [before, setBefore] = useState({ story, usage, ids: shownIds, hides: 0 });
  if (before.story !== story || before.usage !== usage) {
    const gone = all.filter(({ id }) => before.ids.has(id) && !shownIds.has(id));
    const hides = before.usage === usage ? gone.length : 0;
    setBefore({ story, usage, ids: shownIds, hides });
  }
  // One that is made in an Inspector is shown as one that is made here is. An older one stays as it is.
  if (madeIdea !== madeBefore) {
    setMadeBefore(madeIdea);
    setMade(madeIdea);
    if (madeIdea && !shownIds.has(madeIdea.id)) setUsage("all");
  }
  useEffect(() => {
    if (before.hides === 0) return undefined;
    // The card that the filter hides can have had the focus. The board takes it away a moment later.
    const frame = requestAnimationFrame(() => {
      if (document.activeElement === document.body) box.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [before]);
  const paths = shownIdeas.length < all.length ? hiddenPaths(joined, shownIds) : [];
  const selected = kept.flatMap((id) => shownIdeas.find((idea) => idea.id === id) ?? []);
  const chosen = selected.map(({ id }) => id);
  useTellSelected(chosen, onSelected);

  // While a card is held over the grid, the others make room for it.
  const lifted = isGrid && held ? held.cards.find(({ id }) => id === held.id) : undefined;
  const from = all.findIndex(({ id }) => id === lifted?.id);
  const to = lifted ? indexInRows(lifted, columns, all.length) : -1;
  const onBoard = from < 0 ? all : all.toSpliced(from, 1).toSpliced(to, 0, all[from]);
  const atRest = onBoard.map((idea, i) => (isGrid ? inRows(i, columns) : idea));
  const spots = onBoard.map(({ id }, i): Spot => {
    const { x, y } =
      (isGrid ? id === lifted?.id && lifted : held?.cards.find((card) => card.id === id)) ||
      atRest[i];
    return { x, y };
  });
  const board = boardFor(atRest, view);
  // The hidden ones keep their places, also in the grid.
  const cards = onBoard.flatMap((idea, i) =>
    shownIds.has(idea.id) ? [{ idea, spot: spots[i] }] : [],
  );

  /** Shows all ideas again when the filter hides this one. */
  function reveal(id: string, now = story) {
    const idea = now.ideas.find((each) => each.id === id);
    if (idea && isPlaced(idea) && !isOf(usage, idea)) setUsage("all");
  }

  function filter(next: Usage) {
    setUsage(next);
    const many = all.filter((idea) => isOf(next, idea)).length;
    setSaid(`${many} of ${count(all.length, "idea")} shown.`);
  }

  /** Where its first passage is, and how many more there are. The Inspector has them all. */
  function sourceOf({ passages: [first, ...others] }: Idea): string | null {
    const scene = story.scenes.find(({ id }) => id === first?.scene);
    if (!scene) return null;
    return `${sceneTitle(scene)}${others.length === 0 ? "" : ` and ${others.length} more`}`;
  }

  function openSource({ passages: [first] }: Idea) {
    if (first) onOpen(first.scene, first.id);
  }

  const clear = useCallback(() => setKept([]), []);

  function chooseOnly(id: string) {
    setKept([id]);
    props.onSelect("idea", id);
  }

  function choose(id: string, toggle: boolean) {
    if (!toggle && !several) {
      chooseOnly(id);
      return;
    }
    const isLeaving = chosen.includes(id);
    setKept(isLeaving ? chosen.filter((each) => each !== id) : [...chosen, id]);
    if (!isLeaving) props.onSelect("idea", id);
  }

  /** The part of the board that can be seen. */
  function seen() {
    const { x, y, zoom } = flow.getViewport();
    return {
      x: -x / zoom,
      y: -y / zoom,
      width: view.width / zoom,
      height: view.height / zoom,
    };
  }

  function add() {
    const spot = randomSpot(seen(), Math.random, EDGE);
    const edit = attempt(story, change, (now) => addIdea(now, text, type, spot));
    if (edit.ok) {
      setText("");
      reveal(edit.thing.id, edit.story);
      // In the grid it comes last, wherever that is.
      setMade({ id: edit.thing.id });
    }
    setNews("");
    setSaid(edit.ok ? `Idea added: ${ideaNames(edit.story.ideas).get(edit.thing.id)}.` : "");
  }

  function drop(cards: readonly Placed[], id: string, at: Spot) {
    setHeld(null);
    setHeight(undefined);
    release();
    const place = placeUnder(at.x, at.y);
    const ids = chosen.filter((each) => cards.some((card) => card.id === each));
    if (place?.kind === "resolved") {
      resolve(ids);
    } else if (place?.kind === "new") {
      tell(toScenes(story, change, ids));
    } else if (place) {
      tell(addToScene(story, change, place.id, ids));
    } else if (isGrid) {
      if (from >= 0) attempt(story, change, (now) => orderIdea(now, id, all[to].id));
    } else {
      const landed = snaps ? cards.map((card) => ({ ...card, ...snapped(card) })) : cards;
      attempt(story, change, (now) => moveIdeas(now, landed));
    }
  }

  /** Changes the board and says where a card is now. */
  function move(id: string, edited: (now: Story) => StoryEdit<unknown, unknown>, place = "") {
    const edit = attempt(story, change, edited);
    if (!edit.ok) return;
    const cards = activeIdeas(edit.story).filter(isPlaced);
    const is = isGrid ? placeInOrder(id, cards, names) : place || placeAmong(id, cards, names);
    setSaid(`${nameOf(id)} moved${is === "" ? "" : `: ${is}`}.`);
  }

  function moveBeside(id: string, place: Place, other: string) {
    const target = all.find((idea) => idea.id === other);
    if (!target) return;
    if (place === "before" || place === "after") {
      // It takes the place of the card that is there, and the others make room.
      const isLater = all.findIndex((idea) => idea.id === id) < all.indexOf(target);
      const at = all.indexOf(target) + (place === "after" ? 1 : 0) - (isLater ? 1 : 0);
      move(id, (now) => orderIdea(now, id, all[at].id));
      return;
    }
    const others = all.filter((idea) => idea.id !== id);
    const spot = spotOnSide(target, place, others);
    const words = `${PLACE_WORDS[place].toLowerCase()} ${nameOf(other)}`;
    move(id, (now) => moveIdeas(now, [{ id, ...spot }]), words);
  }

  function step(id: string, by: Spot, far: boolean) {
    if (isGrid) {
      const at = all.findIndex((idea) => idea.id === id);
      const next = all[at + by.x + by.y * columns];
      if (next) move(id, (now) => orderIdea(now, id, next.id));
      return;
    }
    const cards = chosen.includes(id) ? selected : all.filter((idea) => idea.id === id);
    const size = far ? FAR : STEP;
    const moved = snaps
      ? cards.map((card) => {
          const { x, y } = snapped(card);
          return { ...card, ...snapped({ x: x + by.x * APART.x, y: y + by.y * APART.y }) };
        })
      : movedTogether(cards, { x: by.x * size, y: by.y * size }, board);
    move(id, (now) => moveIdeas(now, moved));
  }

  function resolve(ids: readonly string[]) {
    if (!attempt(story, change, (now) => resolveIdeas(now, ids)).ok) return;
    setSaid(ids.length === 1 ? `${nameOf(ids[0])} resolved.` : `${ids.length} ideas resolved.`);
  }

  function reopen(id: string, isOnly: boolean) {
    const edit = attempt(story, change, (now) => reopenIdea(now, id));
    if (!edit.ok) return;
    reveal(id, edit.story);
    const isBack = isPlaced(edit.thing) ? "on the board" : "among the unplaced ideas";
    setSaid(`${nameOf(id)} is back ${isBack}.`);
    // Nothing else is left in the list that could have the focus.
    if (isOnly) setGoing({ id });
  }

  /** Gives an idea a place in the part of the board that is seen. */
  function put(id: string, isOnly: boolean) {
    const spot = randomSpot(seen(), Math.random, EDGE);
    const edit = attempt(story, change, (now) => moveIdeas(now, [{ id, ...spot }]));
    if (!edit.ok) return;
    reveal(id, edit.story);
    setMade({ id });
    setSaid(`${nameOf(id)} is on the board.`);
    // The list has gone with the last one.
    if (isOnly) setGoing({ id });
  }

  /** What an idea is joined to through hidden ones. */
  function throughHidden(id: string): readonly string[] {
    return paths.flatMap(({ between, hidden }) => {
      const other = between.find((each) => each !== id);
      if (!between.includes(id) || other === undefined) return [];
      return [`${nameOf(other)}, via ${count(hidden, "hidden idea")}`];
    });
  }

  /** What the selected card is linked to, as far as the filter hides it. */
  function hiddenLinksOf(id: string): readonly string[] {
    const others = linksOf(story, id).filter(({ idea }) => !shownIds.has(idea.id));
    const hidden = others.filter(({ idea }) => isPlaced(idea));
    const waiting = others.filter(({ idea }) => !isPlaced(idea));
    const through = throughHidden(id);
    return [
      hidden.length > 0 &&
        `Linked to hidden ideas: ${hidden.map(({ idea }) => nameOf(idea.id)).join("; ")}.`,
      waiting.length > 0 &&
        `Linked to unplaced ideas: ${waiting.map(({ idea }) => nameOf(idea.id)).join("; ")}.`,
      through.length > 0 && `Through hidden ideas: ${through.join("; ")}.`,
    ].filter((words) => words !== false);
  }

  /** What a card says after its name. */
  function aboutCard(id: string): string {
    const links = linksOf(story, id)
      .filter(({ idea }) => shownIds.has(idea.id))
      .map(({ idea, label }) => `${nameOf(idea.id)}${label === "" ? "" : `, ${label}`}`);
    const through = throughHidden(id);
    const direct =
      links.length === 0
        ? "Not linked."
        : `Linked to ${count(links.length, "idea")}: ${links.join("; ")}.`;
    const color = colorWords(story.ideas.find((idea) => idea.id === id)?.color ?? null);
    return [
      color && `${color}.`,
      direct,
      through.length > 0 && `Through hidden ideas: ${through.join("; ")}.`,
    ]
      .filter(Boolean)
      .join(" ");
  }

  /** Says what was done, unless it was refused. */
  function tell(words: string | null) {
    if (words === null) return;
    setSaid("");
    setNews(words);
  }

  function openMenu(id: string, x: number, y: number) {
    chooseOnly(id);
    setMenu({ id, x, y });
  }
  const pressing = useMenuPress(cardAt, openMenu);

  function itemsFor(id: string): MenuItems {
    return {
      actions: [
        {
          label: "Idea Inspector",
          run: () =>
            afterMenu(() => {
              // The Inspector gives the focus back to the card.
              ideaOnPage(id)?.focus();
              onInspectIdea(id);
            }),
        },
        { label: "Promote to scene", run: () => tell(toScenes(story, change, [id])) },
        { label: "Promote to tag", run: () => tell(toTag(story, change, id)) },
        story.scenes.length > 0 && {
          label: "Add to scene…",
          run: () => afterMenu(() => setAdding(id)),
        },
        all.length > 1 && {
          label: "Move to…",
          run: () => afterMenu(() => setMoving(id)),
        },
        { label: "New linked idea…", run: () => afterMenu(() => setLinking({ kind: "new", id })) },
        linkable(story, id).length > 0 && {
          label: "Link to…",
          run: () => afterMenu(() => setLinking({ kind: "to", id })),
        },
        {
          label: "Change colour",
          none: "Automatic colour",
          color: story.ideas.find((idea) => idea.id === id)?.color ?? null,
          pick: (color: Color | null) =>
            attempt(story, change, (now) => recolor(now, "ideas", [id], color)),
        },
        { label: "Resolve", run: () => resolve([id]) },
      ].filter((item) => item !== false),
    };
  }

  function closeAdding(focusAfter: () => HTMLElement | null) {
    afterAdding(() => focusAfter()?.focus());
    setAdding(null);
  }

  function closeMoving(id: string) {
    afterMoving(() => ideaOnPage(id)?.focus());
    setMoving(null);
  }

  function closeLinking(cardAfter?: string) {
    // Otherwise the window gives the focus back to where it was.
    if (cardAfter !== undefined) {
      // The board has a new card only after it was drawn.
      afterLinking(() => requestAnimationFrame(() => ideaOnPage(cardAfter)?.focus()));
    }
    setLinking(null);
  }

  function addLinked(id: string, words: string, label: string) {
    const edit = attempt(story, change, (now) =>
      addLinkedIdea(now, id, { text: words, type, label }, seen()),
    );
    if (!edit.ok) return;
    setKept([edit.thing.id]);
    reveal(edit.thing.id, edit.story);
    setNews(`Linked idea added: ${ideaWords(edit.thing)}`);
    closeLinking(edit.thing.id);
  }

  function link(between: Pair, label = "") {
    const edit = attempt(story, change, (now) => linkIdeas(now, between, label));
    if (!edit.ok) return;
    setNews(`Linked: ${between.map(nameOf).join(" and ")}`);
  }

  const ideaToMove = all.find(({ id }) => id === moving);
  const ideaToAdd = story.ideas.find(({ id }) => id === adding);
  function merge() {
    const edit = attempt(story, change, (now) => mergeIdeas(now, chosen));
    if (!edit.ok) return;
    setKept([edit.thing.id]);
    reveal(edit.thing.id, edit.story);
    setNews(
      `${chosen.length} ideas merged. The first ones are under Resolved, and Undo brings them back.`,
    );
  }

  function arrange(place: typeof tidied<(typeof all)[number]>) {
    setIsGrid(false);
    const moved = place(all);
    attempt(story, change, (now) => moveIdeas(now, moved));
    setSaid(`${count(all.length, "card")} arranged.`);
  }

  function pair() {
    const ideas = shownIdeas;
    if (ideas.length < 2) {
      setNews("Add at least two ideas to pair.");
      return;
    }
    const first = Math.floor(Math.random() * ideas.length);
    const second = (first + 1 + Math.floor(Math.random() * (ideas.length - 1))) % ideas.length;
    setNews(`${ideaWords(ideas[first])} + ${ideaWords(ideas[second])} — what connects them?`);
  }

  return (
    <div ref={root} className={styles.ideas}>
      <form
        className={styles.row}
        onSubmit={(event) => {
          event.preventDefault();
          add();
        }}
      >
        <input
          ref={box}
          data-new-idea
          type="text"
          aria-label="New idea"
          placeholder="Type an idea and press Enter"
          autoComplete="off"
          enterKeyHint="done"
          value={text}
          onChange={({ target }) => setText(target.value)}
        />
        <TypeChoice
          label="Type of the next idea"
          types={IDEA_TYPE_IDS}
          type={type}
          onChoose={setType}
          isShort
        />
      </form>
      <div className={styles.row}>
        <button type="button" aria-pressed={!isGrid} onClick={() => setIsGrid(false)}>
          Free
        </button>
        <button type="button" aria-pressed={isGrid} onClick={() => setIsGrid(true)}>
          Grid
        </button>
        {isGrid ? (
          <label>
            Columns{" "}
            <select value={columns} onChange={({ target }) => setColumns(Number(target.value))}>
              {COLUMNS.map((number) => (
                <option key={number}>{number}</option>
              ))}
            </select>
          </label>
        ) : (
          <label>
            <input
              type="checkbox"
              checked={snaps}
              onChange={({ target }) => setSnaps(target.checked)}
            />{" "}
            Snap while dragging
          </label>
        )}
        <label>
          <input
            type="checkbox"
            checked={several}
            onChange={({ target }) => setSeveral(target.checked)}
          />{" "}
          Select several
        </label>
        <button type="button" onClick={() => arrange(tidied)}>
          Tidy up
        </button>
        <button
          type="button"
          onClick={() => {
            const whole = boardFor([], view);
            arrange((cards) =>
              cards.map((card) => ({ ...card, ...randomSpot(whole, Math.random) })),
            );
          }}
        >
          Shuffle
        </button>
        <button type="button" onClick={pair}>
          Pair
        </button>
        {!bursting && (
          <button
            type="button"
            onClick={() => {
              setBursting(true);
              box.current?.focus();
            }}
          >
            5-min burst
          </button>
        )}
        <label>
          Show{" "}
          <select
            value={usage}
            onChange={({ target }) =>
              filter(USAGES.find(([each]) => each === target.value)?.[0] ?? "all")
            }
          >
            {USAGES.map(([each, name]) => (
              <option key={each} value={each}>
                {name} ({all.filter((idea) => isOf(each, idea)).length})
              </option>
            ))}
          </select>
        </label>
        <ColorFilter
          things="ideas"
          colors={story.ideas.map(({ color }) => color)}
          chosen={ideaColor}
          onChoose={onIdeaColor}
          others="dimmed"
        />
      </div>
      {bursting && (
        <Burst
          onClose={() => {
            setBursting(false);
            box.current?.focus();
          }}
        />
      )}
      <output className={styles.news}>{news}</output>
      <Said>{said}</Said>
      <div className={styles.middle}>
        <section
          ref={setArea}
          aria-label="Board"
          data-part="drawing"
          className={styles.board}
          {...pressing}
        >
          {view.width > 0 && (
            <Board
              ideas={cards.map(({ idea }) => idea)}
              numbers={numbers}
              aboutCard={aboutCard}
              spots={cards.map(({ spot }) => spot)}
              paths={paths}
              links={joined}
              onLink={(between) => setLinking({ kind: "link", between })}
              sourceOf={sourceOf}
              onlyColor={ideaColor}
              onSource={openSource}
              wanted={going}
              made={made}
              board={board}
              view={view}
              selected={chosen}
              onSelect={choose}
              onSelectOnly={chooseOnly}
              onOpen={onInspectIdea}
              onLift={(id) => {
                setHeight(details.current?.offsetHeight);
                choose(id, false);
              }}
              onClear={clear}
              onHold={(cards, id) => setHeld({ id, cards })}
              onPoint={hold}
              onMenu={openMenu}
              onDrop={drop}
              onStep={step}
            />
          )}
          {all.length === 0 && (
            <p>
              {unplaced.length === 0
                ? "No ideas yet. Type one above."
                : "No ideas on the board. Those below have no place yet."}
            </p>
          )}
          {all.length > 0 && shownIdeas.length === 0 && <p>No {usage} ideas.</p>}
        </section>
        <BoardMap board={board} view={view} />
        <SelectedIdeas
          ref={details}
          height={height}
          selected={selected}
          hidden={before.hides}
          hiddenLinks={selected.length === 1 ? hiddenLinksOf(chosen[0]) : []}
          onInspect={onInspectIdea}
          onLink={
            selected.length === 2 && !linkBetween(story, [chosen[0], chosen[1]])
              ? () => link([chosen[0], chosen[1]])
              : null
          }
          onMove={all.length > 1 ? () => setMoving(chosen[0]) : null}
          {...{ story, change }}
          onResolve={() => {
            resolve(chosen);
            box.current?.focus();
          }}
          onMerge={merge}
        />
        <SceneColumn story={story} over={over} listRef={list} onScroll={look} />
      </div>
      {unplaced.length > 0 && (
        <Unplaced
          ideas={unplaced}
          names={names}
          onlyColor={ideaColor}
          wanted={going}
          onOpen={onInspectIdea}
          onPlace={put}
        />
      )}
      <Resolved
        ideas={story.ideas.filter(({ where }) => where === "retired")}
        names={names}
        onlyColor={ideaColor}
        drop={dropProps({ kind: "resolved" }, over)}
        onReopen={reopen}
      />
      {menu && (
        <SceneMenu
          of="Idea"
          x={menu.x}
          y={menu.y}
          items={itemsFor(menu.id)}
          onClose={() => setMenu(null)}
          focusAfter={() => ideaOnPage(menu.id)}
        />
      )}
      {linking && (
        <LinkWindow
          story={story}
          names={names}
          linking={linking}
          onNew={addLinked}
          onLink={(between, label) => {
            link(between, label);
            closeLinking(between[0]);
          }}
          onLabel={(between, label) => {
            attempt(story, change, (now) => labelLink(now, between, label));
            setSaid("Link saved.");
            closeLinking();
          }}
          onDelete={(between) => {
            attempt(story, change, (now) => unlinkIdeas(now, between));
            setNews("Link deleted.");
            closeLinking(between[0]);
          }}
          onClose={() => closeLinking(linking.kind === "link" ? undefined : linking.id)}
        />
      )}
      {ideaToMove && (
        <MoveIdea
          idea={ideaToMove}
          others={shownIdeas.filter(({ id }) => id !== moving)}
          names={names}
          isGrid={isGrid}
          onMove={(place, other) => {
            moveBeside(ideaToMove.id, place, other);
            closeMoving(ideaToMove.id);
          }}
          onClose={() => closeMoving(ideaToMove.id)}
        />
      )}
      {ideaToAdd && (
        <AddToScene
          story={story}
          idea={ideaToAdd}
          onAdd={(scene) => {
            tell(addToScene(story, change, scene, [ideaToAdd.id]));
            closeAdding(() => ideaOnPage(ideaToAdd.id));
          }}
          onClose={() => closeAdding(() => ideaOnPage(ideaToAdd.id))}
        />
      )}
    </div>
  );
}

/** The card under the pointer. */
function cardAt(target: EventTarget): string | null {
  if (!(target instanceof Element)) return null;
  return target.closest<HTMLElement>(CARDS)?.dataset.id ?? null;
}
