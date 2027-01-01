import { useId, useRef, useState } from "react";
import { addLinkedIdea, labelLink, linkIdeas, unlinkIdeas } from "../model/ideaLinks.ts";
import {
  addStroke,
  deleteIdea,
  editIdea,
  eraseStrokes,
  reopenIdea,
  resolveIdeas,
  tagIdea,
  unlinkFromStory,
} from "../model/ideas.ts";
import { RichTextEditor } from "../editor/RichTextEditor.tsx";
import type { Idea, IdeaType, RichText } from "../model/story.ts";
import { attempt } from "../state/attempt.ts";
import { AddToScene } from "../ui/AddToScene.tsx";
import { ConfirmButton } from "../ui/ConfirmButton.tsx";
import {
  addToScene,
  linkDirectly,
  toScenes,
  toTag,
  unlinkDirectly,
  unlinkFromPassage,
} from "../ui/ideaActions.ts";
import { ideaNames } from "../ui/ideaNames.ts";
import { TypeChoice } from "../ui/TypeChoice.tsx";
import { IDEA_TYPE_IDS } from "../model/tagTypes.ts";
import { Illustrate } from "../ui/Illustrate.tsx";
import { LinkWindow, type Linking } from "../ui/LinkWindow.tsx";
import { ResolvedIdea } from "../ui/ResolvedIdea.tsx";
import { ownPaint } from "../ui/paint.ts";
import { Pictures } from "../ui/Pictures.tsx";
import { useAfterClosing } from "../ui/useAfterClosing.ts";
import type { ViewProps } from "../view.ts";
import { FloatingWindow, type InspectorPlace } from "./FloatingWindow.tsx";
import { standOf } from "./inspectorPlaces.ts";
import styles from "./IdeaInspector.module.css";
import { DirectLinks } from "./DirectLinks.tsx";
import { PartColor } from "../ui/PartColor.tsx";
import { IdeaLinks } from "./IdeaLinks.tsx";
import { IdeaPassages } from "./IdeaPassages.tsx";
import { Sketch } from "./Sketch.tsx";
import { StoryLinks } from "./StoryLinks.tsx";
import type { Pen } from "./useDrawing.ts";

interface IdeaInspectorProps extends Pick<
  ViewProps,
  "story" | "change" | "onOpen" | "onOpenChapter" | "onOpenTag"
> {
  readonly idea: Idea;
  readonly place: InspectorPlace;
  readonly focusCount: number;
  /** The type of the next idea, which a linked one gets too. */
  readonly nextType: IdeaType;
  /** A linked idea was made, whose card may be out of sight. */
  readonly onMade: (idea: string) => void;
  /** Goes to the card of another idea. */
  readonly onGoTo: (idea: string) => void;
  readonly onClose: () => void;
  /** The idea has left the board. Gets the words that say it. */
  readonly onGone: (words: string) => void;
  /** A resolved idea is back on the board. Gets the words that say it. */
  readonly onReopened: (words: string) => void;
}

const LIMITS = { min: { width: 320, height: 160 }, max: { width: 1000, height: 1000 } };
const FIRST_PEN: Pen = { tool: "pen", ink: 0, fingerDraws: false };

/** Everything about one idea, over any view: its words, its sketch, and what it is linked to. */
export function IdeaInspector(all: IdeaInspectorProps) {
  const { place, focusCount, onClose, onReopened, ...props } = all;
  const { story, change, idea } = props;
  const [pen, setPen] = useState(FIRST_PEN);
  const name = ideaNames(story.ideas).get(idea.id) ?? "";
  return (
    <FloatingWindow
      label="Idea Inspector"
      title={name}
      about={name}
      inspector={place}
      {...standOf("idea")}
      limits={LIMITS}
      focusCount={focusCount}
      onClose={onClose}
      paint={ownPaint(idea.color)}
    >
      {/* Another idea begins afresh, and the pen stays the same. */}
      {idea.where === "retired" ? (
        <div className={styles.resolved}>
          <p>This idea is resolved. Reopen it to change it.</p>
          <ResolvedIdea idea={idea} name={name} />
          <button
            type="button"
            onClick={() => {
              const done = attempt(story, change, (now) => reopenIdea(now, idea.id));
              if (done.ok) onReopened(`${name} reopened.`);
            }}
          >
            Reopen
          </button>
        </div>
      ) : (
        <IdeaParts key={idea.id} {...props} pen={pen} onPen={setPen} />
      )}
    </FloatingWindow>
  );
}

