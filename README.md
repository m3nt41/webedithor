<p align="center">
  <img src="docs/assets/webedithor.svg" width="306" alt="WebEdiThor">
</p>

<p align="center">
  <strong>A visual editor for animated landing pages</strong><br>
  Design in your browser. Save an editable JSON project. Export a single HTML file.
</p>

<p align="center">
  <strong><a href="https://webedithor.m3nt41.com/editor">Open editor</a></strong> &nbsp;·&nbsp;
  <a href="https://webedithor.m3nt41.com/home/barva.html">Live example</a> &nbsp;·&nbsp;
  <a href="https://webedithor.m3nt41.com/features">Features</a> &nbsp;·&nbsp;
  <a href="docs/README-completo.md">Documentation</a> &nbsp;·&nbsp;
  <a href="cli/README.md">CLI</a> &nbsp;·&nbsp;
  <a href=".github/CONTRIBUTING.md">Contributing</a> &nbsp;·&nbsp;
  <a href="README.es.md">Español</a>
</p>

> [!IMPORTANT]
> **Made with WebEdiThor** — Share your creations and get a chance to be featured on the official website. [Show your work →](https://github.com/m3nt41/webedithor/discussions/11)
>
> **Open design challenge** — Reimagine the WebEdiThor homepage. [Join the challenge →](https://github.com/m3nt41/webedithor/discussions/12)

![The VOLT landing page in WebEdiThor, with the headline selected on the canvas, layers on the left and typography controls on the right](docs/assets/editor-volt.jpg)

WebEdiThor runs in a desktop browser without an account. Start with a template or a blank page, arrange sections and add motion. Switch to the mobile layout to adjust spacing and typography for smaller screens.

## Try it in a minute

1. [Open the editor](https://webedithor.m3nt41.com/editor) and double-click a headline to edit it. To use the design above, download the [VOLT project](docs/assets/arena/experimental.json) and drop the JSON file onto the editor.
2. Click **Preview** to see the page and its animations. Press **Esc** to return to the editor.
3. Click **Export HTML** and open the downloaded file in your browser.

The HTML is for publishing. To keep editing the project later, use **File → Save JSON** and reopen that JSON in WebEdiThor.

## Run locally

With Node.js 22.12+ and npm, run these commands from the repository root.

```sh
npm ci
npm run dev
```

For a standalone copy of the editor, run `npm run build` and open `dist/editor.html`. To generate a landing page from an existing project, use the [CLI](cli/README.md).

```sh
node cli/bin/webedithor.js check docs/assets/arena/experimental.json --strict
node cli/bin/webedithor.js export docs/assets/arena/experimental.json -o volt.html
```

## How it works

The editor stores a page as a JSON tree. Desktop styles apply by default. Mobile styles override individual properties at 768 px and below. The canvas scales the layout to fit the workspace, so opening a panel leaves the design dimensions intact.

Preview, the export button and the CLI share one HTML generator. It embeds styles and includes scripts for the interactions the page uses. Images linked by URL still load from their original hosts.

| Guide | What it covers |
| --- | --- |
| [Editor guide](docs/README-completo.md) | Templates, files, layout, animation and publishing |
| [Architecture](docs/architecture.md) | The page tree, undo history, canvas, preview and export |
| [Development](docs/development.md) | Local setup, builds, tests and generated files |
| [JSON reference](docs/referencia-json.md) | Node types, styles and animation options, in Spanish |

## Community

Built something with WebEdiThor? [Share your project](https://github.com/m3nt41/webedithor/discussions/11) and let us know if you’d like it featured on the website. For a design challenge, [reimagine the WebEdiThor homepage](https://github.com/m3nt41/webedithor/discussions/12) in the editor.

Explore the [feature catalog](https://webedithor.m3nt41.com/features) and choose **Suggest an improvement** on any feature. For a new idea, [browse existing requests](https://github.com/m3nt41/webedithor/issues?q=is%3Aissue%20label%3Aenhancement) or [suggest a feature](https://github.com/m3nt41/webedithor/issues/new?template=feature_request.yml&kind=New%20feature).

[Report a bug](https://github.com/m3nt41/webedithor/issues/new?template=bug_report.yml) or share an idea in English or Spanish.

If you like WebEdiThor, consider giving the project a star on GitHub.

[Website](https://webedithor.m3nt41.com/) · [WebEdiThor Arena](https://github.com/m3nt41/Arena-WebEdiThor-competition) · [MIT license](LICENSE)
