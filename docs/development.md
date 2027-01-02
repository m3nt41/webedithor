# Development

[Repository](../README.md) · [Architecture](architecture.md) · [Contributing](../.github/CONTRIBUTING.md)

Use Node.js 20.19+ on the 20.x line or Node.js 22.12+ and npm. Commands below run from the repository root unless stated otherwise.

## Start a local checkout

```sh
git clone https://github.com/m3nt41/webedithor.git
cd webedithor
npm ci
npm run dev
```

Open the local URL printed by Vite, normally `http://localhost:5173`. To try the hosted demo's first-run experience, stop the server and run `npm run dev -- --mode demo`. Use a fresh browser profile if there is already a draft on that address.

## Build the editor

| Command | Result |
| --- | --- |
| `npm run build` | A standalone editor at `dist/editor.html`. Open it directly in a browser. |
| `npm run build:demo` | The web build with the sample landing for first-time visitors. Writes to the same output directory. |
| `npm --prefix cli run build` | Builds the standalone editor and bundles the CLI for packaging. |

[Vite configuration](../vite.config.js) inlines the editor's scripts and styles. [The post-build script](../tools/renombrar-build.mjs) renames the entry file and copies the plan guides. [Hosting rules](../vercel.json) map the public editor route to that file.

## Validate and export a project

The repository CLI reads its source directly. The following example uses the project shown on the repository cover.

```sh
node cli/bin/webedithor.js check docs/assets/arena/experimental.json --strict
node cli/bin/webedithor.js audit docs/assets/arena/experimental.json
node cli/bin/webedithor.js export docs/assets/arena/experimental.json -o volt.html
```

Open `volt.html` in a browser. Compare it with the same JSON in **Preview** at the same viewport size. Verify links in the exported file and check narrow screens, long text and reduced motion. The output HTML is a local artifact. Keep the JSON for further edits.

Use the [CLI guide](../cli/README.md) for project scaffolding, plan conversion, local editing and preparing a static deployment directory.

### CLI output checks

Run `node --test cli/test/file-safety.test.mjs` from the repository root. The tests use disposable directories and honor `WEBEDITHOR_TEST_BIN`. Check the skip count on Windows, where file symlinks can require additional privileges. Run on Linux too for case-sensitive paths, symbolic links and POSIX permissions.

