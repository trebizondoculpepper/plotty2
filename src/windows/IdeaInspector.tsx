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
import type { Idea, IdeaType } from "../model/story.ts";
import { sceneTitle } from "../model/titles.ts";
import { attempt } from "../state/attempt.ts";
import { AddToScene } from "../ui/AddToScene.tsx";
import { ConfirmButton } from "../ui/ConfirmButton.tsx";
import { addToScene, linkDirectly, toScenes, toTag, unlinkDirectly } from "../ui/ideaActions.ts";
import { ideaNames } from "../ui/ideaNames.ts";
import { IdeaTypes } from "../ui/IdeaTypes.tsx";
import { Illustrate } from "../ui/Illustrate.tsx";
import { LinkWindow, type Linking } from "../ui/LinkWindow.tsx";
import { ResolvedIdea } from "../ui/ResolvedIdea.tsx";
import { ownPaint } from "../ui/paint.ts";
import { Pictures } from "../ui/Pictures.tsx";
import { useAfterClosing } from "../ui/useAfterClosing.ts";
import type { ViewProps } from "../view.ts";
import { FloatingWindow, type InspectorPlace } from "./FloatingWindow.tsx";
import styles from "./IdeaInspector.module.css";
import { DirectLinks } from "./DirectLinks.tsx";
import { IdeaLinks } from "./IdeaLinks.tsx";
import { Sketch } from "./Sketch.tsx";
import { StoryLinks } from "./StoryLinks.tsx";
import type { Pen } from "./useDrawing.ts";

interface IdeaInspectorProps extends Pick<
  ViewProps,
  "story" | "change" | "onOpen" | "onOpenChapter" | "onOpenTag" | "onNoteColor"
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

const WIDTH = 480;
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
      name="idea"
      start={{ x: (window.innerWidth - WIDTH) / 2, y: 80, width: WIDTH, height: 640 }}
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
  const { onOpen, onOpenChapter, onOpenTag, onNoteColor, onGoTo, onGone } = props;
  const { id, about } = idea;
  const [news, setNews] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [linking, setLinking] = useState<Linking | null>(null);
  const names = ideaNames(story.ideas);
  const nameOf = (one: string) => names.get(one) ?? "";
  const parts = useRef<HTMLDivElement>(null);
  const afterLinking = useAfterClosing(linking !== null);
  const source = story.scenes.find((scene) => scene.id === about?.scene);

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
      <IdeaTypes
        label="Type"
        type={idea.type}
        onChange={(type) => attempt(story, change, (now) => editIdea(now, id, { type }))}
      />
      <Words
        idea={idea}
        onEdit={(text) => attempt(story, change, (now) => editIdea(now, id, { text }))}
      />
      {about && source && (
        <div className={styles.source}>
          <p>“{about.passage}”</p>
          <button
            type="button"
            title="Show it in the Scene Inspector"
            onClick={() => onOpen(source.id, id)}
          >
            ¶ {sceneTitle(source)}
          </button>
        </div>
      )}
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
        <button type="button" onClick={() => onNoteColor(id)}>
          Colour
        </button>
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
  readonly onEdit: (text: string) => void;
}

/**
 * The words of an idea, which are kept with each key, so that nothing is lost when the author goes
 * to another card. Only an idea without any waits for the first one.
 */
function Words({ idea, onEdit }: WordsProps) {
  const field = useId();
  const [empty, setEmpty] = useState<string | null>(null);
  const [isRefused, setIsRefused] = useState(false);
  return (
    <div className={styles.words}>
      <label htmlFor={field}>Words</label>
      <textarea
        data-first
        id={field}
        rows={5}
        value={empty ?? idea.text}
        aria-invalid={isRefused}
        aria-describedby={isRefused ? `${field}-problem` : undefined}
        onChange={({ target: { value } }) => {
          setIsRefused(false);
          // A note on a passage shows the passage instead.
          const isKept = value.trim() !== "" || idea.about !== null;
          setEmpty(isKept ? null : value);
          if (isKept) onEdit(value);
        }}
        onBlur={() => {
          setIsRefused(empty !== null);
          setEmpty(null);
        }}
      />
      {isRefused && (
        <p role="alert" id={`${field}-problem`}>
          An idea needs words.
        </p>
      )}
    </div>
  );
}
