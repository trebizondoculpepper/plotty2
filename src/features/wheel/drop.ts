import type { SceneSpot } from "../../model/sceneOrder.ts";
import { CHAPTER_RING, middle, RING, TRACK, type Arc } from "./geometry.ts";

export interface Drawn {
  readonly scene: string;
  readonly arc: Arc;
}

interface Places {
  /** Every placed scene, clockwise, also those of chapters that don't show. */
  readonly ring: readonly Drawn[];
  readonly track: readonly Drawn[];
  readonly isShown: (scene: string) => boolean;
  /** Where the first scene of the ring goes. */
  readonly chapter: string;
}

/** A little into the hub still counts as the ring. */
const INTO_HUB = 10;
/** So does the space beyond the track for the track. */
const BEYOND = 20;

/** Where scenes land that are dropped at a point of the wheel, seen from its centre. */
export function spotOn(x: number, y: number, places: Places): SceneSpot | null {
  const radius = Math.hypot(x, y);
  const angle = ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;
  if (radius < RING.inner - INTO_HUB || radius > TRACK.outer + BEYOND) return null;

  if (radius > (RING.outer + TRACK.inner) / 2) {
    const beside = places.track.find(({ arc }) => angle < arc.start + arc.width);
    return beside ? sideOf(beside, angle) : { endOf: null };
  }
  const { ring, isShown, chapter } = places;
  if (!ring.some(({ scene }) => isShown(scene))) return { endOf: chapter };
  // The gap at the top belongs to the scenes on both sides of it.
  const beside = ring.find(({ arc }) => angle < arc.start + arc.width) ?? ring[ring.length - 1];
  return isShown(beside.scene) ? sideOf(beside, angle) : null;
}

/**
 * Where a scene lands that is dropped on the wheel of a chapter: at the nearest edge of a wedge.
 * Without a hub, all of the circle counts.
 */
export function spotInChapter(
  x: number,
  y: number,
  ring: readonly Drawn[],
  chapter: string,
): SceneSpot | null {
  if (Math.hypot(x, y) > CHAPTER_RING.outer + BEYOND) return null;
  if (ring.length === 0) return { endOf: chapter };
  const angle = ((Math.atan2(x, -y) * 180) / Math.PI + 360) % 360;
  // How far each begins before this angle. The one that begins last is under it.
  const from = ({ arc }: Drawn) => (angle - arc.start + 720) % 360;
  const beside = ring.reduce((best, one) => (from(one) < from(best) ? one : best));
  return from(beside) < beside.arc.width / 2 ? { before: beside.scene } : { after: beside.scene };
}

function sideOf({ scene, arc }: Drawn, angle: number): SceneSpot {
  return angle < middle(arc) ? { before: scene } : { after: scene };
}
