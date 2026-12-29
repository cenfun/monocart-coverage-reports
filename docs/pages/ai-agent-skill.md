---
title: Install the MCR skill for AI coding agents
description: Install the Monocart Coverage Reports skill or copy project instructions for Claude Code, GitHub Copilot, Cursor, Codex, Gemini CLI, OpenCode and Pi Agent.
pageClass: ai-agent-skill-page
---

# AI Agent Skill {#ai-agent-skill}

## Overview {#overview}

The [Monocart Coverage Reports skill](https://github.com/cenfun/monocart-coverage-reports/blob/main/skills/monocart-coverage-reports/SKILL.md) guides agents through coverage collection, CLI configuration, sourcemap troubleshooting, report merging, and CI thresholds. It targets MCR 3.x and loads task-specific references on demand.

For **[coverage-driven testing](/pages/coverage-driven-testing)**, the agent uses uncovered branches to suggest tests, checks the expected behavior and reruns the suite. You can follow the guide without installing a skill.

## Installation {#installation}

### Skills CLI {#skills-cli}

[View the Monocart Coverage Reports skill on skills.sh](https://skills.sh/cenfun/monocart-coverage-reports/monocart-coverage-reports)

From your project root, preview the available skills with the [Skills CLI](https://github.com/vercel-labs/skills). The first command lists skills without installing them. The second installs the MCR skill from GitHub, not the [MCR npm package](/pages/get-started#installation).

```sh
npx skills add cenfun/monocart-coverage-reports --list
npx skills add cenfun/monocart-coverage-reports --skill monocart-coverage-reports
```

### Bundled skill {#bundled-skill}

The skill ships in the npm package. Copy the **entire `skills/monocart-coverage-reports/` directory**, including `references/`, into your agent's skills directory, or have the agent read `SKILL.md` directly. Installing MCR does not automatically register the skill. The instructions are in English; you can use any language with your agent.

Locate the installed skill from the package directory that declares the MCR dependency. In a monorepo, this may be a workspace package:

```sh
node -p "require.resolve('monocart-coverage-reports/skills/monocart-coverage-reports/SKILL.md')"
```

## Copy-ready templates {#copy-ready-templates}

The [full skill](#installation) is named `monocart-coverage-reports` in both the Skills CLI and the npm package. The `/mcr` and `/skill:mcr` shortcuts below belong to the lightweight Claude Code and Pi templates, respectively. Installing the full skill does not create these shortcuts.

Choose one template and click the copy button in the upper-right corner of its code block. Save it at the path shown, relative to your project root. Both language editions use the same English templates, which ask the agent to reply in your language. If you already have a project rule file, merge the relevant instructions instead of overwriting it. The rules use your project's current test command and MCR configuration; if neither exists, start with the [shipping example](/pages/coverage-driven-testing#shipping-example).

| Template | Project path | Activation |
| --- | --- | --- |
| Claude Code | `.claude/skills/mcr/SKILL.md` | Run `/mcr` in Claude Code |
| GitHub Copilot | `.github/copilot-instructions.md` | Repository instructions in supported Copilot clients |
| Cursor | `.cursor/rules/mcr.mdc` | Let Cursor select it by description, or attach it with `@mcr` |
| Codex | `AGENTS.md` | Repository instructions |
| Gemini CLI | `GEMINI.md` | Project context |
| OpenCode | `AGENTS.md` | Project instructions |
| Pi Agent | `.pi/skills/mcr/SKILL.md` | Start Pi from the project root, grant project trust, then run `/skill:mcr` |

Codex and OpenCode read the same `AGENTS.md`. If you use both, add just one coverage section to that file.

<!--@include: @/.vitepress/snippets/mcr-agent-templates.md-->

All seven templates tell the agent when and how to read the [full bundled `monocart-coverage-reports` skill](#bundled-skill). The full skill does not need to be registered with the agent for the template to read it from the installed package.

## Coverage-driven testing {#coverage-workflow}

Try this prompt in a project that already uses `node:test`:

> Use the monocart-coverage-reports skill to run our existing Node.js tests with coverage. Show me one uncovered branch and propose a test for it. Ask before installing dependencies or changing files.

The [step-by-step guide](/pages/coverage-driven-testing#ai-agents) includes a prompt for the shipping example and two interactive reports:

1. <span id="run-a-baseline"></span>[Run a baseline](/pages/coverage-driven-testing#run-a-baseline)
2. <span id="read-the-reports"></span>[Read the reports](/pages/coverage-driven-testing#read-the-reports)
3. <span id="add-the-boundary-test"></span>[Add a boundary test](/pages/coverage-driven-testing#add-the-boundary-test)
4. <span id="verify-the-gate"></span>[Verify the results](/pages/coverage-driven-testing#verify-the-gate) and [configure a CI gate](/pages/coverage-driven-testing#continuous-integration)

## Usage and references {#usage-and-references}

Follow the skill's reference links and the installed package's version and runtime requirements. Older releases may not include the skill.

For development of MCR itself, see [AGENTS.md](https://github.com/cenfun/monocart-coverage-reports/blob/main/AGENTS.md).
