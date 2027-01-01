# Security policy

## Supported versions

Only the latest code on `main` is supported. Please also report problems in the published `webedithor` npm package. Include the CLI version even if you haven't tested `main`.

## Files and network access

The standalone editor runs in your browser without an application server or account. Projects can reference remote images, so opening a project or viewing an exported page can trigger network requests. The hosted demo also loads analytics.

The CLI reads and writes local files. `webedithor dev` serves the editor on `127.0.0.1`. With `--check-external`, `webedithor audit` requests links and images from the project. Review those URLs before enabling this option on an unfamiliar project.

## Examples of security issues

- **Imports** that inject markup or run unintended code when opening project JSON, pasting an AI plan, loading an image or extracting animation effects from HTML.
- **Preview or export** problems such as a page accessing the editor's private data from the sandboxed preview or an exported page running unintended scripts (XSS).
- **CLI or editor** behavior that reads, overwrites or sends data without the user's intent.
- **Dependencies, builds or GitHub Actions** that put contributors, users or distributed files at risk. If you have a dependency advisory, include its ID and where the affected code runs, if known. A test dependency can affect developers even when it never ships in the editor, CLI or exported HTML.

The [XSS regression test](../tests/xss-import.mjs) covers JSON import, preview isolation and exported HTML. Please report any bypass privately.

## How to report

Please **don't open a public issue** for a vulnerability.

Use GitHub's **Security** tab and choose **Report a vulnerability**. Describe what you did, what you expected, what happened and the impact.

Include the affected version or commit, the browser or Node.js version and the exact CLI command where relevant. If possible, attach a minimal JSON, plan, HTML file or image that reproduces the problem. Remove credentials and private data from examples and logs.

You can expect a first answer within about a week. This is maintained by one person, so please be patient; fixes are credited unless you prefer otherwise.
