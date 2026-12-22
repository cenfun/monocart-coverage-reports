import CG from 'console-grid';

export default class CustomConsoleReporter {
    constructor({ minimum = 80 }) {
        this.minimum = minimum;
    }

    generate({ files }) {
        const rows = [];
        for (const file of files) {
            const {
                pct, total, covered
            } = file.summary.lines;
            if (file.debug || typeof pct !== 'number' || pct >= this.minimum) {
                continue;
            }
            rows.push({
                path: file.sourcePath,
                pct,
                missed: total - covered
            });
        }

        if (!rows.length) {
            return;
        }
        rows.sort((a, b) => a.pct - b.pct);
        CG({
            columns: [{
                id: 'path',
                name: 'File'
            }, {
                id: 'pct',
                name: 'Lines',
                align: 'right',
                formatter: (value) => `${value}%`
            }, {
                id: 'missed',
                name: 'Missed lines',
                align: 'right'
            }],
            rows
        });
    }
}
