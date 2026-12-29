# The page around the views: accessibility

The [plan and evidence](index.md) for [the page around the views](../spec/page-frame.md). So far it covers coming back to a story. The rest follows in #148.

## Coming back to the last view

> Open Plotty again. Where am I? Is anything filtered? Clear the filter.

### Actions

| Spoken intent           | Target                                                            | Path                                                  | Spoken result                                                      | How it is shown      |
| ----------------------- | ----------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------ | -------------------- |
| "Where am I?"           | The tab that is selected, in the list of tabs "Views"             | `Tab` reaches the tab of the open view, and no other  | "Ideas, tab, selected". It isn't said by itself: gap 1             | Test                 |
| "Go to the first view"  | The same tabs                                                     | `Home` and the arrow keys, or a click or tap on a tab | The tab that is selected now                                       | Test                 |
| "Is anything filtered?" | A status "Tag filter: scenes tagged Mara (1 of 5); others dimmed" | Reading on from the tabs                              | The words themselves. After opening they aren't said by themselves | Test, and inspection |
| "Clear the filter"      | "Clear filter" beside it, or "Clear filters" at the top           | `Return`, a click or a tap                            | The status is gone, which isn't said: gap 2                        | Test, and inspection |

Nothing new can be clicked or typed, nothing moves, and no colour is new. The focus starts at the top of the page, as before. When the remembered view fails, its place says so in an alert, and the tabs work.

The tests are [e2e/lastView.spec.ts](../../e2e/lastView.spec.ts), and one in [e2e/trial/frame.spec.ts](../../e2e/trial/frame.spec.ts).

### Results

Only the criteria that this touches, of [WCAG 2.2](https://www.w3.org/TR/WCAG22/) at levels A and AA.

| Criterion                         | Result     | Evidence                                                |
| --------------------------------- | ---------- | ------------------------------------------------------- |
| 1.3.1 Info and relationships      | Pass       | The tab is selected, and names its panel                |
| 2.1.1 Keyboard                    | Pass       | The test goes on from the tab that came back, with keys |
| 2.4.2 Page titled                 | Pass       | The title names the story. It doesn't name the view     |
| 3.2.3 Consistent navigation       | Pass       | The tabs keep their order, whichever is open            |
| 4.1.2 Name, role, value           | Pass       | `expectAccessible` in the tests                         |
| 4.1.3 Status messages             | Fail       | Clearing a filter says nothing (gap 2)                  |
| By voice, or with a screen reader | Unverified | No screen reader and no speech input was tried          |

### Gaps

| Gap | What is missing                                                                                                | Ticket |
| --- | -------------------------------------------------------------------------------------------------------------- | ------ |
| 1   | On opening, nothing says which story and view came back. The title of the page has the story, but not the view | #148   |
| 2   | Clearing a filter doesn't say that all scenes show again                                                       | #148   |
