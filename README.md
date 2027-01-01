# Plotty

Plotty is a tool for planning plots. An author makes scenes, arranges them in chapters, tags them with people, places and themes, and follows each tag through the story. It is a single web page that needs no server or account, and the story stays on the writer's device.

This repository is a new implementation, built from its specification. It is at an early stage: so far there is a page with a title, undo and redo, and no views yet. Every change that reaches `main` is published at https://plotty.stodge.org/. The first address, https://trebizondoculpepper.github.io/plotty2/, leads there.

## Commands

Needs Node 22.18+, 24.11+ or 26+. To install what is needed and start the app, run `./dev-server.sh`, then open the address it prints.

The separate commands (run `npm ci` first):

| Command                | What it does                               |
| ---------------------- | ------------------------------------------ |
| `npm run dev`          | Start the development server               |
| `npm run check`        | Check formatting, lint rules and types     |
| `npm test`             | Run the unit tests once                    |
| `npm run test:browser` | Build the site and test it in a browser    |
| `npm run build`        | Type-check and build the site into `dist/` |
| `npm run preview`      | Serve the built site locally               |

The first time you run the browser tests, install their browser with `npx playwright install --only-shell chromium`. A pre-commit hook runs `vp check --fix` on staged files. [Quality](doc/quality.md) describes the other checks.

## Specification

Start with [the specification](doc/spec/index.md), which lists every page. [How the views relate](doc/spec/how-views-relate.md) is the one to read first, [Build order](doc/spec/build-order.md) says what to build first, and [How it is built](doc/spec/how-it-is-built.md) covers the language and tools. [Connecting a service that makes pictures](doc/image-providers.md) compares three of them, for a feature that isn't built yet. [Saving versions to GitHub](doc/github-backups.md) is a study of another.

The specification was copied from the [old repository](https://github.com/Naunelle/plotty).
