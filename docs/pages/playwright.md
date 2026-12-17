# E2E code coverage with Playwright {#playwright}

::: warning Add coverage reporting to Playwright Test
Playwright exposes a Chromium [Coverage API](https://playwright.dev/docs/api/class-coverage), but Playwright Test does not generate coverage reports. The feature request [Track Code Coverage (#9208)](https://github.com/microsoft/playwright/issues/9208) was closed as **not planned**. Monocart Coverage Reports (MCR) fills that gap.
:::

**Generate coverage reports from your existing E2E tests.** Use Playwright Test to exercise real user flows in the browser and assert the results. Fixtures collect coverage in the same run, and MCR merges the data into a report. Coverage shows which application code ran; it does not show which behaviors were verified or replace assertions.

[Puppeteer with MCR](/pages/v8#puppeteer) can also automate the browser, collect coverage, and generate reports. That combination does not provide a test runner like Playwright Test; use a separate runner if you need one.

- **Playwright (`playwright`)** is the browser automation library. Use it in standalone scripts or with an existing test runner.
- **Playwright Test (`@playwright/test`)** includes the same browser APIs and adds an E2E test runner with assertions, fixtures, parallel workers, and app server management.

This guide focuses on **native V8 coverage in Chromium**: JavaScript execution and CSS rule usage in the browser. Browser collection does not measure the Playwright runner or backend code. This guide's separate server coverage workflow is for Node.js only. Wrapping the runner in the MCR CLI does not collect browser coverage.

## Workflow overview {#workflow-overview}

The same flowchart covers three scenarios:

- **Web app, browser coverage only.** Let Playwright [start the app](#start-server) or point it at an existing URL. Follow the client-only path.
- **Web app, browser and Node.js server coverage.** For apps such as [Next.js](/pages/nextjs) and [Nuxt](/pages/nuxt), enable Node.js V8 coverage before the server starts. After the tests, take a snapshot before shutdown and merge it with the browser coverage.
- **E2E tests without an app server.** Serve real HTML, JS, and CSS through [Playwright routes](https://playwright.dev/docs/network#handle-requests), then assert the user-visible result in the browser. Follow the client-only path. The [Todo example](https://github.com/cenfun/playwright-coverage) uses this approach.

::: tip Node.js server coverage is optional
Follow this lane only when you want to [collect coverage from a Node.js server](/pages/v8#nodejs), as described above. To write a snapshot over CDP while the server is running, configure both `NODE_V8_COVERAGE` and the inspector (for example, via `NODE_OPTIONS=--inspect=9229`) before starting **the Node.js process that handles requests**. Port `9229` is an example; connect teardown to the actual server process's inspector port, not the launcher's. If the server runs on Bun or another runtime, skip this Node.js coverage branch; you can still collect Chromium coverage.
:::

```mermaid
flowchart TD
    Config["Optional: configure Node.js server coverage"]
    Start["Prepare the page under test<br/>Start the app and wait if needed"]
    subgraph Browser["Client · Chromium"]
        Collect["Fixtures start JS/CSS collection before navigation"]
        Test["Run E2E user flows and assert outcomes"]
        Save["Save client coverage before closing pages"]
        Collect --> Test --> Save
    end
    subgraph Server["Optional: Node.js server coverage"]
        Track["Record V8 coverage from server startup"]
        Snapshot["Write a snapshot in teardown<br/>while the server is still running"]
        Track --> Snapshot
    end
    Done{"All tests finished<br/>Node.js server coverage enabled?"}
    Merge["MCR aggregates coverage for this run"]
    Report["Single run: generate a report"]
    Export["CI shards: export raw coverage"]
    Final["Separate CI job: merge and generate the final report"]
    Config -.-> Start
    Start --> Collect
    Start -.->|Server coverage enabled| Track
    Save --> Done
    Done -->|Client only| Merge
    Done -.->|Client and server| Snapshot
    Snapshot --> Merge
    Merge --> Report
    Merge --> Export --> Final
```

::: details Browser and Node.js server collection sequence

```mermaid
sequenceDiagram
    participant PW as Playwright Test
    participant Server as Node.js server (optional coverage)
    participant Browser as Chromium client
    participant MCR as MCR

    opt Node.js server coverage needed: configure before launch
        Note over PW,Server: NODE_V8_COVERAGE points to a dedicated directory<br/>NODE_OPTIONS=--inspect=9229 enables the inspector
    end
    opt App needs a server started for this run
        PW->>Server: Start the app and wait for readiness
        Note over Server: When enabled, V8 coverage records from process startup
    end
    loop Each browser test
        PW->>Browser: Fixture starts JS/CSS collection before navigation
        opt Page uses the app server
            Browser->>Server: Navigation and test actions send requests
            Server-->>Browser: Return responses
        end
        PW->>Browser: Fixture stops collection before closing the page
        Browser-->>MCR: Save client coverage
    end
    Note over PW: Wait for all tests and workers to finish
    opt Node.js server coverage enabled
        PW->>Server: Teardown calls CDPClient.writeCoverage()
        Server-->>PW: Snapshot is written while the server is still running
        PW->>MCR: Read and submit the server snapshot
    end
    PW->>MCR: Aggregate coverage for this run
    alt Single run
        Note over MCR: Generate the coverage report
    else CI shards
        Note over MCR: Each shard exports raw coverage<br/>A separate CI job merges it and generates the final report
    end
```

:::

| Workflow you need | Start here |
| --- | --- |
| Start the app, run tests, and aggregate coverage across workers | [Playwright Test](#playwright-test) |
| Let the test reporter aggregate and report coverage | [monocart-reporter](#monocart-reporter) |
| Merge browser and Node.js server coverage | [Next.js](/pages/nextjs) or [Nuxt](/pages/nuxt) |
| Swap in a CDP collector without changing the workflow | [CDPClient](#cdp-session) |
| Merge coverage across CI jobs | [CI shards and merging](#ci-shards) |
| Collect coverage for browser actions against an already-running app | [Standalone script](#standalone) |

## Install {#install}

Keep your existing Playwright Test dependency if you have one. The main workflow uses `@playwright/test` and MCR:

```sh
npm i -D @playwright/test monocart-coverage-reports
```

Install the matching Chromium binary if needed. On Linux CI, use `npx playwright install --with-deps chromium` if browser system dependencies are missing.

```sh
npx playwright install chromium
```

## Playwright Test workflow {#playwright-test}

This is the complete workflow for one run. Playwright manages the server and test lifecycle. Workers persist coverage with `add()`; call `generate()` only once, after all workers finish, to avoid incomplete or overwritten reports. Save the following files at your project root unless otherwise noted.

### Start the app server {#start-server}

Merge this configuration into your `playwright.config.mjs`. Replace `npm run dev` and the URL with your project's command and port; that command must start the app at that URL. Playwright's [`webServer`](https://playwright.dev/docs/test-webserver) starts the server, waits until the URL is ready, and stops the server at the end of the run. `use.baseURL` lets tests call `page.goto('/')`. The example sets `reuseExistingServer: false` to avoid testing a different build that happens to be running on the same port.

```js
// playwright.config.mjs
import { defineConfig } from '@playwright/test';

const baseURL = 'http://localhost:3000';

export default defineConfig({
    testDir: './e2e',
    globalSetup: './coverage-setup.mjs',
    webServer: {
        command: 'npm run dev',
        url: baseURL,
        reuseExistingServer: false
    },
    use: {
        browserName: 'chromium',
        baseURL
    }
});
```

### Shared options {#shared-options}

Keep `cleanCache: false`. Otherwise, creating an MCR instance in a worker or in the main process can delete coverage already collected by other workers.

```js
// coverage-options.mjs
export default {
    outputDir: './coverage-reports/browser',
    reports: ['v8', 'console-summary'],
    cleanCache: false
};
```

### Prepare the directory and generate the report {#run-setup}

This setup deletes **only** the dedicated coverage output directory before workers start. Do not point it at source files, previous merge inputs, or a directory another run is using. The returned teardown function generates the report and fails if no files were reported. If you already have setup or teardown hooks, integrate these steps into those hooks instead of replacing them.

```js
// coverage-setup.mjs
import { rm } from 'node:fs/promises';
import { MCR } from 'monocart-coverage-reports';
import options from './coverage-options.mjs';

export default async function globalSetup() {
    await rm(options.outputDir, {
        recursive: true, force: true
    });

    return async () => {
        const result = await MCR(options).generate();
        if (!result?.files.length) {
            throw new Error('No browser coverage generated: check fixtures and source scope');
        }
    };
}
```

### Automatic fixture {#automatic-fixture}

The fixture uses `finally` to save coverage even when an assertion fails normally. A crashed or closed page cannot provide a final snapshot. Non-Chromium projects still run tests but skip native collection.

```js
// coverage-fixtures.mjs
import { test as base, expect } from '@playwright/test';
import { MCR } from 'monocart-coverage-reports';
import options from './coverage-options.mjs';

export const test = base.extend({
    coverage: [async ({ page, browserName }, use) => {
        if (browserName !== 'chromium') {
            await use();
            return;
        }

        await Promise.all([
            page.coverage.startJSCoverage({
                resetOnNavigation: false
            }),
            page.coverage.startCSSCoverage({
                resetOnNavigation: false
            })
        ]);

        try {
            await use();
        } finally {
            const [js, css] = await Promise.all([
                page.coverage.stopJSCoverage(),
                page.coverage.stopCSSCoverage()
            ]);
            await MCR(options).add([... js, ... css]);
        }
    }, {
        auto: true
    }]
});

export { expect };
```

### Use the fixture {#use-the-fixture}

Keep your existing E2E specs and import `test` from the coverage fixture. This Todo example follows a user adding an item and checks the visible list and input afterward. Adapt the URL, locators, and assertions to your app.

```js
// e2e/todo.spec.mjs
import { test, expect } from '../coverage-fixtures.mjs';

test('adds a todo and clears the input', async ({ page }) => {
    await page.goto('/');
    const input = page.getByPlaceholder('What needs to be done?');
    await input.fill('Buy milk');
    await input.press('Enter');

    await expect(page.getByTestId('todo-title')).toContainText('Buy milk');
    await expect(input).toBeEmpty();
});
```

```sh
npx playwright test
```

Open `coverage-reports/browser/index.html` and check that the expected app source appears and the add-item handler has hits. A Playwright test report and an MCR coverage report are separate artifacts. Keep the Playwright exit status even if coverage is generated after a failed test.

## monocart-reporter {#monocart-reporter}

If you already use [monocart-reporter](https://github.com/cenfun/monocart-reporter#code-coverage-report) for test reporting, enable its `coverage` option. Merge this `reporter` setting into your existing Playwright configuration:

```js
// playwright.config.mjs
import { defineConfig } from '@playwright/test';

export default defineConfig({
    reporter: [
        ['list'],
        ['monocart-reporter', {
            outputFile: './monocart-report/index.html',
            coverage: {
                reports: ['v8', 'console-summary']
            }
        }]
    ]
});
```

In the [automatic fixture](#automatic-fixture), replace the `MCR` and coverage options imports with `import { addCoverageReport } from 'monocart-reporter'`. Replace the `add()` call with `await addCoverageReport([...js, ...css], test.info())`. Keep `webServer` and the fixture, but remove the `globalSetup` entry if it only runs the MCR setup and teardown shown above. The reporter now aggregates the per-test data and generates the global report.

If you also need to [collect Node.js server coverage](/pages/v8#nodejs), use a Playwright teardown hook to take a server snapshot before the app shuts down, then aggregate it with the browser data. See the [Next.js](/pages/nextjs) and [Nuxt](/pages/nuxt) workflows.

## Switch to CDPClient {#cdp-session}

In the [automatic fixture](#automatic-fixture), keep the Chromium guard and replace only the `page.coverage` start, stop, and save logic. Server startup, tests, and report aggregation stay the same. Playwright opens the [CDP session](https://playwright.dev/docs/api/class-cdpsession), and MCR's [CDPClient](/pages/cdp-client) collects JS and CSS through it.

```js
const session = await page.context().newCDPSession(page);
const client = await MCR.CDPClient({
    session
});

try {
    await client.startCoverage();
    try {
        await use();
    } finally {
        const coverageData = await client.stopCoverage();
        await MCR(options).add(coverageData);
    }
} finally {
    await client.close();
}
```

## CI shards and merging {#ci-shards}

Each `playwright test --shard=N/M` invocation runs its own setup and teardown. Use an isolated workspace or separate coverage output directory for **each** shard. An example with a fixed `outputDir` is safe only when those workspaces are isolated.

1. Add the [`raw` report](/pages/reports#ci-shard-template) to the shard's MCR options and upload its raw output separately. Playwright blob reports and `v8-json` reports are not MCR merge inputs.
2. Download all raw artifacts into separate directories in the final job. If you also collect unit-test or Node.js server coverage, export it separately. Keep the exact tested sources and sourcemaps, and use compatible coverage inputs and consistent source paths.
3. Pass the downloaded directories to the [manual merge workflow](/pages/merging#manual-merging) and publish the final report. Do not average percentages from individual shard reports.

## Standalone script {#standalone}

Use this standalone script to debug coverage collection or adapt it to another test runner. It performs browser actions without E2E assertions and does not replace the Playwright Test workflow above.

```sh
npm i -D playwright monocart-coverage-reports
```

Start coverage before navigation, await the interactions you want to measure, and stop collection before closing the page. `resetOnNavigation: false` preserves coverage across navigations within the same page. A popup or a new tab is a separate page and needs its own collector.

Save the example as `playwright-coverage.mjs`. Start your app separately, adjust `APP_URL` or the fallback URL, and replace the counter action with an interaction from your app.

```js
// playwright-coverage.mjs
import { chromium } from 'playwright';
import { MCR } from 'monocart-coverage-reports';

const browser = await chromium.launch();
try {
    const page = await browser.newPage();
    await Promise.all([
        page.coverage.startJSCoverage({
            resetOnNavigation: false
        }),
        page.coverage.startCSSCoverage({
            resetOnNavigation: false
        })
    ]);

    await page.goto(process.env.APP_URL || 'http://localhost:3000');
    await page.getByRole('button', {
        name: 'Increment', exact: true
    }).click();

    const [js, css] = await Promise.all([
        page.coverage.stopJSCoverage(),
        page.coverage.stopCSSCoverage()
    ]);

    const mcr = MCR({
        outputDir: './coverage-reports/standalone',
        reports: ['v8', 'console-summary']
    });
    await mcr.add([... js, ... css]);
    const result = await mcr.generate();
    if (!result?.files.length) {
        throw new Error('No browser coverage generated');
    }
} finally {
    await browser.close();
}
```

```sh
node playwright-coverage.mjs
```

Open `coverage-reports/standalone/index.html`. If you only need JavaScript, omit both CSS coverage calls and pass only the JavaScript entries to `add()`. Playwright's [Coverage API](https://playwright.dev/docs/api/class-coverage) excludes anonymous scripts unless you set `reportAnonymousScripts: true`. It also omits dynamically injected styles without source URLs; if those styles matter, you can use the same [CDPClient](#cdp-session) lifecycle in a standalone script. Run your browser actions in place of `await use()` and call `mcr.generate()` after saving the results.

## Troubleshooting {#troubleshooting}

| Symptom | What to check |
| --- | --- |
| No coverage files | Run a Chromium project, confirm specs import the fixture, start collection before navigation, and stop before closing the page. Check that source filters did not exclude all files. |
| Only bundles appear | Serve sourcemaps from the exact tested build. Check [sourcemap debugging](/pages/sourcemaps) and use [`outputFilter`](/pages/filtering#outputfilter) on the actual mapped paths. |
| CSS rules are missing | Check that the stylesheet loaded while collection was active. For injected styles, see [CSS coverage issues](/pages/css-coverage-issues) or [switch to CDPClient](#cdp-session). |
| A source file never appears | Browser coverage normally contains loaded sources only. To include known unloaded files as uncovered, give MCR the exact source scope via [`all`](/pages/untested-files). |
| Backend routes are missing | They run outside Chromium. For routes running on Node.js, collect coverage separately; see [Next.js](/pages/nextjs) or [Nuxt](/pages/nuxt). |
| Need coverage in Firefox or WebKit | Native V8 collection is Chromium-only. For JavaScript coverage in other browsers, use [Istanbul instrumentation](/pages/istanbul#browser). |

## Examples {#examples}

- [playwright-coverage](https://github.com/cenfun/playwright-coverage): Complete Playwright Test + MCR example with Todo tests that need no application server.
- [playwright-bdd-coverage](https://github.com/cenfun/playwright-bdd-coverage): Coverage for BDD tests.
- [Next.js coverage](/pages/nextjs): Merge Chromium coverage with coverage from Next.js running on Node.js in one report.
- [Nuxt coverage](/pages/nuxt): Merge Chromium coverage with coverage from Nitro running on Node.js in one report.
- [remix-with-playwright](https://github.com/cenfun/remix-with-playwright): Remix integration example.
- Examples in this repository: [V8](https://github.com/cenfun/monocart-coverage-reports/blob/main/test/test-v8.js), [CSS](https://github.com/cenfun/monocart-coverage-reports/blob/main/test/test-css.js).

Related, outside E2E: component test coverage for [Vue](https://github.com/cenfun/playwright-ct-vue), [React](https://github.com/cenfun/playwright-ct-react), and [Svelte](https://github.com/cenfun/playwright-ct-svelte).
