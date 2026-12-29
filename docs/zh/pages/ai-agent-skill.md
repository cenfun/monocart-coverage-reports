---
title: 为 AI 编程助手安装 MCR 技能
description: 安装 Monocart Coverage Reports 技能或复制适用于 Claude Code、GitHub Copilot、Cursor、Codex、Gemini CLI、OpenCode 和 Pi Agent 的项目规则。
pageClass: ai-agent-skill-page
---

# AI Agent Skill {#ai-agent-skill}

## 概述 {#overview}

[Monocart Coverage Reports 技能](https://github.com/cenfun/monocart-coverage-reports/blob/main/skills/monocart-coverage-reports/SKILL.md) 指导 AI 配置覆盖率采集和 CLI、排查 sourcemap 问题、合并报告及设置 CI 阈值，适用于 MCR 3.x，专题参考文档按需加载。

在**[覆盖率驱动测试](/zh/pages/coverage-driven-testing)**中，编程助手根据未覆盖的分支提出补测建议，核对预期行为并重新运行测试。你也可以不安装技能，独立完成这套流程。

## 安装技能 {#installation}

### Skills CLI {#skills-cli}

[在 skills.sh 上查看 Monocart Coverage Reports 技能](https://skills.sh/cenfun/monocart-coverage-reports/monocart-coverage-reports)

在项目根目录使用 [Skills CLI](https://github.com/vercel-labs/skills)。第一条命令只列出可用技能，不安装技能。第二条命令从 GitHub 安装 MCR 技能，不会安装 [MCR npm 包](/zh/pages/get-started#installation)。

```sh
npx skills add cenfun/monocart-coverage-reports --list
npx skills add cenfun/monocart-coverage-reports --skill monocart-coverage-reports
```

### npm 包内置技能 {#bundled-skill}

技能随 npm 包发布。将**整个 `skills/monocart-coverage-reports/` 目录**（含 `references/`）复制到 AI 工具的技能目录，或让 AI 直接读取 `SKILL.md`。安装 MCR 不会自动注册技能。技能说明使用英文，与 AI 交流可使用任意语言。

在声明 MCR 依赖的包目录中定位已安装的技能；对于 monorepo，这可能是某个工作区包：

```sh
node -p "require.resolve('monocart-coverage-reports/skills/monocart-coverage-reports/SKILL.md')"
```

## 一键复制模板 {#copy-ready-templates}

Skills CLI 和 npm 包中的[完整技能](#installation)都叫 `monocart-coverage-reports`。下表中的 `/mcr` 和 `/skill:mcr` 分别对应 Claude Code 和 Pi 的轻量模板。安装完整技能不会自动创建这两个快捷命令。

选择一个模板，点击代码块右上角的复制按钮，按下表路径保存到项目中。中英文页面共用同一套英文模板，模板会要求 Agent 用你的语言回复。如果已有同名文件，请合并相关指令，不要直接覆盖。模板会复用项目现有的测试命令和 MCR 配置；如果还没配置，可先运行[运费示例](/zh/pages/coverage-driven-testing#shipping-example)。

| 模板 | 相对项目根目录的路径 | 启用方式 |
| --- | --- | --- |
| Claude Code | `.claude/skills/mcr/SKILL.md` | 在 Claude Code 中运行 `/mcr` |
| GitHub Copilot | `.github/copilot-instructions.md` | 由支持仓库级指令的 Copilot 客户端读取 |
| Cursor | `.cursor/rules/mcr.mdc` | 由 Cursor 根据描述选用，也可在聊天中用 `@mcr` 附加 |
| Codex | `AGENTS.md` | 作为仓库指令读取 |
| Gemini CLI | `GEMINI.md` | 作为项目上下文读取 |
| OpenCode | `AGENTS.md` | 作为项目指令读取 |
| Pi Agent | `.pi/skills/mcr/SKILL.md` | 从项目根目录启动 Pi，信任项目后运行 `/skill:mcr` |

Codex 和 OpenCode 读取同一个 `AGENTS.md`。如果两者都使用，只需向该文件添加一份覆盖率规则。

<!--@include: @/.vitepress/snippets/mcr-agent-templates.md-->

七个模板都说明了何时以及如何读取[随包发布的完整技能 `monocart-coverage-reports`](#bundled-skill)。Agent 可以直接读取已安装 npm 包中的文件，不必先注册完整技能。

## 覆盖率驱动测试 {#coverage-workflow}

如果项目已使用 `node:test`，可以试试这段提示词：

> 使用 monocart-coverage-reports 技能运行现有的 Node.js 测试并生成覆盖率报告。找出一个未覆盖的分支，给出补测建议。安装依赖或修改文件前先征得我的同意。

[完整指南](/zh/pages/coverage-driven-testing#ai-agents)提供了运费示例的专用提示词和两份交互式报告：

1. <span id="run-a-baseline"></span>[建立基线](/zh/pages/coverage-driven-testing#run-a-baseline)
2. <span id="read-the-reports"></span>[读取报告](/zh/pages/coverage-driven-testing#read-the-reports)
3. <span id="add-the-boundary-test"></span>[补充边界测试](/zh/pages/coverage-driven-testing#add-the-boundary-test)
4. <span id="verify-the-gate"></span>[验证结果](/zh/pages/coverage-driven-testing#verify-the-gate)并[配置 CI 门禁](/zh/pages/coverage-driven-testing#continuous-integration)

## 使用与参考 {#usage-and-references}

按技能中的链接查阅参考文档，并以已安装包的版本和运行环境要求为准。旧版本可能不包含该技能。

开发 MCR 本身时，请参阅 [AGENTS.md](https://github.com/cenfun/monocart-coverage-reports/blob/main/AGENTS.md)。
