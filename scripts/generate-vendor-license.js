import fs from 'node:fs';
import path from 'node:path';

// Aggregate the modules emitted by both the report UI and Node bundles.
function generateVendorLicense(bundledInputs, rootDir, outputPath, notice) {
    rootDir = path.resolve(rootDir);
    const packages = new Map();
    for (const input of bundledInputs) {
        let dir = path.dirname(path.resolve(rootDir, input));
        while (dir !== rootDir && dir !== path.dirname(dir)) {
            const manifestPath = path.join(dir, 'package.json');
            if (fs.existsSync(manifestPath)) {
                const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
                // Some packages have nested package.json files containing only
                // { "type": "module" }; these are not separate packages.
                if (manifest.name && dir.split(path.sep).includes('node_modules')) {
                    const id = `${manifest.name}@${manifest.version}`;
                    packages.set(id, {
                        dir, manifest
                    });
                    break;
                }
            }
            dir = path.dirname(dir);
        }
    }

    const entries = [... packages].map(([id, { dir, manifest }]) => ({
        dir,
        manifest,
        id,
        files: fs.readdirSync(dir).filter((name) => (/^(?:licen[cs]e|copying|notice)(?:[._-].*)?$/i).test(name) && fs.statSync(path.join(dir, name)).isFile()).sort()
    })).filter(({ files }) => files.length).sort((a, b) => a.id.localeCompare(b.id));

    const notices = entries.map(({
        dir, files, id
    }) => {
        const text = files.map((file) => fs.readFileSync(path.join(dir, file), 'utf8').trim()).join('\n\n');
        return `%% ${id} NOTICES AND INFORMATION BEGIN HERE\n=========================================\n${text}\n=========================================\nEND OF ${id} NOTICES AND INFORMATION`;
    });

    const list = entries.map(({ manifest, id }) => {
        const repository = typeof manifest.repository === 'string' ? manifest.repository : manifest.repository?.url;
        const url = repository?.replace(/^git\+/, '')
            .replace(/^git:\/\//, 'https://')
            .replace(/^git@github\.com:/, 'https://github.com/')
            .replace(/^(?!\w+:\/\/)([\w.-]+\/[\w.-]+)$/, 'https://github.com/$1')
            .replace(/\.git$/, '');
        return `- ${id}${url ? ` (${url})` : ''}`;
    });
    fs.writeFileSync(outputPath, [
        path.relative(rootDir, outputPath).replace(/\\/g, '/'),
        '',
        'THIRD-PARTY LICENSES AND NOTICES',
        '',
        'The following inlined npm packages have license or notice files included below.',
        '',
        ... list,
        '',
        ... notice ? [notice, ''] : [],
        ... notices,
        ''
    ].join('\n'));
}

export default {
    generateVendorLicense
};
