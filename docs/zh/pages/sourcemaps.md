# Sourcemap 与调试 {#sourcemaps-and-debugging}

## 症状速查 {#quick-diagnosis}

| 症状 | 可能原因 | 处理方法 |
| --- | --- | --- |
| 命中的行或分支与实际执行不符 | 覆盖率区间、生成代码、sourcemap 或原始源码可能来自不同构建。 | 确认四者均对应测试时实际执行的构建。若确认一致，选一处异常区间[检查 sourcemap](#inspect-sourcemaps)。 |
| 源码内容正确，但报告路径不对 | sourcemap 中的虚拟路径或构建路径未按预期规范化。 | 用 [`sourcePath`](/zh/pages/source-path#path-normalization) 改写报告路径；它不会改变 MCR 加载源码的位置。 |
| 报告只显示生成代码 | MCR 可能找不到可用的 sourcemap 或原始源码。 | 检查映射 URL，以及映射是否包含 `sourcesContent` 或指向可读取的本地源码。[开启调试日志](#enable-debugging)，将覆盖率与构建产物对照。 |
| 调试输出中找不到单独的源码和映射文件 | 仅开启调试日志不会导出这些文件；它们也可能已移至 `raw` 目录，或 MCR 没有可保存的 sourcemap。 | 同时设置 [`logging: 'debug'` 和 `sourceMap: true`](#export-debug-files)，在 `outputDir/.cache` 或配置的 raw 输出位置查找。若仍找不到，请确认构建生成了可用的 sourcemap。 |

如果文件完全缺失或没有生成报告，先看[常见问题](./common-issues#unexpected-coverage)。样式表问题参见 [CSS 覆盖率问题](./css-coverage-issues#quick-diagnosis)。

## 多个 Sourcemap {#multiple-sourcemaps}

MCR 为每个 V8 覆盖率条目最多解析一份 sourcemap。MCR 支持外部和内联 sourcemap，也可以直接使用通过 `entry.sourceMap` 提供的映射。一份 sourcemap 可以在 `sources` 中列出多个原始文件，也可以采用包含多个 `sections` 的索引式格式。

**推荐：一个覆盖率条目，一份解析后的 sourcemap，可对应多个原始源码文件。**

MCR 不会自动合并同一脚本中多条 `sourceMappingURL` 指令指向的独立映射。要为每个输出脚本生成一份 sourcemap，请根据构建方式调整配置：

- **拼接多个 JS 文件**：不要直接拼接带有各自映射注释的文件。改用打包工具为合并后的脚本生成一份完整的 sourcemap，或生成一份索引式 sourcemap，在每个 `section` 的 `offset` 中指定对应代码片段的起始行和列。
- **Webpack 或 Rspack**：使用 `eval-source-map` 时，每个模块都通过 `eval()` 作为独立脚本执行，并带有自己的内联 sourcemap。为简化覆盖率采集，建议在测试构建中将 `devtool` 改为 `'source-map'`（外部文件）或 `'inline-source-map'`（内联），重新构建后再收集覆盖率。

## 启用调试 {#enable-debugging}

通过 `logging: 'debug'` 启用 V8 报告的调试模式。

```js
const coverageOptions = {
    logging: 'debug',
    reports: [
        ['v8'],
        ['console-details']
    ]
};
```
调试模式会把原始覆盖率数据留在 `outputDir/.cache`。如果同时生成 [`raw` 报告](/zh/pages/reports#raw)，缓存会移到 raw 输出位置（默认为 `outputDir/raw`）。V8 报告也会保留生成文件视图，便于对照生成代码和源码上的覆盖率区间。

![V8 报告中的生成代码与覆盖率区间](/images/debug-coverage.png)

## 检查 Sourcemap {#inspect-sourcemaps}

选取一处异常区间，用 [Source Map Visualization](https://github.com/evanw/source-map-visualization) 对照生成代码的行列位置和对应的原始位置。如果源码显示正常但路径不对，请查看[源码路径改写](/zh/pages/source-path)。调试文件可能包含源码、路径和测试结果，分享前请[审查产物](/zh/pages/merging#raw-artifact-safety)。

![生成位置与原始位置的 sourcemap 对照](/images/debug-sourcemap.png)

## 导出调试文件 {#export-debug-files}

生成额外的 source 和 sourcemap 文件到 cache 或 raw 文件夹。

```js
const coverageOptions = {
    logging: 'debug',
    sourceMap: true
};
```

## 查看耗时日志 {#view-timing-logs}

使用环境变量 `MCR_LOG_TIME` 显示耗时日志。

```js
process.env.MCR_LOG_TIME = '1';
```
