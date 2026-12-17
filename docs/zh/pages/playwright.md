# Playwright 端到端测试的代码覆盖率报告 {#playwright}

::: warning 用 MCR 补充覆盖率报告
Playwright 提供 Chromium [覆盖率采集 API](https://playwright.dev/docs/api/class-coverage)，但 Playwright Test 不会生成覆盖率报告。相关功能请求 [Track Code Coverage (#9208)](https://github.com/microsoft/playwright/issues/9208) 已标记为 **不计划实现（not planned）** 并关闭。Monocart Coverage Reports（MCR）可以补上报告这一环。
:::

**在现有端到端测试中生成覆盖率报告。** 用 Playwright Test 从浏览器走一遍真实的用户流程并验证结果，fixture 在同一轮测试中记录实际执行的应用代码，再由 MCR 合并数据并生成报告。覆盖率说明哪些代码被执行，不代表测试验证了哪些行为，也不能替代断言。

[Puppeteer 搭配 MCR](/zh/pages/v8#puppeteer) 同样可以自动操作浏览器、采集覆盖率并生成报告，但这套组合不提供像 Playwright Test 那样的测试运行器；如有需要，可以搭配现有的测试运行器。

- **Playwright（`playwright`）** 是浏览器自动化库，适合独立脚本，也可以搭配现有的测试运行器。
- **Playwright Test（`@playwright/test`）** 包含相同的浏览器 API，并提供端到端测试运行器，支持断言、fixture、并行运行和应用服务管理。

本指南聚焦 **Chromium 原生 V8 覆盖率**，包括浏览器中的 JavaScript 执行情况和 CSS 规则使用情况。浏览器端采集不包含 Playwright 测试运行器或后端代码。本指南的服务端覆盖率采集流程仅适用于 Node.js。用 MCR CLI 包裹 Playwright 命令也不会采集浏览器覆盖率。

## 工作流概览 {#workflow-overview}

同一张流程图适用于三种场景：

- **有应用服务，只采集浏览器覆盖率。** 由 Playwright [启动应用服务](#start-server)，或直接访问已有 URL。走仅客户端分支即可。
- **同时采集浏览器和 Node.js 服务端覆盖率。** 对于 [Next.js](/zh/pages/nextjs) 和 [Nuxt](/zh/pages/nuxt) 等应用，在服务启动前启用 Node.js V8 覆盖率。测试结束后、服务关闭前读取快照，再和浏览器数据合并。
- **没有应用服务的端到端测试。** 用 [Playwright 路由](https://playwright.dev/docs/network#handle-requests) 提供实际的 HTML、JS 和 CSS 文件，仍在浏览器中验证完整的用户操作，走仅客户端分支。[Todo 示例](https://github.com/cenfun/playwright-coverage) 就采用了这种方式。

::: tip Node.js 服务端覆盖率是可选的
只有需要[采集 Node.js 服务端覆盖率](/zh/pages/v8#nodejs)时，才走这条分支。若要在服务仍运行时通过 CDP 写出快照，必须在启动前为**实际处理请求的 Node.js 进程**配置 `NODE_V8_COVERAGE` 和 inspector（例如通过 `NODE_OPTIONS=--inspect=9229`）。`9229` 是示例端口；teardown 应连接实际服务进程的 inspector 端口，而不是启动器的端口。如果服务运行在 Bun 或其他运行时上，请跳过 Node.js 服务端分支；Chromium 浏览器覆盖率仍可照常采集。
:::

```mermaid
flowchart TD
    Config["可选：配置 Node.js 服务端覆盖率"]
    Start["准备被测页面<br/>按需启动应用并等待就绪"]
    subgraph Browser["客户端 · Chromium"]
        Collect["fixture 在导航前启动 JS/CSS 采集"]
        Test["执行端到端用户流程并验证结果"]
        Save["关闭页面前保存客户端覆盖率"]
        Collect --> Test --> Save
    end
    subgraph Server["可选：Node.js 服务端覆盖率"]
        Track["从服务启动起记录 V8 覆盖率"]
        Snapshot["teardown 写出快照<br/>此时服务仍在运行"]
        Track --> Snapshot
    end
    Done{"所有测试结束<br/>是否采集 Node.js 服务端覆盖率？"}
    Merge["MCR 汇总本次运行的覆盖率"]
    Report["单次运行：生成报告"]
    Export["CI 分片：导出 raw 数据"]
    Final["独立 CI 任务合并并生成最终报告"]
    Config -.-> Start
    Start --> Collect
    Start -.->|已启用服务端覆盖率| Track
    Save --> Done
    Done -->|仅客户端| Merge
    Done -.->|客户端和服务端| Snapshot
    Snapshot --> Merge
    Merge --> Report
    Merge --> Export --> Final
```

::: details 浏览器与 Node.js 服务端采集时序

```mermaid
sequenceDiagram
    participant PW as Playwright Test
    participant Server as Node.js 服务端（可选采集）
    participant Browser as Chromium 客户端
    participant MCR as MCR

    opt 需要 Node.js 服务端覆盖率：启动前配置
        Note over PW,Server: NODE_V8_COVERAGE 指向专用目录<br/>NODE_OPTIONS=--inspect=9229 启用 inspector
    end
    opt 本次运行需要启动应用服务
        PW->>Server: 启动应用并等待就绪
        Note over Server: 启用采集时，从进程启动起记录 V8 覆盖率
    end
    loop 每条浏览器测试
        PW->>Browser: fixture 在导航前启动 JS/CSS 采集
        opt 页面使用应用服务
            Browser->>Server: 导航和测试操作触发请求
            Server-->>Browser: 返回响应
        end
        PW->>Browser: fixture 在关闭页面前停止采集
        Browser-->>MCR: 保存客户端覆盖率
    end
    Note over PW: 等所有测试和 worker 结束
    opt 已启用 Node.js 服务端覆盖率
        PW->>Server: teardown 调用 CDPClient.writeCoverage()
        Server-->>PW: 服务仍在运行，快照写入磁盘
        PW->>MCR: 读取并提交服务端快照
    end
    PW->>MCR: 汇总本次运行的覆盖率
    alt 单次运行
        Note over MCR: 生成覆盖率报告
    else CI 分片
        Note over MCR: 每个分片导出 raw 数据<br/>由独立 CI 任务合并并生成最终报告
    end
```

:::

| 要搭建的工作流 | 从这里开始 |
| --- | --- |
| 由 Playwright 启动服务、运行测试并汇总多个 worker 的数据 | [Playwright Test](#playwright-test) |
| 让测试 reporter 负责汇总和报告 | [monocart-reporter](#monocart-reporter) |
| 合并浏览器和 Node.js 服务端覆盖率 | [Next.js](/zh/pages/nextjs) 或 [Nuxt](/zh/pages/nuxt) |
| 在同一流程中换用 CDP 采集 | [CDPClient](#cdp-session) |
| 跨 CI 任务合并覆盖率 | [CI 分片与合并](#ci-shards) |
| 已有运行中的服务，只想采集一段浏览器操作 | [独立脚本](#standalone) |

## 安装 {#install}

已有 Playwright Test 依赖时直接沿用。以下主流程使用 `@playwright/test` 和 MCR：

```sh
npm i -D @playwright/test monocart-coverage-reports
```

按需安装与当前版本匹配的 Chromium。如果 Linux CI 缺少系统依赖，请改用 `npx playwright install --with-deps chromium`。

```sh
npx playwright install chromium
```

## Playwright Test 工作流 {#playwright-test}

这是完整的单次运行方案。由 Playwright 管理服务和测试生命周期，各 worker 调用 `add()` 保存数据；所有 worker 结束后，只调用一次 `generate()`，避免报告不完整或互相覆盖。除非另有说明，下列文件放在项目根目录。

### 启动应用服务 {#start-server}

将以下配置合并到项目的 `playwright.config.mjs`。把 `npm run dev` 和地址换成项目实际的启动命令和端口；该命令必须在该地址启动应用。Playwright 用 [`webServer`](https://playwright.dev/docs/test-webserver) 启动服务、等待 URL 就绪，并在运行结束后停止它。`use.baseURL` 让测试可以使用 `page.goto('/')`。示例设为 `reuseExistingServer: false`，避免误测该端口上已经运行的其他构建。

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

### 共享配置 {#shared-options}

保留 `cleanCache: false`。否则每个 worker（以及最终生成报告的主进程）在创建 MCR 实例时都可能删掉已采集的数据。

```js
// coverage-options.mjs
export default {
    outputDir: './coverage-reports/browser',
    reports: ['v8', 'console-summary'],
    cleanCache: false
};
```

### 初始化目录与生成报告 {#run-setup}

初始化步骤仅在 worker 启动前删除**专用覆盖率输出目录**。不要把它指向源码、合并输入或其他运行正在使用的目录。初始化函数返回的 teardown 负责生成报告；如果报告没有文件，测试命令会失败。项目已有 setup 或 teardown 时，将这些步骤合并到现有钩子，不要覆盖原有逻辑。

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

### 自动 fixture {#automatic-fixture}

fixture 在 `finally` 中保存覆盖率，所以普通断言失败后也会尝试收集。若页面崩溃或已关闭，就无法取得最后一次快照。非 Chromium 项目仍运行测试，但跳过原生覆盖率采集。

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

### 在测试中使用 fixture {#use-the-fixture}

保留项目现有的端到端测试，将 `test` 改为从自定义 fixture 导入。下面以 Todo 界面为例：用户输入任务并提交，再验证列表和输入框的变化。请使用应用的实际 URL、定位器和断言。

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

打开 `coverage-reports/browser/index.html`，确认预期的应用源码出现在报告中，添加任务的处理逻辑有命中记录。Playwright 测试报告和 MCR 覆盖率报告是不同的产物；即使失败后生成了覆盖率报告，也要保留 Playwright 的失败退出码。

## monocart-reporter {#monocart-reporter}

如果已用 [monocart-reporter](https://github.com/cenfun/monocart-reporter#code-coverage-report) 生成测试报告，在 Playwright 的 reporter 配置中启用 `coverage`。将下列 `reporter` 配置合并到现有配置中：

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

在[自动 fixture](#automatic-fixture) 中，将 `MCR` 和覆盖率配置的导入替换为 `import { addCoverageReport } from 'monocart-reporter'`，再将 `add()` 调用替换为 `await addCoverageReport([...js, ...css], test.info())`。保留 `webServer` 和 fixture；如果 `globalSetup` 仅用于执行上面的 MCR 初始化和结束钩子，就移除该配置项。测试结束后由 reporter 汇总每条测试的数据并生成全局报告。

如果应用还需要[采集 Node.js 服务端覆盖率](/zh/pages/v8#nodejs)，可以在 Playwright 的结束钩子中、服务关闭前获取服务端快照，再和浏览器数据一起汇总。参见 [Next.js](/zh/pages/nextjs) 和 [Nuxt](/zh/pages/nuxt) 的完整流程。

## 改用 CDPClient 采集 {#cdp-session}

在[自动 fixture](#automatic-fixture) 中保留 Chromium 判断，只替换 `page.coverage` 的启动、停止和保存逻辑。服务启动、测试和报告汇总不变。Playwright 创建 [CDP 会话](https://playwright.dev/docs/api/class-cdpsession)，MCR 的 [CDPClient](/zh/pages/cdp-client) 通过该会话采集 JS 和 CSS。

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

## CI 分片与合并 {#ci-shards}

每次 `playwright test --shard=N/M` 都会独立运行 setup 和 teardown。给**每个**分片分配独立工作目录或覆盖率输出目录；固定 `outputDir` 的示例仅适用于工作目录互相隔离的情况。

1. 在分片的 MCR 配置中加入 [`raw` 报告](/zh/pages/reports#ci-shard-template)，分别上传各分片的原始数据。Playwright 的 blob 报告和 `v8-json` 报告都不能作为 MCR 合并输入。
2. 在最终任务中将原始产物下载到不同目录。如果还采集了单元测试或 Node.js 服务端覆盖率，也单独导出。保留与测试构建一致的源码和 sourcemap，使用兼容的覆盖率输入，并统一源码路径。
3. 按[手动合并流程](/zh/pages/merging#manual-merging)传入各下载目录并发布最终报告，不要直接平均各分片报告的覆盖率百分比。

## 独立脚本 {#standalone}

这是用于排查采集问题的独立脚本，也可以改用于其他测试运行器。它只执行浏览器操作，没有端到端断言，不替代上面的 Playwright Test 工作流。

```sh
npm i -D playwright monocart-coverage-reports
```

在导航前开始采集，等待需要测量的交互完成，在关闭页面前停止采集。`resetOnNavigation: false` 会保留同一页面跨导航的覆盖率；弹窗或新标签页是独立的页面，需要分别开启采集。

将示例保存为 `playwright-coverage.mjs`。另行启动应用，调整 `APP_URL` 或默认地址，并将点击计数器的操作替换为应用中的实际交互。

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

打开 `coverage-reports/standalone/index.html`。如果只需要 JavaScript，去掉开始和停止 CSS 采集的两处调用，只将 JavaScript 条目传给 `add()`。Playwright 的[覆盖率 API](https://playwright.dev/docs/api/class-coverage) 默认不返回匿名脚本；如需采集，请设置 `reportAnonymousScripts: true`。该 API 也会忽略没有来源 URL 的动态注入样式；如需查看这类样式，可在独立脚本中沿用 [CDPClient](#cdp-session) 的采集顺序：以实际浏览器操作替换 `await use()`，保存数据后再调用 `mcr.generate()`。

## 排查问题 {#troubleshooting}

| 现象 | 检查项 |
| --- | --- |
| 没有覆盖率文件 | 确认运行 Chromium 项目、测试从 fixture 导入、导航前开始采集且关页前停止采集。检查过滤器是否排除了所有文件。 |
| 报告只显示 bundle | 提供与测试构建完全一致的 sourcemap。参见 [sourcemap 调试](/zh/pages/sourcemaps)，并让 [`outputFilter`](/zh/pages/filtering#outputfilter) 匹配实际映射后的路径。 |
| 缺少 CSS 规则 | 检查样式表是否在采集期间加载。动态注入的样式可参见 [CSS 覆盖率问题](/zh/pages/css-coverage-issues)，也可尝试[改用 CDPClient](#cdp-session)。 |
| 某个源码文件从未出现 | 浏览器覆盖率通常只包含已加载的源码。可通过 [`all`](/zh/pages/untested-files) 指定源码范围，将未加载文件计为未覆盖。 |
| 报告缺少后端路由 | 后端路由不在 Chromium 中执行。若路由运行在 Node.js 上，可单独采集覆盖率，参见 [Next.js](/zh/pages/nextjs) 或 [Nuxt](/zh/pages/nuxt)。 |
| 需要 Firefox 或 WebKit 的覆盖率 | 原生 V8 采集仅支持 Chromium。如果需要其他浏览器的 JavaScript 覆盖率，请使用 [Istanbul 插桩](/zh/pages/istanbul#browser)。 |

## 示例 {#examples}

- [playwright-coverage](https://github.com/cenfun/playwright-coverage)：完整的 Playwright Test + MCR 示例，包含无需应用服务器的 Todo 测试。
- [playwright-bdd-coverage](https://github.com/cenfun/playwright-bdd-coverage)：BDD 测试覆盖率。
- [Next.js 覆盖率](/zh/pages/nextjs)：将 Chromium 覆盖率与运行在 Node.js 上的 Next.js 覆盖率合并到同一份报告。
- [Nuxt 覆盖率](/zh/pages/nuxt)：将 Chromium 覆盖率与运行在 Node.js 上的 Nitro 覆盖率合并到同一份报告。
- [remix-with-playwright](https://github.com/cenfun/remix-with-playwright)：Remix 集成示例。
- 仓库内示例: [V8](https://github.com/cenfun/monocart-coverage-reports/blob/main/test/test-v8.js), [CSS](https://github.com/cenfun/monocart-coverage-reports/blob/main/test/test-css.js).

相关示例（非端到端测试）：[Vue](https://github.com/cenfun/playwright-ct-vue)、[React](https://github.com/cenfun/playwright-ct-react) 和 [Svelte](https://github.com/cenfun/playwright-ct-svelte) 组件测试覆盖率。
