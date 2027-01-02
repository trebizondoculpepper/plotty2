import { TagName } from "../../ui/TagName.tsx";
import { tagColor } from "../../model/tags.ts";
import { useEffect, useEffectEvent, useLayoutEffect, useRef, type ReactNode } from "react";
import { toPlainText } from "../../model/richText.ts";
import { writtenWords } from "../../model/sceneSizes.ts";
import type { Scene, Story } from "../../model/story.ts";
import { sceneTitle } from "../../model/titles.ts";
import { Said } from "../../ui/Said.tsx";
import { ScenePlaces } from "../../ui/ScenePlaces.tsx";
import { sceneOnPage } from "../../ui/sceneOnPage.ts";
import { count } from "../../ui/words.ts";
import {
  beside,
  besideScenes,
  nearestFree,
  wayTo,
  type Box,
  type Card,
  type Point,
} from "./previewPlaces.ts";
import styles from "./ScenePreviews.module.css";
import { previewId, type Previews } from "./usePreviews.ts";
import { Tip } from "../../ui/Tip.tsx";

/** Where a scene touches the edge of its wheel. */
export interface Edge {
  /** In degrees, clockwise from the top. */
  readonly angle: number;
  /** How far from the middle, where 1 is the side of the drawing. */
  readonly radius: number;
}

interface ScenePreviewsProps {
  readonly story: Story;
  readonly previews: Previews;
  /** The scenes that a filter leaves out. */
  readonly faded: ReadonlySet<string>;
  /** Nothing for a scene that isn't part of a drawing. */
  readonly edgeOf: (id: string) => Edge | null;
  /** The chapter, and where in it. */
  readonly placeOf: (scene: Scene) => string;
  readonly children: ReactNode;
}

/** The details of scenes beside their places on a wheel. It goes around the wheel. */
export function ScenePreviews(props: ScenePreviewsProps) {
  const { story, previews, faded, edgeOf, placeOf, children } = props;
  const { shown, pinned, close, areaProps } = previews;
  const area = useRef<HTMLDivElement>(null);
  const sceneOf = (id: string) => story.scenes.find((scene) => scene.id === id);

  const arrange = useEffectEvent(() => {
    const box = area.current?.getBoundingClientRect();
    if (!box) return;
    const view = { width: document.documentElement.clientWidth, height: window.innerHeight };
    const put = (card: HTMLElement, { x, y }: Point) => {
      card.style.left = `${x - box.left}px`;
      card.style.top = `${y - box.top}px`;
    };
    const grips = gripsOnPage();
    const cards: { card: HTMLElement; place: Card }[] = [];
    let pointed: { card: HTMLElement; at: Point; out: Point } | null = null;
    for (const card of area.current?.querySelectorAll<HTMLElement>("[data-details]") ?? []) {
      const id = card.dataset.details ?? "";
      // The same element can show another scene now, or have more room.
      delete card.dataset.short;
      const size = { width: card.offsetWidth, height: card.offsetHeight };
      const { at, out, below } = edgeOnPage(id, edgeOf(id), size.height + 24, view.height);
      if (shown?.at && shown.scene === id) {
        pointed = { card, at: shown.at, out };
      } else cards.push({ card, place: { ...size, at, out, below } });
    }
    const places = besideScenes(
      cards.map(({ place }) => place),
      view.width,
      grips.map(({ box: taken }) => taken),
      box.top,
    );
    cards.forEach(({ card }, i) => put(card, places[i]));
    if (pointed) {
      const others = cards.map(({ place: { width, height } }, i) => ({
        ...places[i],
        width,
        height,
      }));
      put(pointed.card, placeOfPointed(pointed, grips, others, view));
    }
  });
  // Every time, since the wheel can have been turned or changed.
  useLayoutEffect(() => arrange());
  useEffect(() => {
    const listen = () => arrange();
    window.addEventListener("resize", listen);
    // Wheels in one line scroll sideways, under their details.
    window.addEventListener("scroll", listen, true);
    return () => {
      window.removeEventListener("resize", listen);
      window.removeEventListener("scroll", listen, true);
    };
  }, []);

  const now = shown && sceneOf(shown.scene);
  return (
    // oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- the scenes take the keys
    <div ref={area} className={styles.area} {...areaProps}>
      {children}
      {now && (
        <div
          id={previewId(now.id)}
          role="tooltip"
          data-details={now.id}
          data-by={shown.at ? "pointer" : "keys"}
          data-part="preview"
          className={styles.card}
        >
          <Details story={story} scene={now} place={placeOf(now)} />
        </div>
      )}
      {pinned.map((id) => {
        const scene = sceneOf(id);
        if (!scene) return null;
        const title = sceneTitle(scene);
        return (
          // The button in it does the same.
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/click-events-have-key-events
          <section
            key={id}
            aria-label={`Details of ${title}`}
            data-details={id}
            data-part="preview"
            className={styles.card}
            onClick={() => close(id)}
          >
            <Tip>
              <button type="button" aria-label={`Close details of ${title}`}>
                ×
              </button>
            </Tip>
            <Details story={story} scene={scene} place={placeOf(scene)} />
          </section>
        );
      })}
      <ScenePlaces story={story} faded={faded} detailed={pinned} />
      <Said>{previews.said}</Said>
    </div>
  );
}

