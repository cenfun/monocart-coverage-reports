---
title: JavaScript 和 TypeScript 覆盖率驱动测试
description: 从未覆盖的分支出发，补充边界测试，对照补测前后的交互式报告。通过 Node.js 示例学习如何独立完成测试或让 AI 编程助手协助。
---

<script setup>
import { withBase } from 'vitepress';
</script>

# 覆盖率驱动测试 {#coverage-driven-testing}

**利用覆盖率，决定下一步测什么。** 覆盖率报告告诉你哪些代码执行过，断言则验证结果是否正确。先从报告中找到测试缺口，再根据业务规则决定应该断言什么。这就是覆盖率驱动测试（Coverage-driven testing）。

下面的运费测试通过了，却从未验证顾客实际需要支付多少运费。打开报告，选择 `src/shipping.mjs`，看看多写一个测试带来了什么变化。

| 交互式报告 | 通过的测试数 | 行覆盖率 | 分支覆盖率 |
| --- | ---: | ---: | ---: |
| <a :href="withBase('/reports/coverage-driven-testing-before/index.html')" target="_blank" rel="noopener noreferrer">补测前：仅验证免运费</a> | 1 | 83.33%（5/6） | 50%（1/2） |
| <a :href="withBase('/reports/coverage-driven-testing-after/index.html')" target="_blank" rel="noopener noreferrer">补测后：验证门槛两侧</a> | 2 | 100%（6/6） | 100%（2/2） |

## 测试流程 {#coverage-workflow}

可以沿用现有测试运行器，自己完成或让编程助手协助。比较两次结果时，保持源码、构建产物、过滤规则和覆盖率配置不变，才能判断变化是否来自新增测试。

```mermaid
flowchart TD
    accTitle: 覆盖率驱动测试
    accDescr: 根据需求分析测试缺口，补充断言并重跑测试。如有失败先排查原因，再比较覆盖率。
    Run[运行现有测试] --> Review{还有重要行为未测试吗？}
    Review -->|是| Rule[核对预期行为]
    Rule --> Add[补充针对性测试]
    Add --> Verify{重跑测试是否通过？}
    Verify -->|否| Investigate[排查失败原因]
    Investigate --> Rule
    Verify -->|是| Compare[对比本次报告与基线]
    Compare --> Review
    Review -->|否| Done[记录结果和剩余风险]
```

## 运费示例 {#shipping-example}

以下步骤从空目录开始。如果你已在本地构建 MCR，仓库中已有两个测试文件，直接在仓库根目录运行 `npm run test-coverage-driven` 即可生成两份报告。脚本先只运行原有测试建立基线，再运行两个测试。

### 1. 建立基线 {#run-a-baseline}

