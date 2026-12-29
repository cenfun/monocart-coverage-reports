[![Monocart](./assets/hero-art.svg)](https://cenfun.github.io/monocart-coverage-reports/)

# Monocart Coverage Reports

[![GitHub stars](https://img.shields.io/github/stars/cenfun/monocart-coverage-reports?style=flat&logo=github)](https://github.com/cenfun/monocart-coverage-reports)
[![npm](https://img.shields.io/npm/v/monocart-coverage-reports)](https://www.npmjs.com/package/monocart-coverage-reports)
![license](https://img.shields.io/github/license/cenfun/monocart-coverage-reports)
[![socket](https://badge.socket.dev/npm/package/monocart-coverage-reports)](https://socket.dev/npm/package/monocart-coverage-reports)
![build](https://img.shields.io/github/actions/workflow/status/cenfun/monocart-coverage-reports/ci.yml)
[![npm graph](https://img.shields.io/badge/npm-graph-blue)](https://npmgraph.js.org/?q=monocart-coverage-reports)
[![downloads](https://devimg.vercel.app/npm/downloads/monocart-coverage-reports?label={total}%20downloads/month)](https://www.npmjs.com/package/monocart-coverage-reports)
[![MCR agent skill on skills.sh](https://img.shields.io/badge/Agent_Skill-skills.sh-black)](https://skills.sh/cenfun/monocart-coverage-reports/monocart-coverage-reports)

> **See unit & E2E code coverage down to the byte**
>
> Collect native coverage for JavaScript, TypeScript, and CSS without instrumentation or switching test frameworks. Share results in 15+ report formats.

[Get started](https://cenfun.github.io/monocart-coverage-reports/pages/get-started.html) · [AI Agent Skill](https://cenfun.github.io/monocart-coverage-reports/pages/ai-agent-skill.html) · [Live demo](https://cenfun.github.io/monocart-coverage-reports/#live-demo) · [Examples](https://cenfun.github.io/monocart-coverage-reports/pages/examples.html) · [中文文档](https://cenfun.github.io/monocart-coverage-reports/zh/)

## HTML coverage for the Node.js test runner

Already using `node --test`? Run your existing `node:test` tests with coverage from the project root. Adjust the file pattern to match your tests:

```sh
npx --package=monocart-coverage-reports mcr test "./test/**/*.test.js"
```

Open `coverage-reports/index.html` to explore the interactive V8 report. For [native TypeScript tests](https://cenfun.github.io/monocart-coverage-reports/pages/typescript.html#run-ts-tests), use `"./test/**/*.test.ts"` instead.

[Configure `mcr test`](https://cenfun.github.io/monocart-coverage-reports/pages/node-test-runner.html#quick-start) · [Publish coverage in GitHub Actions](https://cenfun.github.io/monocart-coverage-reports/pages/coverage-services.html#job-summary) · [Use another test runner](https://cenfun.github.io/monocart-coverage-reports/pages/integrate-with-your-framework.html)

MCR 3.x requires Node.js 22.18.0 or later. For older Node.js versions, use a compatible MCR 2.x release.

## From collection to CI

- **Native coverage:** See which JavaScript and TypeScript ranges ran in Node.js or Chromium, and which CSS ranges Chromium used.
- **Reports for different workflows:** Explore interactive V8 reports with light and dark modes, terminal output, and Markdown job summaries in the [live demo](https://cenfun.github.io/monocart-coverage-reports/#live-demo). You can also [view V8 coverage alongside your source code in VS Code](https://cenfun.github.io/monocart-coverage-reports/pages/vscode.html). Other formats include Istanbul and LCOV, and you can write a custom reporter.
- **Source maps and merging:** Map bundled code back to the original files and combine coverage across test runs, processes, and CI shards.
- **Filtering and thresholds:** Focus on the source files you maintain and use hooks to fail CI when coverage falls below your thresholds.

## AI coding agents

**[Coverage-driven testing](https://cenfun.github.io/monocart-coverage-reports/pages/coverage-driven-testing.html)** helps you decide what to test next, with or without an agent. The MCR skill guides your agent to find an uncovered branch, write a test that checks the expected behavior, then rerun the suite to verify the result and compare coverage.

[Install the skill](https://cenfun.github.io/monocart-coverage-reports/pages/ai-agent-skill.html#skills-cli) with the command below. It installs agent instructions, not the MCR runtime.

```sh
npx skills add cenfun/monocart-coverage-reports --skill monocart-coverage-reports
```

[Documentation index for agents](https://cenfun.github.io/monocart-coverage-reports/llms.txt)

## Documentation

- [Full documentation](https://cenfun.github.io/monocart-coverage-reports/) / [中文文档](https://cenfun.github.io/monocart-coverage-reports/zh/)
- Getting started
    - [Get started](https://cenfun.github.io/monocart-coverage-reports/pages/get-started.html)
    - [Run tests with mcr test](https://cenfun.github.io/monocart-coverage-reports/pages/node-test-runner.html)
    - [TypeScript support](https://cenfun.github.io/monocart-coverage-reports/pages/typescript.html)
    - [Coverage-driven testing](https://cenfun.github.io/monocart-coverage-reports/pages/coverage-driven-testing.html)
    - [Best practices](https://cenfun.github.io/monocart-coverage-reports/pages/best-practices.html)
    - [Examples](https://cenfun.github.io/monocart-coverage-reports/pages/examples.html)
    - [AI Agent Skill](https://cenfun.github.io/monocart-coverage-reports/pages/ai-agent-skill.html)
- Coverage collection
    - [V8 collection](https://cenfun.github.io/monocart-coverage-reports/pages/v8.html)
    - [Istanbul collection](https://cenfun.github.io/monocart-coverage-reports/pages/istanbul.html)
    - [V8 vs Istanbul](https://cenfun.github.io/monocart-coverage-reports/pages/compare-reports.html)
- CLI & API Reference
    - [Command line](https://cenfun.github.io/monocart-coverage-reports/pages/cli.html)
    - [Configuration files](https://cenfun.github.io/monocart-coverage-reports/pages/configuration.html)
    - [Configuration options](https://cenfun.github.io/monocart-coverage-reports/pages/options.html)
    - [Hooks](https://cenfun.github.io/monocart-coverage-reports/pages/hooks.html)
    - [CDPClient](https://cenfun.github.io/monocart-coverage-reports/pages/cdp-client.html)
    - [V8 coverage data](https://cenfun.github.io/monocart-coverage-reports/pages/coverage-data.html)
    - [Type declarations](https://cenfun.github.io/monocart-coverage-reports/pages/types.html)
- Coverage Workflows
    - [Filtering](https://cenfun.github.io/monocart-coverage-reports/pages/filtering.html)
    - [Source paths](https://cenfun.github.io/monocart-coverage-reports/pages/source-path.html)
    - [Untested files](https://cenfun.github.io/monocart-coverage-reports/pages/untested-files.html)
    - [Ignoring code](https://cenfun.github.io/monocart-coverage-reports/pages/ignoring-code.html)
    - [Reports](https://cenfun.github.io/monocart-coverage-reports/pages/reports.html)
    - [Merging reports](https://cenfun.github.io/monocart-coverage-reports/pages/merging.html)
    - [Multiple processes](https://cenfun.github.io/monocart-coverage-reports/pages/multiprocessing.html)
- Integrations
    - [Integrate with your framework](https://cenfun.github.io/monocart-coverage-reports/pages/integrate-with-your-framework.html)
    - [Frameworks and tools](https://cenfun.github.io/monocart-coverage-reports/pages/frameworks-and-tools.html)
    - [Inline V8 coverage in VS Code](https://cenfun.github.io/monocart-coverage-reports/pages/vscode.html)
    - [Coverage services](https://cenfun.github.io/monocart-coverage-reports/pages/coverage-services.html)
- Troubleshooting
    - [Common issues](https://cenfun.github.io/monocart-coverage-reports/pages/common-issues.html) · [`mcr test` FAQ](https://cenfun.github.io/monocart-coverage-reports/pages/common-issues.html#node-test-faq)
    - [Sourcemaps and debugging](https://cenfun.github.io/monocart-coverage-reports/pages/sourcemaps.html)
    - [CSS coverage issues](https://cenfun.github.io/monocart-coverage-reports/pages/css-coverage-issues.html)
- Support
    - [Migrating to 3.x](https://cenfun.github.io/monocart-coverage-reports/pages/migration-to-3.html)
    - [Contributing](https://cenfun.github.io/monocart-coverage-reports/pages/contributing.html)
    - [Thanks](https://cenfun.github.io/monocart-coverage-reports/pages/thanks.html)

[![Monocart Coverage Reports: See unit & E2E code coverage down to the byte. 15+ report formats for JavaScript, TypeScript, and CSS.](./assets/og-image.png)](https://cenfun.github.io/monocart-coverage-reports/)
