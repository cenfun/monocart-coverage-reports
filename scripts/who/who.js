import { createHash } from 'node:crypto';
import {
    mkdir, readFile, stat, writeFile
} from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { parseArgs } from 'node:util';
import CG from 'console-grid';
import EC from 'eight-colors';
import { excludeIntegrationRepos } from '../../docs/.vitepress/theme/home-integration-repos.js';
import { manual, reviewed } from './who.sources.js';

const github = 'https://github.com';
const owner = 'cenfun';
const dependents = `${github}/${owner}/monocart-coverage-reports/network/dependents`;
const dependency = 'monocart-coverage-reports';
const workDir = new URL('../../.temp/who/', import.meta.url);
const cacheDir = new URL('cache/', workDir);
const poolFile = new URL('who.pool.json', import.meta.url);
const filteredFile = new URL('who.filterred.json', import.meta.url);
const minPoolStars = 1000;
const cacheHours = 24;
const maxAge = cacheHours * 60 * 60 * 1000;
const repoPattern = /^[\w.-]+\/[\w.-]+$/;
const usage = `Usage:
  npm run who        Reuse the >${minPoolStars}-star candidate pool for up to ${cacheHours} hours
  npm run who:force  Refresh the pool and fetch all responses again

Both commands verify the candidates and update the homepage list.`;

const keyFor = (repo) => repo.toLowerCase();
const isThirdParty = ({ repo }) => !keyFor(String(repo)).startsWith(`${owner}/`);
const byStars = (a, b) => b.stars - a.stars || a.repo.localeCompare(b.repo, 'en');
const repoLink = (repo) => `${github}/${repo}`;
const blobLink = (repo, path) => `${repoLink(repo)}/blob/HEAD/${path.split('/').map(encodeURIComponent).join('/')}`;
const withLinks = (project) => ({
    ... project,
    link: repoLink(project.repo),
    ... (project.evidence && {
        evidenceLink: blobLink(project.repo, project.evidence)
    })
});

const readCache = async (path) => {
    try {
        if (Date.now() - (await stat(path)).mtimeMs < maxAge) {
            return await readFile(path, 'utf8');
        }
    } catch (error) {
        if (error.code !== 'ENOENT') {
            throw error;
        }
    }
    return null;
};

const formatDuration = (ms) => {
    if (ms >= 60000) {
        const seconds = Math.round(ms / 1000);
        return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
    }
    return ms < 1000 ? `${Math.round(ms)}ms` : `${(ms / 1000).toFixed(2)}s`;
};

const elapsed = (start) => formatDuration(performance.now() - start);

const runPhase = async (label, run) => {
    const start = performance.now();
    console.log(`[who] ${label}...`);
    const result = await run();
    console.log(`[who] ${label} done (${elapsed(start)})`);
    return result;
};

class RateLimitError extends Error {}

const rethrowRateLimit = (error) => {
    if (error instanceof RateLimitError) {
        throw error;
    }
};

const waitForRequest = async (ms, signal) => {
    try {
        await delay(ms, null, {
            signal
        });
    } catch (error) {
        signal.throwIfAborted();
        throw error;
    }
};

const retryAfterDelay = (header) => {
    if (header === null) {
        return 60000;
    }
    const seconds = Number(header);
    if (Number.isFinite(seconds) && seconds >= 0) {
        return seconds * 1000;
    }
    const date = Date.parse(header);
    return Number.isFinite(date) ? Math.max(0, date - Date.now()) : 60000;
};

const waitForRateLimit = async (target, res, controller, attempt) => {
    const retryAfter = res.headers.get('retry-after');
    if (attempt === 2) {
        controller.abort(new RateLimitError(`GitHub rate limit (HTTP 429) after 3 attempts: ${target}`));
        controller.signal.throwIfAborted();
    }
    const wait = retryAfterDelay(retryAfter);
    console.warn(EC.yellow(`[who] Rate limit; retrying in ${Math.ceil(wait / 1000)}s: ${target}`));
    await waitForRequest(wait, controller.signal);
};

