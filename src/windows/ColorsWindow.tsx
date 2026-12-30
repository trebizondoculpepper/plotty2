import { allChapters } from "../model/placement.ts";
import { useEditorState } from "@tiptap/react";
import { useState, type MouseEvent } from "react";
import type { ColoredField } from "../editor/coloring.ts";
import { Tabs } from "../frame/Tabs.tsx";
import { recolor, sharedColor, type Colored } from "../model/recolor.ts";
import type { Story } from "../model/story.ts";
import { chapterTitle, ideaWords, sceneTitle } from "../model/titles.ts";
import { attempt } from "../state/attempt.ts";
import { HIGHLIGHT_COLORS, LABELS, NAMED_TEXT_COLORS, TEXT_COLORS } from "../theme/palettes.ts";
import { Palette } from "../ui/Palette.tsx";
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
  // Below the gear of the wheel, which an author uses while it is open.
  const [start] = useState(() => ({ ...SIZE, x: window.innerWidth - SIZE.width - 24, y: 156 }));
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
  chapters: `Choose ${a}, or press ${a}’s colour square in Scenes`,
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
  return (
    <Palette
      heading={things.length === 0 ? hintsOf(division)[part] : `Recolouring: ${names[part]}`}
      none={part === "chapters" ? "No colour" : "Automatic colour"}
      table={LABELS}
      label="Colour labels"
      isOff={things.length === 0}
      color={sharedColor(things)}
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
    return allChapters(story).map((chapter) => ({
      ...chapter,
      name: chapterTitle(chapter, story),
    }));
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
