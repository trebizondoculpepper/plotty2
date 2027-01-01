# Definition of Done

When is a change ready to merge? These twelve points hold for every pull request, also when its ticket doesn't mention them. Publishing comes afterwards and isn't part of it.

The implementer looks at them while planning the work and again before review. A reviewer looks at the same list. A comment on a ticket before the work begins may point at one of them, but is only advice.

**Show each thing once.** The checks on GitHub, the sections of the pull request and the pages in `doc/accessibility/` are the evidence. Link to them instead of repeating them, and don't copy this list into tickets. Where a point has nothing to do with the change, half a sentence says why. One sentence can cover several points: "Only documentation, so 2 to 5, 9, 11 and 12 don't apply."

## Why the feature matters

For a new or changed feature, record **why** on the ticket before choosing a solution. A sentence or two is enough. What is the writer trying to do, what gets in the way, and what should become possible? Reuse a clear goal or example already on the ticket. If the goal is inferred, identify it as an assumption.

Use the Five Whys when a request describes a control but leaves its purpose unclear. Stop when the answer helps distinguish between designs. Check whether an existing component can meet the need. If the design changes, record the reason for the change alongside the decision.

For example, a writer needs to consult a citation while drafting another chapter, then return to the exact quotation. A floating note helps with the first task. Keeping its passage link intact makes the second possible.

At review, try the writer’s example against the proposed change. Link to the rationale instead of copying it. For a documentation-only design change without a ticket, record the reason in the pull request.

## What every change meets

