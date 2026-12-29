/*
 * Choices that belong to this device and not to the story, such as whether a strip of buttons
 * shows. They never go into a story file.
 */

const PREFIX = "plotty.device.";

/** Whether something is on. A browser that keeps nothing gives what it starts with. */
export function readSwitch(name: string, initial: boolean): boolean {
  try {
    const kept = localStorage.getItem(PREFIX + name);
    return kept === null ? initial : kept === "on";
  } catch {
    return initial;
  }
}

export function keepSwitch(name: string, on: boolean): void {
  try {
    localStorage.setItem(PREFIX + name, on ? "on" : "off");
  } catch {
    // The browser is full or keeps nothing. The choice then lasts until the page closes.
  }
}
