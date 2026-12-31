/*
 * The guided tours explain each thing once. This device remembers which messages the author has had,
 * whichever story is open. They never go into a story file.
 */
import { keepList, keepSwitch, readList, readSwitch } from "../storage/device.ts";

/** From before the tours, when each message was a tip. Whoever closed one then doesn't get it again. */
const HAD = "tips-closed";
/** Was the first message of the tours. Whoever had that one doesn't get the dialog either. */
export const WELCOME = "welcome";

const listeners = new Set<() => void>();
/** Kept here too, for a browser that keeps nothing. */
let had: readonly string[] | null = null;

/** Whether they show at all. */
const SWITCH = "tours";
let isOn: boolean | null = null;

export function areToursOn(): boolean {
  isOn ??= readSwitch(SWITCH, true);
  return isOn;
}

/** Off, no message shows, and which ones the author has had stays known. */
export function turnTours(on: boolean): void {
  isOn = on;
  keepSwitch(SWITCH, on);
  tell();
}

/** The ids of all messages that the author has read or dismissed. */
export function messagesHad(): readonly string[] {
  had ??= readList(HAD);
  return had;
}

/** They don't come back, and those with any other id still do. */
export function endMessages(ids: readonly string[]): void {
  // Another tab may have ended others.
  keep([...new Set([...readList(HAD), ...messagesHad(), ...ids])]);
}

/** All of them come again. The welcome doesn't, since a browser has it once. */
export function resetTours(): void {
  keep(messagesHad().filter((id) => id === WELCOME));
}

/** Whether this browser has had the welcome. */
export function isWelcomed(): boolean {
  return messagesHad().includes(WELCOME);
}

export function endWelcome(): void {
  endMessages([WELCOME]);
}

export function onToursChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function keep(ids: readonly string[]) {
  had = ids;
  keepList(HAD, ids);
  tell();
}

function tell() {
  for (const listener of listeners) listener();
}
