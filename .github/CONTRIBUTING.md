# Contributing to WebEdiThor

Thanks for looking! This is a small project with a clear shape, so a few minutes with this page will save us both time.

Issues and PRs can be written in **English or Spanish**.

## Find something to work on

- Start with the [good first issues](https://github.com/m3nt41/webedithor/contribute) if you're new to WebEdiThor. Each one has a small scope, files to start from and steps to check your change.
- Browse [help wanted](https://github.com/m3nt41/webedithor/issues?q=is%3Aissue%20is%3Aopen%20label%3A%22help%20wanted%22) for tasks that need more technical experience.
- Check the issue for a linked PR or a comment about work in progress. If you're taking it on, a short comment helps others see it's being worked on. Ask in the issue if the scope or reproduction steps are unclear.

## Reproduce or report a bug

Check the [existing issues](https://github.com/m3nt41/webedithor/issues?q=is%3Aissue) first. If you find a match, add any new reproduction details there. For a new bug, use the [bug report form](https://github.com/m3nt41/webedithor/issues/new?template=bug_report.yml) and include the steps, what happened and what you expected.

- For an editor bug, say whether it happens in the canvas, Preview, the standalone editor or the exported landing page. Include the browser version and the commit or build you tested. If you have a local checkout, check whether it also happens on `main`. Use **File → Save JSON** to share a small example when the bug depends on a page, and remove private content before attaching it.
- For a CLI bug, include the exact command, CLI and Node.js versions, and the relevant output. Attach a small input file if it helps reproduce the problem. If the form asks for a browser version, enter `CLI only`.
- For security issues, use the private reporting route in the [security policy](SECURITY.md).

## Other ways to help

- **Suggest a feature** through the [catalog](https://webedithor.m3nt41.com/features). Choose **Suggest an improvement** on an existing feature or **Suggest a feature** in the sidebar. [Check existing requests](https://github.com/m3nt41/webedithor/issues?q=is%3Aissue%20label%3Aenhancement) before opening a new one. The maintainer curates [`FEATURES.md`](../FEATURES.md) and discusses scope changes before implementation.
- **Add a block variant.** See [Adding things](#adding-things).
- **Add or improve an animation.** There's one module per animation in `src/animations/`.
- **Improve docs, translations or tests.**

## How we review proposals

When reviewing a suggestion, we check whether an existing option could cover the use case, how it would work on desktop and mobile, and whether it changes the page JSON or the exported HTML. For motion, we also consider reduced motion, browser performance and whether CSS alone can implement the effect. A concrete example is enough to start the discussion.

## Setup

Requires Node.js 20.19+ (or 22.12+).

If you plan to submit a change and don't have write access, [fork WebEdiThor](https://github.com/m3nt41/webedithor/fork) and use your fork's clone URL in the first command.

```bash
git clone https://github.com/m3nt41/webedithor.git
cd webedithor
npm ci
npm run dev          # http://localhost:5173
```

`npm run build` produces `dist/editor.html`, a standalone editor. Several tests use that build.

Use the address printed by `npm run dev` for canvas, inspector and Preview changes. If an issue affects the standalone editor, open `dist/editor.html` after building. If it affects a published landing page, export and open the HTML. To compare it with Preview, use the same project JSON and viewport width. The [development guide](../docs/development.md) shows how to check and export a JSON project with the CLI.

## Project rules (the short version)

- **Page = JSON tree.** `page > section > elements`. Node: `{ id, type, name, styles: { base, mobile }, content, animation, children }`.
- **All state changes go through `mutate(fn)`** in `src/core/store.js`. Never edit the tree directly: undo/redo depends on it.
- **Layout is flex or grid only.** No free absolute positioning.
- **CSS first.** If an effect can be plain CSS in the export, it should be. JavaScript ships in an export only when a page uses a feature that needs it, and new scripts need maintainer approval.
- **One generator per shared thing.** Icons, marquee, mobile menu and backgrounds are generated in one place that both `renderer.js` and `exporter.js` call. Don't duplicate them.
- **Reading never writes.** Opening a node in the inspector must not change it; only user input does.
- **New dependencies** need a good reason in the PR (what it solves, size, whether it ships in exports).
- Keep code simple and commented; people edit this by hand.

## Adding things

**A block variant.** Blocks live in `src/blocks/` (one file each, registered in `blocks/index.js`). A variant is a function that returns a new tree. All visuals come from `blocks/tema.js`. After changing blocks or variants, regenerate the AI guide:

```bash
npm run gen:guia-ia   # rewrites docs/guia-ia.md and docs/plan-ejemplo.json
```

The guide has a length cap that `tests/plan-ia.mjs` enforces.

**An animation.** Create a module in `src/animations/`, register it in `animations/index.js`, and make sure `normalizar.js` validates its data. Export it as CSS when possible.

## Tests

Run these commands from the repository root, depending on what you changed:

| What you changed | Command(s) | Notes |
| --- | --- | --- |
| CLI only (`cli/`) | `npm --prefix cli test` | No browser needed. `test:cambios` skips `cli/` by design, so a successful no-tests result does **not** mean the CLI tests ran. |
| Editor-specific files | `npm run test:cambios -- --ver`<br>`npm run test:cambios` | `--ver` only lists the selected tests; the second command runs them. |
| Shared editor code | `npm run test:todo` | Builds the editor and runs the full suite. Also run `npm --prefix cli test` if you changed `exporter.js`, `tree.js` or blocks, since the CLI imports them. |
| Documentation only | Review rendered docs, links and diff | Application tests generally are not needed for docs-only changes. |

Browser tests use Firefox, mostly through Selenium. See [Run tests in the development guide](../docs/development.md#run-tests) for Firefox, `FIREFOX_BIN` and browser setup. On Windows PowerShell 5.1, quote the argument separator as `'--'` when passing flags to `npm run test:cambios` (for example, `npm run test:cambios '--' --ver`).

Pull requests to `main` run **Node and CLI checks** in GitHub Actions. Open the PR's **Checks** tab to see the results for page validation, AI plan import, themes, translations and the CLI. You can run the same checks locally from the repository root.

```bash
npm ci
node tests/validar.mjs
node tests/plan-ia.mjs
node tests/tema.mjs
node tests/i18n.mjs
npm --prefix cli test
```

Once the automated checks pass, review the diff and verify the issue's reproduction before merging. Run the relevant browser checks locally for editor changes. The editor's browser tests use Firefox, mostly through Selenium.

```bash
npm run test:cambios   # runs only the tests related to what you changed (use this while developing)
npm run test:todo      # the full suite; run it once before opening a PR that touches shared code
```

Run the full suite if you touched `tree.js`, `store.js`, `renderer.js`, `exporter.js`, `app.css`, `package.json` or `tools/lib-tests.mjs`. Docs-only changes need no tests.

If you add a test, register it in `SUITE` (`tools/lib-tests.mjs`) and in the relevant lines of `MAPA` (`tools/mapa-tests.mjs`). A new file under `src/` needs its own line in `MAPA`; the map is manual.

`npm run test:firefox` (Playwright) may report **skipped** on some Windows machines when Firefox can't be launched. That is an environment issue, not a failure.

The CLI in [`cli/`](../cli/README.md) has its own tests (no browser needed): `cd cli && npm test`. It imports the editor's exporter, so run them too if you change `exporter.js`, `tree.js` or the blocks.

There is no linter or TypeScript setup; please match the style of the surrounding code and don't reformat files you aren't changing.

## Pull requests

1. Branch from `main`, keep the PR focused on one change and target `m3nt41/webedithor:main`.
2. Link the issue in the PR description. If the PR resolves it, use `Fixes #123` with the issue number so GitHub closes it when the PR merges into `main`.
3. Describe what changed and how you checked it. For a bug fix, rerun the same reproduction steps on your branch and report the result. Include the commands and browser you used, and mention any check you were unable to run.
4. Include a screenshot or GIF for a visual change.
5. Update `FEATURES.md` only if the maintainer asked. You can mention a suggested update in the PR.

## About the AI context files

`docs/historial.md` holds the maintainer's working notes (in Spanish). You don't need to read it to contribute; known bugs are tracked in the issues.

By contributing you agree that your work is released under the [MIT license](../LICENSE) and that you'll follow the [Code of Conduct](CODE_OF_CONDUCT.md).
