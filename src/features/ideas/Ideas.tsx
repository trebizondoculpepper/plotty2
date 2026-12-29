import { tagType } from "../../model/tagTypes.ts";
import { ReactFlowProvider, useReactFlow } from "@xyflow/react";
import { useCallback, useEffect, useRef, useState } from "react";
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
} from "../../model/ideaBoard.ts";
import {
  addIdea,
  addIdeaToScene,
  addStroke,
  bringBackIdea,
  deleteIdea,
  eachIdea,
  editIdea,
  eraseStrokes,
  mergeIdeas,
  moveIdeas,
  orderIdea,
  promoteToScene,
  promoteToTag,
  retireIdeas,
  unretireIdea,
} from "../../model/ideas.ts";
import {
  addLinkedIdea,
  labelLink,
  linkable,
  linkBetween,
  linkIdeas,
  linksOf,
  unlinkIdeas,
  type Pair,
} from "../../model/ideaLinks.ts";
import type { Idea, IdeaType, Story, StoryEdit } from "../../model/story.ts";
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
} from "./ideaNames.ts";
import { MoveIdea } from "./MoveIdea.tsx";
import { ColorFilter } from "../../ui/ColorFilter.tsx";
import { SceneMenu, type MenuItems } from "../../ui/SceneMenu.tsx";
import { useAfterClosing } from "../../ui/useAfterClosing.ts";
import { useTellSelected } from "../../ui/useTellSelected.ts";
import { useMenuPress } from "../../ui/useMenuPress.ts";
import type { ViewProps } from "../../view.ts";
import { AddToScene } from "./AddToScene.tsx";
import { BecameLinks } from "./BecameLinks.tsx";
import { Board, BoardMap, type Placed } from "./Board.tsx";
import { dropProps, placeUnder } from "./dropPlaces.ts";
import { Sketch } from "./Sketch.tsx";
import { SketchPanel } from "./SketchPanel.tsx";
import type { Pen } from "./useDrawing.ts";
import { SceneColumn } from "./SceneColumn.tsx";
import { useDropPlace } from "./useDropPlace.ts";
import { Burst } from "./Burst.tsx";
import { IdeaDetails } from "./IdeaDetails.tsx";
import styles from "./Ideas.module.css";
import { IdeaLinks, LinkWindow, type Linking } from "./IdeaLinks.tsx";
import { IdeaTypes } from "./IdeaTypes.tsx";
import { Retired } from "./Retired.tsx";
import { SetAside } from "./SetAside.tsx";
import { useSaid } from "../../ui/useSaid.ts";

/** How far an arrow key moves a card, in pixels, without and with Shift. */
const STEP = 10;
const FAR = 50;
const COLUMNS = [2, 3, 4, 5, 6, 7, 8];
/** How far a new card stays from the edge of what can be seen. */
const EDGE = 20;