const fetchText = async (url, accept, controller, label) => {
    const { signal } = controller;
    const target = label ? `${label}: ${url}` : url;
    for (let attempt = 0; ; attempt++) {
        signal.throwIfAborted();
        const start = performance.now();
        const request = `[who] GET ${target} (attempt ${attempt + 1}/3)`;
        const logResponse = (status) => console.log(`${request}: HTTP ${status} (${elapsed(start)})`);
        console.log(request);
        try {
            const res = await fetch(url, {
                headers: {
                    accept
                },
                signal: AbortSignal.any([signal, AbortSignal.timeout(20000)])
            });
            if (res.status === 404) {
                logResponse(res.status);
                return null;
            }
            if (res.status === 429) {
                logResponse(res.status);
                await waitForRateLimit(target, res, controller, attempt);
                continue;
            }
            if (!res.ok) {
                throw new Error(`HTTP ${res.status}`);
            }
            const body = await res.text();
            logResponse(res.status);
            return body;
        } catch (error) {
            signal.throwIfAborted();
            console.warn(`${request}: ${error.message} (${elapsed(start)})`);
            if (attempt === 2) {
                throw new Error(`${target}: ${error.message}`, {
                    cause: error
                });
            }
            const wait = 800 * (attempt + 1);
            console.warn(`[who] Retrying in ${wait}ms: ${target}`);
            await waitForRequest(wait, signal);
        }
    }
};

const requestText = async (url, refresh, { stats, controller }, { accept = '*/*', label } = {}) => {
    const { signal } = controller;
    signal.throwIfAborted();
    const path = new URL(`${createHash('sha256').update(url).digest('hex')}.html`, cacheDir);
    const cached = refresh ? null : await readCache(path);
    signal.throwIfAborted();
    if (cached !== null) {
        stats.cacheHits++;
        return cached;
    }
    stats.networkLookups++;
    const body = await fetchText(url, accept, controller, label);
    signal.throwIfAborted();
    if (body !== null) {
        await writeFile(path, body);
        if (url.startsWith(dependents)) {
            await waitForRequest(300, signal);
        }
    }
    return body;
};

const mapConcurrent = async (label, items, count, run) => {
    const start = performance.now();
    const total = items.length;
    let next = 0;
    let completed = 0;
    const results = new Array(total);
    console.log(`[who] ${label}: 0/${total} complete, ${total} remaining, ETA ${total ? 'pending' : '0ms'}`);
    await Promise.all(Array.from({
        length: Math.min(count, total)
    }, async () => {
        while (next < total) {
            const index = next++;
            const item = items[index];
            results[index] = await run(item);
            completed++;
            const remaining = total - completed;
            const eta = formatDuration((performance.now() - start) * remaining / completed);
            console.log(`[who] ${label}: ${completed}/${total} complete, ${remaining} remaining, ETA ~${eta} (${item.repo})`);
        }
    }));
    return results;
};

const readNextDependentsPage = (html, url) => {
    const controls = html.match(/<div\b[^>]*\bdata-test-selector="pagination"[^>]*>([\s\S]*?)<\/div>/)?.[1] ?? '';
    const next = controls.match(/<a\b[^>]*\bhref="([^"]+)"[^>]*>\s*Next\s*<\/a>/);
    if (next) {
        return new URL(next[1].replaceAll('&amp;', '&'), dependents).href;
    }
    if ((/<button\b[^>]*\sdisabled\b[^>]*>\s*Next\s*<\/button>/).test(controls)) {
        return '';
    }
    throw new Error(`Dependents pagination controls were not recognized: ${url}`);
};

const parseDependentsPage = (html, url) => {
    const matches = [... (html ?? '').matchAll(/data-hovercard-type="repository"[^>]+href="\/([\w.-]+\/[\w.-]+)"[^>]*>[^<]+<\/a>(?:(?!data-hovercard-type="repository")[\s\S])*?class="octicon octicon-star"[\s\S]*?<\/svg>\s*([\d,]+)\s*<\/span>/g)];
    if (!matches.length) {
        throw new Error(`No Dependents rows parsed: ${url}`);
    }
    const rows = matches.map(([, repo, count]) => ({
        repo, stars: Number(count.replaceAll(',', ''))
    }));
    return {
        rows, nextUrl: readNextDependentsPage(html, url)
    };
};

