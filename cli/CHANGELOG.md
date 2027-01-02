# WebEdiThor CLI changelog

## 0.11.1

- `export` and `publish` refuse to replace the input file, including hard links to it, and reject symbolic links at output files. Existing writable `.html` and `.htm` files can still be regenerated. For other extensions, choose a fresh path or rename the generated HTML during deployment.
- `publish` checks all destinations before writing. The GitHub Pages target keeps an empty `.nojekyll` and rejects a nonempty or incompatible marker before changing `index.html`. `create` uses exclusive creation for project files.
- `check`, `audit`, `export` and `publish` exit with code 2 when given more than one page path.
- Preview in `dev` opens inactive tabs for same-page links. Preview and generated HTML wait for the panel to expand before scrolling to a target deep inside it.

## 0.11.0

- `check` accepts `content.marquesina.ancho: "borde"`. In `export` and `publish`, a marquee directly inside a block or column flex section can span its horizontal padding. Desktop and mobile use their own padding. Existing marquees keep their previous width.
- `dev` shows where new items will go and lets you insert them between sections. You can move a standalone marquee as a section, change its border color or hide its lines without changing its height.
- The bundled editor keeps selections visible at 100% zoom, clears stale reload prompts after undo in another tab and protects existing templates and saved sections when either list reaches 60 items.
- The `audit` help now explains that optional external checks follow redirects and should only be used with trusted projects.

## 0.10.0

- `check` recognizes `animation.agrandar` on containers. Choose `normal` (640 px) or `ancha` (960 px) and an optional `vel` of `rapido`, `medio` or `lento`.
- `export` and `publish` preserve expandable cards and photos, including keyboard controls, reduced motion and focus restoration. The dialog code is included only when needed.
- `dev` includes the new Expandable cards controls and applies templates directly from the gallery or Preview. Undo restores the previous page.

## 0.9.0

### Exported pages

- `export` and `publish` now use the editor's adaptive scrolling behavior. With `page.content.smoothScroll` omitted, pages with a scroll story smooth wheel input in desktop Firefox only. Set it to `true` for smooth wheel scrolling or `false` for native scrolling. Touch input and reduced motion keep native scrolling.
- A marquee configured to pause on hover now pauses only on devices with a fine pointer and hover support. Tapping on a phone no longer leaves it paused.

### Bundled editor

- `dev` includes the updated canvas, section and spacing handles, overlapping layer selection, and responsive button rows.
- Drop a page JSON, an image or an HTML file with supported entrance animations into the editor. Candela is available in the visual template gallery.

Existing commands, flags and the editable JSON format are unchanged. The `create` templates remain `minimal`, `landing` and `local`.

## 0.8.0

- Added `plan` to convert an AI plan into editable page JSON with the editor's importer.
