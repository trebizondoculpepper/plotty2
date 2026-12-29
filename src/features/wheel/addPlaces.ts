import type { SceneSpot } from "../../model/sceneOrder.ts";
import { middle, onCircle, type Arc } from "./geometry.ts";

/** A place on a wheel where a scene can be added. */
export interface AddPlace {
  /** The same as long as what is beside it stays. */
  readonly id: string;
  /** What puts a scene there. The two sides of a border between scenes are one place. */
  readonly spots: readonly [SceneSpot, ...SceneSpot[]];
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

/** After the last scene on the outer track. */
export function placeOnTrack(track: readonly { readonly arc: Arc }[]): AddPlace {
  const last = track.at(-1)?.arc;
  return {
    id: "unplaced",
    spots: [{ endOf: null }],
    name: "Add an unplaced scene",
    angle: last ? last.start + last.width + 6 : 6,
    isFree: true,
  };
}

/** The place where a scene would land that is dropped at a spot. */
export function placeAt(places: readonly AddPlace[], spot: SceneSpot | null): AddPlace | undefined {
  const wanted = JSON.stringify(spot);
  return places.find(({ spots }) => spots.some((each) => JSON.stringify(each) === wanted));
}
