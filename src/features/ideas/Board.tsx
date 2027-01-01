import {
  Controls,
  MiniMap,
  ReactFlow,
  useInternalNode,
  useReactFlow,
  type MiniMapNodeProps,
  type Node,
  type NodeChangeset,
  type NodeProps,
} from "@xyflow/react";
import "@xyflow/react/dist/base.css";
import {
  useEffect,
  useEffectEvent,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type WheelEvent,
} from "react";
import {
  CARD,
  middleFor,
  type Board as BoardArea,
  type Size,
  type Spot,
} from "../../model/ideaBoard.ts";
import { SHEET } from "../../model/drawing.ts";
import type { Pair } from "../../model/ideaLinks.ts";
import type { HiddenPath } from "../../model/ideaPaths.ts";
import type { Color, Idea, IdeaLink } from "../../model/story.ts";
import { ideaWords } from "../../model/titles.ts";
import { ideaPaint } from "../../ui/paint.ts";
import { Drawing } from "../../ui/Drawing.tsx";
import styles from "./Ideas.module.css";
import { HiddenLine, LineEnds, LinkLine, type HiddenEdge, type LinkEdge } from "./LinkLine.tsx";
import { tagType } from "../../model/tagTypes.ts";

type CardNode = Node<
  { readonly idea: Idea; readonly source: string | null; readonly isFaded: boolean },
  "idea"
>;

export type Placed = Spot & { readonly id: string };

interface BoardProps {
  readonly ideas: readonly Idea[];
  /** What tells cards with the same words apart. */
  readonly numbers: ReadonlyMap<string, string>;
  /** What is said about a card after its name. */
  readonly aboutCard: (id: string) => string;
  /** Where each card lies, in the order of the ideas. */
  readonly spots: readonly Spot[];
  /** All links. Those between two cards on the board show. */
  readonly links: readonly IdeaLink[];
  readonly onLink: (between: Pair) => void;
  /** The ways between cards through ideas that don't show. */
  readonly paths: readonly HiddenPath[];
  /** The title of the scene that an idea is a note on, for one that is. */
  readonly sourceOf: (idea: Idea) => string | null;
  /** Fades the ideas without this colour. */
  readonly onlyColor: Color | null;
  readonly onSource: (idea: Idea) => void;
  /** An idea to go to, a new object each time. */
  readonly wanted: { readonly id: string } | null;
  /** An idea that was made elsewhere. It comes into sight, and the focus stays where it is. */
  readonly made: { readonly id: string } | null;
  readonly board: BoardArea;
  /** The size of the part of the page that shows the board. */
  readonly view: Size;
  readonly selected: readonly string[];
  readonly onSelect: (id: string, toggle: boolean) => void;
  /** Also while several can be selected. */
  readonly onSelectOnly: (id: string) => void;
  /** A double click, or Return on the only card that is selected. */
  readonly onOpen: (id: string) => void;
  /** Called for a card that wasn't selected when it is dragged. */
  readonly onLift: (id: string) => void;
  readonly onClear: () => void;
  /** Called while cards are dragged, with where they are. */
  readonly onHold: (cards: readonly Placed[], held: string) => void;
  /** Called while cards are dragged, with the point on the page. */
  readonly onPoint: (at: Spot) => void;
  /** Called when cards are let go, with the point on the page. */
  readonly onDrop: (cards: readonly Placed[], held: string, at: Spot) => void;
  /** The keys for the menu of a card, with a point beside it. */
  readonly onMenu: (id: string, x: number, y: number) => void;
  /** An arrow key on a card: one step across or down. */
  readonly onStep: (id: string, by: Spot, far: boolean) => void;
}

type BoardEdge = LinkEdge | HiddenEdge;

const NODE_TYPES = { idea: Card };
const EDGE_TYPES = { link: LinkLine, hidden: HiddenLine };
/** How far into a card its menu opens for the keyboard, and how far one stays from the edge. */
const MENU = 16;
const STEPS: Readonly<Partial<Record<string, Spot>>> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};
const HOW =
  "Enter selects the card, and Enter again opens its Idea Inspector. Space adds it to the selection or takes it out. The arrow keys move it.";