1. **The agreed scope is met.** For a designer’s documentation-only change without a ticket, the pull request states the scope and criteria. Each acceptance criterion has the code that meets it, and a test or something else that shows it. A ticket without a list of criteria still says what must be true afterwards, and each of those counts.
2. **Everyone can use it.** It follows the [accessibility rules](spec/common-rules.md#accessibility), with the [plan and evidence](accessibility/index.md) for low vision, keyboard, screen readers, touch and voice. For a change that an author sees or does, this includes something that an author might say, and how an assistant outside Plotty finds the control by its role and name, uses it, and can tell that it worked.
3. **It stays clear.** A control is where an author expects it and stays there. Nothing new is on the screen without need, and no action takes more steps than before without a reason. The ways that all views share are in [Rules for every view](spec/common-rules.md).
4. **The author's work is safe.** Text, changes that aren't saved yet, older files and the history of Undo all survive. [Settings and views](spec/common-rules.md#settings-and-views) never change what an author wrote.
5. **It can be taken back.** An edit is one step of [Undo](spec/common-rules.md#undo), and [deleting](spec/common-rules.md#deleting) follows its rules.
6. **Nothing private gets out.** No keys, email addresses or internal addresses are in files, commits or tickets, since the repository is public. A story leaves the device only when the author sends it.
7. **It fits how Plotty is built.** The [layers](quality.md#linting), the [architecture](spec/how-it-is-built.md) and the usual ways of TypeScript and React are followed. A mistake is handled, and not hidden. What the project has already is [used before anything new](#use-what-is-there). Check whether tools can [share behaviour](spec/common-rules.md#reusing-shared-behaviour) before adding a special case.
8. **It is no larger than its ticket.** There are no features that nobody asked for, and no provision for a future that may not come. Something else worth doing gets its own ticket. Tests, documentation and accessibility work that the change needs belong to it.
9. **The tests test it.** The checks pass, and a test fails without the change. Mending a bug adds a test for that bug. A test that was changed still checks what it did before, or the pull request says why it needn't. Nothing is [tested twice](#test-each-thing-once).
10. **The documents agree.** The [specification](spec/index.md) and whatever explains the thing to its users say what it does now. A major feature has its [entry in the guided tour](#introduce-what-is-new). What was assumed is in [Open questions](spec/open-questions.md) and in the pull request.
11. **It isn't slower.** Turning and drawing the wheel, dragging, filtering, typing and changing the view show no new delay in a [long story](spec/common-rules.md#speed-and-safety). Measure when the change is in one of these, and otherwise say that it isn't.
12. **It is known what one use of it is.** A feature that an author can use, new or changed, has its [row in the list of features](#say-what-one-use-is), with a signal that is safe or the reason why there is none.

## Test each thing once

Browser tests are the slowest part of a change, and every one of them runs for every commit, apart from those that [change only documents](quality.md).

- Look first at what the tests cover already. Add to a test that is there before writing another.
- Use the fastest kind of test that can show the failure: a unit test for what is worked out from data, and the browser for what needs a page, such as the focus, layout, keys and contrast.
- A feature has one main test in the browser, wherever that is practical. Another one is for something else that can go wrong, such as accessibility or losing an author's work, and says what in its name.
- A reviewer who finds the same thing tested twice names the assertion that is there already, and says how to join the two without losing anything.

**Twice:** suppose that a test opens the menu, undoes with a click and expects the scene back. A new one does the same to expect the status "Undone". The reviewer writes: "Point 9: the first test in `e2e/menu.spec.ts` undoes from the menu already. Expect the status there, and the new test can go."

**Not twice:** undoing from the menu with a click, and with the keys only. The second fails when the focus is lost although the first passes, so both stay.

## Use what is there

Before writing something of your own, look at what the project has: its own parts, then the packages in `package.json`. When neither does it, take a mature open-source tool that is looked after, if one fits.

Something of our own needs a reason that can be checked: a licence that doesn't fit, a problem with security or accessibility, or a cost out of proportion, such as a large package for a few lines. The reason is in the pull request. Nobody has to add a package or rewrite what works.

A reviewer names the tool that would have done it, and flags what was written again without a reason.

**Example:** scenes and chapters are dragged with `@dnd-kit/react`, which is here already and handles touch and keys. Working out which place on a circle the pointer is over is Plotty's own, because no tool knows the wheel.

## Introduce what is new

A major feature that an author sees, new or changed a good deal, gets a short entry in the guided tour. It says what the feature does, why it helps and how to use it, and works with a screen reader, the keyboard, touch and voice. A fix or a small change of looks needs none.

An author who has finished or skipped the old tour sees the new entry the next time that it applies, and no old one again. When tours are off, it doesn't show. Once dismissed it stays away, until the tours are reset or a large change gives it a new name. A test of the tour that is there already covers most of this.

An entry is a few lines in [src/tours/tours.ts](../src/tours/tours.ts), as [Guided tours](spec/page-frame.md#guided-tours) describes.

## Say what one use is

Whether a feature is used at all should be known without knowing anything about who used it or for what. [What would tell which features are used](usage.md) has a row for each thing that an author can do. A pull request that adds or changes one adds or changes its row there: what one use is, the name of its counter, and its state. Its rules say [what a use is](usage.md#what-a-use-is) and [what a counter may hold](usage.md#what-a-counter-may-hold).

- **Until counting is built,** which is [#564](https://github.com/trebizondoculpepper/plotty2/issues/564), the row is all that is needed. Its state is "gap", "planned" when #564 names it, or "joined" when the counter of something else covers it.
- **After that,** the change counts it too. It takes a counter that is there if one fits, and otherwise adds one to the shared list in the app. A test does the thing in two ways, such as with the mouse and with the keys, looks at what would be sent, and finds one use each time and nothing of the story. It also shows that nothing is sent before the author agrees, or after the author takes that back, and that the feature works all the same without a connection.
- **When no signal is safe,** the row says "not counted" and why. If the number would matter for a decision, ask the designer on the ticket. Never send something doubtful meanwhile.

A fix, a change of looks and work that no author sees need no row, and half a sentence says so.

**Example:** a button sorts the ideas by colour. One use is that the order changed. The keys and the button call the same function, and the count is there and not in the button. The colours, the number of ideas and the way it was done are in no count.

## What a review can lead to

- **Merging waits** for a criterion that isn't met, an accessibility gap that is new or worse, and anything else above that applies and isn't met. Passing checks don't make up for it.
- **A small gap in what the change touches** is mended in the same pull request.
- **A wider accessibility problem that was there before** gets a small ticket of its own with `priority:high`, linked from the pull request and from the page of its area in `doc/accessibility/`. It doesn't hold up the change. It is no excuse for making anything worse.
- **When evidence is missing,** the reviewer names the point, says what would show it, and doesn't approve until it is there. Missing evidence isn't a failure, and it isn't a pass either. What nobody could try is written down as "unverified", with the reason, as in [the evidence](accessibility/index.md#before-review-the-evidence).
- **An idea for something better** that no point asks for is a suggestion. It doesn't hold up anything.

These are rules for people and reviewers. Only the check `checks` is enforced by GitHub.

## Two examples

### A change that an author sees

[Pull request 402](https://github.com/trebizondoculpepper/plotty2/pull/402) moves Undo and Redo from the top bar into the menu.

| Point | What shows it                                                                                                                                                                                                                |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | The ticket asks for undoing a scene from another view without selecting it again. A test in `e2e/menu.spec.ts` does that                                                                                                     |
| 2     | "Undo that": the button "Menu", then the menu item "Undo". Afterwards a status says "Undone. “Ash” is back.", so an assistant can tell that it worked. The plan is on the ticket. Safari and screen readers are "unverified" |
| 3     | The top bar has two buttons fewer. One click more for the mouse is what the ticket asks for, and the keys are as before                                                                                                      |
| 4, 5  | The history isn't touched, and its tests are the same                                                                                                                                                                        |
| 6, 11 | It sends nothing, and isn't in the wheel, dragging, filtering, typing or changing the view                                                                                                                                   |
| 7     | The keys became a hook of their own, in the same layer                                                                                                                                                                       |
| 8     | The lines of the bar were changed too, since the menu would otherwise have had a line without need                                                                                                                           |
| 9     | The checks, the new test, and one that got stricter                                                                                                                                                                          |
| 10    | Every page that mentioned the two buttons, and the assumptions                                                                                                                                                               |
| 12    | It is older than this point. Today it would name the row "Undo and Redo" in `doc/usage.md`, whose use is the same wherever the button is                                                                                     |

**If evidence were missing:** suppose that it said nothing about where the focus goes when the menu closes. The reviewer writes: "Point 2: the focus after Undo isn't shown. `doc/accessibility/index.md` asks for it. A test that expects the focus on ‘Menu’ would do." The change waits for that, although every check is green.

### A change of the documentation

[Pull request 373](https://github.com/trebizondoculpepper/plotty2/pull/373) says in AGENTS.md that ready bug fixes come before new features.

- **1:** the ticket asks for the order, and for what happens to a fix that is blocked. A sentence says each. That work which has begun is finished first was assumed, and the pull request says so.
- **8, 10:** one paragraph, in the place where the next piece of work is chosen.
- **The rest:** no author action is affected, and no code changed.

**If evidence were missing:** suppose that the sentence about blocked fixes weren't there. Then point 1 isn't met, however short the change is, and the reviewer quotes that part of the ticket.
