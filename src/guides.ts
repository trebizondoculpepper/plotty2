import type { Guide } from "./guides/guide.ts";
import { FREYTAGS_PYRAMID } from "./guides/freytags-pyramid.ts";
import { HEROINES_JOURNEY } from "./guides/heroines-journey.ts";
import { HEROS_JOURNEY } from "./guides/heros-journey.ts";
import { KISHOTENKETSU } from "./guides/kishotenketsu.ts";
import { MONOMYTH } from "./guides/monomyth.ts";
import { SAVE_THE_CAT } from "./guides/save-the-cat.ts";
import { SEVEN_POINTS } from "./guides/seven-points.ts";
import { STORY_CIRCLE } from "./guides/story-circle.ts";
import { STORY_SPINE } from "./guides/story-spine.ts";
import { THREE_ACTS } from "./guides/three-acts.ts";
import type { GuideId } from "./model/guide.ts";

/** Every guide, each of which has a file of its own. The list that authors see is in the order of GUIDE_IDS. */
export const GUIDES: Readonly<Record<GuideId, Guide>> = {
  "story-circle": STORY_CIRCLE,
  "heros-journey": HEROS_JOURNEY,
  "story-spine": STORY_SPINE,
  "heroines-journey": HEROINES_JOURNEY,
  "three-acts": THREE_ACTS,
  "freytags-pyramid": FREYTAGS_PYRAMID,
  "save-the-cat": SAVE_THE_CAT,
  "seven-points": SEVEN_POINTS,
  kishotenketsu: KISHOTENKETSU,
  monomyth: MONOMYTH,
};
