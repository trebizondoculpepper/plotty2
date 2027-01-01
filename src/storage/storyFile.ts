/*
 * The types of a story file, which an editor shows for the name "plotty". A new field of the
 * story gets its place here, in writeStory.ts and in the specification.
 */

/** Text with the formatting that Plotty allows, as HTML. */
type RichText = string;

/** Such as "#d8eed8". */
type Color = `#${string}`;

export interface Story {
  format: 2;
  title: string;
  /** A novel when left out. A play has acts where a novel has chapters. */
  kind?: "novel" | "play";
  /** How many words it is meant to have. */
  target?: number;
  /** Or how many minutes it is meant to take on the stage. Never both, here, in a chapter or a scene. */
  minutes?: number;
  /** What happens in the story as a whole. */
  synopsis?: RichText;
  /** Those of the book, at least one, in their order. */
  chapters: Chapter[];
  /** Those that the author keeps outside the book, in their order. */
  unplacedChapters?: Chapter[];
  tags?: Tag[];
  /** In story order. Those of unplaced chapters come later, and those without a chapter last. */
  scenes?: Scene[];
  ideas?: Idea[];
  /** In the order in which they were made. */
  links?: Link[];
  /** In the order in which they were added. */
  pictures?: Picture[];
  /** Those that stand for their scene, at most one for each scene. */
  scenePictures?: Picture[];
  /**
   * On the whole book. Only an older file has this, here, in a chapter and in a scene. It is read as
   * an idea that belongs to the book, chapter or scene.
   */
  notes?: RichText;
  /** The words of the Story Circle when left out. */
  hub?: Hub;
  /** The guide in the middle of the wheel. It is off when left out. */
  guide?:
    | "story-circle"
    | "heros-journey"
    | "story-spine"
    | "heroines-journey"
    | "three-acts"
    | "freytags-pyramid"
    | "save-the-cat"
    | "seven-points"
    | "kishotenketsu"
    | "monomyth";
}

export interface Chapter {
  title: string;
  color?: Color;
  target?: number;
  minutes?: number;
  /** Only in an older file. */
  notes?: RichText;
}

export interface Tag {
  /** No two tags have the same name. */
  name: string;
  type:
    | "location"
    | "character"
    | "thing"
    | "macguffin"
    | "scenario"
    | "premise"
    | "detail"
    | "theme"
    | "emotion"
    | "event"
    | "relationship"
    | "utility"
    | "unknown";
  /** Which of the six stamps it is, whatever its name. At most one tag each. "words" is the one with words. */
  stamp?: "question" | "fix" | "keep" | "star" | "rewrite" | "words";
  /** One symbol, or "" for none. That of its type when left out. */
  icon?: string;
  description?: RichText;
  /** That of its type when left out. */
  color?: Color;
  otherNames?: string[];
  notes?: string;
}

export interface Scene {
  /** A scene without one is unplaced too. */
  chapter?: Chapter;
  title: string;
  prompt?: string;
  /** One by its place when left out. */
  color?: Color;
  precis?: RichText;
  text?: RichText;
  /** Only in an older file. */
  notes?: RichText;
  tags?: TagLink[];
  /**
   * Only in an older file, one of each kind at most. Each is read as a link to the tag that is this
   * stamp, which the story gets if it has none.
   */
  stamps?: Stamp[];
  /** 1 is minor, 2 standard, 3 major and 4 pivotal. 2 when left out. */
  importance?: 1 | 2 | 3 | 4;
  /** How many words the text is meant to have. */
  target?: number;
  minutes?: number;
  /**
   * Where an unplaced scene stands on the outer track of the wheel: the degrees from the start of the
   * story to its middle, clockwise. The next free place when left out.
   */
  angle?: number;
}

/** Something to fix, a tick and a rewrite are "fix", "keep" and "rewrite". */
type Stamp = "question" | "fix" | "keep" | "star" | "rewrite" | { words: string };

export interface TagLink {
  tag: Tag;
  /** From -5 to 5 in steps of 0.5. 1 when left out. */
  intensity?: number;
  /** What the tag does in the scene, such as "fired". */
  role?: string;
  /** What the stamp "words" says on this scene. No other tag has any. */
  words?: string;
}

export interface Idea {
  /** One of a tag. An idea is never a stamp. */
  type: Exclude<Tag["type"], "utility">;
  /** The words, without their formatting. */
  text: string;
  /** The same words with their formatting, if they have any. These are the ones that count. */
  formatted?: RichText;
  /** Where its card lies on the board, in whole pixels. The next free place when left out. */
  x?: number;
  y?: number;
  /** Only for one that the author hasn't put on the board yet. It has no x and y. */
  unplaced?: true;
  /** Only for one that is resolved. On the board when left out. */
  where?: "retired";
  /** Why it is resolved, such as "Merged". */
  reason?: string;
  /** That of its type when left out. */
  color?: Color;
  /** Its sketch: strokes as text, as the specification of Ideas describes. */
  drawing?: string;
  /** Those that it became aren't here too. */
  tags?: Tag[];
  became?: (Scene | Tag)[];
  /** What the author linked it to. A link to a scene is none to its chapter. */
  belongsTo?: (Scene | Chapter | "book")[];
  /** For a note on a passage, or on several. */
  about?: About | About[];
}

/** A passage that an idea is a note on. */
export interface About {
  scene: Scene;
  passage: string;
  /** Only when the note is a source: the words of the passage when they were last checked. */
  checked?: string;
  /** The name of its highlight, where that isn't the name of the idea. */
  mark?: string;
}

/** A line between two ideas. It has no direction, and two ideas have one at most. */
export interface Link {
  between: [Idea, Idea];
  /** A few words on the line. */
  label?: string;
}

/** An illustration of something in the story. */
export interface Picture {
  of: Scene | Chapter | Tag | Idea;
  /** What the author calls it, to tell it from the others. */
  name?: string;
  /** The description that it was made from, as it was then. */
  source?: string;
  /** What can be seen in it, for someone who can't see it. */
  shows?: string;
  /** The image itself, such as "data:image/webp;base64,UklGR…". AVIF, JPEG and PNG work too. */
  image: string;
}

export interface Hub {
  /** Eight words, clockwise from the top. */
  inner: string[];
  /** Four words, clockwise from the top right. */
  middle: string[];
  /** Four words, clockwise from the top. */
  outer: string[];
  hidden?: ("inner" | "middle" | "outer")[];
}
