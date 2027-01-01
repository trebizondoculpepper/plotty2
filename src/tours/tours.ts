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
  /** Instead of `words` while the Inspectors have no room beside the page. */
  readonly narrowWords?: string;
}

export interface Tour {
  /** The view that it is about, by its id. Null for what is there in any view, such as a window. The first tour in the list goes first. */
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
      {
        id: "jotter-docks",
        target: "[data-window='jotter']:not([hidden]) [data-options]",
        words:
          "“⋮” docks the Jotter beside the page, lets it float again, collapses it, or keeps it to this tab. Plotty remembers where it stood.",
        narrowWords:
          "“⋮” collapses the Jotter, or keeps it to this tab. Docking and floating need a wider window.",
      },
    ],
  },
  {
    view: null,
    name: "Stamps",
    messages: [
      {
        id: "stamps-docks",
        target: "[data-window='stamps']:not([hidden]) [data-options]",
        words:
          "“⋮” docks the stamps beside the page, lets them float again, collapses them, or keeps them to this tab. The title says which stamp you have picked, so you can go on stamping while they are collapsed.",
        narrowWords:
          "“⋮” collapses the stamps, or keeps them to this tab. The title says which stamp you have picked, so you can go on stamping while they are collapsed.",
      },
    ],
  },
  {
    view: null,
    name: "Inspectors",
    messages: [
      {
        id: "inspectors",
        target:
          "[data-inspector]:not([data-window='jotter'], [data-window='stamps'], [data-window^='margin-note'])",
        words:
          "Several Inspectors can be open at once. Double-click another scene, or choose “Scene Inspector” in its menu, and it gets one of its own that stays.",
      },
      {
        id: "inspector-options",
        target:
          "[data-inspector]:not([data-window='jotter'], [data-window='stamps'], [data-window^='margin-note'], [hidden]) [data-options]",
        words:
          "“⋮” in the title of an Inspector has all that you can do with it: dock it left or right, let it float over the page, keep it across tabs, let it follow what you select, or collapse it. Dragging its title takes it out of its place too.",
        narrowWords:
          "Open Inspector options (⋮) to see available actions. Moving and floating need a wider window.",
      },
      {
        id: "another-inspector",
        target: "[data-inspector]:not([hidden]) [data-has-another]",
        words:
          "“Open another Inspector” in the same menu opens a second one on the same thing, for example to read the main text in one while you write the précis in the other. What you change in one is in the other at once.",
      },
    ],
  },
  {
    view: null,
    name: "Undo",
    messages: [
      {
        id: "kept-undo",
        target: "[data-tour~='undo']",
        words:
          "Every step can still be undone, also those from before you closed Plotty. “Undo” is in this menu, or press Ctrl+Z, on a Mac ⌘Z. “History” lists what you did.",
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
      {
        id: "select-chapters",
        target: "[role='listbox'] > [data-band]",
        words:
          "Click a chapter on the wheel to select it, and another with ⌘, Ctrl or Shift. “Chapter actions” then has what you can do with them, such as a colour for all.",
      },
      {
        id: "relationships",
        target: "[data-tour='actions']",
        words:
          "Select two or more scenes, or chapters, and choose “Create narrative relationship…” here to say how they are connected. It makes one idea that is linked to all of them.",
      },
    ],
  },
  {
    view: "story",
    name: "Setup",
    messages: [
      {
        id: "targets",
        target: "[data-sets-target]",
        words:
          "Say here how long the story should become, in words or in minutes on the stage. Each scene, chapter and act can have a target of its own, in its Inspector.",
      },
    ],
  },
  {
    view: "threads",
    name: "Threads",
    messages: [
      {
        id: "thread-selection",
        target: "[data-scene-row] [data-scene], [data-dot]",
        words:
          "Click a scene to select it; double-click it for the Scene Inspector. Right-click it for what else you can do. What you select is listed in a panel. Close it to see all of the chart; your selection stays.",
      },
    ],
  },
  {
    view: "encounters",
    name: "Encounters",
    messages: [
      {
        id: "encounters",
        target: "[data-dot]",
        words:
          "Each line is a tag, and a grey dot is a scene where some of them meet. Your tags and the selected scenes come along when you go to Threads and back.",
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
      {
        id: "idea-types",
        target: "form:has([data-new-idea]) button",
        words:
          "Ideas and tags share their types now. Choose one here before you type an idea, such as MacGuffin or Emotion. Its card shows the sign, and a tag made from it has the same type.",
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
        id: "point-scene",
        target: "[data-point]",
        words:
          "Drag a point up or down to set its intensity; double-click it for the Scene Inspector. Right-click it for what else you can do with its scene. “Filters” above the graph has the chapters to show.",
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
      {
        id: "place-margin-notes",
        target: "[data-places-notes='true'] button",
        words:
          "The gear opens where these notes are: beside their passages, or all in one list that floats or docks. “Detach note” in an open note takes out that one alone, and “⋮” in its window moves it.",
      },
      {
        id: "find-and-replace",
        target: "[data-finds]",
        words:
          "“Find and Replace” changes a word in a scene, a chapter or the whole book. You see each place first, and can leave some out.",
      },
    ],
  },
  {
    // Last, so that an author first hears what there is to try in the open view.
    view: null,
    name: "Menu",
    messages: [
      {
        id: "save-story",
        target: "[data-tour~='menu']",
        words:
          "“Save story” in this menu keeps the story as it is now, and nothing that you change later touches that. Or press Ctrl+S, on a Mac ⌘S. Autosave goes on beside it.",
      },
      {
        id: "my-stories-trash",
        target: "[data-tour~='menu']",
        words:
          "“Open story” in this menu shows all stories in this browser as books on a shelf. There you can also rename and download them, get an earlier version back, and move them to Trash.",
      },
      {
        id: "get-info",
        target: "[data-tour='title']",
        words:
          "“Get Info” in the menu of a scene, of a chapter or of this title says how many words it has and how long it takes to read, and keeps up while you write. Right-click one. Searching for “Get Info” opens that of the story.",
      },
    ],
  },
];