const LABELS = {
  "controls.ariaLabel": "Zoom",
  "controls.zoomIn.ariaLabel": "Zoom in",
  "controls.zoomOut.ariaLabel": "Zoom out",
  "controls.fitView.ariaLabel": "Show all cards",
  "minimap.ariaLabel": "Small map of the board",
};

function Card({ data: { idea, source, isFaded } }: NodeProps<CardNode>) {
  return (
    <div className={styles.card} data-dimmed={isFaded} {...ideaPaint(idea)}>
      <LineEnds />
      <span>
        <span aria-hidden="true">{tagType(idea.type).icon} </span>
        {ideaWords(idea)}
      </span>
      {source !== null && (
        <small data-source title="Show it in the Scene Inspector">
          ¶ {source}
        </small>
      )}
      {idea.drawing !== "" && (
        <svg aria-hidden="true" viewBox={`0 0 ${SHEET.width} ${SHEET.height}`}>
          <Drawing drawing={idea.drawing} isSmall />
        </svg>
      )}
    </div>
  );
}

/** A small map of the board, and the buttons that zoom. They stand beside it, to cover no card. */
export function BoardMap({ board, view }: Pick<BoardProps, "board" | "view">) {
  const flow = useReactFlow<CardNode>();
  return (
    <div className={styles.map}>
      <MiniMap<CardNode>
        pannable
        style={{ width: 140, height: 90 }}
        nodeComponent={Dot}
        onClick={(_, point) => {
          const zoom = flow.getZoom();
          const shown = { width: view.width / zoom, height: view.height / zoom };
          const middle = middleFor(point, shown, board);
          void flow.setCenter(middle.x, middle.y, { zoom });
        }}
      />
      <Controls orientation="horizontal" showInteractive={false} />
    </div>
  );
}

