import {
    describe, it, beforeEach, afterEach
} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const entry = import.meta.resolve('../../lib/index.js');
const register = import.meta.resolve('../../lib/register/register.js');

const run = (blocked, code, allowIstanbul = false) => {
    // Reports must use the bundled parsers and Istanbul packages.
    blocked = [... blocked, '/node_modules/istanbul-', '/node_modules/acorn'];
    if (!allowIstanbul) {
        blocked.push('mcr-istanbul.js');
    }
    const result = spawnSync(process.execPath, ['--input-type=module', '-e', `
        import { registerHooks } from 'node:module';
        registerHooks({
            load(url, context, nextLoad) {
                const blocked = ${JSON.stringify(blocked)};
                if (blocked.some((part) => url.includes(part))) {
                    throw new Error('Unexpected eager dependency: ' + url);
                }
                return nextLoad(url, context);
            }
        });
        ${code}
    `], {
        encoding: 'utf8', timeout: 15000
    });
    assert.ifError(result.error);
    assert.equal(result.status, 0, result.stdout + result.stderr);
};

describe('lazy runtime dependencies', {
    timeout: 20000
}, () => {
    let root;
    beforeEach(() => {
        root = fs.mkdtempSync(path.join(os.tmpdir(), 'mcr-lazy-'));
        fs.mkdirSync(path.join(root, 'src'));
        fs.writeFileSync(path.join(root, 'src/subject.js'), 'const covered = 1;\n');
    });
    afterEach(() => fs.rmSync(root, {
        recursive: true, force: true
    }));

    it('imports the API without conversion, HTML, Istanbul, WebSocket or ZIP dependencies', () => {
        run([
            '/converter/converter.js',
            'mcr-acorn.js',
            'mcr-converter.js',
            'mcr-assets.js',
            '/istanbul/istanbul.js',
            '/node_modules/ws/',
            '/node_modules/yazl/',
            '/node_modules/node-stream-zip/'
        ], `
            const { MCR, CDPClient } = await import(${JSON.stringify(entry)});
            if (typeof MCR !== 'function' || typeof CDPClient !== 'function') throw new Error('Invalid API');
        `);
    });

    it('preloads coverage hooks without the general vendor bundle', () => {
        run([
            'mcr-vendor.js',
            'mcr-acorn.js',
            'mcr-converter.js',
            '/node_modules/ws/',
            '/node_modules/yazl/',
            '/node_modules/node-stream-zip/'
        ], `await import(${JSON.stringify(register)});`);
    });

    it('generates V8 JSON without HTML, Istanbul, WebSocket or ZIP dependencies', () => {
        run([
            'mcr-assets.js',
            '/istanbul/istanbul.js',
            '/node_modules/ws/',
            '/node_modules/yazl/',
            '/node_modules/node-stream-zip/'
        ], `
            const { MCR } = await import(${JSON.stringify(entry)});
            const report = await MCR({
                logging: 'off',
                all: ${JSON.stringify(path.join(root, 'src'))},
                outputDir: ${JSON.stringify(path.join(root, 'reports'))},
                reports: ['v8-json'],
                outputFilter: '**/subject.js'
            }).generate();
            if (report.files.length !== 1) throw new Error('Missing V8 file');
        `);
    });

    it('generates non-HTML Istanbul reports without reading packaged assets', () => {
        const outputDir = path.join(root, 'reports');
        run([], `
            import fs from 'node:fs';
            for (const method of ['readdirSync', 'readFileSync']) {
                const original = fs[method];
                fs[method] = (file, ...args) => {
                    if (String(file).includes('istanbul-assets')) throw new Error('Unexpected asset read: ' + file);
                    return original(file, ...args);
                };
            }
            const { MCR } = await import(${JSON.stringify(entry)});
            const report = await MCR({
                logging: 'off',
                all: ${JSON.stringify(path.join(root, 'src'))},
                outputDir: ${JSON.stringify(outputDir)},
                reports: ['json', ['text', { file: 'text.txt' }], 'lcovonly']
            }).generate();
            if (!report) throw new Error('Missing report');
        `, true);
        for (const file of ['coverage-final.json', 'text.txt', 'lcov.info']) {
            assert.ok(fs.statSync(path.join(outputDir, file)).size > 0);
        }
    });

    ['html', 'html-spa', 'lcov'].forEach((name) => {
        it(`generates ${name} with packaged Istanbul assets`, () => {
            const outputDir = path.join(root, 'reports');
            run([], `
                const { MCR } = await import(${JSON.stringify(entry)});
                const report = await MCR({
                    logging: 'off',
                    all: ${JSON.stringify(path.join(root, 'src'))},
                    outputDir: ${JSON.stringify(outputDir)},
                    reports: ['${name}']
                }).generate();
                if (!report) throw new Error('Missing report');
            `, true);
            const dir = name === 'lcov' ? path.join(outputDir, 'lcov-report') : outputDir;
            assert.ok(fs.statSync(path.join(dir, 'index.html')).size > 0);
            const assets = ['html/base.css', 'html/favicon.png', 'html/vendor/prettify.js'];
            if (name === 'html-spa') {
                assets.push('html-spa/bundle.js', 'html-spa/spa.css');
            }
            for (const asset of assets) {
                const source = asset.replace('/', '/assets/');
                const original = fs.readFileSync(new URL(import.meta.resolve(`istanbul-reports/lib/${source}`)));
                const expected = asset.endsWith('prettify.js') ? Buffer.concat([Buffer.from('/* eslint-disable */\n'), original]) : original;
                assert.deepEqual(fs.readFileSync(path.join(dir, path.basename(asset))), expected);
            }
        });
    });

    it('loads ZIP readers and writers independently', () => {
        const outputDir = path.join(root, 'raw-report');
        run(['/node_modules/node-stream-zip/', '/node_modules/ws/'], `
            const { MCR } = await import(${JSON.stringify(entry)});
            await MCR({
                logging: 'off',
                all: ${JSON.stringify(path.join(root, 'src'))},
                outputDir: ${JSON.stringify(outputDir)},
                reports: [['raw', { zip: true }]]
            }).generate();
        `);
        const zip = path.join(outputDir, 'raw.zip');
        assert.ok(fs.statSync(zip).size > 0);
        run(['/node_modules/yazl/', '/node_modules/ws/'], `
            const { MCR } = await import(${JSON.stringify(entry)});
            const report = await MCR({
                logging: 'off',
                inputDir: ${JSON.stringify(zip)},
                outputDir: ${JSON.stringify(path.join(root, 'merged'))},
                reports: ['v8-json']
            }).generate();
            if (report.files.length !== 1) throw new Error('Missing ZIP coverage');
        `);
    });

    [true, false].forEach((inline) => {
        it(`loads HTML resources on demand (inline: ${inline})`, () => {
            const outputDir = path.join(root, 'html');
            run([
                '/node_modules/ws/',
                '/node_modules/yazl/',
                '/node_modules/node-stream-zip/',
                '/istanbul/istanbul.js',
                import.meta.resolve('lz-utils')
            ], `
                const { MCR } = await import(${JSON.stringify(entry)});
                const report = await MCR({
                    logging: 'off',
                    all: ${JSON.stringify(path.join(root, 'src'))},
                    outputDir: ${JSON.stringify(outputDir)},
                    inline: ${inline}, reports: ['v8']
                }).generate();
                if (report.files.length !== 1) throw new Error('Missing HTML file');
            `);
            const html = fs.readFileSync(path.join(outputDir, 'index.html'), 'utf8');
            assert.ok(html.includes('<script'));
            if (inline) {
                assert.ok(html.includes('window.reportData'));
            } else {
                assert.ok(fs.statSync(path.join(outputDir, 'coverage-data.js')).size > 0);
                assert.ok(html.includes('assets/monocart-coverage-app.js'));
                assert.ok(fs.statSync(path.join(outputDir, 'assets/monocart-coverage-app.js')).size > 0);
            }
        });
    });
});
