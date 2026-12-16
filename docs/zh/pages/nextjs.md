# Next.js 覆盖率 {#nextjs-coverage}

使用 Playwright 采集 Chromium 浏览器和 Next.js Node.js 服务端的 V8 覆盖率，并生成一份基于原始源码的报告。本文参考 [nextjs-with-playwright 示例](https://github.com/cenfun/nextjs-with-playwright)，使用 Next.js 16、App Router 和 Turbopack。

## 运行示例 {#run-the-example}

使用 Node.js 22.18 或更高的 22.x 版本，或者 Node.js 24 及以上版本。在示例仓库目录下运行：

```sh
npm install
npx playwright install chromium
npm test
```

不需要先执行生产构建。Playwright 会启动 `next dev`，按需编译页面并提供报告所需的 sourcemap。不要另外启动开发服务器；请确保应用端口（默认 `3000`，也可通过 `PORT` 指定）和 inspector 端口 `9229`、`9230` 未被占用。

## 启动测试服务器 {#start-the-test-server}

[`playwright.config.ts`](https://github.com/cenfun/nextjs-with-playwright/blob/main/playwright.config.ts) 中的 `webServer` 运行 `npm run test:command`，并设置 `reuseExistingServer: false`，确保测试使用为覆盖率采集配置的服务器。[npm 脚本](https://github.com/cenfun/nextjs-with-playwright/blob/main/package.json) 会先清理上次运行留下的 `.temp/server-v8-coverage/`，再设置 `NODE_V8_COVERAGE=.temp/server-v8-coverage` 和 `NODE_OPTIONS=--inspect=9229` 来启动 Next.js。在此示例中，实际处理请求的 Next.js 进程在 `9230` 上监听 inspector 连接。

## 采集覆盖率 {#collect-coverage}

- **浏览器端：** 测试从 [`e2e/fixtures.js`](https://github.com/cenfun/nextjs-with-playwright/blob/main/e2e/fixtures.js) 导入自定义的 `test`。自动 fixture 在每条测试开始前启动 [Playwright 的 Chromium 覆盖率采集](/zh/pages/v8#playwright)，并设置 `resetOnNavigation: false`，避免页面导航丢弃之前的覆盖率。测试结束后，fixture 停止采集，通过 `addCoverageReport()` 将数据提交给 `monocart-reporter`。
- **服务端：** 所有测试结束后，趁 Next.js 仍在运行，[`global-teardown.js`](https://github.com/cenfun/nextjs-with-playwright/blob/main/global-teardown.js) 连接端口 `9230`，调用 [`CDPClient.writeCoverage()`](/zh/pages/cdp-client) 将服务端 V8 数据写入磁盘。随后读取原始文件，保留相关的 Next.js 服务端包，附上本次测试生成的代码，再通过同一个 `addCoverageReport()` API 提交数据。

`monocart-reporter` 已依赖 MCR 来生成覆盖率报告。示例仍直接声明了 `monocart-coverage-reports` 依赖，因为 teardown 需要从中导入 `CDPClient`。

## 合并与过滤 {#merge-and-filter}

```mermaid
flowchart TD
    A["Playwright 启动 Next.js 并运行测试"] --> B["每条测试结束后，fixture 提交 Chromium 覆盖率"]
    B --> C["全局 teardown 写出并提交 Node.js 覆盖率"]
    C --> D["Playwright 停止 Next.js"]
    D --> E["MCR 将两端数据映射回源码并合并生成一份报告"]
```

两端都在报告生成前提交数据，不需要先生成浏览器报告再追加服务端数据。MCR 使用 Turbopack 提供的 sourcemap 把两端覆盖率映射回原始文件。像 `counter.tsx` 这样在两端都执行的组件，只要映射到相同的源码路径，就会在报告里显示为一个文件。

[`playwright.config.ts`](https://github.com/cenfun/nextjs-with-playwright/blob/main/playwright.config.ts) 中的 `coverageReportOptions` 使用了以下设置：

| 配置项 | 在此示例中的作用 |
| --- | --- |
| [`entryFilter`](/zh/pages/filtering#entryfilter-sourcefilter) | 保留 `/_next/` 下的浏览器资源，以及 `.next/server/` 或 `.next/dev/server/` 下的服务端包。 |
| [`sourceFilter`](/zh/pages/filtering#entryfilter-sourcefilter) | 保留指向 `src/app` 的 sourcemap 源码条目。 |
| [`sourcePath`](/zh/pages/source-path#unify-source-paths) | 去掉已知的打包路径前缀，让浏览器端和服务端使用相同的源码路径。 |
| [`outputFilter`](/zh/pages/filtering#outputfilter) | 最终报告只包含 `src/app` 下的 JS/TS 文件，排除 CSS、打包产物和自动生成的代理模块。 |

将示例配置用于自己的项目时，即使源码也在 `src/app` 下，也要检查实际的 sourcemap 路径。按需替换或移除 `sourcePath` 中示例特有的 `nextjs-with-playwright/` 前缀，使两端在 `outputFilter` 生效前统一为 `src/app/counter.tsx` 这样的路径。如果源码目录不同，还要调整 `sourceFilter` 和 `outputFilter`。

## 合并多次运行 {#merge-separate-runs}

要与单元测试或其他 Playwright 分片合并，请在每个分片的 `coverageReportOptions.reports` 中加入 `raw`，并分别保存 [MCR 原始覆盖率产物](/zh/pages/reports#ci-shard-template)。`v8-json` 报告和 Node.js 的 `.temp/server-v8-coverage/` 都不是两端合并后的原始覆盖率产物。后续步骤参见[手动合并](/zh/pages/merging#manual-merging)。

优先使用相互隔离的 CI 作业。如果分片共享工作区，请分别设置服务端覆盖率目录和报告输出目录，因为启动脚本会在每次运行前清理服务端覆盖率目录。同机并行时，还要为各次运行分配不同的应用端口和 inspector 端口，并让 teardown 连接对应的 inspector 端口。

## 查看报告 {#view-the-reports}

示例生成 [V8 HTML 和 JSON 报告](/zh/pages/reports)，并在终端输出 `console-details` 摘要：

- HTML 覆盖率：`.temp/monocart-report/coverage/index.html`
- V8 JSON 覆盖率：`.temp/monocart-report/coverage/coverage-report.json`
- Monocart 测试报告：`.temp/monocart-report/index.html`

打开覆盖率报告，确认 `actions.ts` 中有 [About 页面导航测试](https://github.com/cenfun/nextjs-with-playwright/blob/main/e2e/app.spec.ts) 执行的服务端成功分支，且 `counter.tsx` 中有[计数器测试](https://github.com/cenfun/nextjs-with-playwright/blob/main/e2e/counter.spec.ts) 执行的浏览器点击处理函数。Node.js 的原始 `coverage-*.json` 文件保留在 `.temp/server-v8-coverage/`，下次运行时会清理；MCR 的临时合并缓存通常在报告生成后删除。
