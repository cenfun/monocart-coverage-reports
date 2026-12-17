import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitepress';
import { createCounterHead } from './counter.js';
import { mermaidMarkdown } from './mermaid.js';
import { pages } from './pages.js';
import { reportServer } from './report-server.js';
import { typeDeclarations, typeDeclarationsReload } from './type-declarations.js';

const repository = 'https://github.com/cenfun/monocart-coverage-reports';
const siteOrigin = 'https://cenfun.github.io';
const siteBase = '/monocart-coverage-reports/';
const siteUrl = `${siteOrigin}${siteBase}`;
const pageUrl = (page, cleanUrls) => new URL(
    page.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, cleanUrls ? '' : '.html'),
    siteUrl
).href;
const socialImage = `${siteUrl}og-image.png`;
const socialImageAlt = 'Monocart Coverage Reports v3.x — rich native V8 coverage reports for JavaScript, TypeScript, and CSS, 15+ built-in reports, and mcr test with the built-in Node.js test runner';
// Reuse the report UI icon; embedding it also works for nested routes and SSR.
const favicon = `data:image/svg+xml;base64,${readFileSync(new URL('../../src/app/images/icons/monocart.svg', import.meta.url)).toString('base64')}`;
const groups = [
    ['start', 'Getting started', '入门'],
    ['collection', 'Coverage collection', '覆盖率采集'],
    ['reference', 'Reference', '参考', [
        ['cli-api-reference', 'CLI & API Reference', '命令行与 API 参考'],
        ['coverage-workflows', 'Coverage Workflows', '覆盖率工作流']
    ]],
    ['integrations', 'Integrations', '集成'],
    ['troubleshooting', 'Troubleshooting', '排障'],
    ['migrations', 'Migrations', '迁移升级'],
    ['community', 'Community', '社区']
];

const theme = (zh) => {
    const label = (en, cn) => (zh ? cn : en);
    const prefix = label('/', '/zh/');
    const groupItems = (group) => pages.filter((page) => page[3] === group).map(([slug, title, translation]) => ({
        text: label(title, translation),
        link: `${prefix}pages/${slug}`
    }));
    const navItems = (group, subgroups) => {
        if (!subgroups) {
            return groupItems(group);
        }
        return subgroups.map(([subgroup, en, cn]) => ({
            text: label(en, cn),
            items: groupItems(subgroup)
        }));
    };
    return {
        nav: groups.slice(0, 4).map(([group, en, cn, subgroups]) => ({
            text: label(en, cn),
            items: navItems(group, subgroups)
        })),
        sidebar: groups.flatMap((group) => group[3] ?? [group]).map(([group, en, cn]) => ({
            text: label(en, cn),
            collapsed: false,
            items: groupItems(group)
        })),
        outline: {
            level: [2, 3], label: label('On this page', '本页目录')
        },
        docFooter: {
            prev: label('Previous page', '上一页'), next: label('Next page', '下一页')
        },
        editLink: {
            pattern: `${repository}/edit/main/docs/:path`,
            text: label('Edit this page on GitHub', '在 GitHub 上编辑此页')
        },
        sidebarMenuLabel: label('Menu', '菜单'),
        returnToTopLabel: label('Return to top', '返回顶部'),
        darkModeSwitchLabel: label('Appearance', '外观'),
        langMenuLabel: label('Change language', '切换语言')
    };
};

const addLegacyDocsRedirect = (page, base, head) => {
    if (page !== '404.md') {
        return;
    }
    // The v3.3.0 README linked to these sections before they moved to pages/.
    // GitHub Pages serves the 404 page for those old URLs.
    head.push(['script', {}, `(() => {
    const base = ${JSON.stringify(base)};
    if (!location.pathname.startsWith(base)) return;
    const path = location.pathname.slice(base.length);
    const match = /^(zh\\/)?(?:getting-started|coverage-collection|reference|integrations|troubleshooting|migrations|more)(?:\\/|$)/.exec(path);
    if (!match) return;
    const locale = match[1] || '';
    const page = path.slice(match[0].length) || 'get-started.html';
    location.replace(base + locale + 'pages/' + page + location.search + location.hash);
})();`]);
};

