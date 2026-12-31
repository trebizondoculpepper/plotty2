import type { SceneSpot } from "../../model/sceneOrder.ts";
import { nextAngle, type Middles } from "../../model/track.ts";
import { middle, middleOf, onCircle, TRACK, type Arc } from "./geometry.ts";

/** What a menu on the wheel calls it to add a scene to the outer track, right there. */
export const ADD_HERE = "Add unplaced scene here";
/** The place on the track that adds a chapter. */
export const NEW_CHAPTER = "unplaced-chapter";

/** A place on a wheel where a scene can be added. */
export interface AddPlace {
  /** The same as long as what is beside it stays. */
  readonly id: string;
  /** What puts a scene there. The two sides of a border are one place. A place for a chapter has none. */
  readonly spots: readonly SceneSpot[];
  readonly name: string;
  /** In degrees, clockwise from the top. */
  readonly angle: number;
  /** Whether there is nothing else there, so that it can always show. */
  readonly isFree: boolean;
}

interface Part {
  readonly chapter: string;
  readonly title: string;
  readonly arc: Arc;
  /** Its scenes, clockwise. */
  readonly scenes: readonly {
    readonly scene: string;
    readonly title: string;
    readonly arc: Arc;
  }[];
}

/** How far from the border of two chapters, in degrees. Less in a narrow scene. */
const INSIDE = 1.5;

/** Before, between and after the scenes of a chapter, or in it when it has none. */
export function placesIn({ chapter, title, arc, scenes }: Part): readonly AddPlace[] {
  const [first] = scenes;
  const last = scenes.at(-1);
  if (first === undefined || last === undefined) {
    return [
      {
        id: `in-${chapter}`,
        spots: [{ endOf: chapter }],
        name: `Add the first scene of ${title}`,
        angle: middle(arc),
        isFree: true,
      },
    ];
  }
  const between = scenes.slice(1).map((next, i): AddPlace => {
    const before = scenes[i];
    return {
      id: `after-${before.scene}`,
      spots: [{ after: before.scene }, { before: next.scene }],
      name: `Add a scene between ${before.title} and ${next.title}, in ${title}`,
      angle: next.arc.start,
      isFree: false,
    };
  });
  const inside = ({ arc: { width } }: typeof first) => Math.min(INSIDE, width / 4);
  return [
    {
      id: `before-${first.scene}`,
      spots: [{ before: first.scene }],
      name: `Add a scene before ${first.title}, at the start of ${title}`,
      angle: onCircle(first.arc.start + inside(first)),
      isFree: false,
    },
    ...between,
    {
      id: `after-${last.scene}`,
      spots: [{ after: last.scene }],
      name: `Add a scene after ${last.title}, at the end of ${title}`,
      angle: onCircle(last.arc.start + last.arc.width - inside(last)),
      isFree: false,
    },
  ];
}

/** Half the width of a "+", in pixels. */
export const BUTTON = 12;

/**
 * Where the next unplaced scene goes on the outer track, and beside it the button for a chapter, so
 * far away that neither covers the other. The angles are from the start of the story, and the track
 * is turned by some more. A pixel has so many units of the drawing.
 */
export function placesOnTrack(
  ring: Middles,
  one: string,
  { turn, unit }: { readonly turn: number; readonly unit: number },
): readonly AddPlace[] {
  const at = nextAngle(ring);
  const next = (nextAngle(new Map([...ring, ["unplaced", at]])) - at + 360) % 360;
  const least = (((2 * BUTTON + 2) * unit) / middleOf(TRACK)) * (180 / Math.PI);
  const step = Math.min(Math.max(next, least), 360 - least);
  return [
    {
      id: "unplaced",
      spots: [{ at }],
      name: "Add an unplaced scene",
      angle: onCircle(at + turn),
      isFree: true,
    },
    {
      id: NEW_CHAPTER,
      spots: [],
      name: `Add an unplaced ${one}`,
      angle: onCircle(at + step + turn),
      isFree: true,
    },
  ];
}

/** The place where a scene would land that is dropped at a spot. */
export function placeAt(places: readonly AddPlace[], spot: SceneSpot | null): AddPlace | undefined {
  const wanted = JSON.stringify(spot);
  return places.find(({ spots }) => spots.some((each) => JSON.stringify(each) === wanted));
}