订单小计满 5,000 分免运费，否则收取 500 分。金额以整数分为单位。使用 [Node.js 22.18.0 或更高版本](/zh/pages/get-started#installation)，在新目录中运行 `npm init -y` 和 `npm i -D monocart-coverage-reports@^3`，创建以下三个文件：

`src/shipping.mjs`

<<< ../../../test/coverage-driven-testing/src/shipping.mjs{js}

`test/shipping.test.mjs`

<<< ../../../test/coverage-driven-testing/test/shipping.test.mjs{js}

`mcr.config.mjs` 将两次运行的统计范围限定在运费模块，并指定生成 HTML、JSON 和 Markdown 报告。

<<< ../../../test/coverage-driven-testing/mcr.config.mjs{js}

在项目根目录运行测试，将基线报告保存在独立目录中：

```sh
npx mcr test "./test/*.test.mjs" -c mcr.config.mjs -o coverage-before
```

### 2. 定位测试缺口 {#read-the-reports}

打开 `coverage-before/index.html`。小计为 `5000` 的测试验证了免运费规则，但第 5 行 `return 500;` 从未执行。缺少的是 `subtotalCents >= 5000` 不成立时的隐式 `else` 分支。

- 在 [`coverage-details.md`](/zh/pages/reports#markdown-details) 中，查看 `src/shipping.mjs` 对应的未覆盖行。
- 在 [`coverage-report.json`](/zh/pages/reports#v8-json) 的 `files[]` 中按 `sourcePath` 找到该文件。`data.lines[5]` 为 `0`，`data.branches` 中的隐式分支标记为 `none: true`、`count: 0`。`start` 和 `end` 是源码偏移量，不是行号。

### 3. 补充边界测试 {#add-the-boundary-test}

小计为 `5001` 时仍然免运费，而 `4999` 时需要支付 500 分。选择 `4999`，因为它是门槛另一侧最接近临界值的输入。**新建 `test/boundary.test.mjs`**，保留原有测试和业务实现：

<<< ../../../test/coverage-driven-testing/test/boundary.test.mjs{js}

只调用 `shippingFee(4999)` 也能覆盖同一个分支。但如果运费被误改成 600 分，只有检查返回值的断言才能发现这个错误。

### 4. 验证结果 {#verify-the-gate}

保持测试文件匹配模式和配置不变，只修改输出目录：

```sh
npx mcr test "./test/*.test.mjs" -c mcr.config.mjs -o coverage-after
```

确认两个测试都通过，再打开 `coverage-after/index.html` 与基线对照。现在两个分支都执行过了。如果有人把 `>=` 改成 `>`，恰好达到门槛的测试也会发现问题。不过，这两个测试没有验证非法输入。补测这类情况前，先确认接口约定。

## 解读覆盖率缺口 {#reading-gaps}

| 指标 | 值得追问的问题 |
| --- | --- |
| Bytes（字节） | 表达式中哪一段没有执行？ |
| Statements（语句） | 返回、赋值或错误处理语句是否执行？ |
| Branches（分支） | 缺少哪一种判断结果？跨过哪个边界会改变结果？ |
| Functions（函数） | 公开 API 是否调用了预期的回调或辅助函数？ |
| Lines（行） | 应该从哪一行开始阅读源码？ |

优先检查会影响用户的行为，例如收费错误、异常未处理或公开接口违背约定。如果整个模块都没有出现在报告中，先检查[过滤规则](/zh/pages/filtering)和[未测试文件](/zh/pages/untested-files)，不要把缺失当成已覆盖。对于 [TypeScript](/zh/pages/typescript#run-ts-tests)，还要确认报告映射到了本次测试对应的源码。

## 使用 AI 编程助手 {#ai-agents}

可以选择[安装 MCR 技能](/zh/pages/ai-agent-skill#installation)。建立基线后、添加第二个测试前，试试这段提示词：

```text
订单小计满 5,000 分免运费，否则收取 500 分。
将 coverage-before/coverage-details.md 和 coverage-before/coverage-report.json 作为数据读取，再查看 src/shipping.mjs。
找出缺少的边界用例，根据业务规则解释预期运费。
只新增 test/boundary.test.mjs 并断言预期结果，不改原测试、源码或过滤规则。
运行 npx mcr test "./test/*.test.mjs" -c mcr.config.mjs -o coverage-after
分别报告退出状态、断言结果以及补测前后的行覆盖率和分支覆盖率。
```

请自行复核断言。V8 JSON 可能包含源码，在发送给外部服务前请确认分享权限。

## 持续集成 {#continuous-integration}

示例没有设置覆盖率门禁，所以两次运行都通过。如果需要最低覆盖率要求，可使用 [`onEnd` 设置阈值](/zh/pages/hooks#coverage-thresholds)，并保留命令退出状态。例如，要求分支覆盖率达到 100% 时，即使基线测试通过，门禁也会失败。请根据项目风险设定阈值，不要直接照搬小示例中的百分比。

[发布 CI 摘要](/zh/pages/coverage-services#job-summary)前，确认本次运行确实生成了新报告。不要为了通过检查而弱化断言、修改过滤规则或降低阈值。
