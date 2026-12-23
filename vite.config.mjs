import fs from 'fs';
import path from 'path';
import vue from '@vitejs/plugin-vue';
import EC from 'eight-colors';

import cssInjectedByJs from 'vite-plugin-css-injected-by-js';
import { visualizer } from 'rollup-plugin-visualizer';
import { build as esbuild } from 'esbuild';
import { createScriptLoader } from 'lz-utils';

import { defineConfig } from 'vite';
import vendorLicense from './scripts/generate-vendor-license.js';

// Replace with your library id
const ID = 'monocart-coverage-app';

const timestamp = (postfix) => {
    let ts = new Date(Date.now() - new Date().getTimezoneOffset() * 60 * 1000).toISOString().slice(2, 19);
    ts = ts.replace(/[-:]/g, '');
    ts = ts.replace('T', '-');
    if (postfix) {
        ts = `${ts}-${postfix}`;
    }
    return ts;
};

const getCommit = () => {
    const headPath = path.resolve('.git/HEAD');
    if (fs.existsSync(headPath)) {
        const rev = fs.readFileSync(headPath).toString().trim();
        if (rev.indexOf(':') === -1) {
            return rev.slice(0, 8);
        }
        const refPath = rev.split(':').pop().trim();
        return fs.readFileSync(`.git/${refPath}`).toString().trim().slice(0, 8);
    }
    return '';
};

const pkg = JSON.parse(fs.readFileSync(path.resolve('package.json'), 'utf-8'));

const tag = {
    timestamp: timestamp(),
    commit: getCommit()
};

const prepareDevData = () => {
    const dataFile = 'coverage-data.js';
    const sourcePath = path.resolve(import.meta.dirname, `.temp/site/reports/v8/${dataFile}`);
    const targetPath = path.resolve(import.meta.dirname, `dist/${dataFile}`);

    fs.mkdirSync(path.dirname(targetPath), {
        recursive: true
    });

    if (fs.existsSync(sourcePath)) {
        fs.copyFileSync(sourcePath, targetPath);
        console.log(`copied test data: ${path.relative(import.meta.dirname, targetPath)}`);
    } else {
        fs.writeFileSync(targetPath, '');
        console.warn(`test data not found, created an empty file: ${path.relative(import.meta.dirname, targetPath)}`);
    }

};

// Istanbul's HTML reporters enumerate their own assets at runtime. Preserve
// their separate directories and leave the original copy logic unchanged.
const istanbulAssets = (packagesDir) => ({
    name: 'istanbul-assets',
    setup(build) {
        build.onLoad({
            filter: /istanbul-reports[\\/]lib[\\/]html(-spa)?[\\/]index\.js$/
        }, ({ path: file }) => {
            const dir = path.dirname(file);
            const relativeDir = `istanbul-assets/${path.basename(dir)}`;
            fs.cpSync(path.join(dir, 'assets'), path.join(packagesDir, relativeDir, 'assets'), {
                recursive: true
            });
            return {
                contents: fs.readFileSync(file, 'utf8').replace(/\b__dirname\b/g, `(istanbulBase + '/${relativeDir}')`)
            };
        });
    }
});

function buildEndPlugin() {
    return {
        name: 'build-end',
        async writeBundle(_, bundle) {
            const bundledInputs = new Set();
            for (const chunk of Object.values(bundle)) {
                if (chunk.type !== 'chunk') {
                    continue;
                }
                for (const [id, module] of Object.entries(chunk.modules)) {
                    if (module.renderedLength > 0 && path.isAbsolute(id)) {
                        bundledInputs.add(id);
                    }
                }
            }

            const packagesDir = path.resolve(import.meta.dirname, 'lib/packages');
            fs.rmSync(packagesDir, {
                force: true,
                recursive: true,
                maxRetries: 10
            });
            fs.mkdirSync(packagesDir, {
                recursive: true
            });

            const logBuilt = (filePath) => {
                const size = (fs.statSync(filePath).size / 1024).toFixed(2);
                console.log(`built ${path.relative(import.meta.dirname, filePath)} ${EC.yellow(`${size} kB`)}`);
            };

            const buildVendor = async (entries, options = {}) => {
                const { metafile } = await esbuild({
                    entryPoints: Object.fromEntries(Object.entries(entries).map(([name, entry]) => [
                        `mcr-${name}`, path.resolve(import.meta.dirname, `src/vendor/${entry}.js`)
                    ])),
                    outdir: packagesDir,
                    splitting: false,
                    bundle: true,
                    platform: 'node',
                    format: 'esm',
                    // Bundled CommonJS dependencies still require Node built-ins.
                    banner: {
                        js: `import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);${options.banner || ''}`
                    },
                    plugins: options.plugins,
                    minify: true,
                    legalComments: 'none',
                    sourcemap: false,
                    metafile: true
                });
                // Count only inputs that survived tree shaking in at least one output.
                for (const [output, { inputs }] of Object.entries(metafile.outputs)) {
                    logBuilt(path.resolve(output));
                    for (const [input, { bytesInOutput }] of Object.entries(inputs)) {
                        if (bytesInOutput > 0) {
                            bundledInputs.add(input);
                        }
                    }
                }
            };

            await buildVendor({
                vendor: 'index',
                converter: 'converter',
                acorn: 'acorn'
            });
            await buildVendor({
                istanbul: 'istanbul'
            }, {
                banner: ' const istanbulBase = import.meta.dirname;',
                plugins: [istanbulAssets(packagesDir)]
            });

            const licensePath = path.join(packagesDir, 'THIRD-PARTY.LICENSES');
            const notice = 'The files in istanbul-assets/ are copied from istanbul-reports. For licensing information, see the istanbul-reports notice below and the notices in the original assets.';
            vendorLicense.generateVendorLicense(bundledInputs, import.meta.dirname, licensePath, notice);
            logBuilt(licensePath);

            // Package the report template and the browser application so the
            // runtime can generate both inline and external HTML reports.
            const templatePath = path.resolve(import.meta.dirname, 'lib/default/template.html');
            const appPath = path.resolve(import.meta.dirname, `dist/${ID}.js`);
            const assetsPath = path.resolve(packagesDir, 'mcr-assets.js');

            const assetsMap = {
                template: fs.readFileSync(templatePath, 'utf8'),
                [ID]: createScriptLoader(fs.readFileSync(appPath, 'utf8'))
            };
            fs.writeFileSync(assetsPath, `const assetsMap = ${JSON.stringify(assetsMap, null, 4)};\nexport { assetsMap };\n`);
            logBuilt(assetsPath);
        }
    };
}

export default defineConfig(({ command, mode }) => {

    const define = {
        'window.TAG': JSON.stringify(Object.values(tag).join('-')),
        'window.VERSION': JSON.stringify(pkg.version)
    };

    if (command === 'serve') {
        prepareDevData();
        return {
            root: '.',
            publicDir: 'public',
            define,
            plugins: [vue()],
            server: {
                open: '/'
            }
        };
    }

    // Production build (library)
    return {
        root: '.',
        plugins: [
            vue(),
            cssInjectedByJs(),
            visualizer({
                filename: '.temp/build-stats.html'
            }),
            buildEndPlugin()
        ],
        publicDir: false,
        define,
        build: {
            outDir: 'dist',
            rolldownOptions: {
                input: path.resolve(import.meta.dirname, 'src/app/index.js'),
                output: {
                    format: 'iife',
                    name: 'MonocartCoverageReports',
                    entryFileNames: `${ID}.js`
                }
            },
            chunkSizeWarningLimit: 1000,
            sourcemap: false,
            cssCodeSplit: false,
            emptyOutDir: true
        }
    };
});
