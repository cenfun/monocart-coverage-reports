import { coverageServiceRepos, frameworkRepos } from './home-integration-repos.js';

const en = {
    projectStats: 'Project badges',
    badges: {
        stars: 'GitHub stars for Monocart Coverage Reports',
        npm: 'Latest npm version',
        license: 'Project license',
        build: 'CI build status',
        npmGraph: 'npm dependency graph',
        dependencies: 'Dependency status',
        downloads: 'Monthly npm downloads for Monocart Coverage Reports'
    },
    skill: 'Let your coding agent set up coverage, troubleshoot collection, and explain the results.',
    workflow: 'Try MCR',
    workflowNote: 'Choose an example or copy a prompt for your AI agent. MCR 3.x requires Node.js 22.18.0 or later; on older versions, use a compatible MCR 2.x release.',
    nodeGuide: 'Run tests with mcr test',
    typescriptGuide: 'Run TypeScript tests',
    playwrightGuide: 'Playwright integration',
    vitestGuide: 'Vitest integration',
    jestGuide: 'Jest integration',
    demoTitle: 'Live Demo',
    previewNote: 'Explore V8 web reports, terminal output, Markdown job summaries, and inline coverage in VS Code.',
    reportsGuide: 'Explore all report formats',
    report: {
        formats: 'Demo views',
        web: 'Web UI',
        terminal: 'Terminal',
        webNote: 'Explore the file tree, coverage metrics, and highlighted source in the interactive report.',
        openReport: 'Open report in a new tab',
        loadingReport: 'Checking report availability…',
        missingReport: 'This report is unavailable in this build. If you are running locally, see the examples page for how to generate it.',
        browseExamples: 'Browse report examples',
        terminalNote: 'Coverage summary from the V8 example, as printed in the terminal.',
        terminalDetailsNote: 'Detailed terminal output from the V8 example, filtered to three files.',
        terminalGuide: 'View terminal report options',
        markdown: 'Markdown',
        vscodePreview: 'Inline V8 coverage',
        vscodeAlt: 'VS Code showing V8 coverage markers and uncovered code highlights alongside the source.',
        vscodeNote: 'See line coverage and uncovered code directly in the VS Code editor.',
        vscodeGuide: 'Inline V8 coverage in VS Code',
        markdownSummaryNote: 'Coverage summary from an MCR test run, shown as a GitHub Actions job summary.',
        markdownDetailsNote: 'Excerpt from an MCR test run. File links open the published V8 report.',
        ciRuns: 'View recent CI runs on main',
        examples: {
            v8: 'V8 report (JS)',
            css: 'CSS coverage',
            'node-ts': 'Native TypeScript',
            puppeteer: 'Browser coverage',
            merge: 'Merged coverage',
            esbuild: 'Source maps'
        }
    },
    integrationsTitle: 'Integrate with MCR',
    integrationsNote: 'Generate coverage reports with your existing test tools, then publish the results in GitHub Actions or to a coverage service.',
    integrationsGuide: 'Frameworks and tools',
    coverageServicesGuide: 'Coverage services',
    integrationExternalLabel: 'Open external site in a new tab',
    adoptersTitle: 'Who uses MCR',
    adoptersNote: 'Open-source projects that use MCR for coverage or offer it as an integration.',
    adoptersPrompt: 'Want to generate coverage reports for your own project?',
    adoptersGuide: 'Get started with MCR',
    sitemapTitle: 'Site map'
};

