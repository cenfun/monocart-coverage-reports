# V8 与 Istanbul 对比 {#v8-vs-istanbul}
在 Node.js 或 Chromium 中测试时，优先使用 [V8 采集](/zh/pages/v8)，无需修改被测代码。如果需要在 Firefox 或 WebKit 中采集 JavaScript 覆盖率，使用 [Istanbul 插桩](/zh/pages/istanbul)。

**采集方式和报告格式是两回事。** 如果工具链需要 Istanbul 报告，MCR 可将 V8 输入转换成 Istanbul 格式，无需重新插桩。想对照实际效果，可查看[同一份数据生成的两种报告](/zh/pages/examples#v8-and-istanbul)。

| 指标与能力 | Istanbul → Istanbul 报告 | V8 → V8 报告 | V8 → Istanbul 报告 |
| :--------------| :------ | :------ | :----------------------  |
| 数据格式 | [Istanbul](https://github.com/gotwarlost/istanbul/blob/master/coverage.json.md) (Object) | [V8](/zh/pages/coverage-data#v8-coverage-data) (Array) | [V8](/zh/pages/coverage-data#v8-coverage-data) (Array) |
| 输出报告 | [Istanbul 报告](/zh/pages/reports#istanbul-reports) | [V8 报告](/zh/pages/reports#v8-reports) | [Istanbul 报告](/zh/pages/reports#istanbul-reports) |
| - Bytes 字节覆盖率 | ❌ | ✅ | ❌ |
| - Statements 语句覆盖率 | ✅ | ✅ | ✅ |
| - Branches 分支覆盖率 | ✅ | ✅ | ✅ |
| - Functions 函数覆盖率 | ✅ | ✅ | ✅ |
| - Lines 行覆盖率 | ✅ | ✅ | ✅ |
| - Execution counts 函数执行数 | ✅ | ✅ | ✅ |
| CSS 覆盖率 | ❌ | ✅ | ✅ |

对于压缩产物，优先查看 V8 的原生覆盖率区间。映射回源码仍依赖配套且足够精确的 sourcemap；遇到异常可[关闭压缩进行对照](/zh/pages/common-issues#unexpected-coverage)。

## 如何选择 {#choosing-a-collection-method}

### V8：无需插桩 {#v8-tradeoffs}

- **优势：** 直接采集运行时覆盖率，无需修改被测代码。
- **限制：** 依赖提供覆盖率接口的 V8 运行环境，如 Node.js、Chromium；编译或打包后的代码需配套 sourcemap 才能映射回源码。

参见 [V8 采集](/zh/pages/v8)、[Sourcemap 与调试](/zh/pages/sourcemaps)、[V8 覆盖率数据](/zh/pages/coverage-data#v8-coverage-data)。

### Istanbul：跨引擎采集 {#istanbul-tradeoffs}

- **优势：** 不依赖特定浏览器的原生覆盖率接口，适合跨引擎 JavaScript 测试。
- **限制：** 需要在构建或测试准备阶段插桩，并运行插桩后的代码，增加配置和执行开销。

::: warning 插桩的问题
插桩通常依赖与构建工具匹配的插件或转换步骤。Webpack + Babel 等方案已有较成熟的接入方式，但不同构建工具的支持程度并不一致，新工具未必有可直接使用的插桩插件。

纯 JavaScript 能正常插桩，不代表 TypeScript、Vue 单文件组件或 React JSX/TSX 也能直接适用；还需确认插件对语法转换、执行顺序和 sourcemap 链路的兼容性，必要时补充配置或自定义转换。

插桩会为语句、分支和函数添加计数器及辅助代码，并在运行时更新统计。插桩点较多时，生成的代码体积可能显著增大，也可能影响加载和执行性能，尤其是频繁执行的代码路径。具体开销取决于插桩范围和实际负载。
:::

构建集成方式参见 [Istanbul 采集](/zh/pages/istanbul#build)。

### 使用 MCR 原生报告 {#native-v8-reports}

和 [c8](https://github.com/bcoe/c8) 一样，MCR 可以直接使用原生 V8 数据，无需插桩。如果想看**哪些字节范围执行过**，或 **Chromium 实际使用了哪些 CSS 范围**，可选择 MCR 的[原生 `v8` 报告](/zh/pages/reports#v8-reports)。MCR 也可以先[合并](/zh/pages/merging)浏览器测试、Node.js 进程和 CI 分片的原始覆盖率数据，再生成报告。

如果想在编辑器里查看而不是打开 HTML 报告，可以生成 `v8-json`，参见 [VS Code：在源码中查看 V8 覆盖率](/zh/pages/vscode)。

V8 早在 [2017 年](https://v8.dev/blog/javascript-code-coverage)就已支持原生 JavaScript 覆盖率，背景介绍参见[这篇文章](https://gist.github.com/cenfun/0754c23f03d1aa541b4467920ab4d09f)。

Node.js 测试参见 [`mcr test`](/zh/pages/node-test-runner#quick-start)，浏览器测试参见 [Playwright 采集](/zh/pages/v8#playwright)。

## 建议与展望 {#recommendation}

- **优先使用 V8。** 在 Node.js 或基于 Chromium 的浏览器中采集覆盖率时，建议新项目使用 [V8 采集](/zh/pages/v8)，现有 Istanbul 采集流程也可在条件允许时迁移，省去插桩。
- **按需保留 Istanbul 报告。** 如果下游工具仍依赖 Istanbul 报告，MCR 可以将 V8 覆盖率数据转换并生成 [Istanbul 报告](/zh/pages/reports#istanbul-reports)，无需插桩。
- **跨引擎采集。** 如果需要在 Firefox 或 WebKit 中采集覆盖率，继续使用 Istanbul 插桩。
- **长期展望。** V8 是 MCR 的长期发展方向。未来版本可能逐步淘汰对 Istanbul 的支持；目前仍然支持 Istanbul，尚未公布移除时间。
