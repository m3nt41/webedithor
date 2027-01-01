# How WebEdiThor turns a project into a page

[Repository](../README.md) · [Editor guide](README-completo.md) · [Development](development.md)

The browser editor and the CLI work with the same page tree. The editor adds selection, undo and a canvas around it. The exporter only needs the page.

```mermaid
flowchart LR
    File[Project JSON] --> Normalize[Normalize page]
    Normalize --> Store[Editor state]
    UI[Inspector and gestures] --> Store
    Store --> Canvas[Editable DOM]
    Store --> Export[Shared HTML exporter]
    Normalize --> CLI[CLI export]
    CLI --> Export
    Export --> Preview[Preview iframe]
    Export --> HTML[Static HTML file]
```

## The page model

A saved project wraps the page in an object with `app`, `version` and `page`. The root contains sections. Sections and containers hold elements such as headings, images and buttons. A node's ID lets the editor keep track of it when its name, text or position changes.

The following fragment shows how a heading can use a smaller size on mobile. Its color comes from the base style in both layouts.

```json
{
  "id": "intro-heading",
  "type": "heading",
  "name": "Title",
  "content": { "level": 1, "text": "Design in motion" },
  "styles": {
    "base": { "fontSize": "72px", "color": "#14212b" },
    "mobile": { "fontSize": "40px" }
  },
  "animation": null,
  "children": []
}
```

See [a complete project](ejemplo-pagina.json) and the [generated JSON reference](referencia-json.md). [Tree helpers](../src/core/tree.js) create, traverse and normalize nodes. [Input rules](../src/core/seguridad.js) restrict accepted styles and values. Normalization can discard unsupported properties. Run the CLI's `check --strict` before relying on a generated project.

## From a gesture to a saved change

Hovering over an insertion button or focusing it with the keyboard shows the destination in the Add panel. The [insertion guide](../src/ui/guia-insercion.js) measures the rendered canvas without adding sample nodes. A line marks the insertion point in a row or column. An outline identifies the target container for grids, wrapping layouts and empty boxes.

The guide and the click handler both use `destinoInsercion` in the [store](../src/core/store.js). It resolves the parent and index from the current selection and the kind of item being added. The click resolves the destination again before saving. In an empty project the first element and its automatic section share a single undo step.

The + at a section boundary opens the [insertion menu](../src/ui/menu-insercion.js) next to the guide. It keeps the current selection and uses the next section's ID as the insertion point. The header stays in place while longer lists scroll. Escape, clicking outside, scrolling the canvas or leaving the window closes the menu. An explicit gap takes precedence over the default placement of navigation and notice bars. A standalone element gets a new section in the same edit. A section goes directly into the page.

When a section contains a single direct marquee container, [cintaDeSeccion](../src/core/marquesina.js) identifies the strip even in older pages without block metadata. The canvas highlights and selects the section on a single click. The context menu, Layers and double-click editing still target individual nodes. The inspector routes marquee controls to the strip through `data-destino`. Move, duplicate, delete and spacing controls use the selected section. Adding a sibling restores ordinary selection.

For a marquee directly inside a block or column section, `content.marquesina.ancho = "borde"` extends the strip across the section's horizontal padding. The canvas and exporter share `anchoDeCinta`. It derives negative margins from each layout's padding without changing sibling widths or overwriting saved styles. Percentage padding refers to the page width, so the page becomes an inline size container only when that calculation needs container units.

Consider a user narrowing a paragraph on a scaled canvas.

1. [The canvas](../src/ui/lienzo.js) lays out the page at the design dimensions. The surrounding frame occupies its scaled size. [Scale helpers](../src/render/escala.js) translate between screen and design coordinates.
2. [Gesture handling](../src/ui/gestos-lienzo.js) converts pointer movement to design pixels. A 40 px horizontal drag at 50% zoom represents 80 design pixels. Alignment and the available space determine the final width.
3. During this resize, the DOM shows the proposed width. Esc restores the previous styles. Releasing the handle commits `maxWidth` through the [store](../src/core/store.js).
4. The store applies the edit to a copy through `mutate`, records undo history and notifies subscribers. Desktop edits target `styles.base`. Mobile edits target `styles.mobile`. The selection and zoom are editor state, outside the exported page.

Other gestures can change structure. [Row grouping](../src/ui/fila-lienzo.js) wraps existing siblings in a flex container in one edit. The original IDs, content and animations stay on the children. Structure is shared by desktop and mobile, while the row's styles control how the children stack or wrap.

## Canvas, preview and export

| Surface | Implementation | What to check |
| --- | --- | --- |
| Canvas | [DOM renderer](../src/render/renderer.js) and [selection](../src/ui/preview.js) | Layout, selection, inline text editing and resize handles |
| Preview | [Preview controller](../src/ui/vistaprevia.js) | The generated HTML inside a sandboxed iframe, with editor-specific navigation and keyboard handling |
| Published page | [HTML exporter](../src/export/exporter.js) | The standalone document, links, assets and runtime behavior |
| CLI | [Command implementations](../cli/src/commands) | File input, validation, audits and HTML generation without the visual editor |

The canvas keeps motion still and disables sticky positioning while editing. It maps viewport units to the design width and height. Mobile editing uses a 390 px canvas. The exported stylesheet applies mobile overrides at viewport widths up to and including 768 px.

The exporter generates HTML and inline CSS. It checks which features the page uses before adding scripts for behavior such as carousels, accordions or scroll progress. [Animation modules](../src/animations) contain feature-specific logic. The canvas controls stay outside the generated document.

## Storage and external resources

The browser editor saves its current draft to local storage. A saved JSON file is the handoff between devices, the editor and the CLI. There is no required application server for the standalone editor or an exported landing page.

One HTML file can still request external resources. Uploaded images use data URLs, while a remote image keeps its URL. The hosted demo also loads web analytics over HTTPS in [the editor entry point](../src/main.js). That demo integration is separate from the exported page.

## Where to make a change

- For a new section design, start with [blocks](../src/blocks) and the [theme](../src/blocks/tema.js).
- For a new motion option, check its [registration](../src/animations/index.js), [normalization](../src/animations/normalizar.js) and exported behavior together.
- For editor-only controls, start in [the UI](../src/ui) and add labels in [both interface languages](../src/i18n).
- For build commands, test coverage and generated references, see [Development](development.md).
