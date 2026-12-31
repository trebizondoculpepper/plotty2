import picture from "../favicon.svg?raw";

/** How far along the stroke the pencil is in each picture, from 0 to 1. The icon at rest follows. */
const PLACES = [0.1, 0.25, 0.4, 0.55, 0.7, 0.85];
/** How long each of them shows, in milliseconds. */
const EACH = 110;
/** How wide the stroke is, in the units of the icon. It ends at the tip of the pencil. */
const WIDE = 9.5;

/** The icon while the pencil writes its stroke. */
function writing(place: number): string {
  const back = (place - 1) * WIDE;
  return picture
    .replaceAll('class="pencil"', `transform="translate(${back.toFixed(2)})"`)
    .replaceAll('class="stroke"', `pathLength="1" stroke-dasharray="${place} 2"`);
}

/**
 * The pencil on the browser's own tab writes its stroke once, and then rests again. Browsers don't
 * play what moves within an icon, so it is one picture after another. Gives what ends it at once.
 */
export function writeOnce(): () => void {
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  const isStill = document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!link || isStill) return () => {};
  const atRest = link.getAttribute("href") ?? "";
  let timer = 0;
  const rest = () => {
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", rest);
    if (link.getAttribute("href") !== atRest) link.setAttribute("href", atRest);
  };
  const show = (at: number) => {
    if (at === PLACES.length) {
      rest();
      return;
    }
    link.setAttribute("href", `data:image/svg+xml,${encodeURIComponent(writing(PLACES[at]))}`);
    timer = window.setTimeout(() => show(at + 1), EACH);
  };
  // A page that is hidden has slow timers.
  document.addEventListener("visibilitychange", rest);
  show(0);
  return rest;
}