const readAdvertisedCount = (html, type) => {
    const pattern = type === 'PACKAGE' ? /([\d,]+)\s+Packages\b/ : /([\d,]+)\s+Repositories\b/;
    const count = html.match(pattern)?.[1];
    return count ? Number(count.replaceAll(',', '')) : null;
};

const logDependentsProgress = (type, pages, rows, advertised, nextUrl) => {
    if (nextUrl && (pages === 1 || pages % 10 === 0)) {
        console.log(`[who] GitHub ${type}: ${pages} pages read, ${rows} visible rows so far (advertised: ${advertised ?? 'unknown'}; more pages available)`);
    }
};

const visitDependentsPage = (url, visited) => {
    if (visited.has(url) || !(url === dependents || url.startsWith(`${dependents}?`))) {
        throw new Error(`Unexpected Dependents pagination: ${url}`);
    }
    visited.add(url);
};

const logDependentsEnd = (tab, pages, advertised) => {
    const reason = advertised === 0 ? 'GitHub reports no dependents for this tab' : 'Next is disabled by GitHub; reached the end of public pagination';
    console.log(EC.yellow(`[who] ${tab} page ${pages}: ${reason}.`));
};

const readDependents = async (type, request) => {
    const tab = type === 'PACKAGE' ? 'Packages' : 'Repositories';
    const visited = new Set();
    const rows = [];
    let advertised = null;
    let url = type === 'PACKAGE' ? `${dependents}?dependent_type=PACKAGE` : dependents;
    while (url) {
        visitDependentsPage(url, visited);
        const label = `${tab} page ${visited.size}`;
        const html = await request(url, '*/*', label);
        if (visited.size === 1) {
            advertised = readAdvertisedCount(html ?? '', type);
        }
        if (advertised === 0) {
            break;
        }
        const page = parseDependentsPage(html, url);
        rows.push(... page.rows);
        url = page.nextUrl;
        logDependentsProgress(type, visited.size, rows.length, advertised, url);
    }
    logDependentsEnd(tab, visited.size, advertised);
    console.log(`GitHub ${type}: ${visited.size} pages, ${rows.length} visible rows (advertised: ${advertised ?? 'unknown'})`);
    return {
        type, advertised, pages: visited.size, rows
    };
};

const logDependentsSummary = (tabs, uniqueCount) => {
    const formatCount = new Intl.NumberFormat('en-US').format;
    CG({
        columns: [{
            id: 'source', name: '来源'
        }, {
            id: 'pages', name: '读取页数'
        }, {
            id: 'visible', name: '实际读到的记录'
        }, {
            id: 'advertised', name: 'GitHub 标称总数'
        }],
        rows: [
            ... tabs.flatMap(({
                type, pages, rows, advertised
            }) => [{
                source: type === 'REPOSITORY' ? 'Repositories' : 'Packages',
                pages: formatCount(pages),
                visible: formatCount(rows.length),
                advertised: advertised === null ? null : formatCount(advertised)
            }, {
                innerBorder: true
            }]),
            {
                source: '合并去重后',
                visible: `${formatCount(uniqueCount)} 个仓库`
            }
        ]
    });
};

const readPayloads = (html) => [... html.matchAll(/<script type="application\/json" data-target="react-app\.embeddedData">(.*?)<\/script>/gs)]
    .map(([, embedded]) => JSON.parse(embedded).payload);

const eligibleRepo = (metadata, repo) => metadata.isFork === false && metadata.isArchived === false
    && keyFor(`${metadata.ownerLogin}/${metadata.name}`) === keyFor(repo);

const checkPoolRepo = async ({ repo }, request) => {
    const url = repoLink(repo);
    const html = await request(url);
    if (html === null) {
        return null;
    }
    const payload = readPayloads(html).find((item) => item?.codeViewLayoutRoute?.repo);
    const metadata = payload?.codeViewLayoutRoute.repo;
    if (typeof metadata?.isFork !== 'boolean' || typeof metadata?.isArchived !== 'boolean') {
        throw new Error(`GitHub repository status unavailable: ${url}`);
    }
    return eligibleRepo(metadata, repo) ? payload : null;
};

const ownerAvatar = (url) => {
    const path = url?.match(/^https:\/\/avatars\.githubusercontent\.com\/(u\/\d+)(?:\?|$)/)?.[1];
    return path ? `https://avatars.githubusercontent.com/${path}?s=96&v=4` : null;
};

