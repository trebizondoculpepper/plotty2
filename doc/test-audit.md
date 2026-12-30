# Audit of the browser tests, 30 December 2026

This is a report for [#406](https://github.com/trebizondoculpepper/plotty2/issues/406). It recommends, and changes no test. The rules for new tests are in the [Definition of Done](definition-of-done.md#test-each-thing-once).

## In short

- The tests are not too many, but they start too slowly. Half of their time goes into opening the page and loading a story, before anything is tested. A faster way to load a story saves about as much as retiring one test in five, and loses nothing.
- One test is a true duplicate, and one repeats a check that another makes in the same skins. Some others repeat a check at two sizes or in two skins where one is enough.
- The tests in every skin take a third of the time. They should stay, since nothing else checks contrast in each skin, but several can share one page.
- With everything below, a change would need about 10 instead of 14 machine minutes of browser tests, and the slowest part about 85 instead of 115 seconds. A change takes about four minutes now, so it would take about three and a half.

## How it was measured

- **Times** are medians of the 13 times that each test ran on GitHub in six runs that passed between 16:01 and 16:41. A few tests are newer and have two to eight samples. Runs that failed or were cancelled are left out. The times leave out the start of the machine.
- **What the time is spent on** comes from one run of all 633 tests on a Mac, with the steps of Playwright sorted by the helper that made them. GitHub's machines take about 1.6 times as long.
- **What a test covers** comes from the browser's own record of the functions that ran, for each of the 548 tests of the published page. Playwright can do this, so no new tool was needed. The 85 tests of the trial page weren't recorded. The times come from other runs, as recording slows a test.
- **What failed before** comes from all 22 failed runs on GitHub so far. Most tests ran on a computer first, and what they caught there isn't recorded. So "never failed on GitHub" says little, and no recommendation rests on it.

Two tests that run the same functions can still check different things. For each candidate below the checks themselves were compared as well.

## Where the time goes

All browser tests together take 830 seconds of work on GitHub, which four machines share.

| Part of the work                     | Share | What it is                                                                                                        |
| ------------------------------------ | ----- | ----------------------------------------------------------------------------------------------------------------- |
| Opening the page and loading a story | 34 %  | `openBlank` and `openScenes`: start the app, close the first window, open the menu, choose a file, close a notice |
| Starting a browser page              | 17 %  | Playwright's own work for each test, which keeps tests apart                                                      |
| Checking accessibility               | 9 %   | axe, already kept in the page between checks                                                                      |
| Choosing a skin                      | 6 %   | Through the menu and System settings, each time                                                                   |
| What the tests are about             | 37 %  | Everything else                                                                                                   |

The shares don't add up to exactly 100 because of rounding. Beside the tests, each of the four machines needs about 30 seconds to begin. Installing the browser is the longest step of that with 16 seconds, but it once took 221. That is a reason why a run now and then takes much longer.

### The slowest tests

| Seconds | Test                                                          | What only it finds                                           | Advice                                            |
| ------- | ------------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------- |
| 11.9    | `stages`: a note can be read in every skin                    | Contrast in the note of a stage                              | Keep, and check the hint in it as well            |
| 10.2    | `stages`: the stages and a hint can be read in every skin     | Contrast in the hint                                         | Consolidate with the one above                    |
| 9.4     | `search`: the list can be read in every skin                  | Contrast in the list of results                              | Consolidate into `everySkin`                      |
| 8.0     | `topRows`: a long title leaves … their places                 | A skin whose letters are so wide that a button is pushed out | Keep                                              |
| 7.5     | `sketch`: a sketch that is full takes no more                 | Losing a drawing at the limit, which is lost work            | Keep, but make the drawing faster                 |
| 6.7     | `guidance`: the hub can be read in every skin                 | Nothing                                                      | Retire                                            |
| 5.7     | `skins`: every view has the same controls in the same places  | A skin that moves something                                  | Keep                                              |
| 4.9     | `pointers`: every skin has a pointer that can be drawn        | A pointer that the browser can't draw                        | Keep, but read all skins at once                  |
| 4.9     | `wheelCorner`: it is there for the circle of the book only …  | That it goes in By chapter                                   | Keep that, retire its loop through the skins      |
| 4.8     | `settingsKeepWork`: every setting and view leaves the story … | A setting that changes the story                             | Keep. It guards the author's work                 |
| 4.6     | `journey`: a whole story, by names and keys alone             | A break between two features                                 | Keep. It is the only one that crosses all of them |
| 4.6     | `text`: a story of 300,000 words                              | The app getting slow                                         | Keep                                              |
| 4.5     | `sharedByName`: copies are kept without a word …              | A message that interrupts a screen reader                    | Keep, with one save instead of three              |

Every median in this table is of 13 runs. None of these tests, and none in `everySkin`, is among the tests that failed on GitHub.

The same check is repeated in these groups. Each number is the sum of the medians, again of 13 runs each.

| Seconds | Repeated                                                        | Times                       |
| ------- | --------------------------------------------------------------- | --------------------------- |
| 173     | `everySkin`: the views, the windows, and a page 320 pixels wide | 3 tests in each of 25 skins |
| 22      | `stages`: a note, and the stages with a hint                    | 2 loops through the skins   |
| 9.4     | `search`: the list                                              | 1 loop through the skins    |
| 6.7     | `guidance`: the hub                                             | 1 loop through the skins    |
| 5.9     | `exampleStory`: an example opens with its scenes                | 8 examples                  |
| 4.9     | `pointers`: a pointer can be drawn                              | 1 loop through the skins    |
| 4.9     | `wheelCorner`: its width                                        | 1 loop through the skins    |
| 4.5     | `templates`: a genre gives a story                              | 6 genres                    |
| 4.1     | `wheelBar`: the keys choose how the wheel looks                 | 2 kinds of story, 2 sizes   |

No other test than `everySkin` finds words that can't be read in one of its 25 skins.

### Groups by the time they spend on beginning

Seconds on a Mac, for the tests of one file together.

| File                 | Tests | All | Opening and loading |
| -------------------- | ----- | --- | ------------------- |
| `everySkin`          | 75    | 103 | 40                  |
| `stages`             | 12    | 25  | 10                  |
| `search`             | 21    | 23  | 9                   |
| `trial/threads`      | 8     | 10  | 7                   |
| `trial/sceneActions` | 12    | 8   | 7                   |
| `overview`           | 11    | 7   | 5                   |
| `play`               | 6     | 8   | 5                   |
| `intensity`          | 16    | 9   | 5                   |

In most files with short tests more than half of the time is spent on beginning. Joining such tests would save it too, but one failure would then hide the next, and they couldn't run side by side. Loading faster has neither problem, so it comes first. Only the tests of the skins are worth joining as well: the three of one skin ask the same question, whether everything can be read in it, and a person who mends a skin runs them again anyway. Tests of different behaviours stay apart.

## Recommendations

Savings are seconds of work on GitHub for one commit, out of 830. Where one makes another worth less, the number counts what is left after the ones above it.

| #   | What                                                              | Advice                                                                                                                                   | Saves about | What is still covered, and what is lost                                                                                                                                                                                                                                                                                |
| --- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `openScenes` loads a file through the menu in all but a few tests | Put the story where the app keeps its own copies, before the page opens. Loading a story took 230 ms on a Mac, and opening a kept one 25 | 150         | `files.spec.ts` and `journey.spec.ts` go on loading files as an author does. Tests that say "saved to a file" must still load one                                                                                                                                                                                      |
| 2   | `guidance`: the hub in every skin                                 | Retire                                                                                                                                   | 7           | The step "Wheel" of `throughScreens` shows the same hub, of the same story. `everySkin` checks it in 25 skins and `skins` in the other two. They leave out one rule of axe, that a label contains the words that show, which doesn't depend on the skin and which the other tests of `guidance` check. Nothing is lost |
| 3   | `everySkin` opens a new page three times for each skin            | One test for each skin with three steps, named so that a failure says which                                                              | 27          | All checks stay. A failure in the first step hides the others in that skin. Without 1 it would save 45                                                                                                                                                                                                                 |
| 4   | `stages`: hint and note in every skin                             | One loop, with a check before and after the click                                                                                        | 8           | Both checks stay                                                                                                                                                                                                                                                                                                       |
| 5   | `search`: the list in every skin                                  | A step in `everySkin`                                                                                                                    | 5           | The check stays                                                                                                                                                                                                                                                                                                        |
| 6   | `wheelCorner`: its width in every skin                            | Keep only the part about By chapter                                                                                                      | 4           | `everySkin` checks the width of the Wheel at 320 pixels, and `page.spec.ts` does in Paper. In Neon it isn't checked any more, whose sizes `skins` compares with Paper                                                                                                                                                  |
| 7   | `everySkin`: reload, and going back to Paper, for each skin       | Once is enough, and `skins` does it                                                                                                      | 10          | That a choice is remembered doesn't depend on which one it is                                                                                                                                                                                                                                                          |
| 8   | `exampleStory`: eight examples, and `templates`: six genres       | Move the numbers of stages, scenes and beats to `examples.test.ts` and one for the genres. Keep one of each here                         | 8           | Each story is still read and counted, without a browser. An example that only fails when it is drawn wouldn't be found                                                                                                                                                                                                 |
| 9   | `wheelBar`: a novel and a play, each at two sizes                 | A novel at 1300 and a play at 320 pixels                                                                                                 | 2           | Both words and both sizes. A fault that needs a play on a wide page would be missed                                                                                                                                                                                                                                    |
| 10  | `play`: the whole way at two sizes                                | The whole way once, and only the look at 320 pixels                                                                                      | 1           | Both sizes                                                                                                                                                                                                                                                                                                             |
| 11  | `search`: a setting is found, in Paper and in Neon                | Paper only                                                                                                                               | 2           | With 5, the list is checked in every skin                                                                                                                                                                                                                                                                              |
| 12  | `sketch`, `sharedByName`, `pointers`                              | Make the same check faster, as the table above says                                                                                      | 9           | All of it                                                                                                                                                                                                                                                                                                              |

The numbers add up to 233. The tests that go would have gained from 1 as well, which is counted twice and makes about 5 seconds. So about 230 seconds go, and 600 remain.

**With [#408](https://github.com/trebizondoculpepper/plotty2/issues/408):** that ticket was about the same tests of the skins, and is done. It keeps axe in the page between checks, which made the checks of `stages`, `search` and `guidance` faster, and it kept every check. All times here were taken after it. It left open that these tests begin again for each skin or repeat a check, so 2 to 7 and 11 are what remains. They need a ticket of their own, and its rules should apply there too: every skin and every check stays, and a skin that can't be read, made on purpose, is still found.

**Not recommended**, although these tests run the same functions: the stages of three guides (the names differ in length, and that is what the test is about), the rotation at three widths, a scene that moves nothing at three widths, and the search at two widths of a phone. They look for faults in the layout, which depend on the size. The tests in `…ByName` files repeat what others do with the pointer, but through names and keys. They are the evidence for the accessibility of each feature.

**Obsolete tests:** none was found that checks something the app no longer does. The six tests of the tips go when the guided tours replace them, as [#433](https://github.com/trebizondoculpepper/plotty2/issues/433) says.

## A map of the coverage

The 548 tests ran 6,799 different functions, with those of the libraries. 137 tests ran one that no other test did. 179 tests would be enough to run every function, and 60 of them would run 96 %. That is the lower limit for "the code ran", and far too few to check that it did the right thing.

| Feature              | Its main browser test                      | Others, and why                                                           | After                                      |
| -------------------- | ------------------------------------------ | ------------------------------------------------------------------------- | ------------------------------------------ |
| Reading in each skin | `everySkin`, 75 tests                      | `guidance` 1, `search` 1, `stages` 2, `wheelCorner` 1                     | `everySkin` 25, `stages` 1                 |
| Stages in the hub    | `stages`: with the keys                    | Pointer, phone, links out, three guides at each angle, notes              | The same, less one                         |
| Example stories      | `exampleStory`: Shrek                      | Eight more examples, a copy of one's own, touch                           | One more instead of eight, and a unit test |
| Genres               | `templates`: the six genres stand together | Six genres, touch, the guide                                              | One instead of six, and a unit test        |
| Search               | `search`: by name and by what is said      | 20 others, each with a kind of result, a way back of the focus, or a size | Two fewer                                  |
| The bar of the Wheel | `wheelBar`, 4 tests                        |                                                                           | 2 tests                                    |
| Skins                | `skins`: chosen in System settings         | The same places, windows, the file, touch                                 | The same                                   |

These files ran no function that another file doesn't run too: `lastView`, `journey`, `wheelMoves`, `list`, `fading`, `colorWords`, `scenesByName`, `tagsByName`, `topRows` and those about skins. They were looked at one by one. Each checks something that the others only pass through, such as the view after a refresh, or the place where a scene lands.

## What failed on GitHub

30 jobs of tests failed. Seven of them stopped before a test, and six failed in a unit test. Of the browser tests these failed more than once:

| Times | Test                                                                              |
| ----- | --------------------------------------------------------------------------------- |
| 4     | `overview`: the board scrolls to a chapter, and the unplaced scenes stay in sight |
| 3     | `tagWindow`: a double click on a name in the list opens it too, also in Intensity |
| 3     | `web`: scenes and tags open with the pointer and the keyboard                     |
| 3     | `wheelThreads`: the window of a tag opens from its button, its row and its dot    |
| 2     | `names`: a name of two tags waits for a choice, with the keys and from the tools  |

One commit can be in several runs, so a number can stand for one fault. All of these are short, so speed is no reason to touch them.

## Taking the numbers again

The logs of a run have the time of each test: `gh run view RUN --log`, with lines such as "✓ 12 [page] › e2e/search.spec.ts:413:1 › … (950ms)". The steps come from a reporter for Playwright that adds up `step.duration` by the name of the helper, and the coverage from `page.coverage.startJSCoverage()`. These small scripts and the raw numbers aren't in the repository. GitHub keeps the logs for 90 days.

## The order to do it in

1. Load stories faster (1). It is one helper, and helps every later test too.
2. Take the duplicates out (2, 6, 7, 11).
3. Bring the skins together (3, 4, 5). Measure again first, because 1 makes 3 worth less.
4. Move the examples and genres to unit tests (8), which is a good first group for [#407](https://github.com/trebizondoculpepper/plotty2/issues/407).
5. The rest (9, 10, 12), when someone works on those files anyway.

After that the 30 seconds in which each machine begins are the largest part that is left. Keeping the installed browser in a cache could make them shorter, and would end the rare long waits. It changes the build, so it needs a yes.