interface IdeaPartsProps extends Omit<
  IdeaInspectorProps,
  "place" | "focusCount" | "onClose" | "onReopened"
> {
  readonly pen: Pen;
  readonly onPen: (pen: Pen) => void;
}

function IdeaParts(props: IdeaPartsProps) {
  const { story, change, idea, nextType, onMade, pen, onPen } = props;
  const { onOpen, onOpenChapter, onOpenTag, onGoTo, onGone } = props;
  const { id } = idea;
  const [news, setNews] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [linking, setLinking] = useState<Linking | null>(null);
  const names = ideaNames(story.ideas);
  const nameOf = (one: string) => names.get(one) ?? "";
  const parts = useRef<HTMLDivElement>(null);
  const afterLinking = useAfterClosing(linking !== null);

  function closeLinking() {
    afterLinking(() => {
      // What opened the window can be gone, with the link or because nothing is left to link to.
      if (document.activeElement !== document.body) return;
      parts.current?.querySelector<HTMLElement>("[data-new-linked]")?.focus();
    });
    setLinking(null);
  }

  /** Says what was done, unless it was refused. */
  const tell = (words: string | null) => {
    if (words !== null) setNews(words);
  };

  return (
    <div ref={parts} className={styles.parts}>
      <TypeChoice
        label="Type"
        types={IDEA_TYPE_IDS}
        type={idea.type}
        onChoose={(type) => attempt(story, change, (now) => editIdea(now, id, { type }))}
      />
      <Words
        idea={idea}
        onEdit={(text) => attempt(story, change, (now) => editIdea(now, id, { text }))}
      />
      <IdeaPassages
        story={story}
        idea={idea}
        onOpen={onOpen}
        onUnlink={(passage, words) => {
          if (unlinkFromPassage(story, change, passage))
            setNews(`${words} is unlinked. The idea stays.`);
        }}
        focusElsewhere={() => parts.current?.querySelector<HTMLElement>("[data-first]")?.focus()}
      />
      <div className={styles.row}>
        <button type="button" onClick={() => tell(toScenes(story, change, [id]))}>
          Promote to scene
        </button>
        <button type="button" onClick={() => tell(toTag(story, change, id))}>
          Promote to tag
        </button>
        {story.scenes.length > 0 && (
          <button type="button" onClick={() => setIsAdding(true)}>
            Add to scene…
          </button>
        )}
        <Illustrate story={story} change={change} of={id} />
      </div>
      <output className={styles.news}>{news}</output>
      <IdeaLinks story={story} idea={idea} names={names} onLink={setLinking} onGoTo={onGoTo} />
      <DirectLinks
        story={story}
        idea={idea}
        name={nameOf(id)}
        onOpenScene={onOpen}
        onOpenChapter={onOpenChapter}
        onLink={({ kind, id: thing }, words) => {
          const isDone = linkDirectly(story, change, id, { kind, id: thing });
          if (isDone) setNews(`${nameOf(id)} is linked to ${words}.`);
          return isDone;
        }}
        onUnlink={({ id: thing }, words) => {
          if (!unlinkDirectly(story, change, id, thing)) return;
          setNews(`${nameOf(id)} is no longer linked directly to ${words}.`);
        }}
      />
      <StoryLinks
        story={story}
        idea={idea}
        onOpen={onOpen}
        onOpenTag={onOpenTag}
        onTag={(tag) => {
          if (!attempt(story, change, (now) => tagIdea(now, id, tag)).ok) return;
          setNews(`${nameOf(id)} has the tag ${story.tags.find((each) => each.id === tag)?.name}.`);
        }}
        onUnlink={(link, name) => {
          if (!attempt(story, change, (now) => unlinkFromStory(now, id, link)).ok) return;
          setNews(`${nameOf(id)} is no longer linked to ${name}.`);
        }}
      />
      <Sketch
        idea={idea}
        pen={pen}
        onPen={onPen}
        onStroke={(stroke) => attempt(story, change, (now) => addStroke(now, id, stroke)).ok}
        onErase={(which) => attempt(story, change, (now) => eraseStrokes(now, id, which))}
      />
      <Pictures heading="h3" story={story} change={change} of={id} />
      <div className={styles.row}>
        <PartColor {...{ story, change }} part="ideas" ids={[id]}>
          Colour
        </PartColor>
        <button
          type="button"
          onClick={() => {
            const done = attempt(story, change, (now) => resolveIdeas(now, [id]));
            if (done.ok) onGone(`${nameOf(id)} resolved.`);
          }}
        >
          Resolve
        </button>
        <ConfirmButton
          label="Delete"
          question="Sure?"
          asks="Delete this idea?"
          onConfirm={() => {
            const done = attempt(story, change, (now) => deleteIdea(now, id));
            if (done.ok) onGone(`${nameOf(id)} deleted. Undo brings it back.`);
          }}
        />
      </div>
      {isAdding && (
        <AddToScene
          story={story}
          idea={idea}
          onAdd={(scene) => {
            tell(addToScene(story, change, scene, [id]));
            setIsAdding(false);
          }}
          onClose={() => setIsAdding(false)}
        />
      )}
      {linking && (
        <LinkWindow
          story={story}
          names={names}
          linking={linking}
          onNew={(from, text, label) => {
            const words = { text, label, type: nextType };
            const done = attempt(story, change, (now) => addLinkedIdea(now, from, words));
            if (done.ok) {
              onMade(done.thing.id);
              setNews(`Linked idea added: ${ideaNames(done.story.ideas).get(done.thing.id)}`);
            }
            closeLinking();
          }}
          onLink={(between, label) => {
            const done = attempt(story, change, (now) => linkIdeas(now, between, label));
            if (done.ok) setNews(`Linked: ${between.map(nameOf).join(" and ")}`);
            closeLinking();
          }}
          onLabel={(between, label) => {
            attempt(story, change, (now) => labelLink(now, between, label));
            setNews("Link saved.");
            closeLinking();
          }}
          onDelete={(between) => {
            attempt(story, change, (now) => unlinkIdeas(now, between));
            setNews("Link deleted.");
            closeLinking();
          }}
          onClose={() => closeLinking()}
        />
      )}
    </div>
  );
}