const parseBlob = (payload, repo) => {
    const metadata = payload?.codeViewLayoutRoute?.repo;
    const content = payload?.['codeViewBlobLayoutRoute.StyledBlob']?.rawLines;
    if (!metadata || !Array.isArray(content)) {
        return null;
    }
    return {
        text: content.join('\n'),
        eligible: eligibleRepo(metadata, repo),
        avatar: ownerAvatar(metadata.ownerAvatar)
    };
};

// Read GitHub's public blob view to obtain the source and verify fork/archive
// status in one request. HEAD resolves to the current default branch.
const readBlob = async (repo, path, request) => {
    const url = blobLink(repo, path);
    const html = await request(url);
    if (html === null) {
        return null;
    }
    for (const payload of readPayloads(html)) {
        const source = parseBlob(payload, repo);
        if (source) {
            return source;
        }
    }
    throw new Error(`GitHub source view could not be parsed: ${url}`);
};

const probeReviewed = async (project, request) => {
    const source = await readBlob(project.repo, project.evidence, request);
    if (!source?.eligible || !(project.match ?? [dependency]).every((text) => source.text.includes(text))) {
        console.warn(`No longer verified: ${project.repo} (${project.evidence})`);
        return null;
    }
    return withLinks({
        ... project,
        avatar: source.avatar
    });
};

const manifestPaths = async function *(repo, request) {
    yield 'package.json';
    // Use GitHub's file finder index to locate nested manifests on HEAD.
    const url = `${repoLink(repo)}/tree-list/HEAD`;
    const result = JSON.parse(await request(url, 'application/json'));
    if (!Array.isArray(result?.paths)) {
        throw new Error(`GitHub file list unavailable: ${url}`);
    }
    yield* result.paths.filter((path) => path.endsWith('/package.json'));
};

const declaresMCR = (text) => {
    const manifest = JSON.parse(text);
    return ['dependencies', 'devDependencies', 'optionalDependencies']
        .some((field) => Object.hasOwn(manifest[field] ?? {}, dependency));
};

const manifestCard = (project, evidence, avatar) => withLinks({
    ... project,
    name: project.name ?? project.repo.split('/')[1],
    evidence,
    avatar
});

const probeManifest = async (project, request) => {
    const { repo } = project;
    let failure;
    for await (const evidence of manifestPaths(repo, request)) {
        try {
            const source = await readBlob(repo, evidence, request);
            if (source?.eligible && declaresMCR(source.text)) {
                return manifestCard(project, evidence, source.avatar);
            }
        } catch (error) {
            rethrowRateLimit(error);
            failure ??= new Error(`${evidence}: ${error.message}`, {
                cause: error
            });
        }
    }
    if (failure) {
        throw failure;
    }
    return null;
};

const toCard = ({
    repo, name, link, evidenceLink, avatar
}) => ({
    repo,
    name,
    link,
    ... (evidenceLink && {
        evidenceLink
    }),
    avatar
});

const getReviewOverrides = () => {
    const overrides = new Map(reviewed.map((project) => [keyFor(project.repo), project]));
    const seen = new Set();
    for (const project of manual.filter(isThirdParty)) {
        const { repo, name } = project;
        if (!repoPattern.test(repo) || typeof name !== 'string' || !name.trim() || seen.has(keyFor(repo))) {
            throw new Error(`Invalid or duplicate manual project: ${repo}`);
        }
        const key = keyFor(repo);
        seen.add(key);
        overrides.set(key, {
            ... overrides.get(key),
            ... project
        });
    }
    return overrides;
};

const parseOptions = () => parseArgs({
    options: {
        help: {
            type: 'boolean', short: 'h'
        },
        force: {
            type: 'boolean', short: 'f'
        },
        refresh: {
            type: 'boolean'
        }
    }
}).values;

const mergeInventory = (rows) => {
    const inventory = new Map();
    for (const row of rows) {
        const key = keyFor(row.repo);
        const previous = inventory.get(key);
        if (!previous || previous.stars < row.stars) {
            inventory.set(key, row);
        }
    }
    return inventory;
};

