import { it } from 'node:test';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert';
import { Locator } from 'monocart-locator';
import { Util } from '../../lib/utils/util.js';

it('Util.cmpVersion', () => {
    assert.ok(Util.cmpVersion('14.0.0', '18') < 0);
    assert.ok(Util.cmpVersion('20.0.0', '18') > 0);

    assert.ok(Util.cmpVersion('20.10', '20.11.1') < 0);
    assert.ok(Util.cmpVersion('20.11', '20.11.1') < 0);

    assert.ok(Util.cmpVersion('18.0.0', '18') === 0);
    assert.ok(Util.cmpVersion('18.1.0', '18') > 0);
    assert.ok(Util.cmpVersion('18.0.1', '18') > 0);

    assert.ok(Util.cmpVersion('18.0.0-beta-1', '18') === 0);
    assert.ok(Util.cmpVersion('18.0.1-beta-1', '18') > 0);


});


it('Util.findUpConfig resolves explicit paths and prefers the nearest default config', (t) => {
    const tempDir = path.resolve(import.meta.dirname, '../../.temp');
    fs.mkdirSync(tempDir, {
        recursive: true
    });
    const root = fs.mkdtempSync(path.join(tempDir, 'find-config-'));
    const cwd = process.cwd();
    t.after(() => {
        process.chdir(cwd);
        fs.rmSync(root, {
            recursive: true, force: true
        });
    });

    const child = path.join(root, 'child');
    const parentConfig = path.join(root, 'mcr.config.cjs');
    const childConfig = path.join(child, 'mcr.config.mjs');
    fs.mkdirSync(child);
    fs.writeFileSync(parentConfig, '');
    process.chdir(child);

    assert.equal(typeof Util.findUpConfig('missing.cjs'), 'undefined');
    assert.equal(Util.findUpConfig(parentConfig), parentConfig);
    assert.equal(Util.findUpConfig(), parentConfig);
    fs.writeFileSync(childConfig, '');
    assert.equal(Util.findUpConfig(), childConfig);
});

it('Util.fixSourceRange skips spaces and comments around a range', () => {
    const fix = (source, start = 0, end = source.length) => {
        const { fixedStart, fixedEnd } = Util.fixSourceRange(new Locator(source), start, end);
        return source.slice(fixedStart, fixedEnd);
    };

    assert.equal(fix('  a();  \n'), 'a();');
    assert.equal(fix(' /* 1 */ /* 2 */\n// 3\n a(); '), 'a();');
    // starts in the middle of a comment, also when it is not the first one
    assert.equal(fix('/* 1 */ /* 2 */ a();', 10), 'a();');
    // a comment without indent before it is kept
    assert.equal(fix('/* 1 */ a();'), '/* 1 */ a();');
    assert.equal(fix('{ a(); } b();', 7), ' b();');
    assert.equal(fix(' a();', 0, 100), 'a();');
    // A slice alone would hide an out-of-bounds end.
    assert.deepEqual(Util.fixSourceRange(new Locator(' a();  '), 0, 100), {
        fixedStart: 1, fixedEnd: 5
    });
    assert.equal(fix('   '), '');
});

it('Util.fixSourceRange preserves exact offsets without comments', () => {
    const locator = new Locator('x\t } a();  ');
    assert.deepEqual(Util.fixSourceRange(locator, 1, 100), {
        fixedStart: 4, fixedEnd: 9
    });
    assert.deepEqual(Util.fixSourceRange(locator, 1, 3), {
        fixedStart: 1, fixedEnd: 1
    });
    assert.deepEqual(Util.fixSourceRange(locator, 3, 3), {
        fixedStart: 3, fixedEnd: 3
    });
    assert.deepEqual(Util.fixSourceRange(locator, 12, 100), {
        fixedStart: 12, fixedEnd: 11
    });
});

it('Util.fixSourceRange looks up comments without scanning all of them', () => {
    const count = 4096;
    const line = '/* c */ a();\n';
    const locator = new Locator(line.repeat(count));
    let reads = 0;
    const { commentParser } = locator.lineParser;
    commentParser.comments = commentParser.comments.map(({ start, end }) => ({
        get start() {
            reads += 1;
            return start;
        },
        end
    }));

    const start = line.length * (count - 1) - 1;
    const { fixedStart } = Util.fixSourceRange(locator, start, start + line.length);
    assert.equal(locator.source.slice(fixedStart, fixedStart + 4), 'a();');
    assert.ok(reads < 100, `${reads} comment reads`);
});
