import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

export default class CustomV8Reporter {
    constructor(reportOptions, globalOptions) {
        const outputFile = reportOptions.outputFile || 'custom.json';
        this.filePath = path.resolve(globalOptions.outputDir, outputFile);
    }

    async generate(reportData) {
        const {
            name, summary, files
        } = reportData;
        const data = {
            name,
            summary,
            files: files.filter((file) => !file.debug).map((file) => ({
                sourcePath: file.sourcePath,
                summary: file.summary
            }))
        };

        await mkdir(path.dirname(this.filePath), {
            recursive: true
        });
        await writeFile(this.filePath, JSON.stringify(data, null, 4));
    }
}
