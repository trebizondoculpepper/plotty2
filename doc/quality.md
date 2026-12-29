# Quality

The working rules are in [AGENTS.md](../AGENTS.md). This page says which tools check the code and how to run each one.

| What                                   | Command                 |
| -------------------------------------- | ----------------------- |
| Formatting, linting and types together | `npm run check`         |
| Tests                                  | `npm test`              |
| Coverage                               | `npm run test:coverage` |
| Unused files, exports and packages     | `npm run unused`        |
| Production build                       | `npm run build`         |
| Browser tests, on a fresh build        | `npm run test:browser`  |

All of these run on GitHub for every push to any branch, in [.github/workflows/ci.yml](../.github/workflows/ci.yml). A push with several commits has each of them tested, in a job of its own. The job `checks` passes only when all of them passed. [ci/pushedCommits.ts](../ci/pushedCommits.ts) works out which commits a push brought.

## Tests

- **Unit tests** sit beside the file they test, as `name.test.ts`. Each one states the expected result in full.
- **Browser tests** ([e2e](../e2e)) use the built site in Chromium. The first time, run `npx playwright install --only-shell chromium`. They choose a free port, so several worktrees can run them at the same time. To choose the port yourself, set `PLOTTY_TEST_PORT`.
- **Trial views** try out the page and the shared parts before a real view uses them. They are the folders `src/features/trial-…`, and the tests in [e2e/trial](../e2e/trial) use them. Only a trial build has them. To see them, run `npx vp dev --mode trial`.

## Coverage

At least 90% of statements, branches, functions and lines in `src/model`, `src/storage` and `src/state`. The hooks in `src/state` are covered by the browser tests instead. Reach the limit with more tests, not by leaving files out.

## Unused code

[Knip](https://knip.dev) reports files, exports and packages that nothing uses. Tests count as use, so logic that is tested before its screen exists is not reported.

## Linting

The rules are in [vite.config.ts](../vite.config.ts). Warnings fail the check.

- **Types:** no `any`, no unsafe use of untyped values, no ignored promises.
- **Layers:** `src/model` imports nothing from storage, state, screens or React. `src/storage` imports only the model. `src/state` imports no screens. Import cycles are errors.
- **React:** the rules of hooks, including complete dependency lists.
- **Accessibility:** labels, keyboard access and correct roles.

A rule is switched off only for a single line, with the reason in a comment.
