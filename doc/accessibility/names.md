# Names in a text: accessibility

The [plan and evidence](index.md) for the [names of tags](../spec/writing-text.md#names-in-the-text) in the précis and the main text. The other parts of the Scene Inspector are not covered yet: #142.

> Cin. Down. Return. Which keeper do you mean? Annabel.

## Actions

| Spoken intent           | Target                                                   | Path                                                                                      | Spoken result                                                           | How it is shown |
| ----------------------- | -------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- | --------------- |
| "Cin", "Down", "Return" | The list "Suggested tags", which the text field controls | Type two letters or more. `↓` and `↑` choose, `Return` accepts. A click or a tap does too | "Cinderella, Character", then "Tagged: Cinderella"                      | Test            |
| Go on typing            | The text field                                           | Nothing is chosen at first, so `Return` makes a paragraph                                 | "1 suggested tag"                                                       | Test            |
| "Close the list"        | The same list                                            | `Escape`. The window stays open, and the focus stays in the text                          | Nothing                                                                 | Test            |
| "Cinderella went"       | The text field                                           | Type a whole name and go on, or leave the field                                           | "Tagged: Cinderella"                                                    | Test            |
| "Which keeper?"         | The name in the text                                     | A click, a tap, or `Alt`+`Return` with the caret on it                                    | The group "Tag this scene for “the keeper”", with a switch for each tag | Test            |
| "Annabel"               | The switch "Annabel, Character"                          | `Return`, a click or a tap                                                                | The switch is on                                                        | Test            |
| "Names"                 | "Names (2, 1 to choose)" in the toolbar of the text      | `Return`, a click or a tap                                                                | The group "Names in Précis" opens, with the same switches               | Test            |
| "Untag Briar"           | The same switch, or "Untag Briar" in the list of tags    | `Return`, a click or a tap                                                                | The switch is off                                                       | Test            |

The tests are in [e2e/names.spec.ts](../../e2e/names.spec.ts).

## Results

| Criterion                         | Result     | Evidence                                                                                           |
| --------------------------------- | ---------- | -------------------------------------------------------------------------------------------------- |
| 1.4.1 Use of colour               | Pass       | Solid and dashed lines and a "?" tell the names apart. The switches have a tick or a plus          |
| 1.4.3 Contrast                    | Pass       | `expectAccessible` in Paper and Neon, with the list and the boxes open                             |
| 1.4.10 Reflow                     | Pass       | The test goes through at 320 pixels, and pictures were looked at in Neon                           |
| 1.4.13 Content on hover or focus  | Pass       | Nothing opens on hover. `Escape` closes what a click or typing opened, and it lies below the words |
| 2.1.1 Keyboard                    | Pass       | The tests use only keys for each action                                                            |
| 2.4.3 Focus order                 | Pass       | The focus stays in the text while the list is open, and goes back there from the switches          |
| 3.2.2 On input                    | Pass       | Typing never moves the focus, and `Return` does nothing new until something is chosen              |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible`. The field says which list it controls and which option is active               |
| 4.1.3 Status messages             | Pass       | What was tagged, suggested or left to choose is a status                                           |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried                                                     |

## Gaps

| Gap | What is missing                                                                                                   | Ticket                                                                                           |
| --- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| 1   | The line below a name isn't announced while reading along the text. "Names" in the toolbar says the same in words | None. Kept [as it is](../spec/open-questions.md), so that reading isn't interrupted at each name |