const buildPool = async (inventory, request) => {
    const ranked = [... inventory.values()].filter(({ stars }) => stars > minPoolStars).sort(byStars);
    // GitHub's public Dependents pagination can omit known users. Check
    // reviewed repositories directly before dropping them from the pool.
    const missingReviewed = reviewed.filter(({ repo }) => !inventory.has(keyFor(repo))).map(({ repo }) => ({
        repo
    }));
    const failedPoolChecks = [];
    const checked = await mapConcurrent('Pool checks', [... ranked, ... missingReviewed], 4, async (row) => {
        try {
            const payload = await checkPoolRepo(row, request);
            if (!payload) {
                return null;
            }
            const stars = row.stars ?? payload.sidebarAbout?.stargazerCount;
            if (!Number.isInteger(stars)) {
                throw new Error(`GitHub star count unavailable: ${repoLink(row.repo)}`);
            }
            return stars > minPoolStars ? {
                repo: row.repo, stars
            } : null;
        } catch (error) {
            rethrowRateLimit(error);
            failedPoolChecks.push({
                repo: row.repo, message: error.message
            });
            return null;
        }
    });
    return {
        pool: checked.filter(Boolean).sort(byStars), failedPoolChecks
    };
};

const planVerification = (pool) => {
    const overrides = getReviewOverrides();
    const known = [];
    const probes = [];
    for (const row of excludeIntegrationRepos(pool).filter(isThirdParty)) {
        const project = {
            ... overrides.get(keyFor(row.repo)),
            ... row
        };
        (project.evidence ? known : probes).push(project);
    }
    return {
        known, probes
    };
};

const verifyCandidates = async (known, probes, request) => {
    console.log(`Checking ${known.length} reviewed files and searching manifests in ${probes.length} additional repositories`);
    const failedProbes = [];
    const verified = await mapConcurrent('Usage checks', [... known, ... probes], 4, async (project) => {
        try {
            const probe = project.evidence ? probeReviewed : probeManifest;
            return await probe(project, request);
        } catch (error) {
            rethrowRateLimit(error);
            failedProbes.push({
                repo: project.repo, stars: project.stars, message: error.message
            });
            return null;
        }
    });
    if (failedProbes.length) {
        console.warn(EC.yellow(`[who] Could not verify MCR usage for ${failedProbes.length} candidates. Run "npm run who" to retry; see .temp/who/results.json.`));
    }
    return {
        candidates: verified.filter(Boolean), failedProbes
    };
};

const retainAfterProbeErrors = async (failedProbes) => {
    if (!failedProbes.length) {
        return [];
    }
    let saved;
    try {
        saved = JSON.parse(await readFile(filteredFile, 'utf8'));
    } catch (error) {
        if (error.code !== 'ENOENT') {
            throw error;
        }
        return [];
    }
    const failedByRepo = new Map(failedProbes.map(({ repo, stars }) => [keyFor(repo), stars]));
    // An error leaves usage unknown. Keep previously verified evidence, but do not add unverified repositories.
    return saved.filter(({ repo }) => failedByRepo.has(keyFor(repo))).map((card) => ({
        ... card,
        stars: failedByRepo.get(keyFor(card.repo))
    }));
};

const writeReport = async (data) => {
    const report = new URL('results.json', workDir);
    await writeFile(report, `${JSON.stringify(data, null, 2)}\n`);
    if (data.selected) {
        console.table(data.selected.map(({ name, stars }) => ({
            name, stars
        })));
    }
    console.log('Report: .temp/who/results.json');
};

const readFreshPool = async () => {
    try {
        const saved = JSON.parse(await readFile(poolFile, 'utf8'));
        const age = Date.now() - Date.parse(saved?.updatedAt);
        // Legacy array snapshots have no timestamp and must be rebuilt.
        if (age >= 0 && age < maxAge && Array.isArray(saved.repositories)) {
            return saved;
        }
    } catch (error) {
        if (error.code !== 'ENOENT') {
            throw error;
        }
    }
    return null;
};

