---
outline: [2, 4]
---

<script setup>
import { withBase } from 'vitepress';
</script>

# Reports {#reports}

Use the report names below in the [API `reports` option](/pages/get-started#api) or a [config file](/pages/configuration#minimal-config); the CLI option is [`-r, --reports`](/pages/options#configuration-options). Supported input formats are listed by category below; for service-specific choices, see [Coverage services](/pages/coverage-services).

The configuration snippets below show report options only; use the [API example](/pages/get-started#api) for the complete add-and-generate flow.

## Configuration templates {#configuration-templates}

Use the code block’s copy button to paste a template into `mcr.config.mjs` at the project root. If you already have a config file, merge in the options you need. The CLI loads the config automatically; if you use the API, [load it explicitly](/pages/configuration#api) or pass the options to `CoverageReport`. Keep using your existing test workflow to collect coverage.

### Local V8 report {#local-v8-template}

Use this with V8 input for an interactive HTML report and a per-file summary in the terminal.

```js
export default {
    outputDir: './coverage-reports/local',
    reports: ['v8', 'console-details']
};
```

### CI report and LCOV {#ci-report-template}

Use this with V8 or Istanbul input. Keep the terminal summary in the CI log, archive `./coverage-reports/ci` for the HTML report, and pass `./coverage-reports/ci/lcov.info` to tools that accept LCOV. The summary does not enforce a [coverage threshold](/pages/hooks#coverage-thresholds).

```js
export default {
    outputDir: './coverage-reports/ci',
    reports: ['console-summary', 'html', 'lcovonly']
};
```

### CI shard export {#ci-shard-template}

Use this with V8 input in each isolated CI job to export raw coverage without generating HTML in every shard. If jobs share a workspace, use a different `outputDir` for each one. Save each job’s `./coverage-reports/shard/raw` directory (or `raw` under its custom `outputDir`) as a separate, uniquely named artifact. [Review raw artifacts before sharing](./merging#raw-artifact-safety). Download them into separate directories and verify that every shard produced coverage [before merging](./merging#manual-merging).

```js
export default {
    outputDir: './coverage-reports/shard',
    reports: ['raw']
};
```

## Built-in reports {#built-in-reports}

### V8 {#v8-reports}

Supports V8 coverage data only.

#### `v8` <span role="img" aria-label="Recommended" title="Recommended">⭐</span> {#v8}

Generate an interactive HTML report with JavaScript and CSS coverage and native byte metrics. When matching source maps are available, the report maps coverage from generated code back to the original sources. See the [V8 report examples](/pages/examples#v8-and-istanbul).

Use the button in the report header to switch between light and dark mode. The report follows your system theme by default and remembers your manual choice until the system theme changes.

![File tree and source coverage in the V8 report](/images/v8.gif)

#### `v8-json` {#v8-json}

- Save [`CoverageResults`](/pages/types#coverageresults) to a json file (defaults to <a :href="withBase('/reports/v8-and-istanbul/coverage-report.json')" target="_blank" rel="noopener noreferrer"><code>coverage-report.json</code></a>).
- For `data.extras` codes and examples, see [Line classifications](/pages/coverage-data#line-classifications).
- Use this JSON report to [view V8 coverage directly in VS Code](/pages/vscode).

### Istanbul {#istanbul-reports}

Supports both V8 and Istanbul coverage data.

#### `clover` {#clover}

Generate a Clover XML coverage report.

#### `cobertura` {#cobertura}

Generate a Cobertura XML coverage report.

#### `html` {#html}

- Preview: [Istanbul HTML reports from instrumented and converted V8 data](/pages/examples#v8-and-istanbul).

#### `html-spa` {#html-spa}

Generate an Istanbul single-page HTML coverage report.

#### `json` {#json}

Save Istanbul coverage data as JSON.

#### `json-summary` {#json-summary}

Save coverage summaries as JSON.

#### `lcov` {#lcov}

Generate LCOV coverage data and an HTML report.

#### `lcovonly` {#lcovonly}

Generate LCOV data without HTML. Examples: <a :href="withBase('/reports/v8/lcov.info')" target="_blank" rel="noopener noreferrer">V8 lcov.info</a> and <a :href="withBase('/reports/istanbul/lcov.info')" target="_blank" rel="noopener noreferrer">Istanbul lcov.info</a>.

#### `none` {#none}

Do not write an Istanbul report.

#### `teamcity` {#teamcity}

Output coverage statistics as TeamCity service messages.

#### `text` {#text}

Display file coverage details in the console.

#### `text-lcov` {#text-lcov}

Output LCOV coverage data to the console.

#### `text-summary` {#text-summary}

Display a coverage summary in the console.

### Shared reports {#shared-reports}

These built-in reports support both V8 and Istanbul coverage data.

#### `codecov` {#codecov}

Save coverage data to a json file with [Codecov](https://docs.codecov.com/docs/codecov-custom-coverage-format) format (defaults to `codecov.json`), see [example](https://app.codecov.io/github/cenfun/monocart-coverage-reports).

#### `codacy` {#codacy}

Save coverage data to a json file with [Codacy API](https://api.codacy.com/swagger#tocscoveragereport) format (defaults to `codacy.json`).

#### `console-summary` <span role="img" aria-label="Recommended" title="Recommended">⭐</span> {#console-summary}

Shows coverage summary in the console.

![](/images/console-summary.png)

#### `console-details` <span role="img" aria-label="Recommended" title="Recommended">⭐</span> {#console-details}

Show coverage details in the console. Like `text`, but for V8. For Github actions, we can enforce color with env: `FORCE_COLOR: true`.

Pass Git patch text as `patch` to list only uncovered or partially covered additions and replacements in the last column (Uncovered Additions). File percentages and the summary still describe the full coverage data.

Run `git -c core.quotePath=false diff --default-prefix --output=changes.patch HEAD` from the project root against the same checkout used for coverage. Each new path after removing `b/` must match a report `sourcePath`. An empty patch or an unmatched path leaves the corresponding list blank.

```js
import { readFileSync } from 'node:fs';

export default {
    reports: [
        ['console-details', {
            patch: readFileSync('changes.patch', 'utf8')
        }]
    ]
};
```

![](/images/console-details.png)

To customize the table, see the [summary](#custom-console-summary) and [details](#custom-console-details) examples.

#### `markdown-summary` {#markdown-summary}

Save the overall coverage summary to a Markdown file (defaults to `coverage-summary.md`). To display it in a workflow run, see [GitHub Actions job summaries](/pages/coverage-services#job-summary).

![](/images/markdown-summary.png)

#### `markdown-details` {#markdown-details}

Save coverage details to a markdown file (defaults to `coverage-details.md`).

- Preview in [runs](https://github.com/cenfun/monocart-coverage-reports/actions/workflows/ci.yml)

#### `raw` {#raw}

Keep all original data, which can be used for other reports input with `inputDir`. see [Merge Coverage Reports](/pages/merging#merging-reports)

## Custom reports {#custom-reports}

### Hello World {#first-reporter}

For `v8` and `both`, export a class with a `generate(reportData)` method as the default export. Save these files in your project root. If you already have a configuration file, add just the `./hello.mjs` entry to `reports`.

```js
// hello.mjs
export default class HelloReporter {
    generate(reportData) {
        console.log('Hello World!', reportData.type, reportData.files.length);
    }
}
```

```js
// mcr.config.mjs
export default {
    reports: [
        ['./hello.mjs', {
            type: 'both'
        }]
    ]
};
```

Run this command from the project root, replacing `demo.js` with your entry point. The CLI loads the configuration automatically and prints `Hello World!`, the coverage type and the file count.

```sh
npx mcr node demo.js
```

When using the API, call [`await mcr.loadConfig()`](/pages/configuration#api) before adding coverage data to load the configuration file.

### Reporter types {#reporter-interfaces}

| `type` | Use case | Reporter interface |
| --- | --- | --- |
| <span id="custom-v8"></span>`v8` (default) | V8 input only, including byte coverage and ranges | `generate(reportData)` |
| <span id="custom-both"></span>`both` | V8 or Istanbul input, identified by `reportData.type` | `generate(reportData)` |
| <span id="custom-istanbul"></span>`istanbul` | Traverse the Istanbul report tree | [Istanbul reporting API](https://github.com/istanbuljs/istanbuljs/tree/master/packages/istanbul-lib-report) |

### Reporter lifecycle {#reporter-lifecycle}

For `v8` and `both`, MCR calls the reporter in this order:

1. **`constructor(reportOptions, globalOptions)` (optional)**: `reportOptions` is the object after the reporter path. `globalOptions` contains the MCR configuration. To write a file, you can combine `globalOptions.outputDir` with a custom `reportOptions.outputFile` option.
2. **`generate(reportData)` (required)**: Read [`reportData.summary`](/pages/types#coveragesummary) or iterate over [`reportData.files`](/pages/types#coveragefile) to print or write the report. The method can run synchronously or return a Promise. Console output needs no return value. Throwing an error or rejecting the Promise fails report generation.

To run code after all reports finish, use the [global `onEnd` hook](/pages/hooks#onend).

### Module loading {#module-loading}

Specify an npm package name, an absolute path or a relative path. Start relative paths with `./` or `../`. They resolve from the working directory where you run MCR, not the configuration file’s directory. Include the extension for local files.

MCR loads modules with native `import()`. Use `export default Reporter` for ESM or `module.exports = Reporter` for CommonJS (`.cjs` in an ESM project). Loading or initialization errors fail report generation.

### Reporter examples {#reporter-examples}

This configuration combines a V8 JSON reporter with two console reporters that support both V8 and Istanbul. Use any entry on its own or alongside built-in reports.

```js
// mcr.config.mjs
export default {
    reports: [
        ['./custom-v8-reporter.mjs', {
            type: 'v8',
            outputFile: 'custom-v8-coverage.json'
        }],
        ['./summary.mjs', {
            type: 'both'
        }],
        ['./details.mjs', {
            type: 'both',
            minimum: 80
        }]
    ]
};
```

#### Custom JSON report {#custom-json}

Save this as `custom-v8-reporter.mjs`. It writes overall and per-file summaries to `custom-v8-coverage.json` under `outputDir`, excluding source text and debug files.

<<< ../../test/custom-v8-reporter.js

#### Console summary report {#custom-console-summary}

Use Node.js's built-in `console.table` to print each metric without installing dependencies. Iterating over `summary` automatically includes `bytes` for V8. A dash (`—`) indicates an unavailable percentage.

```js
// summary.mjs
export default class Summary {
    generate({ summary }) {
        const rows = Object.entries(summary).map(([metric, item]) => ({
            metric,
            coverage: typeof item.pct === 'number' ? `${item.pct}%` : '—',
            covered: item.covered,
            missed: item.total - item.covered
        }));
        console.table(rows);
    }
}
```

#### Console details report {#custom-console-details}

Install [console-grid](https://www.npmjs.com/package/console-grid) in your project to customize headings, alignment and percentage formatting. This report lists only files with line coverage below `minimum`, lowest coverage first. It prints no table if no files match.

```sh
npm install -D console-grid
```

Save this as `details.mjs`:

<<< ../../test/custom-console-reporter.js

`minimum` only filters the displayed files. To fail CI when coverage falls below a threshold, see [Coverage thresholds](/pages/hooks#coverage-thresholds).

## Multiple Reports {#multiple-reports}

This example shows how to combine built-in and custom reports. Replace the custom reporter package names and paths before using it.

```js
import { MCR } from 'monocart-coverage-reports';
const coverageOptions = {
    outputDir: './coverage-reports',
    reports: [
        // built-in reports
        ['console-summary'],
        ['v8'],
        ['html', {
            subdir: 'istanbul'
        }],
        ['json', {
            file: 'my-json-file.json'
        }],
        'lcovonly',

        // custom reports
        // Specify reporter name with the NPM package
        ['custom-reporter-1'],
        ['custom-reporter-2', {
            type: 'istanbul',
            key: 'value'
        }],
        // Specify reporter name with local path
        ['/absolute/path/to/custom-reporter.js']
    ]
};
const mcr = MCR(coverageOptions);
```

## Report Examples {#report-examples}

Explore generated V8, Istanbul, browser, Node.js and CSS reports on the [Report Examples](/pages/examples) page.
