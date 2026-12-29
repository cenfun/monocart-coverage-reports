---
title: 在 VS Code 中查看 V8 代码覆盖率
description: 使用 MCR 生成 v8-json 报告，在 VS Code 中直接查看测试执行了哪些源码，以及哪些代码仍未覆盖。
---

# VS Code：在源码中查看 V8 覆盖率 {#vscode}

在 VS Code 中打开源码文件，就能直接在代码旁查看原生 V8 覆盖率。**Monocart Coverage for VSCode** 会在行号旁标记每行的覆盖状态，并在源码中高亮未覆盖的代码片段。当前文件的字节覆盖率也会显示在状态栏，无需切换到 HTML 报告。

![VS Code 中的行覆盖标记、未覆盖代码高亮和文件覆盖率摘要](/images/mcv.gif)

## 安装扩展 {#install}

**Monocart Coverage** 已发布到以下两个扩展市场：

- [Visual Studio Marketplace](https://marketplace.visualstudio.com/items?itemName=Cenfun.monocart-coverage-vscode)：适用于 Visual Studio Code。
- [Open VSX Registry](https://open-vsx.org/extension/Cenfun/monocart-coverage-vscode)：适用于 VSCodium、Kiro、code-server、OpenVSCode Server、Eclipse Theia IDE 等支持 Open VSX 的编辑器。

两个扩展市场的安装步骤相同：

1. 在编辑器中打开**扩展**视图。
2. 搜索 **Monocart Coverage**，选择由 **Cenfun** 发布的扩展。
3. 点击**安装**。

## 生成报告 {#generate-report}

扩展读取 Monocart Coverage Reports 生成的 [`v8-json` 报告](/zh/pages/reports#v8-json)，不会自行运行测试或采集覆盖率。如果你已经用 MCR 生成 V8 覆盖率报告，只需在现有的 `reports` 列表中加入 `'v8-json'`。

如果使用 Node.js 内置测试运行器，在项目根目录执行以下命令，并按项目实际情况调整测试文件匹配模式：

```sh
npm i -D monocart-coverage-reports
npx mcr test "./test/**/*.test.js" -r v8-json -o ./coverage-reports/vscode
```

报告将写入 `coverage-reports/vscode/coverage-report.json`。请保留 `coverage-report.json` 文件名，并将报告放在 VS Code 打开的文件夹内，以便扩展找到它。

## 在编辑器中查看覆盖率 {#view-coverage}

1. 在 VS Code 中打开项目根目录，再打开报告包含的源码文件。扩展会自动加载 JSON 报告。
2. 在行号旁查看覆盖标记，在状态栏查看字节覆盖率百分比。将鼠标悬停在百分比上可查看文件的覆盖率摘要。
3. 点击状态栏的覆盖率指示项，或在命令面板运行 **Toggle Monocart Coverage**，即可切换编辑器内的覆盖率标记。

如果没有显示覆盖率，请检查报告中该文件的 `sourcePath` 是否与该文件相对于当前打开文件夹的路径一致。修改源码后请重新生成报告，确保高亮位置与当前代码对应。

## 相关链接 {#related-links}

- [Monocart Coverage for VSCode 的 GitHub 仓库](https://github.com/cenfun/monocart-coverage-vscode)
- [Visual Studio Marketplace 上的 Monocart Coverage](https://marketplace.visualstudio.com/items?itemName=Cenfun.monocart-coverage-vscode)
- [Open VSX Registry 上的 Monocart Coverage](https://open-vsx.org/extension/Cenfun/monocart-coverage-vscode)
