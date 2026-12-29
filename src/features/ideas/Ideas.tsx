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
  tidied,
  type Spot,
} from "../../model/ideaBoard.ts";
import {
  addIdea,
  deleteIdea,
  editIdea,
  mergeIdeas,
  moveIdeas,
  orderIdea,
  putIdeas,
} from "../../model/ideas.ts";
import type { Idea, IdeaType } from "../../model/story.ts";
import { ideaWords, sceneTitle } from "../../model/titles.ts";
import { attempt } from "../../state/attempt.ts";
import type { ViewProps } from "../../view.ts";
import { Board, BoardMap, type Placed } from "./Board.tsx";
import { Burst } from "./Burst.tsx";
import { IdeaDetails } from "./IdeaDetails.tsx";
import styles from "./Ideas.module.css";
import { IdeaTypes } from "./IdeaTypes.tsx";
import { SetAside } from "./SetAside.tsx";

/** How far an arrow key moves a card, in pixels, without and with Shift. */
const STEP = 10;
const FAR = 50;
const COLUMNS = [2, 3, 4, 5, 6, 7, 8];
/** How far a new card stays from the edge of what can be seen. */
const EDGE = 20;

/** A board to put ideas on as they come. */
export function Ideas(props: ViewProps) {
  return (
    <ReactFlowProvider>
      <IdeasOnBoard {...props} />
    </ReactFlowProvider>
  );
}

function IdeasOnBoard({ story, change, wantedIdea, onOpen }: ViewProps) {
  const [text, setText] = useState("");
  const [type, setType] = useState<IdeaType>("event");
  const [isGrid, setIsGrid] = useState(false);
  const [columns, setColumns] = useState(4);
  const [snaps, setSnaps] = useState(false);
  const [several, setSeveral] = useState(false);
  const [bursting, setBursting] = useState(false);
  const [news, setNews] = useState("");
  const [kept, setKept] = useState<readonly string[]>([]);
  const [shown, setShown] = useState<ViewProps["wantedIdea"]>(null);
  const [held, setHeld] = useState<{
    readonly id: string;
    readonly cards: readonly Placed[];
  } | null>(null);
  const [overParked, setOverParked] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLInputElement>(null);
  const parked = useRef<HTMLElement>(null);
  const [area, setArea] = useState<HTMLElement | null>(null);
  const view = useSizeOf(area);
  const flow = useReactFlow();

  if (wantedIdea !== shown) {
    setShown(wantedIdea);
    if (wantedIdea) setKept([wantedIdea.id]);
  }
  useEffect(() => {
    // One that is on the board is found by the board.
    if (!wantedIdea) return;
    const place = `[data-idea="${CSS.escape(wantedIdea.id)}"]`;
    root.current?.querySelector<HTMLElement>(place)?.focus();
  }, [wantedIdea]);

  const all = story.ideas.filter(({ where }) => where === "board");
  const selected = kept.flatMap((id) => all.find((idea) => idea.id === id) ?? []);
  const chosen = selected.map(({ id }) => id);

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
    if (!toggle && !several) setKept([id]);
    else setKept(chosen.includes(id) ? chosen.filter((each) => each !== id) : [...chosen, id]);
  }

  function isOverParked({ x, y }: Spot): boolean {
    const place = parked.current?.getBoundingClientRect();
    return !!place && x >= place.left && x <= place.right && y >= place.top && y <= place.bottom;
  }

  function add() {
    const { x, y, zoom } = flow.getViewport();
    const seen = {
      x: -x / zoom,
      y: -y / zoom,
      width: view.width / zoom,
      height: view.height / zoom,
    };
    const spot = randomSpot(seen, Math.random, EDGE);
    if (attempt(story, change, (now) => addIdea(now, text, type, spot)).ok) setText("");
    setNews("");
  }

  function drop(cards: readonly Placed[], id: string, at: Spot) {
    setHeld(null);
    setOverParked(false);
    if (isOverParked(at)) {
      park(isGrid ? [id] : cards.map((card) => card.id));
    } else if (isGrid) {
      if (from >= 0) attempt(story, change, (now) => orderIdea(now, id, all[to].id));
    } else {
      const landed = snaps ? cards.map((card) => ({ ...card, ...snapped(card) })) : cards;
      attempt(story, change, (now) => moveIdeas(now, landed));
    }
  }

  function step(id: string, by: Spot, far: boolean) {
    if (isGrid) {
      const at = all.findIndex((idea) => idea.id === id);
      const next = all[at + by.x + by.y * columns];
      if (next) attempt(story, change, (now) => orderIdea(now, id, next.id));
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
    attempt(story, change, (now) => moveIdeas(now, moved));
  }

  function park(ids: readonly string[]) {
    attempt(story, change, (now) => putIdeas(now, ids, "parked"));
  }

  function merge() {
    const edit = attempt(story, change, (now) => mergeIdeas(now, chosen));
    if (!edit.ok) return;
    setKept([edit.thing.id]);
    setNews(`${chosen.length} ideas merged. Undo brings them back.`);
  }

  function arrange(place: typeof tidied<(typeof all)[number]>) {
    setIsGrid(false);
    const moved = place(all);
    attempt(story, change, (now) => moveIdeas(now, moved));
  }

  function pair() {
    const ideas = story.ideas.filter(({ where }) => where !== "used");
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
      <div className={styles.middle}>
        <section ref={setArea} aria-label="Board" className={styles.board}>
          {view.width > 0 && (
            <Board
              ideas={onBoard}
              spots={spots}
              sourceOf={sourceOf}
              onSource={openSource}
              wanted={wantedIdea}
              board={board}
              view={view}
              selected={chosen}
              onSelect={select}
              onClear={clear}
              onHold={(cards, id) => setHeld({ id, cards })}
              onPoint={(at) => setOverParked(isOverParked(at))}
              onDrop={drop}
              onStep={step}
            />
          )}
          {all.length === 0 && <p>No ideas yet. Type one above.</p>}
        </section>
        <div className={styles.side}>
          <BoardMap board={board} view={view} />
          <IdeaDetails
            selected={selected}
            source={selected.length === 1 ? sourceOf(selected[0]) : null}
            onSource={() => openSource(selected[0])}
            onEdit={(id, words) => attempt(story, change, (now) => editIdea(now, id, words))}
            onPark={() => {
              park(chosen);
              box.current?.focus();
            }}
            onMerge={merge}
            onDelete={(id) => {
              attempt(story, change, (now) => deleteIdea(now, id));
              box.current?.focus();
            }}
          />
        </div>
      </div>
      <SetAside
        ref={parked}
        name="Parked"
        hint="Drag cards here to set them aside; tap one to bring it back."
        ideas={story.ideas.filter(({ where }) => where === "parked")}
        isTarget={overParked}
        onBack={(id) => attempt(story, change, (now) => putIdeas(now, [id], "board"))}
      />
      {story.ideas.some(({ where }) => where === "used") && (
        <SetAside
          name="Used"
          hint="Tap to bring an idea back to the board."
          ideas={story.ideas.filter(({ where }) => where === "used")}
          onBack={(id) => attempt(story, change, (now) => putIdeas(now, [id], "board"))}
        />
      )}
    </div>
  );
}