const FIRST_PEN: Pen = { tool: "pen", ink: 0, fingerDraws: false };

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
  const { story, change, wantedIdea, onOpen, onSelected, onSelectedColor, onLibrary } = props;
  const { ideaColor, onIdeaColor } = props;
  const [text, setText] = useState("");
  const [type, setType] = useState<IdeaType>("event");
  const [isGrid, setIsGrid] = useState(false);
  const [columns, setColumns] = useState(4);
  const [snaps, setSnaps] = useState(false);
  const [several, setSeveral] = useState(false);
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
  const [isSketching, setIsSketching] = useState(wantedIdea !== null);
  const [pen, setPen] = useState(FIRST_PEN);
  const afterMenu = useAfterClosing(menu !== null);
  const afterAdding = useAfterClosing(adding !== null);
  const afterLinking = useAfterClosing(linking !== null);
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLInputElement>(null);
  const [area, setArea] = useState<HTMLElement | null>(null);
  const view = useSizeOf(area);
  const flow = useReactFlow();

  if (wantedIdea !== shown) {
    setShown(wantedIdea);
    setGoing(wantedIdea);
    if (wantedIdea) {
      setKept([wantedIdea.id]);
      setIsSketching(true);
    }
  }
  useEffect(() => {
    // One that is on the board is found by the board.
    if (!going) return;
    const place = `[data-idea="${CSS.escape(going.id)}"]`;
    root.current?.querySelector<HTMLElement>(place)?.focus();
  }, [going]);

  const names = ideaNames(story.ideas);
  const numbers = ideaNumbers(story.ideas);
  const nameOf = (id: string) => names.get(id) ?? "";
  const all = story.ideas.filter(({ where }) => where === "board");
  const selected = kept.flatMap((id) => all.find((idea) => idea.id === id) ?? []);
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

  function sourceOf({ about }: Idea): string | null {
    const scene = story.scenes.find(({ id }) => id === about?.scene);
    return scene ? sceneTitle(scene) : null;
  }

  function openSource({ id, about }: Idea) {
    if (about) onOpen(about.scene, id);
  }

  const clear = useCallback(() => setKept([]), []);

  function select(id: string, toggle: boolean) {
    choose(id, toggle);
    setIsSketching(true);
  }

  /** Without opening the panel, since nothing on the page may move while a card is dragged. */
  function choose(id: string, toggle: boolean) {
    if (!toggle && !several) setKept([id]);
    else setKept(chosen.includes(id) ? chosen.filter((each) => each !== id) : [...chosen, id]);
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
    if (edit.ok) setText("");
    setNews("");
    setSaid(edit.ok ? `Idea added: ${ideaNames(edit.story.ideas).get(edit.thing.id)}.` : "");
  }

  function drop(cards: readonly Placed[], id: string, at: Spot) {
    setHeld(null);
    release();
    const place = placeUnder(at.x, at.y);
    const ids = chosen.filter((each) => cards.some((card) => card.id === each));
    if (place?.kind === "retired") {
      retire(ids);
    } else if (place?.kind === "new") {
      makeScenes(ids);
    } else if (place) {
      addTo(place.id, ids);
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
    const cards = edit.story.ideas.filter(({ where }) => where === "board");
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

  function retire(ids: readonly string[]) {
    if (!attempt(story, change, (now) => retireIdeas(now, ids)).ok) return;
    setSaid(ids.length === 1 ? `${nameOf(ids[0])} retired.` : `${ids.length} ideas retired.`);
  }

  function unretire(id: string, isOnly: boolean) {
    attempt(story, change, (now) => unretireIdea(now, id));
    setSaid(`${nameOf(id)} is back on the board, without links.`);
    // Nothing else is left in the list that could have the focus.
    if (isOnly) setGoing({ id });
  }

  function bringBack(id: string, isOnly: boolean) {
    attempt(story, change, (now) => bringBackIdea(now, id));
    setSaid(`${nameOf(id)} is back on the board.`);
    // Nothing else is left in the list that could have the focus.
    if (isOnly) setGoing({ id });
  }

  function goTo({ id, where }: Idea) {
    if (where === "board") setKept([id]);
    setGoing({ id });
  }

  /** What a card says after its name. */
  function aboutCard(id: string): string {
    const links = linksOf(story, id).map(
      ({ idea, label }) => `${nameOf(idea.id)}${label === "" ? "" : `, ${label}`}`,
    );
    return links.length === 0
      ? "Not linked."
      : `Linked to ${count(links.length, "idea")}: ${links.join("; ")}.`;
  }

  function makeScenes(ids: readonly string[]) {
    const edit = attempt(story, change, (now) => eachIdea(now, ids, promoteToScene));
    if (!edit.ok) return;
    const [scene] = edit.thing;
    setNews(
      ids.length === 1
        ? `New unplaced scene made: ${sceneTitle(scene)}`
        : `${ids.length} new unplaced scenes made.`,
    );
  }

  function makeTag(id: string) {
    const edit = attempt(story, change, (now) => promoteToTag(now, id));
    if (!edit.ok) return;
    const isNew = edit.story.tags.length > story.tags.length;
    setNews(`${isNew ? "New tag made" : "Linked to the tag"}: ${edit.thing.name}`);
    setSaid(`Its type is ${tagType(edit.thing.type).name}.`);
  }

  function addTo(sceneId: string, ids: readonly string[]) {
    const edit = attempt(story, change, (now) =>
      eachIdea(now, ids, (each, id) => addIdeaToScene(each, id, sceneId)),
    );
    if (!edit.ok) return;
    const title = sceneTitle(edit.thing[0]);
    setNews(ids.length === 1 ? `Added to ${title}` : `${ids.length} ideas added to ${title}`);
  }

  function openMenu(id: string, x: number, y: number) {
    setKept([id]);
    setMenu({ id, x, y });
  }
  const pressing = useMenuPress(cardAt, openMenu);

  /** The card of an idea, or the box when it is no longer on the board. */
  const cardOrBox = (id: string) =>
    root.current?.querySelector<HTMLElement>(`${CARDS}[data-id="${CSS.escape(id)}"]`) ??
    box.current;

  function itemsFor(id: string): MenuItems {
    return {
      actions: [
        { label: "Promote to scene", run: () => makeScenes([id]) },
        { label: "Promote to tag", run: () => makeTag(id) },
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
          label: "Colour…",
          run: () =>
            afterMenu(() => {
              // The window of the colours gives the focus back to the card.
              cardOnPage(id)?.focus();
              onSelectedColor();
            }),
        },
        { label: "Retire", run: () => retire([id]) },
      ].filter((item) => item !== false),
    };
  }

  function closeAdding(focusAfter: () => HTMLElement | null) {
    afterAdding(() => focusAfter()?.focus());
    setAdding(null);
  }

  function closeMoving(id: string) {
    afterMoving(() => cardOrBox(id)?.focus());
    setMoving(null);
  }

  function closeLinking(cardAfter?: string) {
    // Otherwise the window gives the focus back to where it was.
    if (cardAfter !== undefined) {
      // The board has a new card only after it was drawn.
      afterLinking(() => requestAnimationFrame(() => cardOrBox(cardAfter)?.focus()));
    }
    setLinking(null);
  }

  function addLinked(id: string, words: string, label: string) {
    const edit = attempt(story, change, (now) =>
      addLinkedIdea(now, id, { text: words, type, label }, seen()),
    );
    if (!edit.ok) return;
    setKept([edit.thing.id]);
    setIsSketching(true);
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
  const became = (idea: Idea) => (
    <BecameLinks story={story} idea={idea} onOpen={onOpen} onLibrary={onLibrary} />
  );

  function merge() {
    const edit = attempt(story, change, (now) => mergeIdeas(now, chosen));
    if (!edit.ok) return;
    setKept([edit.thing.id]);
    setNews(`${chosen.length} ideas merged, and retired. Undo brings them back.`);
  }

  function arrange(place: typeof tidied<(typeof all)[number]>) {
    setIsGrid(false);
    const moved = place(all);
    attempt(story, change, (now) => moveIdeas(now, moved));
    setSaid(`${count(all.length, "card")} arranged.`);
  }

  function pair() {
    const ideas = story.ideas.filter(({ where }) => where === "board");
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
          type="text"
          aria-label="New idea"
          placeholder="Type an idea and press Enter"
          autoComplete="off"
          enterKeyHint="done"
          value={text}
          onChange={({ target }) => setText(target.value)}
        />
        <IdeaTypes label="Type of the next idea" type={type} onChange={setType} />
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
              ideas={onBoard}
              numbers={numbers}
              aboutCard={aboutCard}
              spots={spots}
              links={story.links}
              onLink={(between) => setLinking({ kind: "link", between })}
              sourceOf={sourceOf}
              onlyColor={ideaColor}
              onSource={openSource}
              wanted={going}
              board={board}
              view={view}
              selected={chosen}
              onSelect={select}
              onLift={(id) => choose(id, false)}
              onClear={clear}
              onHold={(cards, id) => setHeld({ id, cards })}
              onPoint={hold}
              onMenu={openMenu}
              onDrop={drop}
              onStep={step}
            />
          )}
          {all.length === 0 && <p>No ideas yet. Type one above.</p>}
        </section>
        <BoardMap board={board} view={view} />
        <SketchPanel isOpen={isSketching} onOpen={setIsSketching}>
          <IdeaDetails
            selected={selected}
            source={selected.length === 1 ? sourceOf(selected[0]) : null}
            onSource={() => openSource(selected[0])}
            onColor={onSelectedColor}
            links={
              selected.length === 1 && (
                <IdeaLinks
                  story={story}
                  idea={selected[0]}
                  names={names}
                  onLink={setLinking}
                  onGoTo={goTo}
                />
              )
            }
            onLink={
              selected.length === 2 && !linkBetween(story, [chosen[0], chosen[1]])
                ? () => link([chosen[0], chosen[1]])
                : null
            }
            became={selected.length === 1 && became(selected[0])}
            sketch={
              selected.length === 1 && (
                <Sketch
                  idea={selected[0]}
                  pen={pen}
                  onPen={setPen}
                  onStroke={(stroke) =>
                    attempt(story, change, (now) => addStroke(now, selected[0].id, stroke)).ok
                  }
                  onErase={(which) =>
                    attempt(story, change, (now) => eraseStrokes(now, selected[0].id, which))
                  }
                />
              )
            }
            onEdit={(id, words) => attempt(story, change, (now) => editIdea(now, id, words))}
            onRetire={() => {
              retire(chosen);
              box.current?.focus();
            }}
            onPromote={(to) => {
              if (to === "scene") makeScenes(chosen);
              else makeTag(chosen[0]);
              box.current?.focus();
            }}
            onAdd={story.scenes.length > 0 ? () => setAdding(chosen[0]) : null}
            onMove={all.length > 1 ? () => setMoving(chosen[0]) : null}
            onMerge={merge}
            onDelete={(id) => {
              setSaid(`${nameOf(id)} deleted. Undo brings it back.`);
              attempt(story, change, (now) => deleteIdea(now, id));
              box.current?.focus();
            }}
          />
        </SketchPanel>
        <SceneColumn story={story} over={over} listRef={list} onScroll={look} />
      </div>
      <Retired
        ideas={story.ideas.filter(({ where }) => where === "retired")}
        names={names}
        onlyColor={ideaColor}
        drop={dropProps({ kind: "retired" }, over)}
        onUnretire={unretire}
      />
      {story.ideas.some(({ where }) => where === "used") && (
        <SetAside
          name="Used"
          onlyColor={ideaColor}
          hint="Tap to bring an idea back to the board."
          ideas={story.ideas.filter(({ where }) => where === "used")}
          more={became}
          numbers={numbers}
          onBack={bringBack}
        />
      )}
      {menu && (
        <SceneMenu
          of="Idea"
          x={menu.x}
          y={menu.y}
          items={itemsFor(menu.id)}
          onClose={() => setMenu(null)}
          focusAfter={() => cardOrBox(menu.id)}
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
          others={all.filter(({ id }) => id !== moving)}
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
            addTo(scene, [ideaToAdd.id]);
            closeAdding(() => box.current);
          }}
          onClose={() => closeAdding(() => cardOrBox(ideaToAdd.id))}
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

function cardOnPage(id: string): HTMLElement | null {
  return document.querySelector(`${CARDS}[data-id="${CSS.escape(id)}"]`);
}
