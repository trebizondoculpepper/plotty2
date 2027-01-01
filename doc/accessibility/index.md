# Accessibility: plan and evidence

The rules are in [Rules for every view](../spec/common-rules.md#accessibility), and only there. This page says how to plan for them before coding, and how to show afterwards that they are met.

This holds for every change that adds or changes something an author sees or does. It is the second point of the [Definition of Done](../definition-of-done.md). For any other change, the pull request says "No author action is affected" and why.

## Before coding: the plan

Write the plan on the ticket, or in the pull request while it is still a draft. A ticket that only says what a feature looks like isn't ready: work out its plan first, and ask on the ticket about what you can't settle. Work that is already in progress gets its plan before review.

**List every author action that the change affects.** Include reading what is there, menus, gestures, cancelling, and what happens after a mistake. For each, fill in a row:

| Column          | What goes in it                                                                                             |
| --------------- | ----------------------------------------------------------------------------------------------------------- |
| Spoken intent   | What an author might say, such as "Put Midnight at the end of The Ball". An example, not a command to build |
| Target          | How it is found without sight: its role and name, and what tells it from another of the same name           |
| Path            | The keys, and the way by click or tap that needs no dragging or hovering                                    |
| Spoken result   | What is said afterwards, also after a mistake, cancelling and undo                                          |
| How it is shown | The test, or the inspection                                                                                 |

**Then say, where it applies:**

- the order of the focus, and where it goes when something closes, moves or is deleted,
- names, roles and states,
- the same information as words, for whatever is only drawn,
- contrast in every skin, and the sign besides colour,
- what moves, and what happens with reduced motion.

## Before review: the evidence

- **Automatic tests that use roles and names.** At least the main journey runs with `getByRole` and keys alone, without places on the screen or test ids. Every new state of the page goes through `expectAccessible`.
- **An inspection of the affected journeys.** Read the accessibility tree, for example with Playwright's `ariaSnapshot()`, as if there were no picture. Go through with the keyboard alone. Try a window 320 pixels wide, and every skin.
- **Screen readers and speech input,** where they are available. Write down the system, browser, tool, version, and every moment where someone had to help.
- **One result for each criterion that applies:** pass, fail or unverified, with its evidence. Fix what fails. What can't be fixed in this change goes on a ticket, and the table names the ticket.

**Never write "pass" for what nobody checked.** A tool that wasn't available makes it "unverified". Passing tests don't show that Plotty conforms to WCAG, or that it can be used by voice alone. Nobody has to be recruited, and the owner doesn't have to test, for a change to be merged.

A reviewer sends a change back when it affects an author action and its plan or its evidence is missing.

## Where it is kept

Each area of the app has a page in this folder with its actions, results and gaps. A change to an area updates its page in the same pull request. An area without a page gets one with its first change.

| Area                      | Page                                                  |
| ------------------------- | ----------------------------------------------------- |
| Wheel                     | [Wheel](wheel.md), which is also the worked example   |
| The page around the views | [The page around the views](page-frame.md)            |
| Setup                     | [Setup](story.md)                                     |
| Scenes                    | [Scenes](scenes.md)                                   |
| Tags                      | [Tags](tags.md)                                       |
| Threads                   | [Threads](threads.md)                                 |
| Ideas                     | [Ideas](ideas.md)                                     |
| Intensity                 | [Intensity](intensity.md)                             |
| Text                      | [Text](text.md)                                       |
| Names in a text           | [Names in a text](names.md)                           |
| The Jotter                | [The Jotter](jotter.md)                               |
| Search                    | [Search](search.md)                                   |
| Colour labels             | [Colour labels](colors.md)                            |
| Skins                     | [Skins](skins.md)                                     |
| All others                | None yet. An area gets its page with its first change |

## Where it stands

As of 30 December 2026. This sums up the pages of the areas, which have the details and the evidence.

**Every view has its actions listed and tested by names and keys:** Setup, Scenes, Tags, Wheel, Threads, Intensity, Ideas and Text, and also the menu, the windows and the messages they share. [e2e/journey.spec.ts](../../e2e/journey.spec.ts) goes through one whole story: it opens a file, finds a chapter, writes a scene, cancels a move, moves the scene, follows a tag, reads a point of the graph, corrects a mistake, undoes a change and saves. It uses `Tab`, the arrow keys, `Return` and `Escape`, with three scenes of the same title, and checks what is said on the way.

**No criterion is known to fail.** That isn't the same as conforming to WCAG, since these are still unverified:

| What                                             | Where                     | What is missing                                                                                                                                |
| ------------------------------------------------ | ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Screen readers and speech input                  | Everywhere                | None was tried, so nobody knows yet what it is like to use Plotty by voice alone                                                               |
| An assistant that works the page for an author   | Everywhere                | None was tried                                                                                                                                 |
| Safari and Firefox                               | Everywhere                | Every test runs in Chromium                                                                                                                    |
| 1.4.4 Resize text                                | Text and the skins        | No page was zoomed, and no larger text was set in a browser or system. Windows 320 pixels wide were tried, which shows only how a page reflows |
| 2.5.8 Target size                                | The wheel of a long story | The narrowest wedges are under 24 pixels. The same scenes open in Scenes, but nobody judged if that is enough                                  |
| A real touch screen                              | Everywhere                | Touch was tried only as the browser imitates it                                                                                                |
| The browser's own lists and its window for files | Everywhere                | The tests reach them with keys and then choose by script, because how they open is up to the browser and the system                            |

| Tool                                             | Tried | For what                                                                                                             |
| ------------------------------------------------ | ----- | -------------------------------------------------------------------------------------------------------------------- |
| Chromium with Playwright                         | Yes   | The journeys, by roles, names and keys. Selected actions of most areas also at 320 pixels, but not the whole journey |
| axe, through `expectAccessible`                  | Yes   | Names, roles, contrast, structure and the size of targets                                                            |
| The accessibility tree                           | Yes   | Read as text for the main journeys                                                                                   |
| VoiceOver, NVDA, JAWS, TalkBack                  | No    |                                                                                                                      |
| Voice Control, Dragon, or another app for speech | No    |                                                                                                                      |

## Voice

Plotty has no speech recognition of its own. An outside app hears the author, and works the page through its ordinary controls, as a keyboard or a screen reader does. So it needs no access of its own to Plotty, and gets the same checks, questions and undo as everybody else. What makes that possible is in the [rules](../spec/common-rules.md#using-plotty-by-voice).
