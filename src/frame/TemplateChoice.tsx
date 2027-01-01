import { useId, useLayoutEffect, useRef, type ReactNode } from "react";
import type { Example } from "../examples.ts";
import { templatesOf, type Template } from "../model/template.ts";
import { count } from "../ui/words.ts";
import styles from "./TemplateChoice.module.css";

/** What a new story begins with. Null is the completely blank story. */
export type Start = Template | Example | null;

interface TemplateChoiceProps {
  readonly templates: readonly Template[];
  readonly examples: readonly Example[];
  readonly chosen: Start;
  readonly onChoose: (start: Start) => void;
  /** The focus goes to the chosen one first. */
  readonly isWanted: boolean;
}

/** Cards for the ways that a new story can begin. The arrow keys move between them. */
export function TemplateChoice({
  templates,
  examples,
  chosen,
  onChoose,
  isWanted,
}: TemplateChoiceProps) {
  const radio = useId();
  const groups = [
    ["Structures", templatesOf(templates, "structure")],
    ["Genres", templatesOf(templates, "genre")],
  ] as const;
  return (
    <div role="radiogroup" aria-label="Start from" className={styles.choice}>
      <Card
        radio={radio}
        icon="⬜"
        name="Completely blank"
        description="A completely empty project with no structure or predefined chapters."
        isChosen={chosen === null}
        onChoose={() => onChoose(null)}
      />
      <fieldset>
        <legend>Example stories</legend>
        {examples.map((example) => (
          <Card
            key={example.name}
            radio={radio}
            icon={example.icon}
            name={example.name}
            description={example.description}
            isChosen={example === chosen}
            isWanted={isWanted && example === chosen}
            onChoose={() => onChoose(example)}
          >
            <Contents example={example} />
          </Card>
        ))}
      </fieldset>
      {groups.map(
        ([name, those]) =>
          those.length > 0 && (
            <fieldset key={name}>
              <legend>{name}</legend>
              {those.map((template) => (
                <Card
                  key={template.name}
                  radio={radio}
                  icon={template.icon}
                  name={template.name}
                  description={`${template.description} ${count(template.scenes.length, "beat")}.`}
                  link={template.link}
                  isChosen={template === chosen}
                  onChoose={() => onChoose(template)}
                >
                  <Beats template={template} />
                </Card>
              ))}
            </fieldset>
          ),
      )}
    </div>
  );
}

interface CardProps {
  readonly radio: string;
  readonly icon: string;
  readonly name: string;
  readonly description: string;
  /** A page elsewhere that explains it. */
  readonly link?: string;
  readonly isChosen: boolean;
  readonly isWanted?: boolean;
  readonly onChoose: () => void;
  /** What shows once it is chosen. */
  readonly children?: ReactNode;
}

function Card(props: CardProps) {
  const {
    radio,
    icon,
    name,
    description,
    link,
    isChosen,
    isWanted = false,
    onChoose,
    children,
  } = props;
  const id = useId();
  const label = useRef<HTMLLabelElement>(null);
  // What showed in the card that was chosen before is gone, and can have taken this one out of sight.
  const wasChosen = useRef(isChosen);
  useLayoutEffect(() => {
    if (isChosen && !wasChosen.current)
      label.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
    wasChosen.current = isChosen;
  }, [isChosen]);
  return (
    <div className={styles.card} data-chosen={isChosen}>
      <label ref={label}>
        <input
          type="radio"
          name={radio}
          checked={isChosen}
          data-focus-first={isWanted || undefined}
          aria-labelledby={`${id}-name`}
          aria-describedby={`${id}-about`}
          onChange={onChoose}
        />
        <span aria-hidden="true" className={styles.icon}>
          {icon}
        </span>
        <span className={styles.words}>
          <strong id={`${id}-name`}>{name}</strong>
          <span id={`${id}-about`} className={styles.about}>
            {description}
          </span>
        </span>
      </label>
      {link && (
        <a href={link} target="_blank" rel="noreferrer" aria-label={`Read more about ${name}`}>
          Read more
        </a>
      )}
      {isChosen && children}
    </div>
  );
}

function Beats({ template }: { readonly template: Template }) {
  const { chapters, scenes, dependsOn, name } = template;
  return (
    <section aria-label={`What ${name} begins with`} className={styles.beats}>
      {dependsOn && (
        <p>
          <strong>What it depends on:</strong> {dependsOn}
        </p>
      )}
      {chapters.map((chapter) => (
        <div key={chapter.title}>
          {chapters.length > 1 && <h3>{chapter.title}</h3>}
          <ol start={scenes.findIndex((beat) => beat.chapter === chapter) + 1}>
            {scenes
              .filter((beat) => beat.chapter === chapter)
              .map((beat) => (
                <li key={beat.title}>
                  <strong>{beat.title}.</strong> {beat.prompt}
                </li>
              ))}
          </ol>
        </div>
      ))}
      <p>This is only a start. You can change all of it.</p>
    </section>
  );
}

function Contents({ example }: { readonly example: Example }) {
  const { chapters, scenes, tags } = example.read();
  const parts = [...chapters, { id: null, title: "Unplaced" }].filter(({ id }) =>
    scenes.some(({ chapter }) => chapter === id),
  );
  return (
    <section aria-label={`What ${example.name} begins with`} className={styles.beats}>
      {parts.map(({ id, title }) => (
        <div key={id}>
          <h3>{title}</h3>
          <ul>
            {scenes
              .filter(({ chapter }) => chapter === id)
              .map((scene) => (
                <li key={scene.id}>{scene.title}</li>
              ))}
          </ul>
        </div>
      ))}
      <h3>Tags</h3>
      <p>{tags.map(({ name }) => name).join(", ")}</p>
    </section>
  );
}
