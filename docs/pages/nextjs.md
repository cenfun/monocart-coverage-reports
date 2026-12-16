# Next.js coverage {#nextjs-coverage}

Use Playwright to collect V8 coverage from Chromium and the Next.js Node.js server, then generate one report against your original source files. This guide follows the [nextjs-with-playwright example](https://github.com/cenfun/nextjs-with-playwright), which uses Next.js 16, the App Router, and Turbopack.

## Run the example {#run-the-example}

Use Node.js 22.18+ on the 22.x line, or Node.js 24 or later. From the example repository, run:

```sh
npm install
npx playwright install chromium
npm test
```

No production build is required. Playwright starts `next dev`, which compiles pages on demand and provides the source maps needed for the report. Don't start a separate dev server: keep the app port (default `3000`, or `PORT` if set) and inspector ports `9229` and `9230` free.

## Start the test server {#start-the-test-server}

In [`playwright.config.ts`](https://github.com/cenfun/nextjs-with-playwright/blob/main/playwright.config.ts), `webServer` runs `npm run test:command` with `reuseExistingServer: false` so the tests always use a server configured for coverage. The [npm scripts](https://github.com/cenfun/nextjs-with-playwright/blob/main/package.json) clear the previous run's `.temp/server-v8-coverage/` directory and start Next.js with `NODE_V8_COVERAGE=.temp/server-v8-coverage` and `NODE_OPTIONS=--inspect=9229`. In this setup, the Next.js process that serves requests listens for inspector connections on `9230`.

## Collect coverage {#collect-coverage}

- **Browser:** Tests import the custom `test` from [`e2e/fixtures.js`](https://github.com/cenfun/nextjs-with-playwright/blob/main/e2e/fixtures.js). The automatic fixture starts [Playwright's Chromium coverage](/pages/v8#playwright) before each test with `resetOnNavigation: false`, so navigation doesn't discard earlier coverage. It stops collection after the test and submits the results to `monocart-reporter` via `addCoverageReport()`.
- **Server:** After the tests finish, while Next.js is still running, [`global-teardown.js`](https://github.com/cenfun/nextjs-with-playwright/blob/main/global-teardown.js) connects to port `9230` and calls [`CDPClient.writeCoverage()`](/pages/cdp-client) to flush the server's V8 data. It reads the raw files, keeps the relevant Next.js server bundles, attaches their generated source from the tested build, and submits the entries through the same `addCoverageReport()` API.

`monocart-reporter` already depends on MCR for report generation. The example declares `monocart-coverage-reports` directly because the teardown imports `CDPClient` from it.

## Merge and filter {#merge-and-filter}

```mermaid
flowchart TD
    A["Playwright starts Next.js and runs tests"] --> B["Fixture submits Chromium coverage after each test"]
    B --> C["Global teardown flushes and submits Node.js coverage"]
    C --> D["Playwright stops Next.js"]
    D --> E["MCR maps and merges both datasets into one report"]
```

Both runtimes submit data before the report is generated, so there is no browser report to merge afterwards. MCR uses Turbopack's source maps to map both datasets back to the original files. A component that runs in both runtimes, such as `counter.tsx`, appears once when both map to the same source path.

The example's `coverageReportOptions` in [`playwright.config.ts`](https://github.com/cenfun/nextjs-with-playwright/blob/main/playwright.config.ts) uses these settings:

| Option | Role in this example |
| --- | --- |
| [`entryFilter`](/pages/filtering#entryfilter-sourcefilter) | Keeps browser assets under `/_next/` and server bundles under `.next/server/` or `.next/dev/server/`. |
| [`sourceFilter`](/pages/filtering#entryfilter-sourcefilter) | Keeps source map entries referring to `src/app`. |
| [`sourcePath`](/pages/source-path#unify-source-paths) | Strips known bundle prefixes so browser and server entries use the same source paths. |
| [`outputFilter`](/pages/filtering#outputfilter) | Limits the final report to JS/TS files under `src/app`, excluding CSS, generated bundles, and synthetic proxy modules. |

When adapting the example, check the paths in your source maps even if your code also lives under `src/app`. Replace or remove the example-specific `nextjs-with-playwright/` prefix in `sourcePath` as needed, so both runtimes resolve to the same paths (for example, `src/app/counter.tsx`) before `outputFilter` runs. If your source directory differs, update `sourceFilter` and `outputFilter` too.

## Merge separate runs {#merge-separate-runs}

To combine this coverage with unit tests or other Playwright shards, add `raw` to `coverageReportOptions.reports` in each shard and save its [MCR raw export](/pages/reports#ci-shard-template) separately. Neither `v8-json` nor Node.js's `.temp/server-v8-coverage/` contains the combined raw dataset from both runtimes. See [manual merging](/pages/merging#manual-merging) for the merge step.

Prefer isolated CI jobs. If shards share a workspace, give each its own server coverage directory and report output directory: the startup script clears the server coverage directory before each run. For concurrent runs on the same host, assign distinct app and inspector ports, and update the teardown to connect to the matching inspector port.

## View the reports {#view-the-reports}

The example writes the [V8 HTML and JSON reports](/pages/reports) and prints a `console-details` summary:

- HTML coverage: `.temp/monocart-report/coverage/index.html`
- V8 JSON coverage: `.temp/monocart-report/coverage/coverage-report.json`
- Monocart test report: `.temp/monocart-report/index.html`

In the coverage report, check that `actions.ts` shows the server-side success path exercised by [the About navigation test](https://github.com/cenfun/nextjs-with-playwright/blob/main/e2e/app.spec.ts), and that `counter.tsx` shows the browser click handler exercised by [the counter test](https://github.com/cenfun/nextjs-with-playwright/blob/main/e2e/counter.spec.ts). Node.js leaves its raw `coverage-*.json` files in `.temp/server-v8-coverage/` until the next run; MCR normally removes its temporary merge cache after generating the reports.
