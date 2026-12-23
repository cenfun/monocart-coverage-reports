import { it } from 'node:test';
import assert from 'node:assert/strict';
import { stripVTControlCharacters } from 'node:util';
import { consoleDetailsReport } from '../../lib/reports/console-details.js';

const report = (patch) => {
    const lines = Object.freeze({
        1: 0, 2: 0, 3: 0, 4: 1, 5: '1/2', 8: 0
    });
    const files = ['src/a.js', 'src/b.js'].map((sourcePath) => {
        return {
            sourcePath,
            summary: {},
            data: {
                lines
            }
        };
    });
    const rows = consoleDetailsReport({
        type: 'v8', files, summary: {}
    }, {
        patch, silent: true
    });
    return rows.map(stripVTControlCharacters).join('\n');
};

it('lists only uncovered or partial additions in console-details patch mode', () => {
    const patch = [
        'diff --git a/src/old.js b/src/a.js',
        '--- a/src/old.js',
        '+++ b/src/a.js',
        '@@ -1,4 +1,5 @@',
        ' context',
        '-old',
        '+new',
        ' context',
        '+covered',
        '-old',
        '+partial',
        '@@ -6,0 +8 @@',
        '+last'
    ].join('\r\n');
    const output = report(patch);
    assert.match(output, /Uncovered Additions/);
    assert.match(output, /a\.js.*2,5,8/);
    assert.doesNotMatch(output, /b\.js.*\d/);
});

it('distinguishes an empty patch from an ordinary report', () => {
    assert.match(report(), /Uncovered Lines/);
    assert.match(report(), /a\.js.*1-3/);
    assert.doesNotMatch(report(''), /a\.js.*\d/);
    assert.throws(() => report('invalid'), /Git patch/);
});