const zh = {
    projectStats: '项目徽章',
    badges: {
        stars: 'Monocart Coverage Reports 的 GitHub 星标数',
        npm: 'npm 最新版本',
        license: '项目许可证',
        build: 'CI 构建状态',
        npmGraph: 'npm 依赖关系图',
        dependencies: '依赖状态',
        downloads: 'Monocart Coverage Reports 的 npm 月下载量'
    },
    skill: '让编程 Agent 帮你接入覆盖率、排查采集问题并解读报告。',
    workflow: '试用 MCR',
    workflowNote: '选择一个示例，或复制提示词交给 AI Agent。MCR 3.x 要求 Node.js 22.18.0 或更高版本；旧版 Node.js 请使用兼容的 MCR 2.x。',
    nodeGuide: '使用 mcr test 运行测试',
    typescriptGuide: '运行 TypeScript 测试',
    playwrightGuide: 'Playwright 集成',
    vitestGuide: 'Vitest 集成',
    jestGuide: 'Jest 集成',
    demoTitle: '在线演示',
    previewNote: '体验 V8 网页报告、终端输出、Markdown 作业摘要，以及 VS Code 中的源码覆盖率标记。',
    reportsGuide: '查看全部报告格式',
    report: {
        formats: '演示视图',
        web: 'Web UI',
        terminal: 'Terminal',
        webNote: '在交互式报告中浏览文件树、覆盖率指标和带高亮的源码。',
        openReport: '在新标签页打开报告',
        loadingReport: '正在检查报告是否可用…',
        missingReport: '当前构建不包含这份报告。如果你在本地预览，请参阅示例页中的报告生成说明。',
        browseExamples: '浏览报告示例',
        terminalNote: 'V8 示例的终端覆盖率摘要。',
        terminalDetailsNote: 'V8 示例的终端覆盖率详情，筛选后只显示三个文件。',
        terminalGuide: '查看终端报告用法',
        markdown: 'Markdown',
        vscodePreview: '源码中的 V8 覆盖率',
        vscodeAlt: 'VS Code 在源码旁显示 V8 覆盖率标记，并高亮未覆盖的代码。',
        vscodeNote: '直接在 VS Code 编辑器里查看行覆盖率和未覆盖的代码。',
        vscodeGuide: 'VS Code：在源码中查看 V8 覆盖率',
        markdownSummaryNote: 'MCR 测试运行生成的覆盖率摘要，以 GitHub Actions 作业摘要的形式展示。',
        markdownDetailsNote: '以下是一次 MCR 测试运行生成的报告节选。文件链接会打开已发布的 V8 报告。',
        ciRuns: '查看 main 分支最近的 CI 运行',
        examples: {
            v8: 'V8 报告（JS）',
            css: 'CSS 覆盖率',
            'node-ts': '原生 TypeScript',
            puppeteer: '浏览器覆盖率',
            merge: '合并覆盖率',
            esbuild: '源码映射'
        }
    },
    integrationsTitle: '集成 MCR',
    integrationsNote: '用现有测试工具生成覆盖率报告，再在 GitHub Actions 中展示或上传到覆盖率服务。',
    integrationsGuide: '框架与工具',
    coverageServicesGuide: '覆盖率服务',
    integrationExternalLabel: '在新标签页打开外部网站',
    adoptersTitle: '谁在使用 MCR',
    adoptersNote: '这些开源项目使用 MCR 生成覆盖率报告，或提供 MCR 集成。',
    adoptersPrompt: '想为自己的项目生成覆盖率报告？',
    adoptersGuide: '现在开始使用 MCR',
    sitemapTitle: '站点导航'
};

export const homeContent = {
    en, 'zh-CN': zh
};

const githubAvatar = (owner) => `https://github.com/${owner}.png?size=64`;
const localIcons = {
    'microsoft/playwright': 'playwright',
    'microsoft/TypeScript': 'typescript',
    'microsoft/vscode': 'vscode'
};
const repositoryCard = (docsPage) => ([name, repo, docsTarget, link = `https://github.com/${repo}`]) => ({
    name,
    link,
    icon: localIcons[repo],
    avatar: githubAvatar(repo.split('/')[0]),
    docsPath: docsTarget.startsWith('/') ? docsTarget : `${docsPage}#${docsTarget}`
});

export const frameworks = frameworkRepos.map(repositoryCard('/pages/frameworks-and-tools'));

// Keep these in the order of docs/pages/coverage-services.md.
export const coverageServices = [
    {
        name: 'GitHub Actions',
        link: 'https://docs.github.com/en/actions/using-workflows/workflow-commands-for-github-actions#adding-a-job-summary',
        avatar: githubAvatar('github'),
        docsPath: '/pages/coverage-services#github-actions'
    },
    ... coverageServiceRepos.map(repositoryCard('/pages/coverage-services'))
];
