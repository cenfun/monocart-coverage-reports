---
outline: [2, 4]
---

<script setup>
import { withBase } from 'vitepress';
</script>

# 报告 {#reports}

将本页的报告名称填入 [API 的 `reports` 选项](/zh/pages/get-started#api)或[配置文件](/zh/pages/configuration#minimal-config)，CLI 对应参数为 [`-r, --reports`](/zh/pages/options#configuration-options)。各报告支持的输入格式见下面的分类；覆盖率服务的格式选择参见[覆盖率服务](/zh/pages/coverage-services)。

下文中的配置片段只展示报告选项，完整的添加数据和生成流程请复用 [API 示例](/zh/pages/get-started#api)。

## 配置模板 {#configuration-templates}

点击代码块的复制按钮，将模板粘贴到项目根目录的 `mcr.config.mjs`；已有配置时，只合并所需选项。CLI 会自动加载配置；使用 API 时，请[显式加载配置](/zh/pages/configuration#api)，或直接将选项传给 `CoverageReport`。覆盖率仍由现有测试流程采集。

### 本地 V8 报告 {#local-v8-template}

适用于 V8 输入：生成交互式 HTML 报告，并在终端按文件列出覆盖率。

```js
export default {
    outputDir: './coverage-reports/local',
    reports: ['v8', 'console-details']
};
```

### CI 报告与 LCOV {#ci-report-template}

适用于 V8 或 Istanbul 输入。CI 日志保留终端摘要，归档 `./coverage-reports/ci` 可保留 HTML 报告，将 `./coverage-reports/ci/lcov.info` 交给支持 LCOV 的工具。终端摘要不会强制检查[覆盖率阈值](/zh/pages/hooks#coverage-thresholds)。

```js
export default {
    outputDir: './coverage-reports/ci',
    reports: ['console-summary', 'html', 'lcovonly']
};
```

### CI 分片导出 {#ci-shard-template}

此模板适用于 V8 输入：在各自隔离的 CI 作业中只导出原始覆盖率，不在每个分片生成 HTML。若作业共享工作区，请为每个作业使用不同的 `outputDir`。将各作业的 `./coverage-reports/shard/raw`（或自定义 `outputDir` 下的 `raw`）保存为独立且名称唯一的产物。[分享前检查原始产物](./merging#raw-artifact-safety)。下载时分别放入不同目录，确认每个分片都已生成覆盖率后再[统一合并](./merging#manual-merging)。

```js
export default {
    outputDir: './coverage-reports/shard',
    reports: ['raw']
};
```

## 内置报告 {#built-in-reports}

### V8 {#v8-reports}

仅支持 V8 格式数据。

#### `v8` <span role="img" aria-label="推荐优先使用" title="推荐优先使用">⭐</span> {#v8}

生成交互式 HTML 报告，展示 JavaScript 和 CSS 覆盖率以及原生 Bytes 指标。如果构建提供了配套的 source map，报告可将生成代码的覆盖率映射回原始源码。参见 [V8 报告示例](/zh/pages/examples#v8-and-istanbul)。

点击报告顶部的按钮可切换浅色和深色模式。报告默认跟随系统主题，手动选择会保留到系统主题发生变化时。

![V8 报告中的文件树和源码覆盖率](/images/v8.gif)

#### `v8-json` {#v8-json}

- 保存 [`CoverageResults`](/zh/pages/types#coverageresults) 到一个json文件 (默认是 <a :href="withBase('/reports/v8-and-istanbul/coverage-report.json')" target="_blank" rel="noopener noreferrer"><code>coverage-report.json</code></a>)
- `data.extras` 的标记和示例参见[行分类](/zh/pages/coverage-data#line-classifications)。
- 使用此 JSON 报告可[在 VS Code 中直接查看 V8 覆盖率](/zh/pages/vscode)。

### Istanbul {#istanbul-reports}

支持 V8 和 Istanbul 格式数据。

#### `clover` {#clover}

生成 Clover XML 覆盖率报告。

#### `cobertura` {#cobertura}

生成 Cobertura XML 覆盖率报告。

#### `html` {#html}

- 预览：[Istanbul 插桩和 V8 转换生成的报告](/zh/pages/examples#v8-and-istanbul)。

#### `html-spa` {#html-spa}

生成 Istanbul 单页 HTML 覆盖率报告。

#### `json` {#json}

将 Istanbul 覆盖率数据保存为 JSON。

#### `json-summary` {#json-summary}

将覆盖率汇总保存为 JSON。

#### `lcov` {#lcov}

生成 LCOV 覆盖率数据和 HTML 报告。

#### `lcovonly` {#lcovonly}

只生成 LCOV 数据，不生成 HTML。示例：<a :href="withBase('/reports/v8/lcov.info')" target="_blank" rel="noopener noreferrer">V8 的 lcov.info</a>、<a :href="withBase('/reports/istanbul/lcov.info')" target="_blank" rel="noopener noreferrer">Istanbul 的 lcov.info</a>。

#### `none` {#none}

不输出 Istanbul 报告。

#### `teamcity` {#teamcity}

以 TeamCity 服务消息的形式输出覆盖率统计。

#### `text` {#text}

在控制台显示各文件的覆盖率详情。

#### `text-lcov` {#text-lcov}

在控制台输出 LCOV 覆盖率数据。

#### `text-summary` {#text-summary}

在控制台显示覆盖率汇总。

### 通用报告 {#shared-reports}

以下内置报告同时支持 V8 和 Istanbul 格式数据。

#### `codecov` {#codecov}

保存覆盖率数据到 [Codecov](https://docs.codecov.com/docs/codecov-custom-coverage-format) 专属的json文件 (默认是`codecov.json`), 见[例子](https://app.codecov.io/github/cenfun/monocart-coverage-reports)

#### `codacy` {#codacy}

保存覆盖率数据到 [Codacy](https://api.codacy.com/swagger#tocscoveragereport) 专属的json文件 (默认是`codacy.json`)

#### `console-summary` <span role="img" aria-label="推荐优先使用" title="推荐优先使用">⭐</span> {#console-summary}

在控制台显示覆盖率概要

![](/images/console-summary.png)

#### `console-details` <span role="img" aria-label="推荐优先使用" title="推荐优先使用">⭐</span> {#console-details}

在控制台显示每个文件的覆盖率概要。如果是Github actions，可以使用环境变量`FORCE_COLOR: true`来强制开启颜色支持

将 Git 补丁文本传给 `patch`，即可在最后一列（Uncovered Additions）中只显示新增或修改后未覆盖、部分覆盖的行。文件百分比和汇总仍基于完整的覆盖率数据。

请在项目根目录运行 `git -c core.quotePath=false diff --default-prefix --output=changes.patch HEAD`，并确保补丁和覆盖率来自同一份代码。去掉 `b/` 前缀后，路径必须与报告中的 `sourcePath` 一致。空补丁或路径不匹配时，相应的列表为空。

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

要自定义表格，请参阅[控制台汇总报告](#custom-console-summary)和[控制台明细报告](#custom-console-details)。

#### `markdown-summary` {#markdown-summary}

将总体覆盖率保存为 Markdown 文件（默认文件名为 `coverage-summary.md`）。如需在工作流运行中展示报告，参见 [GitHub Actions 作业摘要](/zh/pages/coverage-services#job-summary)。

![](/images/markdown-summary.png)

#### `markdown-details` {#markdown-details}

保存覆盖率详情到markdown文件 (默认是 `coverage-details.md`)

- 预览运行结果 [runs](https://github.com/cenfun/monocart-coverage-reports/actions/workflows/ci.yml)

#### `raw` {#raw}

只是保存原始覆盖率数据, 用于使用`inputDir`参数来导入多个原始数据进行合并报告。参见 [合并覆盖率报告](/zh/pages/merging#merging-reports)

## 自定义报告 {#custom-reports}

### Hello World {#first-reporter}

对于 `v8` 和 `both`，默认导出一个实现 `generate(reportData)` 的类即可。将以下两个文件保存在项目根目录。如果已有配置文件，只需把 `./hello.mjs` 条目加入 `reports`。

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

在项目根目录运行以下命令，将 `demo.js` 换成你的入口文件。CLI 会自动加载配置，终端会打印 `Hello World!`、覆盖率类型和文件数。

```sh
npx mcr node demo.js
```

使用 API 时，请在添加数据之前调用 [`await mcr.loadConfig()`](/zh/pages/configuration#api) 加载配置文件。

### 报告类型 {#reporter-interfaces}

| `type` | 适用范围 | 报告接口 |
| --- | --- | --- |
| <span id="custom-v8"></span>`v8` （默认） | 仅处理 V8 输入，可访问字节覆盖率和范围数据 | `generate(reportData)` |
| <span id="custom-both"></span>`both` | 处理 V8 或 Istanbul 输入，通过 `reportData.type` 区分 | `generate(reportData)` |
| <span id="custom-istanbul"></span>`istanbul` | 遍历 Istanbul 报告树 | [Istanbul 官方报告接口](https://github.com/istanbuljs/istanbuljs/tree/master/packages/istanbul-lib-report) |

### 报告生命周期 {#reporter-lifecycle}

对于 `v8` 和 `both`，MCR 按以下顺序调用报告类：

1. **`constructor(reportOptions, globalOptions)`（可选）**：`reportOptions` 是报告路径后面的配置对象，`globalOptions` 是 MCR 全局配置。需要写文件时，可用 `globalOptions.outputDir` 和自定义选项 `reportOptions.outputFile` 确定输出路径。
2. **`generate(reportData)`（必需）**：读取 [`reportData.summary`](/zh/pages/types#coveragesummary) 或遍历 [`reportData.files`](/zh/pages/types#coveragefile)，自行打印或写入报告。可以同步执行，也可以返回 Promise。打印到控制台无需返回值。抛出异常或返回被拒绝的 Promise 会使报告生成失败。

如需在所有报告生成后执行操作，请使用[全局 `onEnd` 钩子](/zh/pages/hooks#onend)。

### 模块加载 {#module-loading}

报告可以使用 npm 包名、绝对路径或相对路径。相对路径以 `./` 或 `../` 开头，基于运行 MCR 的工作目录解析，而不是配置文件所在目录。本地文件路径必须包含扩展名。

MCR 使用原生 `import()` 加载模块。ESM 使用 `export default Reporter`；CommonJS 使用 `module.exports = Reporter`（在 ESM 项目中使用 `.cjs`）。加载或初始化失败会导致报告生成失败。

### 使用示例 {#reporter-examples}

以下配置包含一个 V8 JSON 报告和两个同时支持 V8、Istanbul 的控制台报告。可单独使用任一条目，也可与内置报告组合。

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

#### 自定义 JSON 报告 {#custom-json}

将以下代码保存为 `custom-v8-reporter.mjs`。它会将总体和各文件的覆盖率汇总写入 `outputDir` 下的 `custom-v8-coverage.json`，不包含源码或调试文件。

<<< ../../../test/custom-v8-reporter.js

#### 控制台汇总报告 {#custom-console-summary}

使用 Node.js 内置的 `console.table` 打印各项指标，无需安装依赖。遍历 `summary` 可以自动包含 V8 特有的 `bytes` 指标。没有可用百分比时显示 `—`。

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

#### 控制台明细报告 {#custom-console-details}

在项目中安装 [console-grid](https://www.npmjs.com/package/console-grid)，自定义列名、对齐方式和百分比格式。下面的报告只列出行覆盖率低于 `minimum` 的文件，按覆盖率从低到高排序。没有符合条件的文件时不打印表格。

```sh
npm install -D console-grid
```

将以下代码保存为 `details.mjs`：

<<< ../../../test/custom-console-reporter.js

`minimum` 仅用于筛选展示的文件，不会导致 CI 失败。如需强制执行阈值，请参阅[覆盖率阈值](/zh/pages/hooks#coverage-thresholds)。

## 多种报告 {#multiple-reports}

此示例用于说明如何混合内置报告和自定义报告。使用前请替换自定义报告的包名和路径。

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

## 报告示例 {#report-examples}

前往[报告示例](/zh/pages/examples)页面，浏览生成的 V8、Istanbul、浏览器、Node.js 和 CSS 覆盖率报告。
