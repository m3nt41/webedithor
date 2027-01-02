# webedithor CLI

A companion for the [WebEdiThor](https://github.com/m3nt41/webedithor) visual editor and for agents and scripts that work with its editable JSON. The package is named [`webedithor`](https://www.npmjs.com/package/webedithor) on npm.

No runtime dependencies: just Node.js 20.19+. The package bundles the editor's plan importer, validator, blocks and exporter, along with the compiled editor in English and Spanish for `dev`.

## What's new in 0.11.0

Let a marquee reach both edges of a section while the text beside it keeps its padding. In `dev`, select the marquee and choose **Style → Marquee width → Edge to edge**. In JSON, add `"ancho": "borde"` to the existing `content.marquesina` object.

The marquee must be a direct child of a block or column flex section. Both `export` and `publish` use the section's desktop and mobile padding independently. Omit `ancho` to keep the original width.

To insert a standalone marquee, hover between two sections and click **+**. Choose **Elements → Marquee**. Undo removes the marquee and its new section in one step.

### Expandable cards (0.10.0)

Open a card or photo over its gallery without shifting the other items. In `dev`, select the list container, choose **Animation → Expandable cards** and try it in Preview. In JSON, add the following property to the container or merge `agrandar` into its existing animation settings.

```json
{ "animation": { "agrandar": { "effect": "normal", "vel": "medio" } } }
```

Choose `normal` for a 640 px dialog or `ancha` for 960 px. Both fit narrower screens. Press Escape to close the dialog and return focus to the item. [Try the examples](https://webedithor.m3nt41.com/features#anim-agrandar) or [read the changelog](https://github.com/m3nt41/webedithor/blob/main/cli/CHANGELOG.md).

## Try it

```bash
npx webedithor create my-site --template landing
cd my-site
npx webedithor dev --open                 # press Ctrl+C to stop the server
npx webedithor check page.json           # what the editor would drop, and why
npx webedithor audit page.json
npx webedithor export page.json -o dist/index.html
npx webedithor publish page.json --to static
```

Or install it once with `npm install -g webedithor` and drop the `npx`.

**Working from a clone of this repo?** It runs straight from source, no build needed (except `npm run build` at the root for `dev`):

```bash
node cli/bin/webedithor.js create my-site --template landing
```

`cd cli && npm link` puts a `webedithor` command on your PATH.

## Commands

| Command | What it does |
|---|---|
| `create <folder> [--template minimal\|landing\|local] [--style editorial\|calido]` | Creates a project folder with a `page.json` built from the editor's own blocks, a short README and a `.gitignore`. Refuses to touch a folder that already has files. `--list` shows the templates. |
| `dev [--port 5180] [--open]` | Serves the compiled editor (bundled in the package) at `http://127.0.0.1:<port>`. Serves that one file and nothing else. |
| `plan <plan.json> [-o page.json] [--strict]` | Converts an AI plan to editable JSON using the editor's importer. Available from v0.8.0. See [From an AI plan to HTML](#from-an-ai-plan-to-html). |
| `check <page.json> [--json] [--strict]` | Validates a page JSON written by hand or by an AI: says what the editor would silently drop, where (`page.children[1].animation.tresd.effect`) and what is valid instead. Uses the editor's own validator. Exit code 1 on errors (or warnings with `--strict`). Messages are in Spanish, like the AI guide. Format reference: [`docs/referencia-json.md`](https://github.com/m3nt41/webedithor/blob/main/docs/referencia-json.md). |
| `audit <page.json> [--json] [--strict] [--check-external]` | Accessibility, links, heavy assets and basic SEO. Exit code 1 on errors (or on warnings with `--strict`), so it works in CI. |
| `export <page.json> [-o out.html]` | Writes a single static `.html` using the editor's exporter. |
| `publish <page.json> [--to static\|github-pages] [--out site]` | Prepares a folder ready to upload. **It does not upload anything**: no network, no tokens. `--list` shows the targets. |

Every command supports `--help`.

### Writing files

- `create` needs a new or empty project folder. `plan -o` needs a new file.
- `export` can create a new file with any extension. It can replace a writable regular file ending in `.html` or `.htm` (case insensitive). This applies to the default output path too. The extension determines eligibility, so check the destination before replacing it.
- `publish` can regenerate `index.html` in an existing site. For GitHub Pages it creates an empty `.nojekyll` if needed, leaves an empty marker alone and refuses a nonempty one. Other files in the folder stay untouched.

**Migrating existing scripts.** If you repeatedly export to a custom name such as `landing.tpl`, switch to `-o landing.html` and rename it in your deployment step, or choose a fresh output path each time. Existing custom files are now protected.

`export` and `publish` refuse to replace the input file, including aliases and hard links to it. A symbolic link at a destination file is rejected, even if its target is missing. A write conflict prints an error to standard error and exits with code 1. Invalid command syntax exits with code 2.

Regenerating HTML replaces the file in its directory. Use a folder with the intended access permissions. Custom access control lists and other file-specific metadata may need to be reapplied. Publication checks all destinations first, but an I/O failure can still leave a partially prepared folder.

### From an AI plan to HTML

Save a plan from the [AI guide](https://github.com/m3nt41/webedithor/blob/main/docs/guia-ia.md) as `plan.json`. The command uses the same importer as **Paste plan or JSON** and accepts the current plan 2 format and legacy plan 1.

```bash
webedithor plan plan.json -o page.json --strict
webedithor check page.json --strict
webedithor audit page.json
webedithor export page.json -o index.html
```

Open `page.json` with **File › Open JSON** to edit it visually. With no `-o`, `plan` prints only the page JSON to standard output. `-o` creates a new file to protect existing editable pages. Warnings, including unresolved links to page sections, go to standard error. With `--strict`, a warning exits with code 1 before writing a page.

### What `audit` checks

| Area | Checks |
|---|---|
| **a11y** | Images without alt text · buttons without text · missing or multiple `h1` · skipped heading levels · low text contrast (approximate: plain hex / `rgb()` colors only) |
| **links** | Placeholder links (`#`) · `#anchors` that no element has · duplicated anchors · external links that return errors (only with `--check-external`) |
| **assets** | Embedded images over 150 KB (warning) or 500 KB (error) · total HTML over 1 MB / 3 MB · external images over 500 KB (with `--check-external`) |
| **seo** | Missing, default, too short or too long title · missing, short (< 50) or long (> 160) meta description · Open Graph tags and share image · `<html lang>` (a note when the page doesn't set a language). The editor writes all of these from the page settings. |

It audits the page JSON (the source of truth) plus the HTML the editor would export, so it needs no HTML parser.

`audit` makes no network requests by default. With `--check-external`, it requests HTTP and HTTPS links and images from the page and follows redirects, which can lead to other hosts. Leave this option off when checking untrusted projects, including pull requests from forks in CI.

## Editing a local project

The editor autosaves in the browser. To update the project file on disk, save the JSON explicitly.

1. Run `webedithor dev --open` to start the editor.
2. Drop `page.json` onto the canvas or choose **File › Open JSON**.
3. **File › Save JSON** → save it back over `page.json`.
4. `audit`, `export`, `publish` work on that file.

Dropping an HTML file imports supported entrance animations onto matching elements of the current page. Use the original JSON to reopen the entire page.

### Scroll modes

| Page setting | `page.content.smoothScroll` | Wheel behavior |
|---|---|---|
| Automatic | Omit the property | Smooth only for pages with a scroll story in desktop Firefox |
| Native | `false` | Browser default |
| Smooth | `true` | Smooth on supported desktops with a mouse |

Touch input and reduced motion keep native scrolling. Existing JSON files need no migration. Choose Native or Smooth to override Automatic.

## Templates

`minimal`, `landing` and `local` are combinations of the editor's blocks with the editor's example text. `local` is a local business (notice bar, photo hero with a quick WhatsApp booking bar, menu, product, rating, locations, closing band) and starts in the Warm style (`calido`: cream, terracotta, rounded, Instrument Serif embedded in the export); `--style editorial|calido` picks the style for any template. Links in the navbar or footer that point to sections a template doesn't include are left as `#`, and `audit` flags them as pending. Templates with real content (SaaS, portfolio...) are planned, not done.

Candela is available in the visual editor served by `dev`. Run `webedithor create --list` for the templates available from the command line.

## Adding a publish target

Targets are adapters in [`src/adapters/index.js`](https://github.com/m3nt41/webedithor/blob/main/cli/src/adapters/index.js). Each provides a `summary` and a `prepare({ html })` function returning `{ outputs, next }`. Declare fixed file names and their contents in `outputs` as `{ name, content }`. Leave validation and writing to `publish`. Anything that talks to a network or needs a token should be an explicit opt-in and discussed first.

## Tests

```bash
cd cli
npm test
```

The tests run the CLI in temporary folders. Set `WEBEDITHOR_TEST_BIN` to the absolute path of an installed `bin/webedithor.js` to test a packed release against the same suite.

## Releasing (maintainers)

See the [release checklist](https://github.com/m3nt41/webedithor/blob/main/docs/development.md#releasing-the-cli) for when to update the package and how to verify a tarball before publication.

## Pending

- Saving from the editor straight into the project folder.
- Real templates, and more audit rules (focus order, tap-target size, image dimensions).
- Hosting adapters beyond "prepare a folder" (Vercel, Netlify, Cloudflare Pages), as opt-in.

## License

[MIT](https://github.com/m3nt41/webedithor/blob/main/LICENSE) © 2026 m3nt41. Third-party components retain their own licenses. See the [project documentation](https://github.com/m3nt41/webedithor/blob/main/docs/README-completo.md#license).
