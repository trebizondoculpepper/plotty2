/** One message of a guided tour. */
export interface Message {
  /**
   * What this device remembers it by, so it stays the same when the words are mended. A feature that
   * has changed a good deal gets a new one, and then everyone sees its message once more.
   */
  readonly id: string;
  /** What it is about, as a selector. The message applies while that is on the page. */
  readonly target: string;
  readonly words: string;
}

export interface Tour {
  /** The view that it is about, by its id. Null for a window, whose tour goes before that of the view. */
  readonly view: string | null;
  readonly name: string;
  /** In the order in which they show. */
  readonly messages: readonly Message[];
}

export const TOURS: readonly Tour[] = [
  {
    view: null,
    name: "Notes",
    messages: [
      {
        id: "notes-on-several",
        target: "[data-tour='notes'] > :first-child",
        words:
          "Each note is an idea too, and has a card in Ideas. Click a highlight to find its note, or the words of a note to find its passage. With “Link existing idea…” one idea is the note on several.",
      },
    ],
  },
  {
    view: null,
    name: "Jotter",
    messages: [
      {
        id: "jotter-notes",
        target: "[data-window='jotter'] [data-adds-note]",
        words:
          "Each note in the Jotter is an idea of its own now, and is in Ideas too. “Add note” begins another. “Resolve” marks it as done, and “Unlink” takes it off this list and keeps the idea.",
      },
    ],
  },
  {
    view: null,
    name: "Inspectors",
    messages: [
      {
        id: "inspectors",
        target: "[data-inspector]",
        words:
          "Several Inspectors can be open at once. Double-click another scene, or choose “Scene Inspector” in its menu, and it gets one of its own that stays.",
      },
      {
        id: "inspector-docks",
        target: "[data-inspector]:not([hidden]) [data-moves]",
        words:
          "The arrow in the title of an Inspector moves it to the other side of the page, so that two show at once.",
      },
      {
        id: "inspector-float",
        target: "[data-inspector]:not([hidden]) [data-floats]",
        words:
          "“↗” takes an Inspector out of its place at the side, and so does dragging its title. It then lies over the page, and “⇤” and “⇥” put it back.",
      },
      {
        id: "inspector-tabs",
        target: "[data-inspector]:not([hidden]) [data-keeps]",
        words:
          "An Inspector stays with the tab where you opened it, and is there again when you come back. The pin in its title keeps it across tabs.",
      },
      {
        id: "inspector-follow",
        target: "[data-inspector]:not([hidden]) [data-follows]",
        words:
          "With “Follow selection” in its title, an Inspector goes along with what you select: scenes, chapters, tags or ideas. Without it, it stays, so that you can look at one thing beside another.",
      },
      {
        id: "inspector-collapse",
        target: "[data-inspector]:not([hidden]) [data-collapses]",
        words:
          "“–” in the title of an Inspector puts it aside and gives the page its room. “+” brings it back as it was, with what you haven’t saved. In a narrow window Inspectors open below the page.",
      },
    ],
  },
  {
    view: null,
    name: "Undo",
    messages: [
      {
        id: "kept-undo",
        target: "[data-tour='undo']",
        words:
          "Every step can still be undone, also those from before you closed Plotty. “Undo” is in this menu, or press Ctrl+Z, on a Mac ⌘Z. “History” lists what you did.",
      },
    ],
  },
  {
    view: "story",
    name: "Setup",
    messages: [
      {
        id: "save-story",
        target: "[data-tour='save-story']",
        words:
          "“Save story” keeps the story as it is now, and nothing that you change later touches that. It is in the menu too, or press Ctrl+S, on a Mac ⌘S. Autosave goes on beside it.",
      },
    ],
  },
  {
    view: "wheel",
    name: "Wheel",
    messages: [
      {
        id: "track-grip",
        target: "[data-tour='track'] > :first-child",
        words: "Point at or tap a scene on the outer track, then drag its dots onto the wheel.",
      },
      {
        id: "unplaced-chapter",
        target: "[data-add='unplaced-chapter']",
        words:
          "This adds a chapter outside the book, for scenes that belong together but have no place yet. “Move to…” in its menu takes it into the book.",
      },
    ],
  },
  {
    view: "threads",
    name: "Threads",
    messages: [
      {
        id: "thread-scenes",
        target: "[data-scene-row] [data-scene], [data-dot]",
        words:
          "Click a scene to select it; double-click it for the Scene Inspector. Right-click it for what else you can do.",
      },
    ],
  },
  {
    view: "scenes",
    name: "Scenes",
    messages: [
      {
        id: "storyboard",
        target: "[data-storyboard]",
        words:
          "The storyboard shows one scene at a time, in the order of the story. “Next scene” goes on, and a click on a small panel goes straight to its scene.",
      },
    ],
  },
  {
    view: "ideas",
    name: "Ideas",
    messages: [
      {
        id: "idea-inspector",
        target: ".react-flow__node",
        words:
          "Click a card to select it; double-click it for its Idea Inspector, to write, sketch and link. It stands beside the page, so you can go on with the board meanwhile.",
      },
    ],
  },
  {
    view: "tags",
    name: "Tags",
    messages: [
      {
        id: "tag-inspector",
        target: "[data-tag-menu]",
        words:
          "Double-click a tag, or right-click it, for its Tag Inspector: its type, description, names, scenes and notes. It stands beside the page, so you can go on with the list meanwhile.",
      },
    ],
  },
  {
    view: "intensity",
    name: "Intensity",
    messages: [
      {
        id: "points",
        target: "[data-point]",
        words:
          "Drag a point up or down to set its intensity; double-click it for the Scene Inspector.",
      },
    ],
  },
  {
    view: "text",
    name: "Text",
    messages: [
      {
        id: "write-in-text",
        target: "[data-reads] [role='textbox']",
        words:
          "Click below a scene’s title and write its text right here. The tools for bold, lists and notes show while you write.",
      },
      {
        id: "notes-in-text",
        target: "[data-margin-notes] > :first-child",
        words:
          "This is a note on the words with the same number. Click it to write in it, or click the highlighted words to find it. It shows in Ideas too.",
      },
    ],
  },
];
