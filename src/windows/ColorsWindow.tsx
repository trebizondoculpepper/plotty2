import { useEditorState } from "@tiptap/react";
import { useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import type { ColoredField } from "../editor/coloring.ts";
import { Tabs } from "../frame/Tabs.tsx";
import { recolor, type Colored } from "../model/recolor.ts";
import type { Color, Story } from "../model/story.ts";
import { chapterTitle, ideaWords, sceneTitle } from "../model/titles.ts";
import { attempt } from "../state/attempt.ts";
import { textOn } from "../theme/colors.ts";
import {
  HIGHLIGHT_COLORS,
  NAMED_TEXT_COLORS,
  PALE_COLORS,
  swatchName,
  TEXT_COLORS,
  type Table,
} from "../theme/palettes.ts";
import { count } from "../ui/words.ts";
import type { ViewProps } from "../view.ts";
import styles from "./ColorsWindow.module.css";
import { FloatingWindow } from "./FloatingWindow.tsx";
import type { Coloring, ColorTab } from "./useColoring.ts";
import { divisionOf } from "../model/storyKind.ts";

interface ColorsWindowProps extends Pick<ViewProps, "story" | "change"> {
  readonly coloring: Coloring;
}

const SIZE = { width: 380, height: 400 };
const LIMITS = { min: { width: 320, height: 200 }, max: { width: 640, height: 700 } };
const PANEL = "colours-panel";
const TAB = "colours-";

const isOnText = (tab: ColorTab) => tab === "text" || tab === "highlight";

/** Every colour that an author can give to something in the story. */
export function ColorsWindow({ story, change, coloring }: ColorsWindowProps) {
  const { tab, setTab, field, isAboutIdeas, focusCount } = coloring;
  const [start] = useState(() => ({ ...SIZE, x: window.innerWidth - SIZE.width - 24, y: 120 }));
  const tabs: readonly { readonly id: ColorTab; readonly name: string }[] = [
    { id: "scene", name: isAboutIdeas ? "Idea" : "Scene" },
    { id: "chapter", name: divisionOf(story).One },
    { id: "text", name: "Text" },
    { id: "highlight", name: "Highlight" },
  ];
  return (
    <FloatingWindow
      label="Colours"
      title="COLOURS"
      name="colours"
      start={start}
      limits={LIMITS}
      focusCount={focusCount}
      onClose={coloring.close}
    >
      {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions -- only keeps the focus */}
      <div
        className={styles.colors}
        // Otherwise a click would take the focus from the text, and its words would look forgotten.
        onMouseDown={(event: MouseEvent) => {
          if (field !== null) event.preventDefault();
        }}
      >
        <Tabs
          label="What to colour"
          tabs={tabs.map(({ id, name }) => ({ id: TAB + id, name }))}
          open={TAB + tab}
          panel={PANEL}
          onOpen={(id) => {
            const next = tabs.find((each) => TAB + each.id === id);
            if (next) setTab(next.id);
          }}
        />
        <div role="tabpanel" id={PANEL} aria-labelledby={`tab-${TAB}${tab}`}>
          {isOnText(tab) ? (
            field && (tab === "text" || field.hasHighlights) ? (
              <TextColors field={field} isHighlight={tab === "highlight"} />
            ) : (
              <NoWords isHighlight={tab === "highlight"} />
            )
          ) : (
            <ThingColors
              key={tab}
              story={story}
              change={change}
              {...(tab === "chapter"
                ? { part: "chapters", ids: coloring.chapters }
                : {
                    part: isAboutIdeas ? "ideas" : "scenes",
                    ids: coloring.things,
                  })}
            />
          )}
        </div>
      </div>
    </FloatingWindow>
  );
}

const hintsOf = ({ a }: ReturnType<typeof divisionOf>): Readonly<Record<Colored, string>> => ({
  scenes: "Click a scene to choose what to recolour",
  ideas: "Click an idea to choose what to recolour",
  chapters: `Choose ${a} tab, or press ${a}’s colour square in Scenes`,
});

interface ThingColorsProps extends Pick<ViewProps, "story" | "change"> {
  readonly part: Colored;
  readonly ids: readonly string[];
}

/** The colours for scenes, chapters or ideas. */
function ThingColors({ story, change, part, ids }: ThingColorsProps) {
  const division = divisionOf(story);
  const things = colored(story, part).filter(({ id }) => ids.includes(id));
  const names = {
    scenes: things.length === 1 ? things[0].name : count(things.length, "scene"),
    chapters: things.length === 1 ? things[0].name : count(things.length, division.one),
    ideas: count(things.length, "idea"),
  };
  const [first] = things;
  const isSame = things.every(({ color }) => color === first.color);
  return (
    <Palette
      heading={things.length === 0 ? hintsOf(division)[part] : `Recolouring: ${names[part]}`}
      none={part === "chapters" ? "No colour" : "Automatic colour"}
      table={PALE_COLORS}
      isOff={things.length === 0}
      color={things.length > 0 && isSame ? first.color : undefined}
      onPick={(color) =>
        attempt(story, change, (now) =>
          recolor(
            now,
            part,
            things.map(({ id }) => id),
            color,
          ),
        )
      }
    />
  );
}

function colored(story: Story, part: Colored) {
  if (part === "scenes") {
    return story.scenes.map((scene) => ({ ...scene, name: sceneTitle(scene) }));
  }
  if (part === "chapters") {
    return story.chapters.map((chapter) => ({ ...chapter, name: chapterTitle(chapter, story) }));
  }
  return story.ideas.map((idea) => ({ ...idea, name: ideaWords(idea) }));
}

const TEXT = { none: "Default", table: TEXT_COLORS, named: NAMED_TEXT_COLORS.slice(1) };
const HIGHLIGHT = { none: "No highlight", table: HIGHLIGHT_COLORS };

function NoWords({ isHighlight }: { readonly isHighlight: boolean }) {
  return (
    <Palette
      {...(isHighlight ? HIGHLIGHT : TEXT)}
      heading={
        isHighlight
          ? "Select words in a main text to highlight them"
          : "Select words to choose what to recolour"
      }
      isOff
      color={undefined}
      onPick={() => {}}
    />
  );
}

interface TextColorsProps {
  readonly field: ColoredField;
  readonly isHighlight: boolean;
}

/** The colours for the words that are selected in a text, or for what is behind them. */
function TextColors({ field: { editor }, isHighlight }: TextColorsProps) {
  const now = useEditorState({
    editor,
    selector: () => {
      if (editor.isDestroyed) return { hasWords: false, color: undefined };
      const name = isHighlight ? "backgroundColor" : "color";
      const marked: unknown = editor.getAttributes("textStyle")[name];
      const color = typeof marked === "string" && marked !== "" ? marked : null;
      const isWhole = color === null || editor.isActive("textStyle", { [name]: color });
      return { hasWords: !editor.state.selection.empty, color: isWhole ? color : undefined };
    },
  });
  if (!now.hasWords) return <NoWords isHighlight={isHighlight} />;
  return (
    <Palette
      {...(isHighlight ? HIGHLIGHT : TEXT)}
      heading={isHighlight ? "Highlighting: selected text" : "Recolouring: selected text"}
      isOff={false}
      color={now.color}
      onPick={(color) => {
        const { commands } = editor;
        if (isHighlight && color === null) commands.unsetBackgroundColor();
        else if (isHighlight) commands.setBackgroundColor(color ?? "");
        else if (color === null) commands.unsetColor();
        else commands.setColor(color);
      }}
    />
  );
}

interface PaletteProps {
  /** Says what a click will change, or what to do first. */
  readonly heading: string;
  /** The words for no colour. */
  readonly none: string;
  readonly named?: readonly { readonly name: string; readonly color: Color }[];
  readonly table: Table;
  /** The one that is on. Null is no colour, and undefined is several. */
  readonly color: string | null | undefined;
  readonly isOff: boolean;
  readonly onPick: (color: Color | null) => void;
}

/** The colours to choose from. `Tab` reaches one in the table, and the arrow keys the others. */
function Palette({ heading, none, named = [], table, color, isOff, onPick }: PaletteProps) {
  const area = useRef<HTMLFieldSetElement>(null);
  const [reached, setReached] = useState<number | null>(null);
  const all = table.flat();
  const columns = table[0].length;
  const stop =
    reached ??
    Math.max(
      0,
      all.findIndex((each) => each === color),
    );
  const pick = (next: Color | null) => {
    if (!isOff) onPick(next === color ? null : next);
  };

  function onKeyDown(event: KeyboardEvent) {
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
    const by = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -columns,
      ArrowDown: columns,
      Home: -(stop % columns),
      End: columns - 1 - (stop % columns),
    }[event.key];
    if (by === undefined) return;
    event.preventDefault();
    if (all[stop + by] === undefined) return;
    setReached(stop + by);
    area.current?.querySelectorAll("button")[stop + by]?.focus();
  }

  const swatch = (name: string, each: Color) => ({
    type: "button" as const,
    "aria-label": name,
    title: name,
    "aria-pressed": each === color,
    "aria-disabled": isOff,
    style: { background: each, color: textOn(each) },
    onClick: () => pick(each),
    children: each === color ? "✓" : null,
  });
  return (
    <div className={styles.palette}>
      <output>{heading}</output>
      <div className={styles.named}>
        <button
          type="button"
          data-first
          aria-pressed={color === null}
          aria-disabled={isOff}
          onClick={() => pick(null)}
        >
          {none}
        </button>
        {named.map(({ name, color: each }) => (
          // oxlint-disable-next-line react/button-has-type -- it is in the properties
          <button key={name} {...swatch(name, each)} />
        ))}
      </div>
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- its buttons take the keys */}
      <fieldset ref={area} aria-label="More colours" className={styles.table} onKeyDown={onKeyDown}>
        {all.map((each, i) => (
          // oxlint-disable-next-line react/button-has-type -- it is in the properties
          <button
            key={each}
            {...swatch(swatchName(i % columns, Math.floor(i / columns), table), each)}
            tabIndex={i === stop ? 0 : -1}
            onFocus={() => setReached(i)}
          />
        ))}
      </fieldset>
    </div>
  );
}
