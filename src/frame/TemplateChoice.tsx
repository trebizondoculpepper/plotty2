import { useId } from "react";
import { templatesOf, type Template } from "../model/template.ts";
import { count } from "../ui/words.ts";
import styles from "./TemplateChoice.module.css";

interface TemplateChoiceProps {
  readonly templates: readonly Template[];
  /** Null is the completely blank story. */
  readonly chosen: Template | null;
  readonly onChoose: (template: Template | null) => void;
}

/** Cards for the ways that a new story can begin. The arrow keys move between them. */
export function TemplateChoice({ templates, chosen, onChoose }: TemplateChoiceProps) {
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
        description="Nothing but an empty wheel. Make it up as you go."
        isChosen={chosen === null}
        onChoose={() => onChoose(null)}
      />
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
                  description={template.description}
                  template={template}
                  isChosen={template === chosen}
                  onChoose={() => onChoose(template)}
                />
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
  readonly template?: Template;
  readonly isChosen: boolean;
  readonly onChoose: () => void;
}

function Card({ radio, icon, name, description, template, isChosen, onChoose }: CardProps) {
  const id = useId();
  return (
    <div className={styles.card} data-chosen={isChosen}>
      <label>
        <input
          type="radio"
          name={radio}
          checked={isChosen}
          aria-labelledby={`${id}-name`}
          aria-describedby={`${id}-about`}
          onChange={onChoose}
        />
        <span aria-hidden="true" className={styles.icon}>
          {icon}
        </span>
        <span>
          <strong id={`${id}-name`}>{name}</strong>
          <span id={`${id}-about`} className={styles.about}>
            {description}
            {template && ` ${count(template.scenes.length, "beat")}.`}
          </span>
        </span>
      </label>
      {template?.link && (
        <a
          href={template.link}
          target="_blank"
          rel="noreferrer"
          aria-label={`Read more about ${name}`}
        >
          Read more
        </a>
      )}
      {isChosen && template && <Beats template={template} />}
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
