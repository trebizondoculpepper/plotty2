// A drawing has no tags of its own for these roles.
/* oxlint-disable jsx-a11y/prefer-tag-over-role */
import {
  useContext,
  useEffect,
  useEffectEvent,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import type { SceneSpot } from "../../model/sceneOrder.ts";
import { useSceneActions } from "../../ui/SceneActions.tsx";
import { DragContext } from "../../ui/useMovableScene.ts";
import { BUTTON, placeAt, type AddPlace } from "./addPlaces.ts";
import { point } from "./geometry.ts";
import { useUnit } from "./useUnit.ts";
import styles from "./Wheel.module.css";

interface AddOnWheelProps {
  readonly label: string;
  readonly drawing: RefObject<SVGSVGElement | null>;
  /** How many units wide the drawing is. */
  readonly size: number;
  /** Clockwise. */
  readonly places: readonly AddPlace[];
  /** How far from the middle a place is. */
  readonly radiusOf: (place: AddPlace) => number;
  /** Where a scene would land that is dropped at a point of the window. */
  readonly spotAt: (x: number, y: number) => SceneSpot | null;
  /** The scene that was last used. `Tab` goes to the place beside it. */
  readonly current: string | null;
  /** Shows where the scene would come. */
  readonly landing: (spot: SceneSpot) => ReactNode;
  /** What the place without a spot does. */
  readonly onAddChapter?: () => void;
}

/**
 * The buttons that add scenes on a wheel. Those between scenes show while the pointer is near, by
 * the same rules as for dropping one there, or while they have the focus.
 */
export function AddOnWheel(props: AddOnWheelProps) {
  const { label, drawing, size, places, radiusOf, spotAt, current, landing } = props;
  const { add } = useSceneActions();
  const { moving, movingChapter } = useContext(DragContext);
  const [near, setNear] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const unit = useUnit(drawing, size);

  const onMove = useEffectEvent((event: PointerEvent) => {
    const { target, pointerType, buttons, clientX, clientY } = event;
    if (target instanceof Element && target.closest("[data-add]")) return;
    const isLooking = pointerType !== "touch" && buttons === 0;
    setNear(isLooking ? (placeAt(places, spotAt(clientX, clientY))?.id ?? null) : null);
  });
  useEffect(() => {
    const area = drawing.current;
    if (!area) return undefined;
    const move = (event: PointerEvent) => onMove(event);
    const leave = () => setNear(null);
    area.addEventListener("pointermove", move);
    area.addEventListener("pointerleave", leave);
    return () => {
      area.removeEventListener("pointermove", move);
      area.removeEventListener("pointerleave", leave);
    };
  }, [drawing]);

  // The one that Tab reaches. The arrow keys go on from there.
  const entry =
    places.find(({ id }) => id === focused) ??
    places.find(({ id }) => id === `after-${current}`) ??
    places.at(0);
  const active = places.find(({ id }) => id === (over ?? focused));

  function press({ spots: [spot], id }: AddPlace) {
    if (spot === undefined) props.onAddChapter?.();
    else add(spot, id);
  }

  function onKeyDown(event: KeyboardEvent<SVGGElement>, place: AddPlace) {
    const { key, currentTarget, metaKey, ctrlKey, altKey } = event;
    if (metaKey || ctrlKey || altKey) return;
    if (key === "Enter" || key === " ") {
      // Otherwise the page scrolls.
      event.preventDefault();
      press(place);
      return;
    }
    const at = places.indexOf(place);
    const to = {
      ArrowRight: at + 1,
      ArrowDown: at + 1,
      ArrowLeft: at - 1,
      ArrowUp: at - 1,
      Home: 0,
      End: places.length - 1,
    }[key];
    if (to === undefined) return;
    event.preventDefault();
    const next = currentTarget.parentElement?.children.item(to);
    if (next instanceof SVGElement) next.focus();
  }

  if (moving.length > 0 || movingChapter !== null) return null;
  return (
    <>
      {active?.spots.slice(0, 1).map(landing)}
      <g role="toolbar" aria-label={label}>
        {places.map((place) => {
          const { id, name, spots, angle, isFree } = place;
          const isShown = isFree || id === near || id === over || id === focused;
          return (
            <g
              key={id}
              role="button"
              aria-label={name}
              tabIndex={place === entry ? 0 : -1}
              data-add={id}
              data-shown={isShown}
              transform={`translate(${point(radiusOf(place), angle)}) scale(${unit})`}
              className={styles.add}
              onClick={() => press(place)}
              onKeyDown={(event) => onKeyDown(event, place)}
              onFocus={() => setFocused(id)}
              onBlur={() => setFocused(null)}
              onPointerEnter={() => setOver(id)}
              onPointerLeave={() => setOver(null)}
            >
              <title>{name}</title>
              {spots.length === 0 ? (
                <rect x={-BUTTON} y={-BUTTON} width={2 * BUTTON} height={2 * BUTTON} rx={3} />
              ) : (
                <circle r={BUTTON} />
              )}
              <path d="M -5 0 H 5 M 0 -5 V 5" />
            </g>
          );
        })}
      </g>
    </>
  );
}