function Details(props: { readonly story: Story; readonly scene: Scene; readonly place: string }) {
  const { story, scene, place } = props;
  const words = writtenWords(scene);
  const tags = story.tags.flatMap((tag) => {
    const link = scene.tags.find((each) => each.tag === tag.id);
    return link ? [{ tag, words: link.words ?? "" }] : [];
  });
  const precis = toPlainText(scene.precis);
  return (
    <>
      <strong>{sceneTitle(scene)}</strong>
      {precis !== "" && <p className={styles.precis}>{precis}</p>}
      {words > 0 && <p>{count(words, "word")}</p>}
      {tags.length > 0 && (
        <ul>
          {tags.map(({ tag, words: own }) => (
            <li key={tag.id} style={{ borderColor: tagColor(tag) }}>
              <TagName tag={tag} />
              {/* What the stamp for words says, since the wheel may have no room for it. */}
              {own !== "" && `: ${own}`}
            </li>
          ))}
        </ul>
      )}
      <p className={styles.place}>{place}</p>
    </>
  );
}

interface Grip {
  /** Undefined for one that is inside its scene on the page. */
  readonly scene: string | undefined;
  readonly element: Element;
  readonly box: Box;
}

/** What scenes can be dragged by now, with all of the part that takes the pointer. */
function gripsOnPage(): readonly Grip[] {
  return [...document.querySelectorAll<HTMLElement>('[data-grip]:not([data-shown="false"])')].map(
    (element) => ({ scene: element.dataset.scene, element, box: boxOf(element) }),
  );
}

function boxOf(element: Element): Box {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x, y, width, height };
}

/**
 * Where the details of the scene under the pointer stand: beside its grip, or beside the pointer
 * without one. They cover no grip, and don't come between the pointer and the grip.
 */
function placeOfPointed(
  { card, at, out }: { readonly card: HTMLElement; readonly at: Point; readonly out: Point },
  grips: readonly Grip[],
  others: readonly Box[],
  view: { readonly width: number; readonly height: number },
): Point {
  const id = card.dataset.details ?? "";
  const own = grips.find(
    ({ scene, element }) => scene === id || sceneOnPage(id)?.contains(element) === true,
  );
  const around = own?.box ?? { ...at, width: 0, height: 0 };
  const to = { x: around.x + around.width / 2, y: around.y + around.height / 2 };
  // The bar at the top of the page would cover them.
  const top = [...document.querySelectorAll('[data-part="top"]')].map(boxOf);
  const taken = [...grips.map(({ box }) => box), ...others, ...top, ...wayTo(at, to)];
  const find = (height: number) => {
    const size = { width: card.offsetWidth, height: card.offsetHeight };
    return nearestFree(beside(around, out, size, view), size, taken, { ...view, height });
  };
  const whole = find(view.height);
  if (whole) return whole;
  card.dataset.short = "";
  // As a last resort where the page can be scrolled to.
  return find(view.height) ?? find(Infinity) ?? at;
}

/** Where a scene touches the edge of its wheel, in pixels of the window. */
function edgeOnPage(id: string, edge: Edge | null, needed: number, height: number) {
  const scene = sceneOnPage(id);
  const box = (
    scene instanceof SVGElement ? scene.ownerSVGElement : scene
  )?.getBoundingClientRect();
  if (!box) return { at: { x: 0, y: 0 }, out: { x: 0, y: 1 }, below: null };
  const middle = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
  if (!edge) return { at: { x: middle.x, y: box.bottom }, out: { x: 0, y: 1 }, below: null };
  const angle = (edge.angle / 180) * Math.PI;
  const out = { x: Math.sin(angle), y: -Math.cos(angle) };
  const far = (edge.radius * box.width) / 2;
  return {
    at: { x: middle.x + far * out.x, y: middle.y + far * out.y },
    out,
    // Below a large wheel nobody would see it.
    below: box.height + needed <= height ? box.bottom : null,
  };
}
