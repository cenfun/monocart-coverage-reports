# Nuxt coverage {#nuxt-coverage}

Use Playwright to collect V8 coverage from Chromium and the Nitro Node.js server, then generate one report against your original Vue and JS/TS sources. This guide follows the [nuxt-coverage example](https://github.com/cenfun/nuxt-coverage), which uses Nuxt 4, Vite, and Nitro.

## Run the example {#run-the-example}

Use Node.js 22.22.3 or later. From the example repository, run:

```sh
npm ci
npx playwright install chromium
npm test
```

On Linux CI, use `npx playwright install --with-deps chromium` if browser system dependencies are missing.

## Start the test server {#start-the-test-server}

**This example requires a production build.** `npm test` builds Nuxt before running Playwright. [`nuxt.config.ts`](https://github.com/cenfun/nuxt-coverage/blob/main/nuxt.config.ts) enables client and server source maps and sets Nitro's preset to `node-server`. Unlike the development server, which handles requests in a Worker, this setup runs the built server in the Node.js process that Playwright starts and the teardown inspects.

The `webServer` in [`playwright.config.ts`](https://github.com/cenfun/nuxt-coverage/blob/main/playwright.config.ts) launches Node.js with the inspector enabled and sets `NODE_V8_COVERAGE` to `.temp/server-v8-coverage/`. The [launcher](https://github.com/cenfun/nuxt-coverage/blob/main/scripts/start-coverage-server.mjs) clears the previous coverage snapshots and imports `.output/server/index.mjs` in the same process.

Don't start a separate server. The app (`PORT`, default `3000`) and inspector (`INSPECTOR_PORT`, default `9229`) both bind to `127.0.0.1` and need different, available ports. Run only one coverage session per checkout at a time because the build and output directories are shared.

## Collect coverage {#collect-coverage}

- **Browser:** The automatic fixture in [`e2e/fixtures.js`](https://github.com/cenfun/nuxt-coverage/blob/main/e2e/fixtures.js) starts [Chromium JavaScript coverage](/pages/v8#playwright) before each test with `resetOnNavigation: false` so navigation doesn't discard earlier coverage. It stops collection after the test and submits the results to `monocart-reporter` via `addCoverageReport()`. The example does not collect CSS coverage.
- **Server:** While Nitro is still running, [`global-teardown.js`](https://github.com/cenfun/nuxt-coverage/blob/main/global-teardown.js) connects to the inspector and calls [`CDPClient.writeCoverage()`](/pages/cdp-client) to flush the server's V8 data. It reads the raw snapshots, keeps Nitro's server bundles, attaches their generated source from the tested build, and submits the entries through the same `addCoverageReport()` API.

`monocart-reporter` already depends on MCR for report generation. The example declares `monocart-coverage-reports` directly because the teardown imports `CDPClient` from it.

## Merge and filter {#merge-and-filter}

```mermaid
flowchart TD
    A["npm test builds Nuxt"] --> B["Playwright starts Nitro and runs tests"]
    B --> C["Fixture submits Chromium coverage after each test"]
    C --> D["Global teardown flushes and submits Nitro coverage"]
    D --> E["Playwright stops Nitro"]
    E --> F["MCR maps and merges both datasets into one report"]
```

Both runtimes submit data before the report is generated. Vite and Nitro may refer to the same file with different relative paths in their source maps. The example normalizes those paths so a shared component such as `app/components/Counter.vue` appears only once.

The example configures these options in [`coverage-config.js`](https://github.com/cenfun/nuxt-coverage/blob/main/coverage-config.js):

| Option | Role in this example |
| --- | --- |
| [`entryFilter`](/pages/filtering#entryfilter-sourcefilter) | Keeps JavaScript assets under `/_nuxt/` and this project's Nitro bundles under `.output/server/`. |
| [`sourcePath`](/pages/source-path#unify-source-paths) | Uses the original source map URL to turn Vite and Nitro's different relative paths into matching project-relative paths. |
| [`sourceFilter`](/pages/filtering#entryfilter-sourcefilter) | Keeps mapped Vue and JS/TS sources under `app/` or `server/`. |
| [`outputFilter`](/pages/filtering#outputfilter) | Keeps only those original sources in the final report, excluding dependencies and generated files. |

When adapting the example, check that both runtimes map shared files to the same paths and adjust the filters to match your source directories. The example reports only code loaded during the test run; see [Include untested files](/pages/untested-files) if you also need unloaded files in the report.

## Merge separate runs {#merge-separate-runs}

To merge coverage with unit tests or other Playwright shards, add `raw` to `coverageReportOptions.reports` and [save each run's MCR raw export separately](/pages/reports#ci-shard-template). The Node.js snapshots contain only server coverage, and `v8-json` is a report, not merge input. Use isolated checkouts for parallel shards and distinct app and inspector ports if they run on the same host. See [manual merging](/pages/merging#manual-merging) for the merge step.

## View the reports {#view-the-reports}

The example writes the [V8 HTML and JSON reports](/pages/reports#v8-reports) and prints a `console-details` summary:

- HTML coverage: `.temp/monocart-report/coverage/index.html`
- V8 JSON coverage: `.temp/monocart-report/coverage/coverage-report.json`
- Monocart test report: `.temp/monocart-report/index.html`

The [About navigation test](https://github.com/cenfun/nuxt-coverage/blob/main/e2e/app.spec.ts) exercises the success branch of `server/api/status.get.ts` through a browser fetch and a full reload that renders on the server. The [counter test](https://github.com/cenfun/nuxt-coverage/blob/main/e2e/counter.spec.ts) exercises the browser-only click handler in `Counter.vue`, a component that Nitro also renders.

After a full run, use `npm run check:coverage` to verify the expected source files and hit counts in the JSON report. If the build hasn't changed, rerun the tests without rebuilding with `npx playwright test`.
