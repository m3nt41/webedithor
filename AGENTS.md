# AGENTS.md — for AI coding agents

Read the section for the task at hand. For documentation and code, follow the language and style of the surrounding files.

- **Build a landing page** → [Build a page](#build-a-page).
- **Review a PR or triage an issue** → [Community](#community).
- **Investigate an alert or dependency** → [Security](#security).
- **Change the editor, site or CLI** → [Development](#development).

## Repository workflow

- Start with `git status -sb`. Preserve unrelated edits and untracked files. Use a separate worktree if another task is changing the same checkout.
- Check current code and open issues before treating an old note as pending. Search [the project history](docs/historial.md) for specific decisions.
- Keep changes scoped. Get authorization before committing, pushing, merging, publishing or posting on GitHub. Respect authorization already given for the task.

### Community

Read the [contribution guide](.github/CONTRIBUTING.md). Check the current PR head, base, draft status and linked issue. For bug fixes, verify the reproduction and, where feasible, check that the regression test fails on the base and passes with the fix. Report what you actually tested, any gaps and a review recommendation.

Review changes from forks before approving workflows. Workflow approval and code review are separate decisions. Draft GitHub replies in English as raw Markdown in a fenced block for copying.

### Security

Follow the [security policy](.github/SECURITY.md). Keep vulnerability details private. Trace affected inputs or dependencies and distinguish the editor, exported pages, npm package and development tools. For dependency updates, verify the patched version and review the lockfile diff. Run a relevant audit and targeted checks. After an authorized merge, verify the alert status on GitHub.

### Development

Read [CONTRIBUTING.md](.github/CONTRIBUTING.md) before editing. Use [architecture](docs/architecture.md) to find the source of a behavior and [development](docs/development.md) for commands and generated files.

1. Reproduce the problem or clarify the intended behavior. Explain significant design trade-offs before implementation. Prefer a small change that fits the existing architecture.
2. Keep the UI concise and update both languages. For visual changes, provide a local demo for review before pushing. Check Chrome and Firefox for browser-sensitive behavior. Distinguish simulated mobile sizes from physical devices.
3. Start with focused checks. Preview test selection with `npm run test:cambios -- --ver`. The runner includes untracked files and can select the entire suite. **Ask before starting a full editor run**, including through `test:cambios`, unless already authorized for this run. If [required for shared code](.github/CONTRIBUTING.md#tests), run it before opening the PR or report it as pending. Docs-only edits need no suite.
4. Update relevant docs and regenerate affected outputs from their sources. Record important decisions in [the history](docs/historial.md). Report test results, skips and changes made after testing.
5. For authorized integration, use a focused branch from `main`, a PR targeting `main`, required checks, squash merge and a fast-forward sync of local `main`. Keep unrelated changes out of the commit.
6. Check [CLI release guidance](docs/development.md#releasing-the-cli) when changing validation, export, the bundled editor or CLI behavior. Flag a release only when warranted. Test the source and installed archive, then provide PowerShell commands for the tested package. Publishing to npm needs its own authorization.

---

## Build a page

A WebEdiThor page is **one JSON file** (the same one the editor saves with *File › Save JSON*). The editor and the CLI turn it into a single static `.html`. You write the JSON; the tools tell you if it is right.

### The loop

```bash
# 1. write (or generate) pagina.json
# 2. validate and fail on warnings too
node cli/bin/webedithor.js check pagina.json --strict  # add --json for machine-readable output
# 3. fix every error and warning, repeat 2 until it says "Todo bien"
# 4. export the final page using the shared exporter
node cli/bin/webedithor.js export pagina.json -o pagina.html
# 5. audit accessibility, links, weight and SEO
node cli/bin/webedithor.js audit pagina.json
```

With the published package, use `npx webedithor check pagina.json --strict`. Prefer the repo copy for features that have not shipped to npm yet.

Import can reject malformed JSON or discard unsupported values during normalization. Use `check` to identify what would be lost before handing over a page.

### What to read

- [`docs/referencia-json.md`](docs/referencia-json.md) — **the format**, generated from the code (so it is always current): node types, allowed styles, theme colors and type sizes, **every animation with every option**, icons, rules and a complete example. In Spanish; option names are the JSON keys and values, so they are language-neutral.
- [`docs/ejemplo-pagina.json`](docs/ejemplo-pagina.json) — a small page that validates clean. Start from it.
- [`tools/gen-ejemplo-respira.mjs`](tools/gen-ejemplo-respira.mjs) → `docs/ejemplo-respira.json` / `.html` — **a complete landing built with a script** (way A below): blocks with new texts, a 3D photo, cascades, tabs, a filter gallery, a carousel, an accordion, a marquee and smooth scroll. It was written following only this file and the reference. Copy its approach.
- [`docs/landing-candela.json`](docs/landing-candela.json) — a big real landing using almost everything (layers, scroll scene, draggable items, marquees, states). Read parts of it to see how features are combined; it is ~140 KB, so search it instead of reading it whole.
- `docs/demo-*.html` and their generators `tools/gen-demo-*.mjs` — one feature each (filter gallery, accordion, tabs, carousel, deck, drag, 3D…), built with the real exporter.

### Two ways to write the JSON

**A. Generate it with a small Node script (recommended for whole pages).** The editor's own building blocks are plain ES modules with no DOM at import time:

```js
// make-page.mjs — run from the repo root: node make-page.mjs
import { writeFileSync } from 'node:fs';
import { createNode as n } from './src/core/tree.js';      // n(type, { name, content, styles, mobile, children })
import { createBlock, BLOCKS } from './src/blocks/index.js'; // ready-made sections that follow the theme

const page = n('page', { name: 'Page', content: { title: 'Café Almendro', lang: 'en', smoothScroll: true } });
page.children.push(createBlock('navbar', 'claro'), createBlock('hero', 'oscuro'));
// change texts, add sections built with n(...), add animations: node.animation = { appear: { effect: 'up' } }
writeFileSync('pagina.json', JSON.stringify({ app: 'editor-landings', version: 1, page }, null, 2));
```

`createNode` writes `styles.base` from `styles` and `styles.mobile` from `mobile`. `createBlock(id, variant, style)` returns a whole themed section with new ids (`style` = `'editorial'` (default) or `'calido'`; set the same value in `page.content.estilo`). Blocks are a good base: replace their texts and add the features you need inside or next to them.

- **Change a block's texts:** `huecosDe(section)` from `src/core/plan.js` returns its editable nodes (headings, texts, buttons, images) in a fixed order; set `node.content.text` (and `href` on buttons, `src`/`alt` on images). Every variant and its sample texts are listed in `docs/guia-ia.md` («Bloques, variantes y valores»), grouped by its lists (cards, photos, links…).
- **More or fewer cards, photos, links or questions:** `moldeDe(section)` and `ajustarLista(list, n)` from `src/core/molde.js` find a block's repeated items and resize the list (copies take the most common look, e.g. a normal pricing plan, not the highlighted one). Or just build the plan 2 JSON (`docs/guia-ia.md`) and run it through `construirPlan` from `src/core/plan.js`: it returns the finished sections with texts, lists and effects.
- **What is inside each block** (its anchor, which container holds the cards or photos, how many) is in the reference, «Bloques del editor». Layout animations (`filtro`, `carrusel`, `mazo`…) go on that container.
- **Theme:** import `MODOS` (colors per background), `FUENTE` and the text styles `H1`, `H2`, `H3`, `LEAD` from `src/blocks/tema.js` (each style has `.d` desktop and `.m` mobile) so your own sections match the blocks. The theme has several styles (`ESTILOS`: `editorial`, `calido`); those names point to the ACTIVE one, so read them inside `conEstilo('calido', () => …)` when the page uses Cálido.

Keep the script outside the repo (or delete it) unless the user wants it.

**B. Write the JSON by hand**, following `docs/referencia-json.md`. Fine for small pages and edits.

### Rules that matter (the validator does not catch all of them)

- **Layout only with flex or grid.** No absolute positioning to place things; to put text over a photo use `apilar: "si"` on the parent.
- **One `id` per node**, unique in the page. **One level-1 heading** per page.
- **Desktop and mobile:** `styles.base` is desktop; `styles.mobile` holds only what changes on phones (≤ 768 px). Check that nothing overflows at 360 px wide.
- **Text never scales or rotates** in an animation (it renders blurry and "re-settles" in Firefox and Chrome). Loose text (headings, paragraphs) only fades in, it does not move; whole cards and boxes may move. Scale/rotate only photos, icons and backgrounds. The one approved exception: 3D `"raton"` (tilt towards the mouse) on cards.
- **Navigation must work:** every `#anchor` link points to a section whose `content.anchor` exists (`audit` reports broken ones).
- **No invented facts.** Real phone numbers, prices, addresses or clients only if the user gave them. Photos: real `https://` URLs from the user, or leave the block's placeholder.
- Use the theme colors and sizes from the reference so the page looks consistent; do not invent a new palette unless asked.
- Fonts: the system fonts of the theme, plus `"Instrument Serif", Georgia, serif` (Cálido titles). That one is embedded in the exported .html only when a node uses it, so the page still works offline.

### Feature cheat sheet (all are `animation` groups; options in the reference)

| Want | Use |
|---|---|
| Things appear on scroll / in sequence | `appear` on elements · `stagger` on a section or container (children one after another) |
| Slide in from the side, from fully outside | `appear` (one box) or `stagger` (its children) with `effect: "left"` or `"right"`, `recorrido: "ancho"`, `ease: "deslizar"`. Boxes, images and buttons only, never loose text. A stagger from the left goes row by row, front card first; `orden: "pagina"` uses page order instead |
| Words or lines appear | `text` on headings and texts (`mode: "linesm"` = the lines as rendered, `effect: "fade"`) |
| Hover / press effects | `hover`, `press` (`"tint"` is the safe hover for buttons), `focus` on buttons |
| Parallax, scroll-linked, sticky | `parallax`, `scrolllink`, style `position: "sticky"` |
| Scroll story | Use the `scene` block with `apiladas`, `fija` or `destapa`. For custom layouts put `historia` on a container. Each step is a container with a photo first and a text box second. Choose `effect: "apila"` (stacked cards), `"fija"` (pinned photo on desktop) or `"destapa"` (bottom-up reveal). Use `iman: "si"` to settle on each step. |
| Old multi-step scene | `scene` on a section + `scenestep` on its children |
| Draggable things | `drag` |
| Carousel / deck of cards | `carrusel` / `mazo` on a container |
| Expandable cards or photos | Set `agrandar: { effect: "normal", vel: "medio" }` on the list container. Direct child containers and images open in a dialog. Use `normal` (640 px) or `ancha` (960 px). Works with `filtro`. Try it in Preview. |
| Filter gallery | the `gallery` / `filtro` variant, or `filtro` on the grid + `filtroitem` (`cats: "Web, Logos"`) on each item |
| FAQ / accordion | the `faq` block, or `acordeon` on a container whose children are containers (question first, answer after) |
| Tabs | the `tabs` block, or `pestanas` on a container whose children are containers (tab name first, content after) |
| 3D | `tresd` (photos and icons: `fija`, `raton`, `scroll`, `entra`; cards: only `raton`) |
| Custom states (hover, click, load, scroll) | `variants` (a list) |
| Page scrolling | Omit `page.content.smoothScroll` for automatic mode (smooth wheel scrolling only in desktop Firefox on pages with a scroll story). Set `true` for smooth wheel scrolling or `false` for native scrolling. Touch input and reduced motion keep native scrolling. |
| Marquee | the `marquesina` block |
| Practical sections of a real business | `aviso` (thin notice bar on top), `carta` (menu with prices next to a photo), `producto` (one product to order), `locales` (locations with hours and "how to get there"), `testimonials` / `nota` (rating + reviews), `contact` / `franja` (closing color band), `footer` / `gigante` (giant name) |
| Full-screen photo hero, two-tone statement | `hero` / `foto` (photo behind, mixed heavy + italic title, bottom-left), `manifiesto` (big two-tone paragraph + figures) |
| Booking bar, floating WhatsApp, curved text | `hero` / `reserva` (day/time/people drop-downs → WhatsApp; container `content.reserva`) · `page.content.waFlotante: "50600000000"` · style `textoCurvo` on a round box |
| A whole different look | `page.content.estilo: "calido"` + `createBlock(id, variant, 'calido')` (cream, terracotta, Instrument Serif, rounded) |

### Seeing the result

Open the exported `.html` in a browser, or load the JSON in the editor (`npm run dev` → *File › Open JSON*, or the built `dist/editor.html`). Pasting the JSON in *Paste plan or JSON* also shows the same warnings as `check`.

### Before you finish

- `check` → no errors, no warnings.
- `export` → open the `.html`; look at it at desktop width and at ~360 px.
- `audit` → no errors (fix broken anchors, missing alt texts, a missing level-1 heading).
- Tell the user what you built, what you left as a placeholder (photos, contact data) and how to open it.
