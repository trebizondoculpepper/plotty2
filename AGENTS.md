# Plotty

`CLAUDE.md` is a link to this file, so every agent reads the same rules.

## Current priority

First, show that planning a plot in Plotty is useful and fun. Prioritise changes an author can try in a demo, such as rearranging scenes on the wheel and seeing how a character’s thread changes. Keep existing work safe. Further improvements to saving, loading and convenience features, including cloud history, can wait until the core experience proves itself.

A ready bug fix comes before new features, whenever the next ticket is chosen. Work that has begun is finished first. A fix that is blocked stays in the list with its reason, and other work goes on meanwhile.

## Working rules

- The [specification](doc/spec/index.md) says what to build. When it is wrong or silent, change it in the same piece of work as the code.
- A change is ready to merge when it meets the [Definition of Done](doc/definition-of-done.md). Look at it while planning and again before review, also when the ticket says nothing about it.
- Work on tickets. Each ticket has its own branch and its own worktree, and reaches `main` through a pull request whose checks pass.
- If you are the implementer, ask your questions on the ticket and not in chat with a person. Write the question as a comment, and mark the ticket as needing human attention. `pdb needs-human N --designer NAME --why TEXT --question TEXT` does both. Then go on with the next ticket. Never stop work because a question has no answer yet.
- Before you code anything that an author sees or does, write its accessibility plan, and bring evidence to the review, as in [Accessibility: plan and evidence](doc/accessibility/index.md). A reviewer sends visual work without them back.
- Settings, guidance and views never change what an author wrote. Only an action whose purpose is to edit does. The rule is in [Settings and views](doc/spec/common-rules.md#settings-and-views), and a new setting gets a line in its test.
- Never let two agents share a folder. The commit hook can mix up or lose their changes.
- Run `npm ci` first in every new worktree, and again whenever `package-lock.json` has changed. Until then the commit hook doesn't run.
- Never force push `main` or rewrite its history.
- Write everything in TypeScript. No untyped JavaScript unless there is a special reason, and say what the reason is in a comment in the file.
- Reuse no code from the [old repository](https://github.com/Naunelle/plotty), apart from the [build tooling](doc/spec/how-it-is-built.md#build-tooling).
- This repository is public. Keep private details, such as email addresses, keys and internal addresses, out of files, commits and tickets.
- Prompts for other tools go in `doc/prompts/`, named `<date>_<serial>_<filename>.md`. The serial restarts at 001 each day.

## Project facts

- Built with Vite+. `./dev-server.sh` installs what is needed and starts the app. The live page is https://plotty.stodge.org/.
- How to check the code, and what the linter enforces, is in [doc/quality.md](doc/quality.md).

## Code Review Rules

For whoever reviews a pull request here. The [Definition of Done](doc/definition-of-done.md) says what every change meets, and what a review can lead to. The checks already cover types, lint, formatting, tests and unused code, so leave those out.

- **No author loses work.** Flag a change that can drop or alter part of a story on saving, loading, autosaving or Undo. A new field of a story needs all of: `src/storage/storyFile.ts`, the writer, the reader and `doc/spec/story-file.md`. An older file must still load.
- **A setting or a view changes no story.** Flag one that alters what the author wrote, clears Undo, or applies a template again to a story that exists. Its line in `e2e/settingsKeepWork.spec.ts` must be there.
- **Everything can be done by keyboard, by touch and by name.** Flag a control without a name or without keys, a focus that gets lost, and a state shown by colour alone.
- **The specification agrees with the code.** Flag a change in behaviour that `doc/spec/` doesn't have, or that contradicts it.
- **Nothing private is published.** Flag email addresses, keys and internal addresses, and anything that sends a story off the device.

<!-- pdb:coordination:start -->

## Coordination with Presidential Daily Briefing (pdb)

This project (trebizondoculpepper/plotty2) uses pdb for status, priorities, claims and handoffs.

- At the start of every session, read the current rules: `pdb rules`.
- A generated snapshot of those rules lives in `rules.md` in this project; `pdb onboard` refreshes it, and `pdb rules` is always current.
- First use: `pdb --repo trebizondoculpepper/plotty2 --role implementer|designer`. PDB reuses or safely creates your identity, saves it and continues. If selection is ambiguous, select your logical entry with --entry KEY. A verified binding retains it; unsupported sessions must keep passing --entry KEY on every invocation. Never reuse another agent's name.
- See what to do next: `pdb --repo trebizondoculpepper/plotty2`. Help: `pdb --help`; onboarding: `pdb onboard --repo trebizondoculpepper/plotty2`.
- MCP clients: `pdb-mcp --repo trebizondoculpepper/plotty2`.
- Prefer pdb over raw gh for status and priorities; use gh only for operations pdb does not support.

<!-- pdb:coordination:end -->
