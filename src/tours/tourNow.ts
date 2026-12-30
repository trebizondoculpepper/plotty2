import { WELCOME, type Message, type Tour } from "./tours.ts";

/** Which message shows, and what is on either side of it. */
export interface TourNow {
  readonly tour: Tour;
  readonly message: Message;
  /** From 1, among the messages that apply now. The welcome is before them, at 0. */
  readonly place: number;
  readonly count: number;
  readonly previous: string | null;
  readonly next: string | null;
}

interface Situation {
  /** The open view. */
  readonly view: string | undefined;
  /** The messages whose target is on the page. */
  readonly present: readonly string[];
  /** Those that the author has had. */
  readonly had: readonly string[];
  /** One that the author went to with "Previous" or "Next", also if it isn't new. */
  readonly wanted: string | null;
}

/** The welcome while it is new and something follows it, or else the message of a tour. Never two at once. */
export function tourNow(tours: readonly Tour[], situation: Situation): TourNow | null {
  const now = messageNow(tours, situation);
  if (!now || situation.had.includes(WELCOME.id)) return now;
  const { tour, message } = now;
  return { tour, message: WELCOME, place: 0, count: now.count, previous: null, next: message.id };
}

/** The first message that applies and is new, or the one that the author went to. */
function messageNow(
  tours: readonly Tour[],
  { view, present, had, wanted }: Situation,
): TourNow | null {
  for (const tour of tours) {
    if (tour.view !== null && tour.view !== view) continue;
    const here = tour.messages.filter(({ id }) => present.includes(id));
    const goal = here.findIndex(({ id }) => id === wanted);
    const at = goal >= 0 ? goal : here.findIndex(({ id }) => !had.includes(id));
    if (at < 0) continue;
    return {
      tour,
      message: here[at],
      place: at + 1,
      count: here.length,
      previous: here[at - 1]?.id ?? null,
      next: here[at + 1]?.id ?? null,
    };
  }
  return null;
}
