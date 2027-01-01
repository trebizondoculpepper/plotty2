/*
 * What is written down about one request to a service that makes pictures. It is a closed list: there
 * is no field for the words that were sent, for a key, or for what the service answered. So none of
 * them can get in by mistake. It is kept with the other entries of History, and never leaves the device.
 */

const OPERATIONS = ["picture"] as const;
const OUTCOMES = ["succeeded", "failed", "cancelled"] as const;
const REASONS = ["offline", "refused", "limit", "other"] as const;

/** What was asked for. */
export interface Asked {
  readonly operation: (typeof OPERATIONS)[number];
  /** As OpenRouter names it, such as "openai/gpt-image-1". */
  readonly model: string | null;
  /** How many pictures, and how large each should be, in pixels. */
  readonly count: number | null;
  readonly width: number | null;
  readonly height: number | null;
}

/** What came of it. What the service didn't say is null, and never nought. */
export interface Result {
  readonly outcome: (typeof OUTCOMES)[number];
  /** Only for one that failed. */
  readonly reason: (typeof REASONS)[number] | null;
  /** The number by which the service knows it. */
  readonly request: string | null;
  readonly tokens: number | null;
  /** In US dollars. */
  readonly cost: number | null;
}

/** One try. Trying again is another one, with the next number. */
export interface Attempt extends Asked, Result {
  readonly id: string;
  /** The id of the copy that the story has. */
  readonly story: string;
  /** When it began. */
  readonly at: number;
  /** 1 for the first try. */
  readonly attempt: number;
  /** In milliseconds. */
  readonly took: number;
  /** An error of Plotty has technical details, and what a service says never gets into any. */
  readonly details?: undefined;
}

/** A maker and a name. Neither a sentence nor a key looks like that. */
const MODEL = /^[a-z0-9][a-z0-9.-]{0,40}\/[a-z0-9][a-z0-9.:-]{0,80}$/;
const REQUEST = /^gen-[A-Za-z0-9-]{1,80}$/;

const amount = (value: unknown): number | null =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
const whole = (value: unknown): number | null =>
  Number.isSafeInteger(value) ? amount(value) : null;
const like = (shape: RegExp, value: unknown): string | null =>
  typeof value === "string" && shape.test(value) ? value : null;

/**
 * Takes over these fields alone, and of each only what it can be. Anything else, such as a whole
 * answer that somebody passes along, stays behind.
 */
export function cleanAttempt(found: Attempt): Attempt {
  const outcome = OUTCOMES.find((each) => each === found.outcome) ?? "failed";
  return {
    id: found.id,
    story: found.story,
    at: found.at,
    operation: OPERATIONS.find((each) => each === found.operation) ?? "picture",
    model: like(MODEL, found.model),
    count: whole(found.count),
    width: whole(found.width),
    height: whole(found.height),
    attempt: whole(found.attempt) ?? 1,
    outcome,
    reason:
      outcome === "failed" ? (REASONS.find((each) => each === found.reason) ?? "other") : null,
    request: like(REQUEST, found.request),
    took: amount(found.took) ?? 0,
    tokens: whole(found.tokens),
    cost: amount(found.cost),
  };
}

/** Whether something with an id, a story and a time is one. */
export function isAttempt(value: object): value is Attempt {
  const field = (name: string): unknown => Reflect.get(value, name);
  return (
    OPERATIONS.some((each) => each === field("operation")) &&
    OUTCOMES.some((each) => each === field("outcome")) &&
    (field("outcome") !== "failed" || REASONS.some((each) => each === field("reason"))) &&
    (["attempt", "took"] as const).every((name) => amount(field(name)) !== null) &&
    (["count", "width", "height", "tokens", "cost"] as const).every(
      (name) => field(name) === null || amount(field(name)) !== null,
    ) &&
    (field("model") === null || like(MODEL, field("model")) !== null) &&
    (field("request") === null || like(REQUEST, field("request")) !== null)
  );
}
