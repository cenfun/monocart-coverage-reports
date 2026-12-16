# Nuxt 覆盖率 {#nuxt-coverage}

使用 Playwright 采集 Chromium 浏览器和 Nitro Node.js 服务端的 V8 覆盖率，并生成一份基于原始 Vue 和 JS/TS 源码的报告。本文参考 [nuxt-coverage 示例](https://github.com/cenfun/nuxt-coverage)，使用 Nuxt 4、Vite 和 Nitro。

## 运行示例 {#run-the-example}

使用 Node.js 22.22.3 或更高版本。在示例仓库目录下运行：

```sh
npm ci
npx playwright install chromium
npm test
```

如果 Linux CI 缺少浏览器所需的系统依赖，请改用 `npx playwright install --with-deps chromium`。

## 启动测试服务器 {#start-the-test-server}

**此示例需要生产构建。** `npm test` 会先构建 Nuxt，再运行 Playwright。[`nuxt.config.ts`](https://github.com/cenfun/nuxt-coverage/blob/main/nuxt.config.ts) 启用了客户端和服务端的 sourcemap，并将 Nitro preset 设为 `node-server`。开发服务器在 Worker 中处理请求；此示例则让构建后的服务器直接在 Playwright 启动的 Node.js 进程中运行，便于 teardown 通过 inspector 采集覆盖率。

[`playwright.config.ts`](https://github.com/cenfun/nuxt-coverage/blob/main/playwright.config.ts) 中的 `webServer` 启动启用了 inspector 的 Node.js 进程，并将 `NODE_V8_COVERAGE` 指向 `.temp/server-v8-coverage/`。[启动脚本](https://github.com/cenfun/nuxt-coverage/blob/main/scripts/start-coverage-server.mjs) 会清理上次留下的覆盖率快照，再在同一进程中导入 `.output/server/index.mjs`。

不要另外启动服务器。应用（`PORT`，默认 `3000`）和 inspector（`INSPECTOR_PORT`，默认 `9229`）都绑定在 `127.0.0.1`，端口必须不同且未被占用。由于构建和输出目录是共享的，同一个检出目录一次只运行一轮覆盖率测试。

## 采集覆盖率 {#collect-coverage}

- **浏览器端：** [`e2e/fixtures.js`](https://github.com/cenfun/nuxt-coverage/blob/main/e2e/fixtures.js) 中的自动 fixture 在每条测试开始前启动 [Chromium JavaScript 覆盖率采集](/zh/pages/v8#playwright)，并设置 `resetOnNavigation: false`，避免页面导航丢弃之前的覆盖率。测试结束后，fixture 停止采集，通过 `addCoverageReport()` 将数据提交给 `monocart-reporter`。此示例不采集 CSS 覆盖率。
- **服务端：** 趁 Nitro 仍在运行，[`global-teardown.js`](https://github.com/cenfun/nuxt-coverage/blob/main/global-teardown.js) 连接 inspector，并调用 [`CDPClient.writeCoverage()`](/zh/pages/cdp-client) 将服务端 V8 数据写入磁盘。随后读取原始快照，保留 Nitro 服务端包，附上本次测试构建生成的代码，再通过同一个 `addCoverageReport()` API 提交数据。

`monocart-reporter` 已依赖 MCR 来生成覆盖率报告。示例仍直接声明了 `monocart-coverage-reports` 依赖，因为 teardown 需要从中导入 `CDPClient`。

## 合并与过滤 {#merge-and-filter}

```mermaid
flowchart TD
    A["npm test 构建 Nuxt"] --> B["Playwright 启动 Nitro 并运行测试"]
    B --> C["每条测试结束后，fixture 提交 Chromium 覆盖率"]
    C --> D["全局 teardown 写出并提交 Nitro 覆盖率"]
    D --> E["Playwright 停止 Nitro"]
    E --> F["MCR 将两端数据映射回源码并合并生成一份报告"]
```

两端都在报告生成前提交数据。Vite 和 Nitro 的 sourcemap 可能用不同的相对路径指向同一个文件。示例将这些路径统一，让 `app/components/Counter.vue` 这样在两端都执行的组件只在报告中出现一次。

[`coverage-config.js`](https://github.com/cenfun/nuxt-coverage/blob/main/coverage-config.js) 使用了以下设置：

| 配置项 | 在此示例中的作用 |
| --- | --- |
| [`entryFilter`](/zh/pages/filtering#entryfilter-sourcefilter) | 保留 `/_nuxt/` 下的 JavaScript 资源以及本项目 `.output/server/` 下的 Nitro 服务端包。 |
| [`sourcePath`](/zh/pages/source-path#unify-source-paths) | 根据 sourcemap 中的原始 URL，把 Vite 和 Nitro 的不同相对路径转换为一致的项目相对路径。 |
| [`sourceFilter`](/zh/pages/filtering#entryfilter-sourcefilter) | 保留映射到 `app/` 或 `server/` 的 Vue 和 JS/TS 源码。 |
| [`outputFilter`](/zh/pages/filtering#outputfilter) | 最终报告只包含这些原始源码，排除依赖和生成文件。 |

将示例用于自己的项目时，请确认两端覆盖率中的同一个源码文件映射到了相同的路径，并按实际源码目录调整过滤规则。示例只报告测试期间加载的代码；如果也想纳入未加载的文件，请参阅[未测试文件](/zh/pages/untested-files)。

## 合并多次运行 {#merge-separate-runs}

要与单元测试或其他 Playwright 分片合并，请在 `coverageReportOptions.reports` 中加入 `raw`，并[分别保存每次运行的 MCR 原始覆盖率产物](/zh/pages/reports#ci-shard-template)。Node.js 的覆盖率快照只包含服务端数据，`v8-json` 则是报告，不是合并输入。并行分片应使用独立的检出目录；如果在同一台机器上运行，还要分配不同的应用端口和 inspector 端口。后续步骤参见[手动合并](/zh/pages/merging#manual-merging)。

## 查看报告 {#view-the-reports}

示例生成 [V8 HTML 和 JSON 报告](/zh/pages/reports#v8-reports)，并在终端输出 `console-details` 摘要：

- HTML 覆盖率：`.temp/monocart-report/coverage/index.html`
- V8 JSON 覆盖率：`.temp/monocart-report/coverage/coverage-report.json`
- Monocart 测试报告：`.temp/monocart-report/index.html`

[About 页面导航测试](https://github.com/cenfun/nuxt-coverage/blob/main/e2e/app.spec.ts) 通过浏览器请求和触发服务端渲染的整页重新加载，覆盖 `server/api/status.get.ts` 的成功分支。[计数器测试](https://github.com/cenfun/nuxt-coverage/blob/main/e2e/counter.spec.ts) 覆盖 `Counter.vue` 中只在浏览器运行的点击处理函数，组件本身也会在 Nitro 中渲染。

完整运行后，执行 `npm run check:coverage`，核对 JSON 报告中的预期源码文件和命中次数。如果构建产物没有变化，可以用 `npx playwright test` 直接重跑测试，无需重新构建。
