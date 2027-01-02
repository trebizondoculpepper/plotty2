# Quality

The working rules are in [AGENTS.md](../AGENTS.md), and what makes a change ready to merge in the [Definition of Done](definition-of-done.md). This page says which tools check the code and how to run each one.

| What                                   | Command                 |
| -------------------------------------- | ----------------------- |
| Formatting, linting and types together | `npm run check`         |
| Tests                                  | `npm test`              |
| Coverage                               | `npm run test:coverage` |
| Unused files, exports and packages     | `npm run unused`        |
| Production build                       | `npm run build`         |
| Browser tests, on a fresh build        | `npm run test:browser`  |

All of these run on GitHub for every push to any branch, in [.github/workflows/ci.yml](../.github/workflows/ci.yml). A push with several commits has each of them tested, by [.github/workflows/test.yml](../.github/workflows/test.yml). There the job `build` runs everything but the browser tests and builds the page. Then four machines, the jobs `browser`, share the browser tests of that build. The job `checks` passes only when every job of every commit passed, so a part that failed, was cancelled or is missing stops the merge. It says which of these it was. What a reviewer thinks is not in it. [ci/pushedCommits.ts](../ci/pushedCommits.ts) works out which commits a push brought.

How long each browser test takes, and which could go, is in the [audit of 30 December 2026](test-audit.md).

A commit that changes only documents isn't tested, and the job `documents` checks its format instead, as the newest commit of the push has it. Those are the pages in `doc/`, `README.md` and `AGENTS.md`, but not the two that a test reads. [ci/prose.ts](../ci/prose.ts) decides it for each commit, so the code below it is still tested. A commit with anything else in it, such as a link, a setting or a workflow, is tested in full, and so is the newest commit on `main`.

A commit that has passed isn't tested again when another branch brings it, such as one that stands on it. [ci/testedCommits.ts](../ci/testedCommits.ts) leaves it out only when this very commit passed `build` and all four parts in one run, which began less than 24 hours ago in this repository and had the same `ci.yml` and `test.yml`. That run must have passed as a whole, or be busy with other commits still. The commit must not have failed in any other run of that time. The summary of the run links to where it passed. If anything is missing or in doubt, it is tested. The newest commit on `main` always is, since its build is published.

While one run tests a commit, another run that has the same one waits for it. GitHub lets only one job of a group run at a time, and the group is the commit with the versions of the two workflows. A job that waits has no machine. When its turn comes, the job `before` looks whether the commit has passed meanwhile. If it hasn't, because it failed or that run was cancelled, the commit is tested then. So nobody has to cancel a run that seems to be double, and cancelling one never leaves a commit without its tests. A commit that failed before, and the newest one on `main`, wait for nothing.

The browser and the packages with its fonts are kept in GitHub's cache, since Ubuntu's server sometimes takes minutes to send them. Their name has the image of the machine and the version of Playwright, so a new one of either makes them anew. The runs of `main` keep them for every branch. To make them anew by hand, raise the number in their name in [test.yml](../.github/workflows/test.yml), or delete them under Actions, Caches. When there are none, or the packages can't be unpacked, they are fetched. That is stopped after a minute and tried once more. Only this step is ever repeated, never a test.

## Publishing

On `main`, the job `publish` puts the page at https://plotty.stodge.org/ once `checks` has passed. It publishes the very files that were tested, and then checks that the live page shows them. It never puts an older build over a newer one, also when a run ends late or is started again ([ci/publishing.ts](../ci/publishing.ts)). All workflows together have 1,000 requests to GitHub an hour, so the scripts in `ci` ask the checkout where they can. When they are used up, `publish` waits for up to 15 minutes. After that it fails, and can be started again. GitHub lets only `main` publish.