interface WordsProps {
  readonly idea: Idea;
  readonly onEdit: (text: RichText) => void;
}

/**
 * The words of an idea, which are kept with each key, so that nothing is lost when the author goes
 * to another card. Only an idea without any waits for the first one.
 */
function Words({ idea, onEdit }: WordsProps) {
  const problem = useId();
  const [isEmpty, setIsEmpty] = useState(false);
  const [isRefused, setIsRefused] = useState(false);
  return (
    <div
      className={styles.words}
      // Without words it isn't in the story yet, and its own Undo brings them back.
      data-draft={isEmpty || undefined}
      onBlur={({ currentTarget, relatedTarget }) => {
        // To the tools of the text, and back.
        if (currentTarget.contains(relatedTarget)) return;
        setIsRefused(isEmpty);
        setIsEmpty(false);
      }}
    >
      <span aria-hidden="true">Words</span>
      <RichTextEditor
        label="Words"
        size="note"
        isFirst
        problem={isRefused ? problem : undefined}
        value={isEmpty ? "" : idea.text}
        onChange={(text) => {
          setIsRefused(false);
          // A note on a passage shows the passage instead.
          const isKept = text !== "" || idea.passages.length > 0;
          setIsEmpty(!isKept);
          if (isKept) onEdit(text);
        }}
      />
      {isRefused && (
        <p role="alert" id={problem}>
          An idea needs words.
        </p>
      )}
    </div>
  );
}