const searchLinks = (page, url, { pages: sourcePages, cleanUrls }, locales) => {
    if (!sourcePages.includes(page)) {
        return [];
    }
    const links = [['link', {
        rel: 'canonical', href: url
    }]];
    const enPage = page.replace(/^zh\//, '');
    const zhPage = `zh/${enPage}`;
    if (sourcePages.includes(enPage) && sourcePages.includes(zhPage)) {
        for (const [locale, alternate] of [['root', enPage], ['zh', zhPage]]) {
            links.push(['link', {
                rel: 'alternate',
                hreflang: locales[locale].lang,
                href: pageUrl(alternate, cleanUrls)
            }]);
        }
    }
    return links;
};

export default defineConfig({
    title: 'Monocart Coverage Reports',
    description: 'Native V8 coverage for JavaScript, TypeScript & CSS. 15+ built-in reports, Istanbul & custom reports. MCR 3.x: AI Agent Skills, mcr test with the Node.js test runner, source maps, coverage merging & CI integration.',
    markdown: {
        externalLinks: {
            target: '_blank', rel: 'noopener noreferrer'
        },
        config(md) {
            md.use(mermaidMarkdown);
            md.use(typeDeclarations);

            // Keep published URLs usable in the migration guide shipped with npm,
            // but render links to docs pages as internal navigation on the site.
            const renderLink = md.renderer.rules.link_open;
            md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
                const token = tokens[idx];
                const href = token.attrGet('href');
                if (href?.startsWith(siteUrl)) {
                    const path = href.slice(siteUrl.length);
                    if ((/^(?:zh\/)?(?:pages\/|[?#]|$)/).test(path)) {
                        token.attrSet('href', `/${path}`);
                    }
                }
                return renderLink(tokens, idx, options, env, self);
            };
        }
    },
    // The full sidebar is visible on most pages; do not fetch every linked page.
    router: {
        prefetchLinks: false
    },
    base: siteBase,
    outDir: '../.temp/site',
    cacheDir: '../.temp/vitepress-cache',
    // VitePress lists source pages only; generated reports are outside this set.
    sitemap: {
        hostname: siteUrl
    },
    // These pages and data files come from integration tests, not Markdown.
    ignoreDeadLinks: [/^\/(?:monocart-coverage-reports\/)?reports(?:\/|$)/],
    locales: {
        root: {
            label: 'English', lang: 'en', themeConfig: theme(false)
        },
        zh: {
            label: '简体中文',
            lang: 'zh-CN',
            description: 'JavaScript、TypeScript 与 CSS 的原生 V8 覆盖率工具。支持 15+ 内置报告、Istanbul 与自定义报告。MCR 3.x 提供 AI Agent Skills、基于 Node.js 测试运行器的 mcr test、源码映射、覆盖率合并与 CI 集成。',
            themeConfig: theme(true)
        }
    },
    themeConfig: {
        siteTitle: 'MCR',
        logo: {
            src: favicon, alt: 'Monocart Coverage Reports'
        },
        socialLinks: [{
            icon: 'github', link: repository
        }],
        search: {
            provider: 'local',
            options: {
                // Index CJK characters separately so Chinese queries do not depend on spaces.
                miniSearch: {
                    options: {
                        tokenize: (text) => text.toLowerCase().match(/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]|[\p{L}\p{N}_]+/gu) || []
                    }
                },
                locales: {
                    zh: {
                        translations: {
                            button: {
                                buttonText: '搜索文档', buttonAriaLabel: '搜索文档'
                            },
                            modal: {
                                noResultsText: '未找到相关结果',
                                resetButtonTitle: '清除搜索',
                                displayDetails: '显示详情',
                                footer: {
                                    selectText: '选择', navigateText: '切换', closeText: '关闭'
                                }
                            }
                        }
                    }
                }
            }
        }
    },
    head: [
        createCounterHead(siteUrl),
        ['link', {
            rel: 'icon', type: 'image/svg+xml', href: favicon
        }],
        ['meta', {
            name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover'
        }],
        ['meta', {
            name: 'theme-color', content: '#ffffff'
        }],
        ['meta', {
            property: 'og:type', content: 'website'
        }],
        ['meta', {
            property: 'og:site_name', content: 'Monocart Coverage Reports'
        }],
        ['meta', {
            property: 'og:image', content: socialImage
        }],
        ['meta', {
            property: 'og:image:width', content: '1200'
        }],
        ['meta', {
            property: 'og:image:height', content: '630'
        }],
        ['meta', {
            property: 'og:image:type', content: 'image/png'
        }],
        ['meta', {
            property: 'og:image:alt', content: socialImageAlt
        }],
        ['meta', {
            name: 'twitter:card', content: 'summary_large_image'
        }],
        ['meta', {
            name: 'twitter:image', content: socialImage
        }],
        ['meta', {
            name: 'twitter:image:alt', content: socialImageAlt
        }]
    ],
    // Emit page-specific metadata into static HTML so crawlers need no JavaScript.
    transformHead({
        page, title, description, siteConfig, siteData, head
    }) {
        // VitePress 1.x also preloads direct dynamic imports from the app chunk.
        // Keep the diagram engine genuinely on demand, not merely code-split.
        for (let i = head.length - 1; i >= 0; i--) {
            const [tag, attrs] = head[i];
            if (tag === 'link' && ['modulepreload', 'prefetch'].includes(attrs?.rel) && attrs.href?.includes('/mermaid-renderer.')) {
                head.splice(i, 1);
            }
        }
        addLegacyDocsRedirect(page, siteData.base, head);
        const url = pageUrl(page, siteConfig.cleanUrls);
        return [
            ... searchLinks(page, url, siteConfig, siteData.locales),
            ['meta', {
                property: 'og:title', content: title
            }],
            ['meta', {
                property: 'og:description', content: description
            }],
            ['meta', {
                property: 'og:url', content: url
            }],
            ['meta', {
                property: 'og:locale', content: siteData.lang === 'zh-CN' ? 'zh_CN' : 'en_US'
            }],
            ['meta', {
                name: 'twitter:title', content: title
            }],
            ['meta', {
                name: 'twitter:description', content: description
            }]
        ];
    },
    vite: {
        plugins: [reportServer(), typeDeclarationsReload(), {
            name: 'mcr-desktop-outline',
            enforce: 'pre',
            resolveId(source, importer) {
                // Leave the mobile outline dropdown on the stock VitePress component.
                if (source === './VPDocOutlineItem.vue' && importer?.split('?')[0].endsWith('/vitepress/dist/client/theme-default/components/VPDocAsideOutline.vue')) {
                    return fileURLToPath(new URL('./theme/DocOutlineItems.vue', import.meta.url));
                }
            }
        }],
        build: {
            // build-docs.js cleans obsolete docs first, preserving the reports directory.
            emptyOutDir: false
        },
        server: {
            fs: {
                allow: ['..']
            }
        }
    }
});