const loadPool = async (force, request) => {
    const saved = force ? null : await readFreshPool();
    if (saved) {
        console.log(`[who] Reusing candidate pool: ${saved.repositories.length} repositories (updated ${saved.updatedAt})`);
        return {
            pool: saved.repositories,
            poolUpdatedAt: saved.updatedAt,
            poolReused: true,
            sources: [],
            candidates: null,
            failedPoolChecks: []
        };
    }
    console.log(`[who] Refreshing candidate pool (${force ? 'forced' : 'missing or expired'})`);
    const tabs = await runPhase('Read GitHub Dependents', () => Promise.all(['REPOSITORY', 'PACKAGE'].map((type) => readDependents(type, request))));
    const inventory = mergeInventory(tabs.flatMap(({ rows }) => rows));
    logDependentsSummary(tabs, inventory.size);
    const { pool, failedPoolChecks } = await runPhase('Build candidate pool', () => buildPool(inventory, request));
    return {
        pool,
        poolUpdatedAt: failedPoolChecks.length ? null : new Date().toISOString(),
        poolReused: false,
        sources: tabs.map(({ rows, ... summary }) => ({
            ... summary,
            visibleRows: rows.length
        })),
        candidates: inventory.size,
        failedPoolChecks
    };
};

const writePool = async ({ pool, poolUpdatedAt }) => {
    await writeFile(poolFile, `${JSON.stringify({
        updatedAt: poolUpdatedAt, repositories: pool
    }, null, 4)}\n`);
    console.log(EC.green(`[who] Saved ${pool.length.toLocaleString('en-US')} repositories to scripts/who/who.pool.json (non-fork, non-archived, Stars > ${minPoolStars.toLocaleString('en-US')}; updated ${poolUpdatedAt})`));
};

const writeFilteredList = async (selected) => {
    const cards = selected.map(toCard);
    const missingAvatar = cards.find(({ avatar }) => !avatar);
    if (missingAvatar) {
        throw new Error(`GitHub owner avatar unavailable: ${missingAvatar.repo}`);
    }
    await writeFile(filteredFile, `${JSON.stringify(cards, null, 4)}\n`);
    console.log('Updated scripts/who/who.filterred.json');
};

const logOverview = ({
    start, report, stats
}) => {
    const pages = report.sources.reduce((total, source) => total + source.pages, 0);
    console.log([
        '',
        '[who] Overview',
        `  Total time: ${elapsed(start)}`,
        report.poolReused ? '  Dependents: skipped (using saved pool)' : `  Dependents: ${pages} pages read, ${report.candidates} unique repositories found`,
        `  Candidate pool: ${report.pool.length} repositories (${report.poolReused ? 'reused' : 'refreshed'})`,
        `  Homepage list: ${report.selected.length} repositories (${report.retainedAfterErrors.length} retained after verification errors)`,
        `  Check errors: ${report.failedPoolChecks.length} repository status, ${report.failedProbes.length} usage verification`,
        `  Requests: ${stats.cacheHits} cache hits, ${stats.networkLookups} network lookups (before retries)`
    ].join('\n'));
};

const main = async () => {
    const values = parseOptions();
    if (values.help) {
        console.log(usage);
        return;
    }
    const start = performance.now();
    await mkdir(cacheDir, {
        recursive: true
    });
    const stats = {
        cacheHits: 0,
        networkLookups: 0
    };
    const requestContext = {
        stats, controller: new AbortController()
    };
    const refresh = values.force || values.refresh;
    const poolData = await loadPool(refresh, (url, accept, label) => requestText(url, true, requestContext, {
        accept, label
    }));
    if (poolData.failedPoolChecks.length) {
        await writeReport(poolData);
        throw new Error(`[who] Could not verify repository status for ${poolData.failedPoolChecks.length} candidates. Candidate pool and homepage list were not changed. Run "npm run who:force" to retry.`);
    }
    const request = (url, accept) => requestText(url, refresh, requestContext, {
        accept
    });
    const { known, probes } = planVerification(poolData.pool);
    const { candidates, failedProbes } = await runPhase('Verify usage evidence', () => verifyCandidates(known, probes, request));
    const retained = await retainAfterProbeErrors(failedProbes);
    const selected = [... candidates, ... retained].sort(byStars);
    const report = {
        ... poolData,
        selected,
        failedProbes,
        retainedAfterErrors: retained.map(({ repo }) => repo)
    };
    await writeReport(report);
    await writeFilteredList(selected);
    if (!poolData.poolReused) {
        await writePool(poolData);
    }
    logOverview({
        start, report, stats
    });
};

main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
});
