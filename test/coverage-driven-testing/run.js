import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';

const cli = path.resolve('lib/cli.js');
const run = (stage, target) => {
    const outputDir = path.resolve(`.temp/site/reports/coverage-driven-testing-${stage}`);
    execFileSync(process.execPath, [cli, 'test', target, '-c', 'mcr.config.mjs', '-o', outputDir], {
        cwd: import.meta.dirname,
        stdio: 'inherit'
    });
    assert.ok(statSync(path.join(outputDir, 'index.html')).size > 0);
    assert.ok(statSync(path.join(outputDir, 'coverage-details.md')).size > 0);
    const { files } = JSON.parse(readFileSync(path.join(outputDir, 'coverage-report.json'), 'utf8'));
    assert.equal(files.length, 1);
    assert.equal(files[0].sourcePath, 'src/shipping.mjs');
    return files[0];
};

const source = readFileSync(new URL('./src/shipping.mjs', import.meta.url), 'utf8');
const before = run('before', './test/shipping.test.mjs');
const after = run('after', './test/*.test.mjs');
assert.equal(before.source, source);
assert.equal(after.source, source);
assert.equal(before.summary.lines.covered, 5);
assert.equal(before.summary.lines.total, 6);
assert.equal(before.summary.branches.covered, 1);
assert.equal(before.summary.branches.total, 2);
assert.equal(before.data.lines[5], 0);
assert.ok(before.data.branches.some((branch) => branch.none && branch.count === 0));
assert.equal(after.summary.lines.covered, 6);
assert.equal(after.summary.branches.covered, 2);
assert.equal(after.summary.lines.total, 6);
assert.deepEqual(after.data.branches.map((branch) => branch.count), [1, 1]);
