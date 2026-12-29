---
title: Node.js 测试覆盖率常见问题与排查
description: 排查测试未运行、报告缺少文件和覆盖率异常等问题。了解如何用 mcr test 同时生成 HTML 和 LCOV、检查源码映射并定位 CI 失败原因。
---

# 常见问题 {#common-issues}

## `mcr test` 常见问题 {#node-test-faq}

### 为什么没有运行测试？ {#no-tests}

如果命令行未指定测试目标，配置文件中也没有设置 `test`，`mcr test` 会跳过测试，不会像 `node --test` 那样自动查找测试。先用 `npx mcr test ./test/math.test.mjs` 运行一个已知文件，再改用带引号的 glob，例如 `"./test/**/*.test.mjs"`。Node.js 相对于当前工作目录匹配[测试目标](/zh/pages/node-test-runner#test-targets)，而不是配置文件所在目录。

### 如何同时生成 HTML 和 LCOV？ {#html-and-lcov}

```sh
npx mcr test "./test/**/*.test.js" -r v8 --lcov
```

使用默认输出目录时，打开 `coverage-reports/index.html` 查看报告，将 `coverage-reports/lcov.info` 上传到[覆盖率服务](/zh/pages/coverage-services)。对于[原生 TypeScript 测试](/zh/pages/typescript#run-ts-tests)，将匹配模式改为 `"./test/**/*.test.ts"`。

### 为什么报告包含测试文件，却缺少未测试的模块？ {#coverage-scope}

测试文件匹配模式决定**运行哪些测试**，并不决定**统计哪些源码**。V8 能看到已加载的测试文件，但看不到从未加载的模块。使用 [`outputFilter`](/zh/pages/filtering#outputfilter) 筛选最终源码路径，再通过 [`all`](/zh/pages/untested-files) 纳入未测试的源码文件。

### 为什么有 HTML 报告，CI 却失败了？ {#ci-failure}

即使测试失败，MCR 仍会尝试生成报告。先检查测试输出和[退出状态](/zh/pages/node-test-runner#reports-and-exit-status)，再检查是否设置了[覆盖率阈值](/zh/pages/hooks#coverage-thresholds)。生成报告不代表测试通过。

## 覆盖率与预期不符 {#unexpected-coverage}

| 症状 | 可能原因 | 处理方法 |
| --- | --- | --- |
| 没有生成报告 | 命令失败、测试未执行被测代码，或未采集或导入可用的覆盖率数据。 | 检查命令退出状态和采集数据，再按 [V8](/zh/pages/v8#generate) 或 [Istanbul](/zh/pages/istanbul#generate) 的步骤生成报告。 |
| 报告缺少文件 | 文件被过滤规则排除，或既不在采集数据中，也未出现在 sourcemap 中。 | 对于 V8，按[过滤顺序](/zh/pages/filtering#filtering-pipeline)核对入口 URL、解包后的源码路径和最终报告路径。如需统计未测试文件，[用 `all` 将其纳入报告](/zh/pages/untested-files)。 |
| 命中的行或分支与实际执行不符 | 构建产物可能不匹配，或覆盖率端点落在两个映射点之间。 | 先按 [sourcemap 速查表](./sourcemaps#quick-diagnosis)核对构建产物；若确认一致，再检查[端点是否落在两个映射点之间](#between-mapping-points)。 |

### 两个映射点之间 {#between-mapping-points}

这个例子用 esbuild 压缩空白。生成代码的行为不变，但字符偏移量变了。

**生成代码：**

<!-- eslint-skip -->
```js
const a=tf?"true":"false";
```

**原始源码：**

<!-- eslint-skip -->
```js
const a = tf ? "true" : "false";
```

```mermaid
---
config:
    htmlLabels: true
    block:
        padding: 0
---
block
    columns 44
    %% Each character and index spans two columns; center each marker on a character boundary.
    space:8 gi10["10"]:2 gi11["11"]:2 gi12["12"]:2 gi13["13"]:2 gi14["14"]:2 gi15["15"]:2 gi16["16"]:2
    gi17["17"]:2 gi18["18"]:2 gi19["19"]:2 gi20["20"]:2 gi21["21"]:2 gi22["22"]:2 gi23["23"]:2 gi24["24"]:2
    gi25["25"]:2 space:4
    generated["生成代码"]:6 space:2 g10["?"]:2 g11["&quot;"]:2 g12["t"]:2 g13["r"]:2 g14["u"]:2 g15["e"]:2
    g16["&quot;"]:2 g17[":"]:2 g18["&quot;"]:2 g19["f"]:2 g20["a"]:2 g21["l"]:2 g22["s"]:2 g23["e"]:2
    g24["&quot;"]:2 g25[";"]:2 space:4
    space:9 m1["↑<br/>m1"]:2 space:10 p["↑<br/>p"]:2 m2["↑<br/>m2"]:2 space:19
    space:44
    space:9 mo1["mo1<br/>↓"]:2 space:10 po["po<br/>↓"]:2 space:4 mo2["mo2<br/>↓"]:2 space:15
    original["原始源码"]:6 o13["?"]:2 o14["␠"]:2 o15["&quot;"]:2 o16["t"]:2 o17["r"]:2 o18["u"]:2 o19["e"]:2
    o20["&quot;"]:2 o21["␠"]:2 o22[":"]:2 o23["␠"]:2 o24["&quot;"]:2 o25["f"]:2 o26["a"]:2 o27["l"]:2
    o28["s"]:2 o29["e"]:2 o30["&quot;"]:2 o31[";"]:2
    space:6 oi13["13"]:2 oi14["14"]:2 oi15["15"]:2 oi16["16"]:2 oi17["17"]:2 oi18["18"]:2 oi19["19"]:2
    oi20["20"]:2 oi21["21"]:2 oi22["22"]:2 oi23["23"]:2 oi24["24"]:2 oi25["25"]:2 oi26["26"]:2 oi27["27"]:2
    oi28["28"]:2 oi29["29"]:2 oi30["30"]:2 oi31["31"]:2
    m1 --> mo1
    m2 --> mo2
    p -.-> po
    classDef index fill:none,stroke:none,font-size:11px
    class gi10,gi11,gi12,gi13,gi14,gi15,gi16,gi17,gi18,gi19,gi20,gi21,gi22,gi23,gi24,gi25 index
    class oi13,oi14,oi15,oi16,oi17,oi18,oi19,oi20,oi21,oi22 index
    class oi23,oi24,oi25,oi26,oi27,oi28,oi29,oi30,oi31 index
    classDef plain fill:none,stroke:none
    class generated,original,m1,p,m2,mo1,po,mo2 plain
```

**怎么看图。** 图中截取了两行代码的相关部分。数字是相对于各自完整代码行、从 0 开始的偏移量，`␠` 表示空格。标记旁的箭头指向字符前的边界。实线连接 sourcemap 记录的映射，虚线表示 MCR 推断的位置。

- `p`（17）是生成代码中的一个 V8 覆盖率终点，位于 `"true"` 的闭引号和冒号之间。例如，`tf` 为 false 时，V8 会记录一个在此结束的未覆盖区间。
- `p` 前后最近的两个 sourcemap 条目分别把 `m1`（11）映射到 `mo1`（15），把 `m2`（18）映射到 `mo2`（24）。它们分别位于两段代码中 `"true"` 和 `"false"` 的开引号前，是映射点，不是覆盖率端点。

**要找什么。** `po` 是 `p` 在原始源码中的对应位置。生成代码中的覆盖率起点对应源码区间的起点，终点对应源码区间的终点。V8 区间是左闭右开的：`[startOffset, endOffset)`。

**为什么不能直接查到。** 这份 sourcemap 没有 `p` 的映射条目。常规查找可能按规则返回前一个映射的 `mo1` 或后一个映射的 `mo2`。但这两个位置都在开引号前，不是 `"true"` 的结束位置。

**MCR 如何推断。** 当 `mo1` 和 `mo2` 位于源码的同一行且顺序一致时，MCR 会比较生成代码中 `m1` 到 `m2` 的片段与源码中 `mo1` 到 `mo2` 的片段。本例比较的是 `"true":` 和 `"true"␠:␠`，找出的 `po` 是偏移量 21，正好位于原始代码的闭引号之后。必要时，MCR 会用 `diff-sequences` 对齐相同的文本。结果不一定总是精确：例如 JSX 或 Vue 模板编译可能改变代码结构，使生成代码中的端点在源码里没有精确对应的位置。此时，MCR 只能依赖构建工具生成的 sourcemap；报告中的位置是否可靠，取决于 sourcemap 能否准确反映这次转换。

如果压缩让映射难以核对，可以关闭压缩后重新构建、重新采集覆盖率，再[检查 sourcemap 和调试数据](/zh/pages/sourcemaps)。

V8 提供运行时区间和计数，不提供源码级的语句或分支计数。MCR 结合抽象语法树（AST）分析和 V8 区间，推导函数、语句、分支和行覆盖率。对于编译后的代码，MCR 分析实际执行的 JavaScript，再通过 sourcemap 把覆盖率映射回原始源码。某些计数无法单独推断：例如默认参数 `x = 1`（`AssignmentPattern`）使用的是所在区间的计数，不代表实际使用默认值的次数。这也是 [V8 与 Istanbul 报告](/zh/pages/compare-reports)可能不同的原因之一。

## 无法解析源码 {#unparsable-source}

JavaScript 转换或源码解析可能遇到 JSX、Vue 模板等语法。先确定出错的是实际执行的生成文件、sourcemap 中的原始文件，还是通过 `all` 纳入的未测试文件：

- **被测代码：** 使用实际执行的 JavaScript 与对应的 sourcemap，不要在采集后替换为另一次编译的代码。V8 区间偏移量对应的是实际执行的源码。
- **sourcemap 中的原始源码：** 如果报告中的源码或位置不对，先[检查 sourcemap](/zh/pages/sourcemaps#inspect-sourcemaps)，确认它和原始源码都对应实际执行的构建。
- **原生 TypeScript：** 检查 [Node.js 版本和支持的语法](/zh/pages/typescript#supported-syntax)；对于无法原生执行的语法，可以在运行测试前编译并生成 sourcemap，或在执行时使用[外部加载器](/zh/pages/typescript#external-loaders)。
- **未测试文件：** 可在生成空覆盖率时使用 [`all.transformer`](/zh/pages/untested-files#transform-source-code)，并保留对应 sourcemap。

例如，安装 `@swc/core` 后，可以在 MCR 解析前将 `src/` 下未执行的 `.ts` 文件转成 JavaScript。此示例不处理 JSX、TSX 或 Vue 文件，也不会改动测试中实际执行的代码。

```js
import { fileURLToPath } from 'node:url';
import { transform } from '@swc/core';

const coverageOptions = {
    all: {
        dir: ['./src'],
        filter: '**/*.ts',
        transformer: async (entry) => {
            const { code, map } = await transform(entry.source, {
                filename: fileURLToPath(entry.url),
                sourceMaps: true,
                isModule: true,
                jsc: {
                    parser: {
                        syntax: 'typescript'
                    }
                }
            });
            entry.source = code;
            entry.sourceMap = JSON.parse(map);
        }
    }
};
```

## JavaScript 堆内存不足 {#javascript-heap-out-of-memory}

即使逐个处理文件，单个大 JavaScript bundle 也可能撑满堆：源码、V8 覆盖率区间、AST 和 sourcemap 可能同时占用内存。

1. **先查大文件。** [耗时日志](/zh/pages/sourcemaps#view-timing-logs)只记录已完成的阶段。如果中途崩溃，优先检查体积最大的 bundle。能拆包时，拆分后用新构建及对应的 sourcemap 重新采集。
2. **回收临时数据。** 设置 [`gc: 1024`](/zh/pages/options#gc)，在处理检查点发现堆用量超过 1024 MB 时触发 GC。仍在使用的数据不能回收。
3. **必要时提高堆上限。** 如果机器内存充足，为运行 MCR 的进程设置 `NODE_OPTIONS`。例如，在 GitHub Actions 中：

```yaml
- run: npx mcr merge --inputDir ./raw --outputDir ./coverage-reports/merged
  env:
    NODE_OPTIONS: --max-old-space-size=8192
```

将命令替换为实际使用的采集或合并命令，并使用独立的报告输出目录。