Keep the [write policy](../cli/README.md#writing-files) in [output.js](../cli/src/lib/output.js). New files use exclusive creation. For existing HTML, the CLI checks file identity and write access, writes a temporary sibling and rechecks the destination before renaming. POSIX replacements preserve the owner, group and ordinary permission bits or fail. On Windows the replacement inherits directory permissions. Replacing a file requires a writable directory and breaks any other hard links to the old output. Use a trusted output directory with one writer at a time. The final check and rename are separate operations.

## Run tests

The browser suite uses Firefox. Set `FIREFOX_BIN` to the Firefox executable if it is outside the default Windows location. The [test runner](../tools/lib-tests.mjs) creates temporary profiles and uses the repository's `tmp-tests` directory for downloads.

```sh
npm run test:cambios -- --ver
npm run test:cambios
npm run test:todo
npm --prefix cli test
```

The first command lists the groups selected for the working tree. The second runs them. The third builds the editor and runs the full suite. The last runs the CLI's own tests. See the [contribution guide](../.github/CONTRIBUTING.md#tests) for shared files that require the full suite.

For a focused canvas check, run `npm run build` followed by `node tests/lienzo-vw.mjs`. It compares the canvas and preview in Firefox and tests editing gestures. When checking geometry, compare two design measurements or two on-screen measurements. A scaled DOM rectangle and an unscaled CSS width use different units.

Add new browser test groups to [the suite](../tools/lib-tests.mjs) and map relevant source files in [the test map](../tools/mapa-tests.mjs).

## Generated files

Change the source first. Regenerate only the outputs affected by the change and review their diffs.

| If you changed | Run | Review |
| --- | --- | --- |
| Page schema, styles or animation options | `npm run gen:referencia` | [JSON reference](referencia-json.md) |
| Blocks, variants or plan instructions | `npm run gen:guia-ia` | [English guide](guia-ia.en.md), [Spanish guide](guia-ia.md) and [example plan](plan-ejemplo.json) |
| Built-in template JSON | `npm run gen:plantillas` | [Bundled templates](../src/plantillas/plantillas-data.js) |
| Catalog examples, blocks or effects | `npm run gen:funciones` | [English index](../public/features/index.html), [Spanish index and demos](../public/funciones) and [coverage checks](../tests/funciones.mjs) |

### Feature catalog

Edit the [English descriptions](../tools/funciones-en.mjs), [Spanish descriptions](../tools/funciones-fichas.mjs) or [bilingual editor guides](../tools/funciones-editor.mjs). The [generator](../tools/gen-funciones.mjs) combines them with the editor registries. Keep section IDs stable so links in GitHub issues continue to work.

The [inline cards](../tools/funciones-inline.mjs) and [interactive components](../tools/funciones-components.mjs) reuse the editor's animation code. [Demo definitions](../tools/funciones-demos.mjs) provide the exported examples. [English instructions](../tools/funciones-instructions.mjs) translate the controls and guidance while preserving sample business copy.

Run `npm run gen:funciones` followed by `node tests/funciones.mjs`. Serve the site over HTTP to check both languages. The shared [stylesheet](../public/features/catalog.css) and [navigation script](../public/features/catalog.js) are maintained directly. The two index files and the demo directory are generated.

The proposal links use the `kind` and `feature` fields in the [GitHub issue form](../.github/ISSUE_TEMPLATE/feature_request.yml). Changing the field IDs or dropdown choices also requires updating the links and tests.

## Releasing the CLI

Review the npm package when commands, project generation, validation, plan conversion, auditing or exported HTML change. Also review it after visual editor changes. The `dev` command serves a compiled copy of the editor, including its template gallery. Changes confined to the website, catalog, repository README or issue forms can ship independently.

Update the version in [cli/package.json](../cli/package.json), the [changelog](../cli/CHANGELOG.md) and the [npm README](../cli/README.md). From the repository root with dependencies installed, use PowerShell to test the source and the distributable.

```powershell
npm --prefix cli test
if ($LASTEXITCODE) { throw 'Source tests failed' }
$version = (Get-Content -Raw cli/package.json | ConvertFrom-Json).version
$out = New-Item -ItemType Directory -Force -Path tmp-logs
Push-Location cli
try {
    npm pack --pack-destination $out.FullName
    if ($LASTEXITCODE) { throw 'Packaging failed' }
} finally { Pop-Location }
$package = Join-Path $out.FullName "webedithor-$version.tgz"
$project = New-Item -ItemType Directory -Path (Join-Path $env:TEMP ("webedithor-" + [guid]::NewGuid()))
npm install --prefix $project.FullName --offline --ignore-scripts --no-audit --no-fund $package
if ($LASTEXITCODE) { throw 'Local install failed' }
$previous = $env:WEBEDITHOR_TEST_BIN
try {
    $env:WEBEDITHOR_TEST_BIN = Join-Path $project.FullName 'node_modules/webedithor/bin/webedithor.js'
    npm --prefix cli test
    if ($LASTEXITCODE) { throw 'Package tests failed' }
} finally { $env:WEBEDITHOR_TEST_BIN = $previous }
npm publish $package --dry-run --access public --tag latest
```

Inspect the file list and confirm the version before publishing. The temporary installation is separate from the working tree. The second test run exercises the installed entry point and compares the editor served by `dev` with the build produced by `prepack`.

After approval, publish the tested archive with `npm publish $package --access public --tag latest`. Verify the registry with `npm view webedithor@latest version dist.integrity`. If the package contents change, rebuild and retest the archive first.
