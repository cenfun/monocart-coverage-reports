import { patchCoordinates } from '@mattbusel/throng-review/coordinates';
import CG from 'console-grid';
import EC from 'eight-colors';
import { getGroupedRows } from '../utils/snapshot.js';
import { Util } from '../utils/util.js';

const getRowData = (rowName, summary, metrics, color) => {
    const summaryRow = {};
    let lowest = {
        pct: 100,
        status: 'high'
    };
    metrics.map((k) => {
        const s = summary[k];
        if (!s) {
            return;
        }
        const percent = s.pct;
        if (typeof percent !== 'number') {
            return;
        }
        summaryRow[k] = Util.getColorStrByStatus(Util.PSF(percent, 100, 2), s.status, color);
        if (percent < lowest.pct) {
            lowest = s;
        }
    });
    summaryRow.nameStatus = lowest.status;
    summaryRow.name = rowName;
    return summaryRow;
};

const getSourcePath = (section) => {
    const hunk = section.indexOf('\n@@ ');
    if (hunk < 0) {
        return;
    }
    const name = (/^\+\+\+ (.+)$/m).exec(section.slice(0, hunk))?.[1].replace(/\t$/, '');
    if (name === '/dev/null') {
        return;
    }
    if (!name?.startsWith('b/')) {
        throw new Error('Use git -c core.quotePath=false diff --default-prefix for console-details');
    }
    return name.slice(2);
};

const hasPatch = (patch) => {
    if (patch === null || typeof patch === 'undefined') {
        return false;
    }
    if (typeof patch !== 'string' || (patch.trim() && !patch.startsWith('diff --git '))) {
        throw new Error('console-details expects a Git patch string');
    }
    return true;
};

const getAddedLines = (patch) => {
    if (!hasPatch(patch)) {
        return;
    }
    const files = new Map();
    for (const section of patch.split(/\n(?=diff --git )/)) {
        const sourcePath = getSourcePath(section);
        if (!sourcePath) {
            continue;
        }
        const lines = files.get(sourcePath) || new Set();
        for (const row of patchCoordinates(section)) {
            if (row.type === 'added') {
                lines.add(row.newLine);
            }
        }
        files.set(sourcePath, lines);
    }
    return files;
};

const getUncoveredAdditions = (lines, added, color) => {
    // Render each addition separately so unrelated hunks never form one range.
    const uncovered = [];
    for (const line of added || []) {
        const hits = lines?.[line];
        if (hits === 0 || typeof hits === 'string') {
            uncovered.push(Util.getUncoveredLines({
                [line]: hits
            }, color));
        }
    }
    return uncovered.join(',');
};

const getDetailsRows = (files, metrics, cdOptions, color, additions) => {

    const skipPercent = cdOptions.skipPercent;
    if (typeof skipPercent === 'number' && skipPercent > 0) {
        files = files.filter((file) => {
            const { summary } = file;
            for (const k of metrics) {
                const percent = summary[k].pct;
                if (typeof percent === 'number' && percent < skipPercent) {
                    return true;
                }
            }
            return false;
        });
    }

    const flatRows = [];
    files.forEach((file) => {

        // do NOT add debug file
        if (file.debug) {
            return;
        }

        const { sourcePath, summary } = file;
        const fileRow = getRowData(sourcePath, summary, metrics, color);
        fileRow.uncoveredLines = additions ? getUncoveredAdditions(file.data.lines, additions.get(sourcePath), color) : Util.getUncoveredLines(file.data.lines, color);
        flatRows.push(fileRow);
    });

    return getGroupedRows(flatRows);
};

const getFileFilter = (input) => {
    return Util.createFilterHandler(input, (file) => file.sourcePath);
};

const getFilteredFiles = (filter, files) => {
    const fileFilter = getFileFilter(filter);
    if (fileFilter) {
        return files.filter(fileFilter);
    }
    return files;
};

const consoleDetailsReport = (reportData, reportOptions, options) => {
    const cdOptions = {
        maxCols: 50,
        skipPercent: 0,
        patch: null,
        metrics: [],
        filter: null,
        ... reportOptions
    };

    const {
        type, name, summary
    } = reportData;

    if (name) {
        Util.logInfo(EC.cyan(name));
    }

    const color = 'ansicode';
    let files = reportData.files;
    files = getFilteredFiles(cdOptions.filter, files);

    const metrics = Util.getMetrics(cdOptions.metrics, type);
    const additions = getAddedLines(cdOptions.patch);
    const rows = getDetailsRows(files, metrics, cdOptions, color, additions);
    const summaryRow = getRowData('Summary', summary, metrics, color);
    if (summaryRow.nameStatus) {
        summaryRow.name = Util.getColorStrByStatus(summaryRow.name, summaryRow.nameStatus, color);
    }
    // no rows if skipped all by skipPercent
    if (rows.length) {
        rows.push({
            innerBorder: true
        });
    }
    rows.push(summaryRow);

    const columns = [{
        id: 'name',
        name: 'Name'
    }, ... metrics.map((m) => {
        return {
            id: m,
            name: Util.capitalizeFirstLetter(m),
            align: 'right'
        };
    }), {
        id: 'uncoveredLines',
        name: additions ? 'Uncovered Additions' : 'Uncovered Lines'
    }];

    return CG({
        options: {
            silent: cdOptions.silent,
            nullPlaceholder: '',
            defaultMaxWidth: cdOptions.maxCols
        },
        columns,
        rows
    });
};

export {
    getRowData,
    getFilteredFiles,
    consoleDetailsReport
};