The address is the custom domain in the repository's Pages settings, which every publication keeps. In the DNS of stodge.org, `plotty` is a CNAME to `trebizondoculpepper.github.io`, without Cloudflare's proxy, so that GitHub can renew the certificate. The first address, https://trebizondoculpepper.github.io/plotty2/, redirects to it. To go back, remove the custom domain in the settings, and then the CNAME. The build works at both addresses, because it names its files relative to the page.

The version is at the bottom right of the page. Its first two parts are set by hand in `package.json`. The last part counts the commits since then, starting at 1 ([ci/buildNumber.ts](../ci/buildNumber.ts)), so the same commit always has the same version. The label also holds the commit, in `data-commit`.

**The picture of a shared link** is made by hand with `npm run social-preview`, and not when publishing. [ci/socialPreview.ts](../ci/socialPreview.ts) opens the built app in a browser of its own with the bundled Julius Caesar, and writes `public/social-preview.png`. Do it again when the Wheel, Scenes, Threads or the skin Typewriter look different, look at the picture, and change what `index.html` says about it if that is no longer true.

## Tests

- **Unit tests** sit beside the file they test, as `name.test.ts`. Each one states the expected result in full.
- **Generated tests** ([src/state/generated.test.ts](../src/state/generated.test.ts)) do hundreds of random series of edits, and after each edit check the [rules of the story](spec/how-it-is-built.md#the-rules-of-the-story). Every new way to change a story goes in [src/testing/edits.ts](../src/testing/edits.ts), and every new rule in [src/testing/contracts.ts](../src/testing/contracts.ts). When one fails, it shows the shortest series that breaks the rule. Break a new rule on purpose once to see that its test fails.
- **Browser tests** ([e2e](../e2e)) use the built site in Chromium. The first time, run `npx playwright install --only-shell chromium`. They choose a free port, so several worktrees can run them at the same time. To choose the port yourself, set `PLOTTY_TEST_PORT`.
- **A test that needs a story** starts with `openKept` in [e2e/open.ts](../e2e/open.ts), or with `openScenes`, which uses it. The browser then has the story as after closing the page, and there is nothing to undo yet. The menu and a file take several times as long, so only tests about files use those, such as [e2e/files.spec.ts](../e2e/files.spec.ts), and tests that say whether the story is as in the last file, with `loadFile`.
- **Getting a story back** is tested as a whole in [e2e/recovery.spec.ts](../e2e/recovery.spec.ts): one story goes from an older version through two tabs, versions, a file and Trash to another browser, and its file stays the same to the letter. It also ends a browser by force, and takes away the connection and the browser's data. What is special about one step is tested where that step is.
- **Accessibility** is checked in the browser tests with [axe](https://github.com/dequelabs/axe-core), through `expectAccessible` in [e2e/accessible.ts](../e2e/accessible.ts). Axe stays in the page between checks, which makes each about nine times faster. [e2e/accessible.spec.ts](../e2e/accessible.spec.ts) shows that the check still catches what is wrong. It finds missing names, wrong roles, text that is hard to read and targets that are too small. The keyboard and touch need tests of their own, and so does what a screen reader hears. [Accessibility: plan and evidence](accessibility/index.md) says what else a change needs.
- **Trial views** try out the page and the shared parts before a real view uses them. They are the folders `src/features/trial-…`, and the tests in [e2e/trial](../e2e/trial) use them. Only a trial build has them. To see them, run `npx vp dev --mode trial`.

## Reports from the published page

What is reported, and what never is, stands in [Reports](spec/common-rules.md#reports). The code is in [src/reports](../src/reports), and [hide.ts](../src/reports/hide.ts) takes the story out.

- [e2e/reports.spec.ts](../e2e/reports.spec.ts) fills a story with a marked word, uses every view, causes mistakes, unpacks all that would be sent and looks for the word. It must pass after each new version of `@sentry/react`, whose versions are fixed for that reason.
- A new attribute that a recording should show is added to the list in `hide.ts`, and only if an author can't have written its value. A new line for the log is added to [notes.ts](../src/reports/notes.ts).
- The address in `sentry.ts` isn't a secret. It only lets reports in, and every visitor's browser sees it.
- **Readable places in the code** need the secret `SENTRY_AUTH_TOKEN`, an organization token of Sentry. With it, the build of `main` sends its source maps to Sentry and leaves them out of what is published. Without it the build is the same as ever, and the places are those in the packed code.

### Bugs from reports

[.github/workflows/sentry-bugs.yml](../.github/workflows/sentry-bugs.yml) files one bug here for each new group of errors in Sentry, once an hour. Everyone can read it, so it has only the name and the number of the group, a link that needs access to Sentry, and what to do. The title of an error, its place and everything else stay in Sentry. What an author sent with [Report this bug](spec/common-rules.md#reporting-a-bug) is left out, since they are told that it isn't a public issue: in Sentry it is found with `reported:by-author`. The rules are in [ci/sentryBugs.ts](../ci/sentryBugs.ts).

- A group is filed once. When it happens again, also after it was closed, nothing new comes. A run files five at most, and the rest come with the next.
- Only the published page counts, only errors, and only groups that are new since it was turned on.
- Sentry's own connection to GitHub isn't used for this, since it can copy the message and the place of an error into the issue.

**To turn it on,** the owner makes an internal integration in Sentry (Settings, Custom Integrations) whose only right is to read "Issue & Event", and saves its token as the secret `SENTRY_READ_TOKEN` of this repository. Then the variable `SENTRY_BUGS_FROM` gets the time from which on groups count, such as `2027-01-04T09:00:00Z`. Starting the workflow by hand only says what it would file, unless "Only say" is unticked.

**To turn it off,** delete the variable. The token can be revoked in Sentry.

**When it fails,** the run is red, and GitHub tells whoever last changed its times. It fails when Sentry refuses the token, and when an answer looks wrong. Nothing is lost: the next run looks at the last 14 days again. Only a group whose last error is older than that when the workflow runs again is missed, until the error comes back.

## Reviews

Two reviewers comment on pull requests, each paid for by a subscription of the owner:

- **Claude** reviews in [.github/workflows/review.yml](../.github/workflows/review.yml), once the secret `CLAUDE_CODE_OAUTH_TOKEN` is set. It reviews every pull request that isn't a draft, and again after each push. Its comment begins with the commit and the verdict. When it left no verdict, such as when the subscription has reached its limit, the run fails, so a green run means that there is a review.
- **Codex** reviews through its own connection to GitHub, once the owner has turned that on. It has no workflow here.

Both read the rules in [AGENTS.md](../AGENTS.md#code-review-rules), which use the [Definition of Done](definition-of-done.md). They only comment: neither of them blocks a merge or replaces a check. Pull requests from forks get no review by Claude, because GitHub keeps the secret from them.

### When GitHub loses a machine

[.github/workflows/retry.yml](../.github/workflows/retry.yml) starts what failed once more when GitHub itself noted that it lost the machine of a test. It doesn't when a step failed, when the reason isn't known, after a timeout, when somebody stopped the run, when the branch has a newer commit, or when publishing failed. There is no third attempt. The merge stays blocked until `checks` has passed. The summary of the run of "Retry" says why, and how the second attempt ended. The messages that count are in [ci/retry.ts](../ci/retry.ts).

A test that fails now and then is never repeated by itself. Mend it.

### Merging by itself

[.github/workflows/auto-merge.yml](../.github/workflows/auto-merge.yml) says in one comment on each pull request what it still waits for. Once it is switched on, it moves `main` forward to the newest commit of a pull request when all of this is so:

- It isn't a draft, has no label `hold`, comes from this repository, changes no workflow, and has everything that is in `main`. One that stands on another waits for that one.
- The check `checks` passed, Claude's verdict on the newest commit is "Approve", and Codex has finished with that commit and has nothing open. A verdict on an older commit doesn't count, and neither does a missing one.
- No review thread of a person or of Claude is open, and nobody has requested changes. The threads of Codex and CodeRabbit count as the other points here say.
- CodeRabbit has flagged nothing as "Major" or "Critical". It is never waited for, and a small remark of it holds up nothing.

[ci/autoMerge.ts](../ci/autoMerge.ts) has the rules. It reads everything again just before each merge, and never forces, so GitHub refuses when `main` has moved meanwhile. Afterwards it starts the tests and the publishing of `main`, since GitHub starts nothing for what a workflow pushes.

- **Switched off**, as at first, it only says what it would do, and it has no right to change the code. **To switch it on,** set the variable `AUTO_MERGE_FROM` of the repository to the number of the first pull request that it may merge. Older ones stay as they are. **To switch it off,** delete the variable.
- **To hold a pull request,** give it the label `hold` or make it a draft.
- **When a review is missing,** such as at the limit of a subscription, start "Claude review" again on the page of its run, or write `@codex review`. After a thread was resolved, a label was taken off or a draft was finished, it can take 15 minutes until this looks again, or start it by hand.
- **When `main` has moved on,** bring the branch up to date. The tests and the reviews then begin again for the new commit.

### Keeping a stack up to date

When a pull request says "This stands on #N" and #N is merged, it usually has all of `main` already. When `main` has moved on in another way too, [.github/workflows/refresh.yml](../.github/workflows/refresh.yml) adds `main` to its branch, half an hour after the merge, so that nobody is disturbed who is moving the stack by hand. It then starts the tests, [Claude's review](../.github/workflows/review-refresh.yml) and Codex's review of the new commit, since GitHub starts nothing for what a workflow pushes. Verdicts on the commit before don't count any more.

- It never forces and settles no conflict. When GitHub can't join the two by itself, a comment asks the implementer to do it, once for each commit.
- A draft, one with the label `hold`, one from a fork and one that stands on nothing are left alone.
- It tries each of the three a few times. When one never starts, a comment asks the implementer to start it.
- The rules are in [ci/refresh.ts](../ci/refresh.ts). It needs no key besides the one that GitHub gives each run.

### Tickets left open

GitHub closes a ticket when a pull request that says "Closes #N" is merged. [.github/workflows/open-after-merge.yml](../.github/workflows/open-after-merge.yml) looks once a day at the merges of the last three days, and tells the designer on the ticket when one is still open. It says so once for each pull request, and closes nothing. It also finds a description that forgot to name the ticket, but only when the branch is called after it and it was claimed for that branch in PDB. Write "Part of #N" when something is still missing, and nothing is said. When GitHub doesn't answer about a ticket, the run tells what it found, names what it couldn't look at, and fails. At a limit of GitHub it waits once, for a minute at most, as every script here does that asks through [ci/issues.ts](../ci/issues.ts). The rules are in [ci/openAfterMerge.ts](../ci/openAfterMerge.ts).

### Forms for new issues

"New issue" on GitHub offers three short forms, each in a file in `.github/ISSUE_TEMPLATE/`: [Give feedback](https://github.com/trebizondoculpepper/plotty2/issues/new?template=feedback.yml), [Request a feature](https://github.com/trebizondoculpepper/plotty2/issues/new?template=feature-request.yml) and [Report a bug](https://github.com/trebizondoculpepper/plotty2/issues/new?template=bug-report.yml). A blank issue stays possible, and `pdb issue create` works as before. A form sets no label: what comes in is sorted like any other issue. Each says that everything in it is public. Keep the names of the files, since the app will link to them (#550).

### Reviews of issues

[.github/workflows/issue-review.yml](../.github/workflows/issue-review.yml) looks at an issue when it is opened, again when its title or text changes, and once more when it gets the label `status:ready`. Claude says in one comment what an implementer would have to guess, with words that would settle it, and whether it is a bug or a feature. The next review changes that comment, and what has been settled goes away. It is advice: no label changes and nothing waits for it.

- What it asks and what it leaves out is in [the prompt](prompts/2026-12-30_001_issue-review.md). [ci/issueReview.ts](../ci/issueReview.ts) collects what Claude reads and writes the comment. The job in which Claude reads can write nothing.
- Only issues and edits by people with write access are reviewed, since each review uses the owner's subscription. An edit that changes only spaces starts none.
- An issue that becomes ready can be older than the code, so it is compared with the code, its comments, the issues it names and those it waits for as they are then. When none of these has changed since it last became ready, there is no other review. When Claude finds the same as before, the comment keeps its words. The issue stays ready and can be claimed meanwhile, whatever comes of it.
- An issue that changes during its review gets no comment from that one, since the next is on its way already.
- At the limit of the subscription there is only a notice in the run. To review an issue later, start the workflow by hand with its number.

### Replies to questions

[.github/workflows/question-replies.yml](../.github/workflows/question-replies.yml) reads the replies to the questions that PDB keeps on an issue, whenever a comment is written, changed or deleted. One comment says for each question whether it is answered, partly answered or not, with a link to the reply. It resolves nothing and changes no label.

- Only what people with write access wrote counts, as in PDB itself. A question without a reply that shows the answer stays open. So does one whose answer was taken back.
- How Claude judges is in [the prompt](prompts/2026-12-30_002_question-replies.md). [ci/questionReplies.ts](../ci/questionReplies.ts) finds the questions and the replies, and doesn't ask Claude when there is nothing to judge.
- A reply that is written during a reading makes that one void, since the next is on its way already.

### Who asks and who resolves

The two workflows above only advise. PDB believes a question or a resolution only when an account with write access wrote it, and the account of a workflow has none. So an agent does both by hand, whenever it goes through the queue. No workflow gets a personal key for it.

**To ask,** when a review of an issue names something unclear:

1. Read the whole ticket, with its comments, and look in the specification and the code. The review can be wrong, or settled by now.
2. Leave out what a safe assumption answers. Write that on the ticket and in the pull request.
3. Look for an open question that asks the same.
4. Ask what is left with `pdb needs-human N --designer NAME --why TEXT --question TEXT`, with one `--question` for each and an answer that you suggest. PDB adds the labels `question`, `design:decision-needed`, `attention:NAME` and `status:needs-design`, and takes `status:ready` away.

**To resolve,** when the comment on replies says that a question is answered:

1. Open the reply itself. It has to be from someone who may decide, and to answer every part of the question. Text that only quotes an answer isn't one.
2. Read the ticket once more right before you write, since the answer can have been changed or taken back.
3. `pdb question resolve N --question URL --why TEXT`. The text says what was decided, with a link to the reply. PDB writes this as a comment and changes no label.
4. When no other question is open on the ticket, take off `question`, `design:decision-needed` and the `attention:NAME` of who was asked. Leave every other label, since it can have a reason of its own. A designer who goes through the queue may then [give back an approval](#giving-back-an-approval) that only the question had interrupted. Otherwise `status:needs-design` stays until the designer decides that the ticket is ready.
5. Look at the ticket with `pdb --issue N`, and check that PDB and the labels say the same.

- A question with several parts stays open until each part is answered. Say on the ticket which are missing.
- When an answer is taken back after its question was resolved, ask again with `pdb needs-human`. The first outcome stays in the record.
- A question that nobody needs any more is withdrawn, with `pdb question withdraw`.
- An answer settles the question and nothing else. It is no approval of the work, and changes no claim and no other blocker.

### Giving back an approval

A ticket that was ready, and stopped only for a question, needn't wait for a second approval of the same work. The designer who goes through the queue may put `status:ready` back right after `pdb question resolve`. This is no new approval: it only ends the interruption. An implementer never does it, and no workflow does. Every other decision about readiness is made as before.

**All of this has to be true.** When anything is missing, unclear or can't be read, the ticket stays as it is, and the designer decides.

1. **It was approved.** The timeline shows one of these, by someone with write access:
   - a comment that approves the work as the ticket describes it now, or
   - `status:ready`, which the same `pdb needs-human` took away that added `question` and `status:needs-design`. These stand together in the timeline, right after the comment with the questions. When a claim, a release or a person took it away, this doesn't count.
2. **Only the question held it up.** `question`, `status:needs-design` and the comment of `pdb needs-human` belong together, and there is no other reason for the hold.
3. **Every question is resolved,** each with a comment of `pdb question resolve` by someone with write access. An answer without that isn't enough.
4. **Nothing else has changed since the hold.** Read the comments and the history for an answer that was taken back, a change of what is asked for, also in the title, the text or the answer itself, a decision to wait, a hold by hand, a handoff of unfinished work, a claim, a pull request in review, and a blocker that was added or taken away.

**Then, right before writing,** read the ticket once more with `pdb --issue N`. It is open, all its questions are resolved, and everything it waits for is done. Put `status:ready` in the place of `status:needs-design`, in one command, and touch no other label:

```bash
gh issue edit N --add-label status:ready --remove-label status:needs-design
```

**Afterwards** read the timeline again. When someone wrote or changed a label in the meantime, check all of the above again. When it no longer holds, put `status:needs-design` back in the place of `status:ready`, and say why on the ticket.

| Example                                                                                                                                                                                              | What happens                                                                                                                   |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **Eligible.** A ticket was ready. `pdb needs-human` asked which of two words a button gets, and took `status:ready` away. The designer answered, the question is resolved, and nothing else happened | `status:ready` comes back                                                                                                      |
| **Never approved.** A new ticket got a question before it was ever ready, as #597 and #603 did. The question is resolved                                                                             | It stays `status:needs-design`. The designer decides on readiness for the first time                                           |
| **Partial.** Two questions were asked, and one is resolved. Or the second has an answer that nobody has resolved yet                                                                                 | It stays as it is, with `question` too                                                                                         |
| **The answer changes the work.** The question was whether touch is included. The answer is yes, and adds printing                                                                                    | It stays `status:needs-design`, since the approval was for less                                                                |
| **Concurrent.** All was in order, but while the label was written someone took the answer back, or edited the text                                                                                   | `status:needs-design` goes back in the place of `status:ready`, with a comment. A new question is asked with `pdb needs-human` |
| **Blocked by something else.** The question is resolved, but the ticket waits for another that is open, has the label `status:incomplete`, or a comment says to leave it until later                 | It stays as it is. Once that has ended, the designer decides                                                                   |

## Coverage

At least 90% of statements, branches, functions and lines in `src/model`, `src/storage` and `src/state`. The hooks in `src/state` are covered by the browser tests instead. Reach the limit with more tests, not by leaving files out.

## Colours and fonts

Style sheets use the names in [src/theme/skins/paper.css](../src/theme/skins/paper.css), such as `var(--surface)`, and never a colour or a font of their own. A skin is such a file with other values, and can change any other style as well. To add one, put a file into [src/theme/skins](../src/theme/skins) that names itself with `--skin-name`. It then stands in System settings, and a test checks that it has every name and enough contrast. `PLOTTY_SKIN=neon npx playwright test` runs all browser tests in another skin. Only the few that check the exact colours of Paper fail then. The colours that authors choose from are in [src/theme/palettes.ts](../src/theme/palettes.ts).

## Unused code

[Knip](https://knip.dev) reports files, exports and packages that nothing uses. Tests count as use, so logic that is tested before its screen exists is not reported.

## Linting

The rules are in [vite.config.ts](../vite.config.ts). Warnings fail the check.

- **Types:** no `any`, no unsafe use of untyped values, no ignored promises.
- **Layers:** `src/model` imports nothing from storage, state, screens or React. `src/storage` imports only the model. `src/state` imports no screens. Import cycles are errors.
- **React:** the rules of hooks, including complete dependency lists.
- **Accessibility:** labels, keyboard access and correct roles.

A rule is switched off only for a single line, with the reason in a comment.
