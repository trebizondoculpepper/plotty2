import { useId } from "react";
import { chapterHeading, chapterWhere } from "../model/chapters.ts";
import { figuresOf, figuresOfStory, WORDS_A_MINUTE, type Figures } from "../model/figures.ts";
import { goalOf, goalOfScene, type Goal } from "../model/goal.ts";
import { allChapters } from "../model/placement.ts";
import { sceneHeading, sceneWhere } from "../model/scenePlace.ts";
import type { Story } from "../model/story.ts";
import { divisionOf } from "../model/storyKind.ts";
import { chapterTitle, sceneTitle, storyTitle } from "../model/titles.ts";
import type { InfoKind } from "../state/inspectors.ts";
import { FloatingWindow, type InspectorPlace } from "./FloatingWindow.tsx";
import { standOf } from "./inspectorPlaces.ts";
import styles from "./InfoWindow.module.css";

interface InfoWindowProps {
  readonly story: Story;
  readonly kind: InfoKind;
  /** Which scene or chapter it is about. */
  readonly id: string | null;
  readonly place: InspectorPlace;
  readonly focusCount: number;
  readonly onClose: () => void;
}

interface Info {
  /** What kind of thing it is, such as "Scene". */
  readonly what: string;
  readonly title: string;
  /** What the window is called by, such as "Chapter 1, Scene 2 — Ash". */
  readonly about: string;
  /** Names and values, in the order in which they show. */
  readonly rows: readonly (readonly [string, string])[];
}

const LIMITS = { min: { width: 240, height: 200 }, max: { width: 700, height: 800 } };

/** How long a scene, a chapter or the story is now. Nothing can be changed here. */
export function InfoWindow({ story, kind, id, place, focusCount, onClose }: InfoWindowProps) {
  const title = useId();
  const info = infoOf(story, kind, id);
  if (!info) return null;
  return (
    <FloatingWindow
      label={`${info.what} info`}
      title={`Info: ${info.title}`}
      about={info.about}
      {...standOf(kind)}
      limits={LIMITS}
      inspector={place}
      focusCount={focusCount}
      onClose={onClose}
    >
      <div className={styles.info}>
        <p>{info.what}</p>
        <h3 id={title}>{info.title}</h3>
        <dl aria-labelledby={title}>
          {info.rows.map(([name, value]) => (
            <div key={name}>
              <dt>{name}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        <small>Reading time is an estimate, at {WORDS_A_MINUTE} words a minute.</small>
      </div>
    </FloatingWindow>
  );
}

function infoOf(story: Story, kind: InfoKind, id: string | null): Info | null {
  if (kind === "story-info") {
    const { unplaced, ...figures } = figuresOfStory(story);
    const title = storyTitle(story);
    const rows = [
      [`${divisionOf(story).One}s`, number(story.chapters.length)],
      ["Scenes", number(figures.scenes)],
      ...lengthRows(figures, goalOf(story)),
      ...(unplaced > 0 ? [["Unplaced scenes", `${number(unplaced)}, not counted`] as const] : []),
    ] as const;
    return { what: "Story", title, about: title, rows };
  }
  if (kind === "chapter-info") {
    const chapter = allChapters(story).find((each) => each.id === id);
    if (!chapter) return null;
    const figures = figuresOf(story.scenes.filter((scene) => scene.chapter === chapter.id));
    const isPlaced = story.chapters.includes(chapter);
    return {
      what: divisionOf(story).One,
      title: chapterTitle(chapter, story),
      about: chapterHeading(story, chapter),
      rows: [
        ["Position", isPlaced ? chapterWhere(story, chapter.id) : "Unplaced"],
        ["Scenes", number(figures.scenes)],
        ...lengthRows(figures, goalOf(chapter)),
      ],
    };
  }
  const scene = story.scenes.find((each) => each.id === id);
  if (!scene) return null;
  return {
    what: "Scene",
    title: sceneTitle(scene),
    about: sceneHeading(story, scene),
    rows: [
      ["Position", sceneWhere(story, scene)],
      ...lengthRows(figuresOf([scene]), goalOfScene(scene)),
    ],
  };
}

const number = (value: number) => value.toLocaleString("en");

const lengthRows = ({ words, characters }: Figures, goal: Goal | null): Info["rows"] => [
  ["Words", number(words)],
  ...(goal?.unit === "words" ? progressRows(words, goal.number) : []),
  ["Characters, with spaces", number(characters)],
  ["Reading time", readingTime(words)],
  // How long it takes on the stage isn't known, so nothing is said of what is left.
  ...(goal?.unit === "minutes"
    ? [["Target", `${amount(goal.number, "minute")} on the stage`] as const]
    : []),
];

function progressRows(words: number, target: number): Info["rows"] {
  const left = target - words;
  return [
    ["Target", amount(target, "word")],
    left < 0
      ? ["Over the target", amount(-left, "word")]
      : ["Left to write", left === 0 ? "None, the target is reached" : amount(left, "word")],
  ];
}

const amount = (value: number, one: string) => `${number(value)} ${one}${value === 1 ? "" : "s"}`;

function readingTime(words: number): string {
  if (words === 0) return "0 minutes";
  const minutes = words / WORDS_A_MINUTE;
  if (minutes < 1) return "less than a minute";
  const whole = Math.round(minutes);
  return `about ${number(whole)} ${whole === 1 ? "minute" : "minutes"}`;
}
