/** Which of the states that Plotty keeps by itself are still wanted, by their age. */

const HOUR = 60 * 60_000;
const DAY = 24 * HOUR;

/**
 * Gives the times of those that have served: all of the last hour stay, then the last one of each hour
 * for a day, then the last one of each day for 30 days. Hours and days are those of UTC. One that
 * seems to come from the future stays, since the clock of the device can have been set back.
 */
export function outdated(times: readonly number[], now: number): readonly number[] {
  const wanted = new Map<string, number>();
  for (const time of times) {
    const age = now - time;
    if (age >= 30 * DAY) continue;
    const group = groupOf(time, age);
    wanted.set(group, Math.max(time, wanted.get(group) ?? time));
  }
  const kept = new Set(wanted.values());
  return times.filter((time) => !kept.has(time));
}

function groupOf(time: number, age: number): string {
  if (age < HOUR) return `each ${time}`;
  if (age < DAY) return `hour ${Math.floor(time / HOUR)}`;
  return `day ${Math.floor(time / DAY)}`;
}
