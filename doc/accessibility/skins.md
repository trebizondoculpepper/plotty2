# Skins: accessibility

The [plan and evidence](index.md) for the [skins](../spec/appearance.md#skins) other than Paper and Neon, which every other page here covers.

> Choose Windows NT 4. Read my scene. Switch back to Paper.

## Actions

| Spoken intent            | Target                                                                 | Path                             | Spoken result                                                   | How it is shown                        |
| ------------------------ | ---------------------------------------------------------------------- | -------------------------------- | --------------------------------------------------------------- | -------------------------------------- |
| "Choose Windows NT 4"    | The radio button "Windows NT 4" in the group "Skin" of System settings | The arrow keys, a click or a tap | Its name, and that it is checked. The whole app changes at once | Test                                   |
| "Read and edit my scene" | The controls that are there in every skin                              | The same as in Paper             | The same words. Nothing that a skin draws is spoken             | Test of every view and window with axe |
| "Switch back to Paper"   | The radio button "Paper" in the same group                             | The arrow keys, a click or a tap | "Paper" is checked, and the focus stays in the group            | Test                                   |

A skin is only a style sheet, so it changes no name, role, state, order or key.

## Results for all of them

The tests are [e2e/everySkin.spec.ts](../../e2e/everySkin.spec.ts), which goes through every skin in the folder, [e2e/skins.spec.ts](../../e2e/skins.spec.ts) and [src/theme/skins.test.ts](../../src/theme/skins.test.ts).

| Criterion                                             | Result                     | Evidence                                                                                                                                            |
| ----------------------------------------------------- | -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.3.1 Info and relationships, 4.1.2 Name, role, value | Pass                       | A skin can't change them. `expectAccessible` in every view and four windows                                                                         |
| 1.4.1 Use of colour                                   | Pass                       | The open tab, a pressed button and a chosen card keep their underline, line or tick                                                                 |
| 1.4.3 Contrast                                        | Pass for plain backgrounds | A unit test for each pair of colours in each skin, and axe in every view. Axe can't judge words over a pattern, so those were looked at in pictures |
| 1.4.10 Reflow                                         | Pass                       | Every view at 320 pixels, without scrolling the page sideways                                                                                       |
| 1.4.11 Non-text contrast, 2.4.7 Focus visible         | Pass                       | The focus has a ring of 3 pixels, with a gap of another colour that has at least 3 to 1. A unit test in each skin                                   |
| 1.4.4 Resize text                                     | Unverified                 | Only the narrow window was tried, not the zoom of a browser                                                                                         |
| 2.3.3 Animation                                       | Pass                       | No skin moves anything. A unit test looks for it                                                                                                    |
| 2.5.8 Target size                                     | Pass                       | Axe, with the rule for the size of targets                                                                                                          |
| Screen readers and speech input                       | Unverified                 | None was tried                                                                                                                                      |

## Gaps

| Gap | What                                                                   | Ticket |
| --- | ---------------------------------------------------------------------- | ------ |
| 1   | No screen reader, speech input or browser zoom was tried with any skin |        |

## Each skin

Pictures of every skin were looked at, all with a story in which scenes, chapters, ideas, tags and words have colours of their own. For the later ones these were only two or three views each, such as the wheel, Scenes, Text or the Scene Inspector, and not all seven. The tests go through all of them.

| Skin                | What was found                                                                                                                                                                                                                                                                 |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Windows NT 4        | The caption of the Scene Inspector is navy, so the colour of the scene is a line below it                                                                                                                                                                                      |
| Aqua                | Reflections end above the words of a button. The hub has a pale blue edge below its outer words, on which they have 11 to 1                                                                                                                                                    |
| Parchment           | Red headings turn dark on a colour that the author chose. The star in the hub is pale and lies behind no words                                                                                                                                                                 |
| Frutiger Aero       | Every view stands on a nearly opaque pale layer, so that no words lie on the hills. The version at the bottom of the window can, and is dark enough for it                                                                                                                     |
| GeoCities           | The star on the open tab isn’t spoken. Pages for writing are light in a dark skin, so words that the author coloured keep their colour there and are made lighter elsewhere                                                                                                    |
| Regency             | The seal in the hub lies behind no words. The version at the bottom of the window has a plain background now, so that it can be read on the wood                                                                                                                               |
| Penny Dreadful      | The rose window in the hub is pale and lies behind no words. The hatching keeps to the outer 10 pixels                                                                                                                                                                         |
| Gutenberg           | The red sign on the open tab isn’t spoken. Black letters are only in the name of the app and the names of chapters in Text, where the device has such a font                                                                                                                   |
| Art Deco            | Capitals come from the style sheet, so a screen reader gets the words as they were written. The fan in the hub is pale and lies behind no words                                                                                                                                |
| Typewriter          | Red isn’t the only sign of the open tab: its name is underlined too. Lines of writing have more room between them                                                                                                                                                              |
| Swiss International | What is open has a thick red line below it as well as bold letters, so colour isn’t the only sign                                                                                                                                                                              |
| Penguin             | Letters on the orange bands are black, which is easier to read there than white. [A chapter with a colour](pictures/penguin-chapter-colour.png) stands exactly like the ones beside it, so its buttons don’t move when the colour changes ([test](../../e2e/overview.spec.ts)) |
| Psychedelic         | Nothing moves, whatever the device asks for. The pools of colour lie beside the page and behind no words, and go on a phone                                                                                                                                                    |
| Green Screen        | Only headings glow, never the words one writes. A tag’s colour in the Scene Inspector has a thin line on both sides now, so that a colour like that of the page can still be seen                                                                                              |
| Teletext            | The open tab is white with a thick black line below its name. The strips are paler than on television, so that black words can be read on them                                                                                                                                 |
| Macintosh           | The focus is a thick black outline with a white gap, so it shows beside black buttons too. The stripes of a title bar run along its edges, and the dots lie beside the page                                                                                                    |
| Amiga Workbench     | What is open is orange, underlined and has a second line beside it. The pointer the ticket proposes belongs to #186                                                                                                                                                            |
| Turbo Pascal        | What is chosen is a block of cyan with dark letters, and the focus is a separate yellow outline. Words still wrap and grow with the zoom, and there is no fixed width of 80 columns                                                                                            |
| Mission Control     | What is on is orange, bold and underlined. The frame of the wheel has no scale, so nothing in it looks like a measurement                                                                                                                                                      |
| Noir                | Scenes without a colour differ by grey alone, so their names and places tell them apart, as in every skin. The shadows lie beside the page and go on a phone                                                                                                                   |
| Blueprint           | The grid is so faint that words on it keep their contrast                                                                                                                                                                                                                      |
| Dark Academia       | The gilded lines on headings run above and below the words                                                                                                                                                                                                                     |
| Synthwave           | The lines of the floor lie still beside the page, and go on a phone. No words glow                                                                                                                                                                                             |
| LCARS-inspired      | Colours only group the controls that are there already. The order for reading and for the keyboard stays the same                                                                                                                                                              |
| Risograph           | Only decoration is printed beside its place. Words, controls and the focus are exactly where they belong                                                                                                                                                                       |

## The signs of a chapter

> What can I do with this chapter?

The menu of a chapter and the bulb of its linked ideas show only a sign. In Amiga Workbench both were dark on dark at the head of a chapter without a colour: 1.4 to 1 and 1.3 to 1.

| Spoken intent                      | Target                                                    | Path      | Spoken result | How it is shown                                                                          |
| ---------------------------------- | --------------------------------------------------------- | --------- | ------------- | ---------------------------------------------------------------------------------------- |
| "What can I do with this chapter?" | "Menu of Arrival", and the bulb of Arrival’s linked ideas | As before | As before     | Test of the colours. Names, roles and order come from the page, and no skin changes them |

![The heads of three chapters in Amiga Workbench. The dots and the bulb of Arrival are dark blue on dark grounds.](pictures/amiga-chapter-signs-before.png)

![The same. The dots are dark blue on white, and the bulb is pale on brown, as beside a scene.](pictures/amiga-chapter-signs-after.png)

| Criterion                                                               | Result     | Evidence                                                                                                                                                                                                                                                            |
| ----------------------------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.4.11 Non-text contrast                                                | Pass       | At least 4.5 to 1 in all 27 skins, in the columns of Scenes, Detail, its list, the wheel, the wheels by chapter and the contents of Text, for chapters and scenes with and without a colour. The test counts what shows through, and the worst colour of a gradient |
| 2.4.7 Focus visible                                                     | Pass       | Looked at in Amiga Workbench: a dark line with an orange one around it                                                                                                                                                                                              |
| Pictures behind a sign, the pointer on it outside the columns of Scenes | Unverified | The test doesn’t measure them                                                                                                                                                                                                                                       |
| High-contrast colours of Windows                                        | Unverified | Not tried                                                                                                                                                                                                                                                           |

The test is [e2e/signContrast.spec.ts](../../e2e/signContrast.spec.ts).

### The dots in a heading of Scenes

In the columns of Scenes the "⋯" stood on a pale box of its own, which broke up the colour of the chapter. Now only the dots show until the button is used.

| Spoken intent            | Target          | Path                                            | Spoken result | How it is shown                               |
| ------------------------ | --------------- | ----------------------------------------------- | ------------- | --------------------------------------------- |
| "Open the menu of Storm" | "Menu of Storm" | As before: `Tab` and `Return`, a click or a tap | As before     | Test. Name, role, size and order are the same |

![The headings of three chapters in Scenes, two of them coloured. The dots of each stand on a white box with an outline.](pictures/chapter-dots-before.png)

![The same. The dots stand on the colour of the heading, without a box.](pictures/chapter-dots-after.png)

![The same, while the dots of Storm are pressed. A darker blue shows how large the button is.](pictures/chapter-dots-pressed.png)

| Criterion                        | Result     | Evidence                                                                                                                                                   |
| -------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.4.11 Non-text contrast         | Pass       | The dots have at least 4.5 to 1 in all 27 skins, for a chapter with a colour and one without, at rest, with the pointer on them and while they are pressed |
| 2.4.7 Focus visible              | Pass       | The test reaches the button with `Tab` in every skin, and it has the outline of the focus                                                                  |
| 2.5.8 Target size                | Pass       | 36 pixels high and at least 24 wide in every skin, measured                                                                                                |
| High-contrast colours of Windows | Unverified | Not tried. A clear edge is drawn in a colour of the system there                                                                                           |

The test is "the menu of a chapter in the columns of Scenes is only its dots, until it is used, in every skin" in the same file.

## A tag and its "×" in one shape

In the row "Tags" of Scenes, Aqua, Frutiger Aero, Typewriter and Windows NT 4 gave each of the two buttons of a tag a shadow or a raised edge, so a tag looked like two shapes. Now the tag has the only outline, in every skin.

| Spoken intent             | Target                      | Path                                                                                   | Spoken result | How it is shown                                       |
| ------------------------- | --------------------------- | -------------------------------------------------------------------------------------- | ------------- | ----------------------------------------------------- |
| "Show the scenes of Fear" | "Fear 2"                    | As before: `Tab` and `Return`, a click or a tap                                        | As before     | Name, role, size and order of the button are the same |
| "Delete the tag Fear"     | "Delete Fear from 2 scenes" | As before: `Tab` and `Return`, a click or a tap, and once more. `Escape` keeps the tag | As before     | Test, with the keys                                   |

![Tags in Typewriter. Under each name and under each "×" is a shadow of its own, with a notch between them.](pictures/tag-pill-before.png)

![The same. Each tag is one shape with round ends.](pictures/tag-pill-after.png)

![The same, while Fear asks "delete?". The tag is wider and still one shape, and a white ring is around the question.](pictures/tag-pill-asking.png)

![Tags in Windows NT 4, where they have square corners. The "×" of Fear has the focus, with a white ring inside the tag.](pictures/tag-pill-square.png)

| Criterion                        | Result     | Evidence                                                                                                                                                                        |
| -------------------------------- | ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.4.3 Contrast                   | Pass       | In all 27 skins the words keep the colour that is chosen for its contrast with the tag, also when the tag is chosen, where three skins have another colour for a pressed button |
| 1.4.10 Reflow                    | Pass       | At 320 pixels, which is a zoom of 400%, a tag with a name of 78 characters wraps inside its shape, and nothing is outside the window. Tested in Paper and Windows NT 4          |
| 2.4.7 Focus visible              | Pass       | In all 27 skins the "×" has a ring of 2 pixels inside the tag, also while it asks. It has the colour of the words, which is chosen for its contrast with the tag                |
| 2.5.8 Target size                | Pass       | Both buttons are at least 36 by 36 pixels in all 27 skins, measured                                                                                                             |
| Zoom of the browser              | Unverified | Only the width was tried                                                                                                                                                        |
| High-contrast colours of Windows | Unverified | Not tried. The outline of the tag and the ring are drawn in colours of the system there                                                                                         |

The tests are in [e2e/tagPill.spec.ts](../../e2e/tagPill.spec.ts).

## Pointers

Each skin has a [mouse pointer of its own](../spec/appearance.md#pointers), which "Themed pointers" turns off.

> Turn off themed pointers.

| Spoken intent              | Target                                          | Path                                | Spoken result                                                                                                                                                   | How it is shown |
| -------------------------- | ----------------------------------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| "Turn off themed pointers" | The switch "Themed pointers" in System settings | `Tab` and `Space`, a click or a tap | "Themed pointers", that it is a switch, and whether it is on. Its description says that the pointer of the computer shows when it is off. The focus stays on it | Test            |

| Criterion                                     | Result               | Evidence                                                                                                            |
| --------------------------------------------- | -------------------- | ------------------------------------------------------------------------------------------------------------------- |
| 1.4.1 Use of colour, 1.4.11 Non-text contrast | Pass where looked at | Each pointer has a light and a dark edge. All of them were looked at, enlarged, on a light and on a dark background |
| 2.1.1 Keyboard, 2.4.7 Focus visible           | Pass                 | The test turns the switch with `Space`. A pointer changes nothing about the focus                                   |
| 4.1.2 Name, role, value                       | Pass                 | Test of the name, the description and the state, and axe with the window open                                       |
| High-contrast colours                         | Pass                 | The pointer of the computer shows. Tried with the setting that Chromium imitates, not on Windows                    |
| A larger pointer set on the computer          | Unverified           | A browser may show the drawing at its own size. The switch is the way out                                           |
| Safari and Firefox                            | Unverified           | Only Chromium was tried. A browser that can't draw it shows the ordinary pointer                                    |

The tests are [e2e/pointers.spec.ts](../../e2e/pointers.spec.ts) and [src/theme/skins.test.ts](../../src/theme/skins.test.ts).
