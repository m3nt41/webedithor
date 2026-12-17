<!-- El README técnico completo de antes (2026-12-05 se dejó en la raíz uno corto, a pedido de m3nt41). Sigue valiendo como documentación. -->
<div align="center">

# ⚡ WebEdiThor <sub>by [m3nt41](https://github.com/m3nt41)</sub>

**A visual editor for animated landing pages. Build it in the browser, export clean HTML, keep everything.**

[![License: MIT](https://img.shields.io/badge/license-MIT-f5c518.svg)](../LICENSE)
![No backend](https://img.shields.io/badge/backend-none-111111)
![Output](https://img.shields.io/badge/output-one%20static%20.html-111111)
![Stack](https://img.shields.io/badge/stack-Vite%20%2B%20vanilla%20JS-111111)

[**Live demo**](https://webedithor.m3nt41.com) · [Quick start](#-quick-start) · [What you can do](#-what-you-can-do) · [How it works](#-how-it-works) · [Status](#-status-and-honest-limits) · [Roadmap](ROADMAP.md) · [Contributing](../.github/CONTRIBUTING.md)

</div>

<!-- TODO (polish phase): logo above the title. The GIF is generated with: node tools/gen-gif-readme.mjs -->

<p align="center">
  <img src="assets/demo.gif" alt="An animated café landing page scrolling: a hero with quick booking, a price marquee, the menu, a scroll story that uncovers four photos, a product in a circle with curved text, a carousel and a giant footer name" width="100%">
  <br>
  <sub><b>The sample landing (a café), built only with WebEdiThor's blocks and exported as a single <code>.html</code></b> (its sample text is in Spanish)</sub>
</p>

<p align="center">
  <img src="assets/editor.jpg" alt="The WebEdiThor editor: layers on the left, the page in the middle, the inspector on the right" width="100%">
</p>

<table>
  <tr>
    <td width="62%"><img src="assets/vista-previa.jpg" alt="Preview: the real exported HTML running in an iframe"></td>
    <td width="38%"><img src="assets/movil.jpg" alt="Mobile view of the editor"></td>
  </tr>
  <tr>
    <td align="center"><sub><b>👁 Preview</b>: the real exported HTML, not a simulation</sub></td>
    <td align="center"><sub><b>Mobile view</b>: only what changes is stored</sub></td>
  </tr>
</table>

> 🚀 **Try it now, nothing to install: [webedithor.m3nt41.com](https://webedithor.m3nt41.com).** Your work stays in your browser, so use **Save JSON** to keep a copy. On your first visit it opens with a sample animated landing: click anything to edit it, and press the eye button (preview) to see the scroll animations. **Show demo** brings it back at any time.

---

## Why WebEdiThor

Most visual builders host your site, own your data and hand you markup you can't use anywhere else. WebEdiThor goes the other way:

- 🧱 **Pages are real files.** The export is a single `.html` with the CSS inline. Open it, host it anywhere, edit it by hand.
- 🔓 **No lock-in.** Your page is also a plain JSON tree you can save, diff, version in git and re-import.
- 🏠 **Nothing to host.** The editor runs 100 % in your browser. No backend, no account, no CMS, no tracking.
- 🎬 **Motion first, CSS first.** Entrance animations, hovers, scroll effects and scenes are exported as plain CSS whenever CSS can do it. JavaScript only ships when a page actually uses a feature that needs it.
- 🧩 **Extensible by design.** Every animation is its own module and every block is its own file, so adding one doesn't break the rest.

## ✨ What you can do

| | |
|---|---|
| **Blocks** | 17 blocks and 60 variants: notice bar, navbar, hero, manifesto, services, menu, product, gallery, testimonials, pricing, tabs, FAQ, locations and hours, scroll scene, marquee, contact, footer. Two visual styles (Editorial and Warm). |
| **Edit visually** | Click to select, double-click to edit text, drag spacing handles right on the canvas, undo/redo, layers tree, desktop and mobile views (mobile only stores what changes). |
| **Two modes** | **Essentials** shows what matters most, with **one-click recipes** (fades in, one after another, text line by line, slides in from the side, lively button, card that lifts) whose speed and start delay you tune right there. **Full** shows every option. Both are free and edit the same page. |
| **Animate** | Appear (fade, slide, zoom, blur, rotate, slide in from the full side), per-letter / word / line text reveals, stagger (row by row on grids), hover / press / focus, named states with transitions, spring and cubic-bezier curves. Text is never scaled or rotated, so it never looks blurry while it moves. |
| **Advanced motion** | Drag (with snap back), carousel, deck of cards, filter gallery with layout animation, accordion, tabs and 3D tilt. Small built-in engines, no animation library. |
| **Real-business pieces** | Booking bar that sends day, time and people to WhatsApp, floating WhatsApp button, text on a circle. |
| **Scroll** | Native-CSS parallax, scroll-linked effects, sticky, multi-step scroll scenes, optional smooth scroll ([Lenis](https://github.com/darkroomengineering/lenis)). |
| **Preview exactly** | The 👁 preview is an iframe with the *real exported HTML*, so what you see is what you ship. |
| **SEO and sharing** | Page language (`<html lang>`), meta description, and Open Graph / Twitter card with a share image, all set in the page settings. Nothing is added to the export unless you fill them in. |
| **Respect users** | `prefers-reduced-motion` is honoured; the export is quiet and fully visible without JavaScript. |
| **Draft with AI, optionally** | Copy a generated guide into any chat assistant, paste its JSON "plan" back, and the editor builds the page. No API key, no server. |

The official, always-up-to-date list of animations and what is done or pending lives in [`FEATURES.md`](../FEATURES.md).

## 🚀 Quick start

You need [Node.js](https://nodejs.org) **20.19+** (or 22.12+).

```bash
git clone https://github.com/m3nt41/webedithor.git
cd webedithor
npm install
npm run dev
```

Open <http://localhost:5173> and start building.

**Prefer a double-click editor?** Build it once and you get a standalone file that runs without a server:

```bash
npm run build
```

Then open `dist/editor.html` (on Windows, `abrir-editor.bat` does it for you).

> 💾 **Where is my work saved?** In your browser's `localStorage`, plus **Save JSON / Open JSON** for files. `localStorage` is per address, so the dev server (`http://localhost:5173`) and the standalone `file://` editor don't share pages: move work between them with a JSON file.

**Exporting:** use the export button in the toolbar to download your page as a single `.html`.

## 🧰 The CLI (early)

A small companion that **complements** the editor: scaffold a project, audit the result, export, and prepare it for publishing. It has no dependencies and reuses the editor's own exporter, so its output is identical to the **Export HTML** button.

```bash
npx webedithor create my-site --template landing
cd my-site
npx webedithor dev                                  # opens the visual editor
npx webedithor check page.json                      # what the editor would drop, and why
npx webedithor audit page.json                      # a11y, links, heavy assets, basic SEO
npx webedithor export page.json -o dist/index.html
npx webedithor publish page.json --to static        # prepares a folder; uploads nothing
```

It is on npm as [`webedithor`](https://www.npmjs.com/package/webedithor) (v0.7.0, early). See [`cli/README.md`](../cli/README.md) for every command, what `audit` checks, and how the editor and the project folder talk to each other (via JSON files, for now).

## 🔧 How it works

```text
 ┌──────────────┐   mutate()   ┌────────────┐   render   ┌───────────────┐
 │  Inspector   │ ───────────▶ │  JSON tree │ ─────────▶ │ Canvas (DOM)  │
 │  & sidebar   │ ◀─────────── │  (store)   │            └───────────────┘
 └──────────────┘  subscribe   └─────┬──────┘
                                     │ export
                                     ▼
                         one static .html (CSS-first)
```

- The page is a JSON tree: `page > section > elements`. Each node holds its styles (`base` and `mobile`), content, animation and children.
- Layout is always flex or grid, never free absolute positioning, so exports stay responsive.
- `src/core/store.js` is the single source of truth; every change goes through `mutate()`, which is also what powers undo/redo.
- Pieces shared by editor and export (icons, marquee, mobile menu, backgrounds) have **one** generator each, so they can't drift apart.

```text
src/
  core/        tree, store, shared generators, AI plan importer
  blocks/      one file per block + the visual theme
  animations/  one module per animation
  render/      tree -> editor DOM
  export/      tree -> standalone .html
  ui/          sidebar, canvas, inspector, toolbar, preview
cli/           companion command-line tool (own package, reuses the exporter)
tests/         browser tests (Selenium / Firefox) and unit-style checks
docs/          sample landings, AI guide, audits, history
```

## 📊 Status and honest limits

WebEdiThor started as a personal tool for building heavily animated landing pages, and it is usable today. It is **early** and has rough edges:

| Area | State |
|---|---|
| Structure, tree, inspector, export, mobile, JSON, undo/redo | ✅ Done |
| Animations: appear, text, hover/press/focus, states, transitions | ✅ Done |
| Scroll: parallax, scroll-linked, sticky, scenes, smooth scroll | ✅ Done |
| Advanced motion (drag, carousel, deck, layout animations, 3D) | ✅ Done |
| Custom cursor, page transitions | 🔜 Planned |
| Essentials mode with one-click recipes | 🧪 First batch done, more recipes coming |
| Companion CLI (`create`, `check`, `audit`, `export`, `dev`, `publish`) | 🧪 Early (v0.7.0), on npm: `npx webedithor` ([details](../cli/README.md)) |

Things you should know before you try it:

- 🌐 **The editor interface is available in English and Spanish** (it follows your browser language; switch it in the top bar). Template sample texts, the demo landing page and element names are in Spanish.
- 🖼️ Uploaded images are embedded as data URLs, which can make the `.html` and the JSON heavy. Prefer image URLs for big assets.
- 🔤 System fonts, plus [Instrument Serif](https://fonts.google.com/specimen/Instrument+Serif) (OFL) for the Warm style, embedded in the export only when the page uses it. Exports never depend on the internet.
- 🧪 Requires a modern browser (2023+): individual `translate` / `scale` and `linear()` easing. Tested in **Firefox and Chrome** (automated tests run in Firefox); motion smoothness is tuned in Chrome, where some effects look smoother than in Firefox.
- 🧪 `audit` contrast checks are approximate (plain colors only).
- 📚 Internal notes (`docs/historial.md`, audits) are written in Spanish.


## 🧭 Roadmap

Short version: more one-click recipes → extras (custom cursor, page transitions) → grow the companion CLI (saving into a project folder, real templates) → polish (tutorial, translations, public demo). Details, ideas and what is *not* planned are in [ROADMAP.md](ROADMAP.md).

## 🤝 Contributing

Bug reports, ideas, new block variants and new animations are welcome. Start with [CONTRIBUTING.md](../.github/CONTRIBUTING.md); please also read the [Code of Conduct](../.github/CODE_OF_CONDUCT.md). Found a security issue? See [SECURITY.md](../.github/SECURITY.md).

## 🙏 Built with

- [Vite](https://vite.dev) and [`vite-plugin-singlefile`](https://github.com/richardtallent/vite-plugin-singlefile): dev server and single-file build.
- [Lenis](https://github.com/darkroomengineering/lenis) (MIT): optional smooth scroll, inlined in an export only when enabled.
- [Lucide](https://lucide.dev) icons (ISC): the 41 built-in line icons.
- [Instrument Serif](https://fonts.google.com/specimen/Instrument+Serif) (SIL OFL): the Warm style's title font, embedded only when used.
- [Motion](https://motion.dev) (MIT) is installed but not used yet: advanced motion ended up needing only small built-in engines.

## 📄 License

© 2026 m3nt41. Released under the [MIT License](../LICENSE). You may use, modify and redistribute WebEdiThor, including commercially, under its terms. The pages you make with it are yours.

Third-party components retain their own licenses: Lenis and Motion (MIT), Lucide icons (ISC, with portions from Feather under MIT; see `src/blocks/iconos-data.js`), and Instrument Serif ([SIL Open Font License 1.1](../src/fuentes/OFL.txt)).
