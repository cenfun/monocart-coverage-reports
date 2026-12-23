import { it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { allBuiltInReports } from '../../lib/generate.js';
import { istanbulReports } from '../../lib/packages/mcr-istanbul.js';

const packages = path.resolve(import.meta.dirname, '../../lib/packages');

it('bundles every built-in Istanbul reporter and can construct it', () => {
    const names = Object.keys(allBuiltInReports).filter((name) => allBuiltInReports[name] === 'istanbul');
    assert.deepEqual([... istanbulReports.keys()].sort(), names.sort());
    for (const [name, Reporter] of istanbulReports) {
        assert.equal(typeof new Reporter({}).execute, 'function', name);
    }
});

it('copies all Istanbul assets without changing their contents', () => {
    for (const name of ['html', 'html-spa']) {
        const entry = fileURLToPath(import.meta.resolve(`istanbul-reports/lib/${name}/index.js`));
        const source = path.join(path.dirname(entry), 'assets');
        const target = path.join(packages, 'istanbul-assets', name, 'assets');
        const files = fs.readdirSync(source, {
            recursive: true
        });
        for (const file of files) {
            const original = path.join(source, file);
            if (fs.statSync(original).isFile()) {
                assert.deepEqual(fs.readFileSync(path.join(target, file)), fs.readFileSync(original), file);
            }
        }
    }
});

it('combines Node and browser licenses by package version and preserves the Istanbul asset notice', () => {
    const license = fs.readFileSync(path.join(packages, 'THIRD-PARTY.LICENSES'), 'utf8');
    const ids = [... license.matchAll(/^%% (\S+) NOTICES AND INFORMATION BEGIN HERE$/gm)].map((match) => match[1]);
    assert.equal(new Set(ids).size, ids.length);
    for (const name of [
        'istanbul-lib-coverage',
        'istanbul-lib-report',
        'istanbul-reports',
        'minimatch',
        'postcss',
        'acorn',
        'acorn-loose',
        'acorn-walk',
        '@vue/runtime-dom',
        'vine-ui'
    ]) {
        assert.ok(ids.some((id) => id.startsWith(`${name}@`)), name);
    }
    assert.match(license, /istanbul-assets\/.*istanbul-reports/);
});