/** The cards on the board, which can be dragged, and the board, which can be moved and zoomed. */
export function Board(props: BoardProps) {
  const {
    ideas,
    spots,
    numbers,
    aboutCard,
    links,
    onLink,
    paths,
    sourceOf,
    onlyColor,
    onSource,
    wanted,
    made,
    board,
    view,
    selected,
    onSelect,
    onSelectOnly,
    onOpen,
    onLift,
    onClear,
    onHold,
    onPoint,
    onDrop,
    onMenu,
    onStep,
  } = props;
  const flow = useReactFlow<CardNode, BoardEdge>();
  const area = useRef<HTMLDivElement>(null);
  const about = useId();
  const [dragged, setDragged] = useState<string | null>(null);

  useEffect(() => {
    // Whatever else closes with Escape does so first, and says so.
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      // The focus can be nowhere for a moment, while something in a window closes.
      const inWindow =
        document.querySelector("dialog:modal") !== null ||
        (event.target instanceof Element && event.target.closest("dialog") !== null);
      if (event.key === "Escape" && !event.defaultPrevented && !inWindow) onClear();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClear]);

  // A card stops at the edge of the board, and the pointer may go on.
  const follow = useEffectEvent(({ clientX: x, clientY: y }: PointerEvent) => onPoint({ x, y }));
  useEffect(() => {
    if (dragged === null) return undefined;
    const onMove = (event: PointerEvent) => follow(event);
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [dragged]);

  const goTo = useEffectEvent((id: string) => {
    const spot = spots[ideas.findIndex((idea) => idea.id === id)];
    if (!spot) return;
    const zoom = flow.getZoom();
    const shown = { width: view.width / zoom, height: view.height / zoom };
    const point = { x: spot.x + CARD.width / 2, y: spot.y + CARD.height / 2 };
    const middle = middleFor(point, shown, board);
    void flow.setCenter(middle.x, middle.y, { zoom });
    area.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"]`)?.focus();
  });
  useEffect(() => {
    if (!wanted) return undefined;
    // The board has its place and its cards only after it was drawn.
    const frame = requestAnimationFrame(() => goTo(wanted.id));
    return () => cancelAnimationFrame(frame);
  }, [wanted]);

  const bringIntoSight = useEffectEvent((id: string) => {
    const spot = spots[ideas.findIndex((idea) => idea.id === id)];
    if (!spot) return;
    const { x, y, zoom } = flow.getViewport();
    const [left, top] = [spot.x * zoom + x, spot.y * zoom + y];
    const isInSight =
      left >= 0 &&
      top >= 0 &&
      left + CARD.width * zoom <= view.width &&
      top + CARD.height * zoom <= view.height;
    if (isInSight) return;
    const shown = { width: view.width / zoom, height: view.height / zoom };
    const point = { x: spot.x + CARD.width / 2, y: spot.y + CARD.height / 2 };
    const middle = middleFor(point, shown, board);
    void flow.setCenter(middle.x, middle.y, { zoom });
  });
  useEffect(() => {
    if (!made) return undefined;
    const frame = requestAnimationFrame(() => bringIntoSight(made.id));
    return () => cancelAnimationFrame(frame);
  }, [made]);

  // The dock that opens beside the board can cover the card that was clicked.
  const uncover = useEffectEvent(() => {
    const [id, ...others] = selected;
    const spot = spots[ideas.findIndex((idea) => idea.id === id)];
    if (!spot || others.length > 0 || dragged !== null) return;
    const { x, y, zoom } = flow.getViewport();
    const over = (spot.x + CARD.width + MENU) * zoom + x - view.width;
    if (over > 0) void flow.setViewport({ x: x - over, y, zoom });
  });
  useEffect(() => {
    const frame = requestAnimationFrame(() => uncover());
    return () => cancelAnimationFrame(frame);
  }, [view.width]);

  const nodes = ideas.map((idea, i): CardNode => {
    const isSelected = selected.includes(idea.id);
    const source = sourceOf(idea);
    const type = tagType(idea.type).name;
    return {
      id: idea.id,
      type: "idea",
      position: spots[i],
      data: { idea, source, isFaded: onlyColor !== null && idea.color !== onlyColor },
      ...CARD,
      selected: isSelected,
      zIndex: isSelected ? 1 : 0,
      ariaRole: "button",
      ariaLabel: `${ideaWords(idea)}${numbers.get(idea.id)}${source === null ? "" : ` ¶ ${source}`}, ${type}${idea.drawing === "" ? "" : ", with a sketch"}`,
      className: styles.spot,
      domAttributes: {
        "aria-roledescription": "card",
        "aria-pressed": isSelected,
        "aria-describedby": `${about}-${idea.id} ${about}`,
      },
    };
  });
  const dashed = paths.map(({ between: [source, target] }): HiddenEdge => ({
    id: `hidden ${source} ${target}`,
    type: "hidden",
    source,
    target,
    selectable: false,
    // The card says it.
    domAttributes: { "aria-hidden": true },
  }));
  const edges = links.flatMap(({ between, label }): LinkEdge[] => {
    const [one, other] = between.map((id) => ideas.find((idea) => idea.id === id));
    if (!one || !other) return [];
    return [
      {
        id: between.join(" "),
        type: "link",
        source: one.id,
        target: other.id,
        data: { label, between, onOpen: onLink },
        ariaLabel: `Link: ${ideaWords(one)} – ${ideaWords(other)}${label === "" ? "" : `, ${label}`}`,
      },
    ];
  });
  const extent = useMemo<[[number, number], [number, number]]>(
    () => [
      [board.x, board.y],
      [board.x + board.width, board.y + board.height],
    ],
    [board.x, board.y, board.width, board.height],
  );

  function onNodesChange(changes: NodeChangeset<CardNode>) {
    // The selection is ours, so only cards that move are of interest.
    const moved = changes
      .getByType("position")
      .flatMap((change) =>
        change.dragging && change.position
          ? [{ id: change.id, x: change.position.x, y: change.position.y }]
          : [],
      );
    if (moved.length > 0 && dragged !== null) onHold(moved, dragged);
  }

  function onKeyDownCapture(event: KeyboardEvent) {
    const { target, key, shiftKey, metaKey, ctrlKey, altKey } = event;
    const id = target instanceof HTMLElement ? target.dataset.id : undefined;
    if (id === undefined || metaKey || ctrlKey || altKey) return;
    if (key === "ContextMenu" || (key === "F10" && shiftKey)) {
      const card = event.target instanceof HTMLElement && event.target.getBoundingClientRect();
      if (card) onMenu(id, card.left + MENU, card.top + MENU);
      event.preventDefault();
      return;
    }
    const by = STEPS[key];
    if (by) onStep(id, by, shiftKey);
    else if (key === "Enter" && !shiftKey && selected.length === 1 && selected[0] === id)
      onOpen(id);
    else if (key === "Enter" && !shiftKey) onSelectOnly(id);
    else if (key === "Enter" || key === " ") onSelect(id, true);
    else return;
    event.preventDefault();
    event.stopPropagation();
  }

  function onWheelCapture(event: WheelEvent) {
    // A board that is no higher than its place leaves scrolling up and down to the page.
    const isSideways = event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY);
    if (event.ctrlKey || event.metaKey || isSideways) return;
    if (board.height * flow.getZoom() <= view.height + 1) event.stopPropagation();
  }

  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the cards take the keys
    <div
      ref={area}
      className={styles.flow}
      onKeyDownCapture={onKeyDownCapture}
      onWheelCapture={onWheelCapture}
    >
      <div hidden>
        {ideas.map(({ id }) => (
          <span key={id} id={`${about}-${id}`}>
            {aboutCard(id)}
          </span>
        ))}
        <span id={about}>{HOW}</span>
      </div>
      <ReactFlow<CardNode, BoardEdge>
        nodes={nodes}
        edges={[...dashed, ...edges]}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        // Otherwise a line lies over a card that is selected.
        zIndexMode="manual"
        edgesFocusable={false}
        onEdgeClick={(_, edge) => edge.type === "link" && edge.data && onLink(edge.data.between)}
        nodeExtent={extent}
        translateExtent={extent}
        minZoom={0.25}
        maxZoom={2}
        panOnScroll
        panOnScrollSpeed={1}
        zoomOnDoubleClick={false}
        nodesConnectable={false}
        deleteKeyCode={null}
        selectionKeyCode={null}
        multiSelectionKeyCode={null}
        nodeDragThreshold={4}
        ariaLabelConfig={LABELS}
        onNodesChange={onNodesChange}
        onNodeClick={({ target, metaKey, ctrlKey, shiftKey }, { id, data }) => {
          onSelect(id, metaKey || ctrlKey || shiftKey);
          // The keyboard finds the same in the Inspector, because a card is a button itself.
          if (target instanceof Element && target.closest("[data-source]")) onSource(data.idea);
        }}
        onNodeDoubleClick={({ target, metaKey, ctrlKey, shiftKey }, { id }) => {
          // With these keys, and on the name of the scene, a click does something else.
          if (metaKey || ctrlKey || shiftKey) return;
          if (target instanceof Element && target.closest("[data-source]")) return;
          onOpen(id);
        }}
        onPaneClick={onClear}
        onNodeDragStart={(_, { id }) => {
          setDragged(id);
          if (!selected.includes(id)) onLift(id);
        }}
        onNodeDragStop={(event, { id }, moved) => {
          setDragged(null);
          const { clientX: x, clientY: y } =
            "changedTouches" in event ? event.changedTouches[0] : event;
          onDrop(
            moved.map((node) => ({ id: node.id, ...node.position })),
            id,
            { x, y },
          );
        }}
      />
    </div>
  );
}

/** A card on the small map. */
function Dot({ id, x, y, width, height }: MiniMapNodeProps) {
  const node = useInternalNode<CardNode>(id);
  if (!node) return null;
  const { idea } = node.data;
  return (
    <rect
      {...ideaPaint(idea)}
      x={x}
      y={y}
      width={width}
      height={height}
      className={`react-flow__minimap-node ${styles.dot}`}
    />
  );
}
