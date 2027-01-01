# How it is built

The other pages say what the app does. This one says what it is made with. It is kept apart so that a tool can be replaced without changing what the app does.

Nothing here has been installed or tried in the new app yet. The facts about each tool come from its own documentation and its published package, read on 28 December 2026. Check them again before installing.

## Decided

The owner agreed to these.

- **A new repository,** with the [build tooling](#build-tooling) of the old one.
- **TypeScript.** The [story file](story-file.md) is TypeScript too, so the app and the file share the same types.
- **Contracts.** The rules of the story data are written down and checked by the computer, in the three ways below.

- **Autonomous development.** The owner sets up the new repository. This documentation and a basic project structure go into it. Then AI agents take over. They work with tickets: one agent mainly designs and writes the tickets, and others implement them. Each piece of work has its own branch and worktree, and several agents work at the same time. [Build order](build-order.md) is written for them.

### The rules of the story

A rule holds for every story, whatever the author does. These are the first ones, and each part of the [story model](story-model.md) adds its own:

- Deleting a tag never deletes a scene, and deleting a scene never deletes a tag or an idea.
- Every scene belongs to exactly one chapter that exists, placed or not, or to the shared unplaced one. `src/model/placement.ts` says which.
- A story has at least one chapter, and the type Unknown.
- No two types have the same name, and no two tags.
- Every link joins two things that exist, and a scene is linked to a tag at most once.
- Every [intensity](story-model.md#the-range-of-an-intensity) is within the range and on a step.
- Moving scenes or chapters loses nothing and doubles nothing.
- The placed scenes divide the wheel without gaps or overlaps, in story order, whichever [size](wheel.md#scene-size) is chosen. With "Equal" they are equally wide.
- Undo and then redo gives exactly the same story.
- Saving, loading and saving again gives the same file.

### Three ways to check them

| Way                                                                                                                   | When                                                       | What it does                                                                                                                                                                                                                             |
| --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Property-based tests,** with [fast-check](https://fast-check.dev/docs/introduction/what-is-property-based-testing/) | While building, on every change to the code                | Makes many stories at random, does [random series of actions](https://fast-check.dev/docs/advanced/model-based-testing/) to them, and checks the rules after each. When one breaks, it looks for the smallest story that still breaks it |
| **A reader of our own**                                                                                               | Whenever a story comes in, from a file or from the browser | Checks that the data has the right shape. It finds the mistakes, and the app then deals with each as [Story file](story-file.md#files-with-mistakes) says, so one mistake doesn't refuse the whole story                                 |
| **Small checks in key functions**                                                                                     | While the app runs                                         | Check what a function is given and what it returns. When one fails, the change isn't made, the story stays as it was, and a message says so                                                                                              |

This tests the rules on many examples. It doesn't prove them.

**Why not Rattle?** It is a language by Anthropic that proves that code keeps its contracts. It was considered and advised against: according to [press](https://thenewstack.io/anthropic-rattle-verified-language/) [reports](https://thenextweb.com/news/anthropic-rattle-programming-language-formal-verification), it only makes Linux programs, not web pages, and is a research preview that isn't maintained.

## Recommended

The owner asked for popular, well-designed components to reuse, so that the app is built faster. These are recommendations, and [not confirmed](open-questions.md#still-open) one by one. There is one for each job. All are free, work with React 19, and leave the look to a style sheet, as [skins](appearance.md#skins) need.

### The base

| Job                                     | Use                                   | Why                                                                                                                                                                                                          |
| --------------------------------------- | ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Building the screen                     | [React](https://react.dev/)           | Most of the components below are made for it                                                                                                                                                                 |
| Building, checking and testing the code | [Vite+](https://viteplus.dev/)        | One tool for all three. The old app uses it                                                                                                                                                                  |
| Skins                                   | Plain style sheets                    | A skin is only a style sheet, so nothing more is needed                                                                                                                                                      |
| Remembering the story                   | The browser's own database, IndexedDB | The simpler store, `localStorage`, holds [at most 5 MiB](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria), which a long story with older copies could pass |
| Testing in real browsers                | [Playwright](https://playwright.dev/) | Drives each screen as an author would. The old app uses it                                                                                                                                                   |

### Components

| Job                                                                            | Use                                                                                                                                     | Licence    | Last release  | Why this one                                                                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Writing the précis and the main text                                           | [Tiptap](https://tiptap.dev/docs/editor/getting-started/overview) 3.35                                                                  | MIT        | December 2026 | It has no look of its own, and the old app already uses it. Its paid extensions aren't needed                                                                                                                                                                                                                       |
| The [Ideas](ideas.md) map                                                      | [React Flow](https://reactflow.dev/) 13.1                                                                                               | MIT        | December 2026 | Cards that can be dragged, links with labels, a small map and snapping to a grid are all there. Cards can be [moved with the arrow keys](https://reactflow.dev/learn/advanced-use/accessibility), and [linked by two taps](https://reactflow.dev/examples/interaction/touch-device) on a touch screen               |
| Dragging scenes and chapters in lists and columns                              | [dnd kit](https://dndkit.com/react/quickstart), the package `@dnd-kit/react` 0.5                                                        | MIT        | December 2026 | It doesn't use the browser's own dragging, which [isn't reliable by touch](common-rules.md#touch). A finger drags [after a short hold](https://dndkit.com/extend/sensors/pointer-sensor), and [keys](https://dndkit.com/extend/sensors/keyboard-sensor) work from the start                                         |
| Where a message of a guided tour stands                                        | [Floating UI](https://floating-ui.com/docs/getting-started), the package `@floating-ui/dom` 1.8                                         | MIT        | December 2026 | Tiptap brings it already. driver.js and React Joyride are whole tours, but they dim or block the page and don’t remember single messages                                                                                                                                                                            |
| Menus, dialogs, lists to choose from and fields                                | [React Aria Components](https://react-aria.adobe.com/) 1.23, by Adobe                                                                   | Apache 2.0 | December 2026 | A [menu](https://react-aria.adobe.com/Menu) opens by right click, long press or keys, as the [scene menu](shared-windows.md#scene-menu) must. It has a [colour picker](https://react-aria.adobe.com/ColorPicker), and is [tested with screen readers](https://react-aria.adobe.com/quality) on computers and phones |
| The shapes of the [Wheel](wheel.md) and the lines of [Intensity](intensity.md) | [d3-shape](https://d3js.org/d3-shape) 3.2 and [d3-scale](https://d3js.org/d3-scale) 4.0                                                 | ISC        | November 2026 | They only do the mathematics of arcs, lines and axes. React draws the result, so style sheets, keys and touch stay in our hands                                                                                                                                                                                     |
| Movement                                                                       | Style sheets first. [Motion](https://motion.dev/docs/react) 15.0 only where they aren't enough, such as cards that slide to a new place | MIT        | December 2026 | Most movement here is simple. Motion can [follow the system's setting](https://motion.dev/docs/react-accessibility) for reduced motion                                                                                                                                                                              |

### Not chosen

- **[visx](https://github.com/airbnb/visx)** for drawing. It is good, free and works with React 19, but it wraps the same d3 mathematics, and nothing has been added to it since June 2026. Using d3 directly leaves one thing less to depend on.
- **[Base UI](https://base-ui.com/react/overview/about)** for menus and dialogs. It is a close second, also free, without a look, and well maintained. React Aria was chosen when a colour picker was still planned. The [colours](shared-windows.md#colours) turned out to be a plain table of buttons.
- **[Pragmatic drag and drop](https://atlassian.design/components/pragmatic-drag-and-drop/about)** by Atlassian, which the old app uses. It is smaller and says that it works on phones too, but it builds on the browser's own dragging. It is the one to fall back on.

### Doubts

Try these in a small sample before building on them:

- **React Flow** shows a small link to its makers in a corner of the map. The licence is free, but they [ask to keep the link](https://reactflow.dev/learn/troubleshooting/remove-attribution) unless one pays for a subscription. Its documentation doesn't say how to make a link with the keyboard, so "Link to…" in the menu must do that.
- **dnd kit** for React hasn't reached version 1.0, so an update can change how it is used. Fix the version. The older package, `@dnd-kit/core`, had its last release in 2024. It passed its trial with mouse, finger and `Escape`. It is used for following the pointer, for the label beside it and for scrolling near an edge. Where a scene lands is read from the page itself at the drop, since the library's own answer can be a moment old after a quick movement.
- **Holding a finger** on a scene both starts a drag and [opens its menu](common-rules.md#clicking-and-selecting). dnd kit and React Aria must agree on which it is: holding and moving drags, and holding still opens the menu. The app measures the press itself, so that the time and the distance are the ones that the specification names, and React Aria draws the menu.
- **Motion** adds about 33 kB when used in the simplest way, and [can't animate](https://motion.dev/docs/react-layout-animations) changes of layout inside drawings such as the Wheel.
- **Large stories.** None of these has been tried with [1,000 scenes](common-rules.md#speed-and-safety).

### What we make ourselves

No ready-made component fits these, because they are particular to this app:

- The Wheel: which wedge the pointer is over, splitting a wedge, and dragging round a circle.
- Dragging points in Intensity.
- The freehand drawing on an idea.
- Windows that float over a view, such as the Scene Inspector and the Jotter, which can be moved and resized while the view stays in use.
- Reading a story file without running it. What [a story file may contain](story-file.md#what-a-file-may-contain) is so little of TypeScript that the app takes it apart itself, in `src/storage/definitions.ts`. A parser for the whole language would only bring in what must then be refused.

## Build tooling

The owner is making a new repository for the new app, and wants the build tooling of the [old one](https://github.com/naunelle/plotty) copied across: it builds by itself, numbers its versions, tests every commit in full, and publishes to GitHub Pages on every merge to main. **This is the one exception to the rule that no code of the old app is reused.** It covers only the files below. This section is a list for the move, as things were on 28 December 2026. Every file named in it is in the old repository. Once the move is done, only [the four jobs](#what-does-each-job) matter.

### What does each job

Everything runs on GitHub, from one file: `.github/workflows/ci.yml`, "Check and publish".

| Job                     | Files                                                                                                                                                                                                                                                     | Settings on GitHub                                                                          | Does it work today?                                                             |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| **Build**               | `package.json` and `package-lock.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `index.html`                                                                                                                        | None                                                                                        | Yes                                                                             |
| **Test every commit**   | `ci.yml` runs the checks, the unit tests, the coverage, the search for unused code, the build and the browser tests. `vite.config.ts` has the rules and `playwright.config.ts` the browser. `.vite-hooks/pre-commit` tidies the format before each commit | None. A failed test doesn't stop a merge                                                    | **Not fully:** see below                                                        |
| **Number the versions** | `src/build/version.ts` with its test, `src/build/build.d.ts`, the `define` part of `vite.config.ts`, and the build step of `ci.yml`. `VersionLabel` shows the number at the bottom right                                                                  | None                                                                                        | **Partly:** see below                                                           |
| **Publish**             | The job `publish` in `ci.yml`. It runs only on main, only after every test has passed, and never puts an older build over a newer one                                                                                                                     | Pages has "GitHub Actions" as its source. The environment `github-pages` only allows `main` | Yes. The live page showed the last finished run, 0.1.148, when this was checked |

These help, and are worth copying too: `.github/dependabot.yml` for weekly updates, `.github/workflows/codeql.yml` for security checks, `dev-server.sh`, `.gitignore`, `src/theme/css.d.ts`, `doc/quality.md`, and the working rules in `CLAUDE.md`. On GitHub, Dependabot's alerts and security updates, secret scanning and push protection are on, and workflows may only read by default.

### What doesn't fully work

- **Not every commit is tested.** GitHub starts one run for each push, and it tests only the last commit in it. The old repository solves that with a rule to push each commit on its own, which nothing enforces. A commit on another branch isn't tested at all until it has a pull request.
- **Failed work can get into main.** The branch isn't protected. A failed commit isn't published, but it is in main.
- **Only the last part of the version number goes up by itself.** It is the number of the run, so 0.1.148 is followed by 0.1.149. Runs that fail or belong to a pull request use up a number too, so some are skipped. The first two parts are changed by hand in `package.json`. No tags or releases are made, so an old version can only be found by the commit that its label names.
- **Browser tests use only Chromium,** the base of Chrome. Safari, Firefox and touch screens aren't covered.
- **The security check stands apart.** CodeQL runs on main and once a week. It doesn't hold up publishing, and doesn't look at pull requests.

### What must change in the new repository

In the old repository all work goes straight to `main`. In the new one it arrives there on branches, from [several agents at once](#several-agents-at-once).

1. **Test every branch.** In `ci.yml`, `push` must cover all branches and not only `main`. `pull_request` can then go, or every commit is tested twice. Publishing stays limited to `main`. To test every single commit even when several are pushed together, the rule of one commit in each push stays, or the workflow goes through the commits one by one.
2. **Protect main.** A ruleset on GitHub lets a change in only through a pull request whose `checks` job has passed, and whose branch is up to date with `main`. The change then merges by itself, for which "Allow auto-merge" must be on. The owner wants the app developed autonomously, and that nobody has to approve each change is a reading of that.
3. **Working rules.** `CLAUDE.md` says to work on `main` without branches, and to push without asking. The first changes. The second becomes: a change merges by itself once every test has passed.
4. **The address path.** `/plotty/` is in `vite.config.ts` as `base`, and twice in `playwright.config.ts`. It becomes the name of the new repository between slashes. `README.md` and `CLAUDE.md` mention it too. With a web address of its own the path is `/`.
5. **Pages.** Choose "GitHub Actions" as the source, under Settings and then Pages, before the first publish. Allow only `main` in the environment `github-pages`. On a free account, [Pages needs a public repository](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages).
6. **Other settings.** Files don't carry over the settings for Dependabot, secret scanning and push protection. Turn them on again.
7. **Name and number.** Change `name` in `package.json`, the title in `index.html`, and the first two parts of the version. The new app starts at 2.0, so that no version is mistaken for one of the old app. The last part starts again at 1 whenever the first two change, and counts commits instead of runs, so that no run on a branch uses up a number.
8. **Packages.** Take out what only the old app needs, add the [chosen components](#recommended) and fast-check, and make a new `package-lock.json`.
9. **Folders.** The coverage limits and the rules on which layer may use which, in `vite.config.ts`, name `src/model`, `src/storage`, `src/state` and others. Keep those names or change the rules with them.

### Several agents at once

A worktree is a second folder of the same repository, with a branch of its own. The tooling was tried with several of them in a throwaway copy. Most of it holds up, and these parts need a change:

| Part                                               | What happens                                                                                                                                                                                           | What to do                                                                                                             |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- |
| **Commit hook, one worktree for each agent**       | Safe. Two agents made ten commits each at the same time, with unfinished changes lying beside them, and nothing was lost or mixed up                                                                   | Nothing                                                                                                                |
| **Commit hook, two agents in one folder**          | **Not safe.** The hook put the other agent's edits into the commit, three times out of three. When the check failed, it put the files back and lost 12 of the 40 lines that the other had just written | Never let two agents share a folder. Put this in `CLAUDE.md`                                                           |
| **Commit hook in a new worktree**                  | It doesn't run at all, and says nothing, until packages are installed there                                                                                                                            | Run `npm ci` first in every new worktree, by a script that makes the worktree                                          |
| **Packages**                                       | Every worktree needs its own, about 290 MB. After taking in changes from `main` they can be out of date, and the build then fails                                                                      | Run `npm ci` again when `package-lock.json` has changed, as `dev-server.sh` does                                       |
| **Port of the browser tests**                      | It is fixed at 4179 in `playwright.config.ts`. The second worktree that runs them at the same time gets an error                                                                                       | Take the port from the environment, or let the system choose a free one                                                |
| **Version numbers, merges close together**         | They hold up. Every run has a number of its own, publishing waits in line, and an older build never replaces a newer one. With every branch tested, more numbers are skipped                           | Nothing                                                                                                                |
| **Two changes that pass alone and break together** | Nothing stops them today                                                                                                                                                                               | Let in only branches that are up to date with `main`. After each merge, the others take in `main` and are tested again |

GitHub has a [merge queue](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/configuring-pull-request-merges/managing-a-merge-queue) that does the last of these by itself, but only for repositories that belong to an organisation. The old one belongs to a personal account. On a free account GitHub runs [at most 20 jobs](https://docs.github.com/en/actions/reference/limits) at the same time, and the others wait.

**Fewer files that everyone changes.** Agents get in each other's way where they edit the same file. So:

- Each view has a folder of its own, with its screen, style sheet and tests.
- Views are found by the app: the file `view.ts` in the folder of each view says its name, the place of its tab and what it shows, so that adding a view changes no shared list. A second view in the same folder has a file such as `encounters.view.ts`, and can share its screen with the first, so that what is chosen stays between the two. What such a file holds is in `src/view.ts`.
- Views never use each other's code. What two of them need is a shared part, and has a ticket of its own that comes first.
- Packages are added in the foundations, before work goes side by side, because `package-lock.json` is hard to merge.
- Questions and assumptions go into the ticket at once. One agent, the designer, carries them into [Open questions](open-questions.md).

### What to leave behind

These only serve the prototype or the old app:

- `prototype/`, `e2e/prototype.spec.ts`, and `src/testing/prototype.ts` and `prototype.test.ts`, which compare the old app with the prototype.
- The parts that name them: `--exclude src/testing/prototype.test.ts` in the script `test:coverage`, the two `ignorePatterns` in `vite.config.ts`, `paths-ignore` in `codeql.yml`, and `PROTOTYPE` in `e2e/helpers.ts`.
- All other tests in `e2e/` and `src/`. They test the old screens and the old Markdown file. The new app gets its own, from the "Checks" on each page.
- `@atlaskit/pragmatic-drag-and-drop`, unless dnd kit fails its trial. `prosemirror-view` is held at one version for the old editor, so try without that first.
- `doc/plans/` and `doc/prompts/`, which plan the old app.

## Checks

- Each rule above has a property-based test, and breaking the rule on purpose makes that test fail.
- Taking any one component out changes only the part of the code that wraps it, and nothing in the story file.
- The app doesn't load anything from another site, components and fonts included.
- A commit with a failing test, on any branch, gets a failed run, can't be merged, and isn't published.
- A merge to main is on the live page a few minutes later, with a higher version number.
